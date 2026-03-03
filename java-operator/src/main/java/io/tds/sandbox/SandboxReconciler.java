package io.tds.sandbox;

import io.fabric8.kubernetes.api.model.EnvVar;
import io.fabric8.kubernetes.api.model.IntOrString;
import io.fabric8.kubernetes.api.model.LabelSelector;
import io.fabric8.kubernetes.api.model.Namespace;
import io.fabric8.kubernetes.api.model.NamespaceBuilder;
import io.fabric8.kubernetes.api.model.PersistentVolumeClaimVolumeSourceBuilder;
import io.fabric8.kubernetes.api.model.Pod;
import io.fabric8.kubernetes.api.model.PodBuilder;
import io.fabric8.kubernetes.api.model.Quantity;
import io.fabric8.kubernetes.api.model.VolumeBuilder;
import io.fabric8.kubernetes.api.model.VolumeMount;
import io.fabric8.kubernetes.api.model.VolumeMountBuilder;
import io.fabric8.kubernetes.api.model.networking.v1.NetworkPolicy;
import io.fabric8.kubernetes.api.model.networking.v1.NetworkPolicyBuilder;
import io.fabric8.kubernetes.client.KubernetesClient;
import io.javaoperatorsdk.operator.api.reconciler.Context;
import io.javaoperatorsdk.operator.api.reconciler.Reconciler;
import io.javaoperatorsdk.operator.api.reconciler.UpdateControl;
import io.tds.sandbox.client.OpaClient;
import io.tds.sandbox.v1.Sandbox;
import io.tds.sandbox.v1.SandboxSpec;
import lombok.extern.slf4j.Slf4j;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
public class SandboxReconciler implements Reconciler<Sandbox> {

    private static final String EGRESS_PROXY_HOST = "egress-proxy-service.tds-system:3128";
    private static final String DEFAULT_NO_PROXY = "localhost,127.0.0.1,.svc,.cluster.local";
    private static final int HEADER_PROXY_PORT = 15080;
    private static final String POLICY_VERSION = System.getenv().getOrDefault("TDS_POLICY_VERSION", "opa-default");
    private static final String AUDIT_ENDPOINT = System.getenv().getOrDefault(
            "CONTROL_PLANE_AUDIT_URL",
            "http://control-plane-api.tds-system:8090/v1/audit/events"
    );

    private final OpaClient opaClient = new OpaClient("http://opa-service.tds-system:8181");
    private final HttpClient auditClient = HttpClient.newHttpClient();

    @Override
    public UpdateControl<Sandbox> reconcile(Sandbox sandbox, Context<Sandbox> context) {
        String currentState = sandbox.getStatus() != null ? sandbox.getStatus().getState() : null;
        if (currentState == null) return handleNewSandbox(sandbox);

        switch (currentState) {
            case "PRE-FLIGHT": return handlePreFlight(sandbox);
            case "PROVISIONING": return handleProvisioning(sandbox, context.getClient());
            case "RUNNING": return handleRunning(sandbox);
            case "TERMINATED": return handleTerminated(sandbox, context.getClient());
            default: return UpdateControl.noUpdate();
        }
    }

    private UpdateControl<Sandbox> handleNewSandbox(Sandbox sandbox) {
        if (sandbox.getStatus() == null) {
            sandbox.setStatus(new io.tds.sandbox.v1.SandboxStatus());
        }
        sandbox.getStatus().setState("PRE-FLIGHT");
        sandbox.getStatus().setCreatedAt(OffsetDateTime.now().toString());
        return UpdateControl.updateStatus(sandbox);
    }

    private UpdateControl<Sandbox> handlePreFlight(Sandbox sandbox) {
        log.info("Policy checking for Sandbox: {}", sandbox.getMetadata().getName());

        SandboxSpec spec = sandbox.getSpec();
        List<String> missing = missingRequiredFields(spec);
        if (!missing.isEmpty()) {
            log.warn("Sandbox missing required fields: {}", missing);
            emitAuditEvent(sandbox, "policy-decision", Map.of(
                    "decision", "DENY",
                    "reason", "missing_fields",
                    "missing", missing
            ));
            sandbox.getStatus().setState("TERMINATED");
            return UpdateControl.updateStatus(sandbox);
        }

        String datasetTier = spec.getDatasetTier();
        String algorithmHash = spec.getAlgorithmHash();
        String sandboxType = spec.getType();
        String tenantId = spec.getTenantId();
        String sandboxId = sandbox.getMetadata().getName();
        String datasetIds = spec.getDatasetIds() != null
                ? spec.getDatasetIds().stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(",", "[", "]"))
                : "[]";

        String inputJson = String.format(
                "{\"input\":{\"request\":{\"tenant_id\":\"%s\",\"sandbox_id\":\"%s\",\"type\":\"%s\",\"dataset_tier\":\"%s\",\"algorithm_hash\":\"%s\",\"dataset_ids\":%s}}}",
                tenantId, sandboxId, sandboxType, datasetTier, algorithmHash, datasetIds
        );

        if (opaClient.checkPolicy(inputJson)) {
            log.info("Sandbox APPROVED by policy.");
            emitAuditEvent(sandbox, "policy-decision", Map.of(
                    "decision", "ALLOW",
                    "policy", "opa",
                    "policy_version", POLICY_VERSION,
                    "input_hash", sha256(inputJson),
                    "input", Map.of(
                            "tenant_id", tenantId,
                            "sandbox_id", sandboxId,
                            "dataset_tier", datasetTier,
                            "algorithm_hash", algorithmHash
                    )
            ));
            sandbox.getStatus().setState("PROVISIONING");
            return UpdateControl.updateStatus(sandbox);
        }

        log.warn("Sandbox REJECTED by policy or OPA unavailable.");
        emitAuditEvent(sandbox, "policy-decision", Map.of(
                "decision", "DENY",
                "reason", "opa_unavailable_or_deny",
                "policy_version", POLICY_VERSION,
                "input_hash", sha256(inputJson)
        ));
        sandbox.getStatus().setState("TERMINATED");
        return UpdateControl.updateStatus(sandbox);
    }

    private UpdateControl<Sandbox> handleProvisioning(Sandbox sandbox, KubernetesClient client) {
        String sbName = sandbox.getMetadata().getName();
        String nsName = "sb-" + sbName;
        SandboxSpec spec = sandbox.getSpec();

        log.info("Creating Namespace and Pod for Sandbox: {}", sbName);

        Namespace ns = new NamespaceBuilder()
                .withNewMetadata().withName(nsName).endMetadata()
                .build();
        client.namespaces().resource(ns).createOrReplace();

        createDefaultNetworkPolicy(client, nsName);

        String runtimeClass = "DEV".equalsIgnoreCase(spec.getType()) ? "gvisor" : "kata-containers";
        List<String> datasetIds = Optional.ofNullable(spec.getDatasetIds()).orElse(List.of());
        String datasetId = datasetIds.isEmpty() ? "unknown" : datasetIds.get(0);
        List<VolumeMount> datasetMounts = buildDatasetMounts(datasetIds);
        List<VolumeMount> datasetMountsReadWrite = buildDatasetMountsReadWrite(datasetIds);
        List<io.fabric8.kubernetes.api.model.Volume> datasetVolumes = buildDatasetVolumes(datasetIds);

        // Map DataContracts to environment variables
        StringBuilder fetcherEnv = new StringBuilder();
        if (spec.getDataContracts() != null) {
            for (SandboxSpec.DataContract c : spec.getDataContracts()) {
                fetcherEnv.append(c.getDatasetId()).append(",")
                          .append(c.getContractId()).append(",")
                          .append(c.getEndpoint()).append(",")
                          .append(c.getTokenRef()).append(";");
            }
        }

        Pod pod = new PodBuilder()
                .withNewMetadata()
                .withName(sbName + "-pod")
                .withNamespace(nsName)
                .withLabels(Map.of("app", "tds-sandbox", "sandbox-id", sbName))
                .endMetadata()
                .withNewSpec()
                .withRuntimeClassName(runtimeClass)
                .addNewInitContainer()
                .withName("secret-fetcher")
                .withImage("tds/secret-fetcher:latest")
                .withEnv(
                        new EnvVar("SANDBOX_ID", sbName, null),
                        new EnvVar("TENANT_ID", spec.getTenantId(), null),
                        new EnvVar("DATASET_ID", datasetId, null)
                )
                .addNewVolumeMount()
                .withName("secrets-volume")
                .withMountPath("/secrets")
                .endVolumeMount()
                .endInitContainer()
                .addNewInitContainer()
                .withName("data-fetcher")
                .withImage("tds/data-fetcher:latest")
                .withEnv(
                        new EnvVar("SANDBOX_ID", sbName, null),
                        new EnvVar("DATA_CONTRACTS", fetcherEnv.toString(), null)
                )
                .addAllToVolumeMounts(datasetMountsReadWrite)
                .endInitContainer()
                .addNewContainer()
                .withName("worker")
                .withImage(spec.getImage())
                .withEnv(
                        new EnvVar("HTTP_PROXY", "http://127.0.0.1:" + HEADER_PROXY_PORT, null),
                        new EnvVar("HTTPS_PROXY", "http://127.0.0.1:" + HEADER_PROXY_PORT, null),
                        new EnvVar("NO_PROXY", DEFAULT_NO_PROXY, null),
                        new EnvVar("SANDBOX_ID", sbName, null),
                        new EnvVar("TENANT_ID", spec.getTenantId(), null),
                        new EnvVar("DATASET_ID", datasetId, null),
                        new EnvVar("DATASET_IDS", String.join(",", datasetIds), null)
                )
                .addAllToVolumeMounts(datasetMounts)
                .addNewVolumeMount()
                .withName("secrets-volume")
                .withMountPath("/var/run/secrets/tds")
                .withReadOnly(true)
                .endVolumeMount()
                .withNewResources()
                .addToLimits("cpu", new Quantity(spec.getResourceSpec().getCpu()))
                .addToLimits("memory", new Quantity(spec.getResourceSpec().getMemory()))
                .endResources()
                .endContainer()
                .addNewContainer()
                .withName("egress-header-proxy")
                .withImage("python:3.12-alpine")
                .withEnv(
                        new EnvVar("UPSTREAM_PROXY", "http://" + EGRESS_PROXY_HOST, null),
                        new EnvVar("TENANT_ID", spec.getTenantId(), null),
                        new EnvVar("SANDBOX_ID", sbName, null),
                        new EnvVar("LISTEN_PORT", String.valueOf(HEADER_PROXY_PORT), null)
                )
                .withCommand("python", "-c", buildHeaderProxyScript())
                .addNewPort()
                .withContainerPort(HEADER_PROXY_PORT)
                .endPort()
                .endContainer()
                .addAllToVolumes(datasetVolumes)
                .addToVolumes(new VolumeBuilder()
                        .withName("secrets-volume")
                        .withNewEmptyDir().endEmptyDir()
                        .build())
                .withRestartPolicy("Never")
                .endSpec()
                .build();

        client.pods().inNamespace(nsName).resource(pod).createOrReplace();

        sandbox.getStatus().setState("RUNNING");
        sandbox.getStatus().setNamespace(nsName);
        sandbox.getStatus().setPodName(sbName + "-pod");
        sandbox.getStatus().setExpiredAt(OffsetDateTime.now().plusHours(spec.getTtlHours()).toString());

        return UpdateControl.updateStatus(sandbox);
    }

    private UpdateControl<Sandbox> handleRunning(Sandbox sandbox) {
        if (sandbox.getStatus().getExpiredAt() == null) {
            return UpdateControl.noUpdate();
        }

        OffsetDateTime expiredAt = OffsetDateTime.parse(sandbox.getStatus().getExpiredAt());
        OffsetDateTime now = OffsetDateTime.now();

        if (now.isAfter(expiredAt)) {
            log.warn("Sandbox {} TTL expired! Terminating...", sandbox.getMetadata().getName());
            sandbox.getStatus().setState("TERMINATED");
            return UpdateControl.updateStatus(sandbox);
        }

        long secondsUntilExpiry = Duration.between(now, expiredAt).getSeconds();
        return UpdateControl.noUpdate().rescheduleAfter(Math.max(secondsUntilExpiry * 1000, 1000));
    }

    private UpdateControl<Sandbox> handleTerminated(Sandbox sandbox, KubernetesClient client) {
        String nsName = sandbox.getStatus().getNamespace();
        if (nsName != null) {
            log.info("Cleaning up resources for Terminated Sandbox: {}", sandbox.getMetadata().getName());
            client.namespaces().withName(nsName).delete();
            sandbox.getStatus().setNamespace(null);
            sandbox.getStatus().setPodName(null);
            return UpdateControl.updateStatus(sandbox);
        }
        return UpdateControl.noUpdate();
    }

    private void createDefaultNetworkPolicy(KubernetesClient client, String namespace) {
        NetworkPolicy policy = new NetworkPolicyBuilder()
                .withNewMetadata()
                .withName("default-deny-all")
                .withNamespace(namespace)
                .endMetadata()
                .withNewSpec()
                .withPodSelector(new LabelSelector())
                .withPolicyTypes("Ingress", "Egress")
                .addNewEgress()
                .addNewTo()
                .withNewNamespaceSelector()
                .addToMatchLabels("kubernetes.io/metadata.name", "kube-system")
                .endNamespaceSelector()
                .endTo()
                .addNewTo()
                .withNewPodSelector()
                .addToMatchLabels("k8s-app", "kube-dns")
                .endPodSelector()
                .endTo()
                .addNewPort().withProtocol("UDP").withPort(new IntOrString(53)).endPort()
                .endEgress()
                .addNewEgress()
                .addNewTo()
                .withNewNamespaceSelector()
                .addToMatchLabels("kubernetes.io/metadata.name", "tds-system")
                .endNamespaceSelector()
                .endTo()
                .addNewTo()
                .withNewPodSelector()
                .addToMatchLabels("app", "egress-proxy")
                .endPodSelector()
                .endTo()
                .addNewPort().withProtocol("TCP").withPort(new IntOrString(3128)).endPort()
                .endEgress()
                .endSpec()
                .build();

        client.network().v1().networkPolicies().inNamespace(namespace).resource(policy).createOrReplace();
    }

    private static List<String> missingRequiredFields(SandboxSpec spec) {
        if (spec == null) return List.of("spec");
        List<String> missing = new java.util.ArrayList<>();
        if (spec.getTenantId() == null || spec.getTenantId().isBlank()) missing.add("tenant_id");
        if (spec.getDatasetTier() == null || spec.getDatasetTier().isBlank()) missing.add("dataset_tier");
        if (spec.getAlgorithmHash() == null || spec.getAlgorithmHash().isBlank()) missing.add("algorithm_hash");
        if (spec.getDatasetIds() == null || spec.getDatasetIds().isEmpty()) missing.add("dataset_id");
        return missing;
    }

    private static List<VolumeMount> buildDatasetMounts(List<String> datasetIds) {
        if (datasetIds == null || datasetIds.isEmpty()) {
            return List.of(new VolumeMountBuilder()
                    .withName("input-data")
                    .withMountPath("/data/input")
                    .withReadOnly(true)
                    .build());
        }
        return datasetIds.stream()
                .map(id -> new VolumeMountBuilder()
                        .withName(volumeName(id))
                        .withMountPath("/data/input/" + id)
                        .withReadOnly(true)
                        .build())
                .collect(Collectors.toList());
    }

    private static List<VolumeMount> buildDatasetMountsReadWrite(List<String> datasetIds) {
        if (datasetIds == null || datasetIds.isEmpty()) {
            return List.of(new VolumeMountBuilder()
                    .withName("input-data")
                    .withMountPath("/data/input")
                    .withReadOnly(false)
                    .build());
        }
        return datasetIds.stream()
                .map(id -> new VolumeMountBuilder()
                        .withName(volumeName(id))
                        .withMountPath("/data/input/" + id)
                        .withReadOnly(false)
                        .build())
                .collect(Collectors.toList());
    }

    private static List<io.fabric8.kubernetes.api.model.Volume> buildDatasetVolumes(List<String> datasetIds) {
        if (datasetIds == null || datasetIds.isEmpty()) {
            return List.of(new VolumeBuilder()
                    .withName("input-data")
                    .withNewEmptyDir().endEmptyDir()
                    .build());
        }
        return datasetIds.stream()
                .map(id -> new VolumeBuilder()
                        .withName(volumeName(id))
                        .withNewEmptyDir().endEmptyDir()
                        .build())
                .collect(Collectors.toList());
    }

    private static String volumeName(String datasetId) {
        return "dataset-" + datasetId;
    }

    private static String buildHeaderProxyScript() {
        return String.join("\n",
                "import os, socket, threading",
                "from urllib.parse import urlparse",
                "",
                "up = os.environ.get('UPSTREAM_PROXY')",
                "tenant = os.environ.get('TENANT_ID', '')",
                "sandbox = os.environ.get('SANDBOX_ID', '')",
                "listen_port = int(os.environ.get('LISTEN_PORT', '15080'))",
                "",
                "def parse_proxy(url):",
                "    u = urlparse(url)",
                "    return u.hostname, u.port",
                "",
                "up_host, up_port = parse_proxy(up)",
                "",
                "def relay(src, dst):",
                "    try:",
                "        while True:",
                "            data = src.recv(65536)",
                "            if not data:",
                "                break",
                "            dst.sendall(data)",
                "    except Exception:",
                "        pass",
                "    finally:",
                "        try: src.close()",
                "        except Exception: pass",
                "        try: dst.close()",
                "        except Exception: pass",
                "",
                "def add_headers(header_blob):",
                "    headers = header_blob.split(b\"\\r\\n\")",
                "    lower = [h.lower() for h in headers if h]",
                "    if not any(h.startswith(b\"x-tenant-id:\") for h in lower):",
                "        headers.append(b\"X-Tenant-Id: \" + tenant.encode())",
                "    if not any(h.startswith(b\"x-sandbox-id:\") for h in lower):",
                "        headers.append(b\"X-Sandbox-Id: \" + sandbox.encode())",
                "    return b\"\\r\\n\".join(headers)",
                "",
                "def handle(client):",
                "    data = client.recv(65536)",
                "    if not data:",
                "        client.close()",
                "        return",
                "    header_end = data.find(b\"\\r\\n\\r\\n\")",
                "    if header_end == -1:",
                "        client.close()",
                "        return",
                "    head = data[:header_end]",
                "    rest = data[header_end+4:]",
                "    head_lines = head.split(b\"\\r\\n\")",
                "    req_line = head_lines[0]",
                "    headers = b\"\\r\\n\".join(head_lines[1:])",
                "    headers = add_headers(headers)",
                "    new_head = req_line + b\"\\r\\n\" + headers + b\"\\r\\n\\r\\n\"",
                "    upstream = socket.create_connection((up_host, up_port))",
                "    upstream.sendall(new_head + rest)",
                "    t1 = threading.Thread(target=relay, args=(client, upstream), daemon=True)",
                "    t2 = threading.Thread(target=relay, args=(upstream, client), daemon=True)",
                "    t1.start(); t2.start()",
                "",
                "def serve():",
                "    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)",
                "    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)",
                "    s.bind(('0.0.0.0', listen_port))",
                "    s.listen(128)",
                "    while True:",
                "        c, _ = s.accept()",
                "        threading.Thread(target=handle, args=(c,), daemon=True).start()",
                "",
                "if __name__ == '__main__':",
                "    serve()"
        );
    }

    private void emitAuditEvent(Sandbox sandbox, String eventType, Map<String, Object> payload) {
        try {
            String tenantId = sandbox.getSpec() != null ? sandbox.getSpec().getTenantId() : null;
            String sandboxId = sandbox.getMetadata().getName();
            String policyVersion = String.valueOf(payload.getOrDefault("policy_version", POLICY_VERSION));
            String inputHash = String.valueOf(payload.getOrDefault("input_hash", ""));
            String body = String.format(
                    "{\"tenant_id\":\"%s\",\"sandbox_id\":\"%s\",\"event_type\":\"%s\",\"occurred_at\":\"%s\",\"policy_version\":\"%s\",\"input_hash\":\"%s\",\"payload\":%s}",
                    tenantId == null ? "" : tenantId,
                    sandboxId,
                    eventType,
                    OffsetDateTime.now().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME),
                    policyVersion,
                    inputHash,
                    toJson(payload)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(AUDIT_ENDPOINT))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            auditClient.send(request, HttpResponse.BodyHandlers.discarding());
        } catch (Exception e) {
            log.warn("Failed to emit audit event: {}", e.getMessage());
        }
    }

    private static String toJson(Map<String, Object> payload) {
        StringBuilder sb = new StringBuilder();
        sb.append("{");
        boolean first = true;
        for (Map.Entry<String, Object> entry : payload.entrySet()) {
            if (!first) sb.append(",");
            first = false;
            sb.append("\"").append(entry.getKey()).append("\":");
            Object v = entry.getValue();
            if (v instanceof Number || v instanceof Boolean) {
                sb.append(v);
            } else if (v instanceof Map) {
                // nested map: very small/simple use-case
                @SuppressWarnings("unchecked")
                Map<String, Object> nested = (Map<String, Object>) v;
                sb.append(toJson(nested));
            } else {
                sb.append("\"").append(String.valueOf(v).replace("\"", "\\\"")).append("\"");
            }
        }
        sb.append("}");
        return sb.toString();
    }

    private static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }
}
