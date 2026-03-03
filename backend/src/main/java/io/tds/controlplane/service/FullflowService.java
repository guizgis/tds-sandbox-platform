package io.tds.controlplane.service;

import io.tds.controlplane.mapper.AuditEventMapper;
import io.tds.controlplane.model.AuditEventEntity;
import io.tds.controlplane.util.TimeUtil;
import io.fabric8.kubernetes.client.KubernetesClient;
import io.fabric8.kubernetes.client.KubernetesClientBuilder;
import io.tds.sandbox.v1.Sandbox;
import io.tds.sandbox.v1.SandboxSpec;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class FullflowService {
    private static final String[] STAGES = new String[]{
            "environment_ready", "data_onboarded", "development_completed", "export_completed"
    };

    private final AuditEventMapper auditEventMapper;
    private final ConnectorIntegrationService connectorIntegrationService;
    private final KubernetesClient kubernetesClient;

    private final ConcurrentHashMap<String, Map<String, Object>> sandboxes = new ConcurrentHashMap<String, Map<String, Object>>();
    private final ConcurrentHashMap<String, Map<String, Object>> runs = new ConcurrentHashMap<String, Map<String, Object>>();
    private final ConcurrentHashMap<String, Map<String, Object>> exports = new ConcurrentHashMap<String, Map<String, Object>>();
    private final ConcurrentHashMap<String, Map<String, Object>> agents = new ConcurrentHashMap<String, Map<String, Object>>();
    private final ConcurrentHashMap<String, Map<String, Object>> datasets = new ConcurrentHashMap<String, Map<String, Object>>();
    private final ConcurrentHashMap<String, Map<String, Object>> auditEvents = new ConcurrentHashMap<String, Map<String, Object>>();
    private final ConcurrentHashMap<String, List<Map<String, Object>>> sandboxBindings = new ConcurrentHashMap<String, List<Map<String, Object>>>();
    private final ConcurrentHashMap<String, Map<String, Object>> sandboxPrechecks = new ConcurrentHashMap<String, Map<String, Object>>();

    public FullflowService(AuditEventMapper auditEventMapper, ConnectorIntegrationService connectorIntegrationService) {
        this.auditEventMapper = auditEventMapper;
        this.connectorIntegrationService = connectorIntegrationService;
        this.kubernetesClient = new KubernetesClientBuilder().build();
        bootstrapDatasets();
        syncSandboxesFromK8s();
    }

    private void syncSandboxesFromK8s() {
        try {
            List<Sandbox> list = kubernetesClient.resources(Sandbox.class).inNamespace("default").list().getItems();
            for (Sandbox sb : list) {
                String sandboxId = sb.getMetadata().getName();
                SandboxSpec spec = sb.getSpec();
                Map<String, Object> row = new LinkedHashMap<String, Object>();
                row.put("sandbox_id", sandboxId);
                row.put("tenant_id", spec.getTenantId());
                row.put("name", spec.getName() != null ? spec.getName() : sandboxId);
                row.put("type", spec.getType());
                row.put("status", sb.getStatus() != null ? sb.getStatus().getState().toLowerCase() : "running");
                row.put("current_stage", "environment_ready");
                row.put("image", spec.getImage());
                row.put("resource", "standard");
                row.put("ttl_hours", spec.getTtlHours());
                row.put("created_at", sb.getStatus() != null ? sb.getStatus().getCreatedAt() : TimeUtil.nowIsoOffset());
                sandboxes.put(sandboxId, row);
            }
        } catch (Exception e) {
            System.err.println("Failed to sync sandboxes from K8s: " + e.getMessage());
        }
    }

    private void bootstrapDatasets() {
        putDataset("dataset-1", "tenant-a", "2025年度全行个人消费贷款明细", "Tier2");
        putDataset("dataset-2", "tenant-a", "上海市中小企业纳税信用等级表", "Tier3");
        putDataset("dataset-3", "tenant-b", "用户行为埋点样例数据", "Tier1");
    }

    private void putDataset(String id, String tenantId, String name, String tier) {
        Map<String, Object> row = new LinkedHashMap<String, Object>();
        row.put("dataset_id", id);
        row.put("tenant_id", tenantId);
        row.put("name", name);
        row.put("tier", tier);
        datasets.put(id, row);
    }

    public List<Map<String, Object>> listSandboxes(String tenantId) {
        List<Map<String, Object>> rows = new ArrayList<Map<String, Object>>(sandboxes.values());
        if (tenantId != null && tenantId.length() > 0) {
            List<Map<String, Object>> filtered = new ArrayList<Map<String, Object>>();
            for (Map<String, Object> row : rows) {
                if (tenantId.equals(row.get("tenant_id"))) {
                    filtered.add(row);
                }
            }
            rows = filtered;
        }
        Collections.sort(rows, new Comparator<Map<String, Object>>() {
            @Override
            public int compare(Map<String, Object> o1, Map<String, Object> o2) {
                return String.valueOf(o2.get("created_at")).compareTo(String.valueOf(o1.get("created_at")));
            }
        });
        for (Map<String, Object> row : rows) {
            enrichSandboxRuntime(row);
        }
        return rows;
    }

    public Map<String, Object> createSandbox(Map<String, Object> payload) {
        System.out.println("DEBUG: Creating sandbox with payload: " + payload);
        String sandboxId = "sb-" + UUID.randomUUID().toString().substring(0, 8);
        String name = String.valueOf(payload.getOrDefault("name", "pending"));
        String tenantId = String.valueOf(payload.getOrDefault("tenant_id", "tenant-a"));
        String type = String.valueOf(payload.getOrDefault("type", "DEV"));
        String image = String.valueOf(payload.getOrDefault("image", "default-image"));
        Integer ttl = Integer.valueOf(String.valueOf(payload.getOrDefault("ttl", 8)));

        Map<String, Object> row = new LinkedHashMap<String, Object>();
        row.put("sandbox_id", sandboxId);
        row.put("tenant_id", tenantId);
        row.put("name", name);
        row.put("type", type);
        row.put("status", "running");
        row.put("current_stage", "environment_ready");
        row.put("image", image);
        row.put("resource", String.valueOf(payload.getOrDefault("resource", "standard")));
        row.put("ttl_hours", ttl);
        row.put("created_at", TimeUtil.nowIsoOffset());
        sandboxes.put(sandboxId, row);

        // Create K8s Sandbox CR
        try {
            Sandbox sb = new Sandbox();
            sb.getMetadata().setName(sandboxId);
            SandboxSpec spec = new SandboxSpec();
            spec.setName(name);
            spec.setTenantId(tenantId);
            spec.setType(type);
            spec.setImage(image);
            spec.setTtlHours(ttl);
            spec.setDatasetTier("tier1"); // Default
            spec.setAlgorithmHash("initial-hash");
            spec.setDatasetIds(new ArrayList<>());
            
            SandboxSpec.ResourceSpec res = new SandboxSpec.ResourceSpec();
            res.setCpu("2");
            res.setMemory("4Gi");
            spec.setResourceSpec(res);
            
            sb.setSpec(spec);
            kubernetesClient.resources(Sandbox.class).inNamespace("default").createOrReplace(sb);
        } catch (Exception e) {
            System.err.println("Failed to create K8s Sandbox: " + e.getMessage());
        }

        return row;
    }

    public Map<String, Object> terminateSandbox(String sandboxId) {
        Map<String, Object> row = sandboxes.get(sandboxId);
        if (row == null) {
            return null;
        }
        row.put("status", "terminated");
        row.put("current_stage", "terminated");
        row.put("terminated_at", TimeUtil.nowIsoOffset());

        // Delete K8s Sandbox CR
        try {
            kubernetesClient.resources(Sandbox.class).inNamespace("default").withName(sandboxId).delete();
        } catch (Exception e) {
            System.err.println("Failed to delete K8s Sandbox: " + e.getMessage());
        }

        return row;
    }

    public Map<String, Object> getSandbox(String sandboxId) {
        Map<String, Object> row = sandboxes.get(sandboxId);
        if (row == null) {
            return null;
        }
        enrichSandboxRuntime(row);
        return row;
    }

    public Map<String, Object> adjustSandboxTtl(String sandboxId, Integer ttlHours, Integer deltaHours) {
        Map<String, Object> row = sandboxes.get(sandboxId);
        if (row == null) {
            return null;
        }
        int current = ((Number) row.getOrDefault("ttl_hours", Integer.valueOf(0))).intValue();
        int next = ttlHours != null ? ttlHours.intValue() : current;
        if (deltaHours != null) {
            next = next + deltaHours.intValue();
        }
        if (next < 1) {
            next = 1;
        }
        row.put("ttl_hours", next);
        row.put("updated_at", TimeUtil.nowIsoOffset());
        return row;
    }

    public List<Map<String, Object>> listDatasets(String tenantId) {
        List<Map<String, Object>> rows = new ArrayList<Map<String, Object>>(datasets.values());
        if (tenantId == null || tenantId.length() == 0) {
            return rows;
        }
        List<Map<String, Object>> filtered = new ArrayList<Map<String, Object>>();
        for (Map<String, Object> row : rows) {
            if (tenantId.equals(row.get("tenant_id"))) {
                filtered.add(row);
            }
        }
        return filtered;
    }

    private Map<String, Map<String, Object>> defaultStages() {
        Map<String, Map<String, Object>> stages = new LinkedHashMap<String, Map<String, Object>>();
        for (String stage : STAGES) {
            Map<String, Object> info = new LinkedHashMap<String, Object>();
            info.put("state", "pending");
            info.put("failure_reason", null);
            stages.put(stage, info);
        }
        return stages;
    }

    private void refreshRunStatus(Map<String, Object> run) {
        @SuppressWarnings("unchecked")
        Map<String, Map<String, Object>> stages = (Map<String, Map<String, Object>>) run.get("stages");
        List<String> unmet = new ArrayList<String>();
        boolean hasFailed = false;
        String firstFailure = null;
        for (String stage : STAGES) {
            String state = String.valueOf(stages.get(stage).get("state"));
            if (!"succeeded".equals(state)) {
                unmet.add(stage);
            }
            if ("failed".equals(state) || "blocked".equals(state)) {
                hasFailed = true;
                if (firstFailure == null) {
                    firstFailure = String.valueOf(stages.get(stage).get("failure_reason"));
                }
            }
        }
        run.put("criteria_unmet", unmet);
        if (unmet.isEmpty()) {
            run.put("status", "succeeded");
            run.put("gate_status", "ready");
        } else if (hasFailed) {
            run.put("status", "failed");
            run.put("gate_status", "blocked");
            run.put("last_blocker", firstFailure);
        } else {
            run.put("status", "running");
            run.put("gate_status", "blocked");
        }
    }

    public Map<String, Object> createAcceptanceRun(Map<String, Object> payload) {
        String runId = String.valueOf(payload.getOrDefault("run_id", UUID.randomUUID().toString()));
        Map<String, Object> run = new LinkedHashMap<String, Object>();
        run.put("run_id", runId);
        run.put("tenant_id", String.valueOf(payload.get("tenant_id")));
        run.put("sandbox_id", String.valueOf(payload.get("sandbox_id")));
        run.put("status", "running");
        run.put("gate_status", "blocked");
        run.put("stages", defaultStages());
        run.put("criteria_unmet", new ArrayList<String>());
        run.put("created_at", TimeUtil.nowIsoOffset());

        @SuppressWarnings("unchecked")
        Map<String, Object> assertions = (Map<String, Object>) payload.get("environment_assertions");
        boolean passed = assertions != null
                && Boolean.TRUE.equals(assertions.get("runtime"))
                && Boolean.TRUE.equals(assertions.get("network"))
                && Boolean.TRUE.equals(assertions.get("egress"));
        @SuppressWarnings("unchecked")
        Map<String, Map<String, Object>> stages = (Map<String, Map<String, Object>>) run.get("stages");
        stages.get("environment_ready").put("state", passed ? "succeeded" : "failed");
        stages.get("environment_ready").put("failure_reason", passed ? null : "isolation assertion failed");
        refreshRunStatus(run);
        runs.put(runId, run);
        syncSandboxFromRun(run);
        return run;
    }

    public Map<String, Object> getAcceptanceRun(String runId) {
        return runs.get(runId);
    }

    public List<Map<String, Object>> listAcceptanceRuns(String tenantId, String sandboxId) {
        List<Map<String, Object>> rows = new ArrayList<Map<String, Object>>(runs.values());
        List<Map<String, Object>> filtered = new ArrayList<Map<String, Object>>();
        for (Map<String, Object> row : rows) {
            boolean ok = true;
            if (tenantId != null && tenantId.length() > 0 && !tenantId.equals(row.get("tenant_id"))) {
                ok = false;
            }
            if (sandboxId != null && sandboxId.length() > 0 && !sandboxId.equals(row.get("sandbox_id"))) {
                ok = false;
            }
            if (ok) {
                filtered.add(row);
            }
        }
        Collections.sort(filtered, new Comparator<Map<String, Object>>() {
            @Override
            public int compare(Map<String, Object> o1, Map<String, Object> o2) {
                return String.valueOf(o2.get("created_at")).compareTo(String.valueOf(o1.get("created_at")));
            }
        });
        return filtered;
    }

    private boolean stageSucceeded(Map<String, Object> run, String stage) {
        @SuppressWarnings("unchecked")
        Map<String, Map<String, Object>> stages = (Map<String, Map<String, Object>>) run.get("stages");
        return "succeeded".equals(String.valueOf(stages.get(stage).get("state")));
    }

    private void markStage(Map<String, Object> run, String stage, String state, String reason) {
        @SuppressWarnings("unchecked")
        Map<String, Map<String, Object>> stages = (Map<String, Map<String, Object>>) run.get("stages");
        stages.get(stage).put("state", state);
        stages.get(stage).put("failure_reason", reason);
        refreshRunStatus(run);
        syncSandboxFromRun(run);
    }

    private void syncSandboxFromRun(Map<String, Object> run) {
        String sandboxId = String.valueOf(run.get("sandbox_id"));
        Map<String, Object> sandbox = sandboxes.get(sandboxId);
        if (sandbox == null) {
            return;
        }
        if ("terminated".equals(String.valueOf(sandbox.get("status")))) {
            return;
        }
        @SuppressWarnings("unchecked")
        Map<String, Map<String, Object>> stages = (Map<String, Map<String, Object>>) run.get("stages");
        String stage = "environment_ready";
        if ("succeeded".equals(String.valueOf(stages.get("export_completed").get("state")))) {
            stage = "export_completed";
        } else if ("succeeded".equals(String.valueOf(stages.get("development_completed").get("state")))) {
            stage = "development_completed";
        } else if ("succeeded".equals(String.valueOf(stages.get("data_onboarded").get("state")))) {
            stage = "data_onboarded";
        } else if ("failed".equals(String.valueOf(stages.get("environment_ready").get("state")))) {
            stage = "failed";
        }
        sandbox.put("current_stage", stage);
        sandbox.put("latest_run_id", run.get("run_id"));
        sandbox.put("latest_run_status", run.get("status"));
        sandbox.put("latest_gate_status", run.get("gate_status"));
        sandbox.put("last_blocker", run.get("last_blocker"));
        Map<String, Object> latestExport = findLatestExportByRunId(String.valueOf(run.get("run_id")));
        sandbox.put("latest_export_status", latestExport == null ? null : latestExport.get("status"));
    }

    private Map<String, Object> findLatestRunBySandboxId(String sandboxId) {
        Map<String, Object> latest = null;
        for (Map<String, Object> run : runs.values()) {
            if (!sandboxId.equals(String.valueOf(run.get("sandbox_id")))) {
                continue;
            }
            if (latest == null || String.valueOf(run.get("created_at")).compareTo(String.valueOf(latest.get("created_at"))) > 0) {
                latest = run;
            }
        }
        return latest;
    }

    private Map<String, Object> findLatestExportByRunId(String runId) {
        Map<String, Object> latest = null;
        for (Map<String, Object> req : exports.values()) {
            if (!runId.equals(String.valueOf(req.get("run_id")))) {
                continue;
            }
            if (latest == null || String.valueOf(req.get("created_at")).compareTo(String.valueOf(latest.get("created_at"))) > 0) {
                latest = req;
            }
        }
        return latest;
    }

    private void enrichSandboxRuntime(Map<String, Object> row) {
        Map<String, Object> latestRun = findLatestRunBySandboxId(String.valueOf(row.get("sandbox_id")));
        if (latestRun == null) {
            row.put("latest_run_id", null);
            row.put("latest_run_status", null);
            row.put("latest_gate_status", null);
            row.put("last_blocker", null);
            row.put("latest_export_status", null);
            return;
        }
        row.put("latest_run_id", latestRun.get("run_id"));
        row.put("latest_run_status", latestRun.get("status"));
        row.put("latest_gate_status", latestRun.get("gate_status"));
        row.put("last_blocker", latestRun.get("last_blocker"));
        Map<String, Object> latestExport = findLatestExportByRunId(String.valueOf(latestRun.get("run_id")));
        row.put("latest_export_status", latestExport == null ? null : latestExport.get("status"));
    }

    public Map<String, Object> onboardingPrecheck(Map<String, Object> payload) {
        Map<String, Object> run = runs.get(String.valueOf(payload.get("run_id")));
        if (run == null) {
            return null;
        }
        if (!stageSucceeded(run, "environment_ready")) {
            throw new IllegalStateException("environment_ready must be succeeded before onboarding");
        }
        String sandboxId = String.valueOf(payload.get("sandbox_id"));
        String datasetId = String.valueOf(payload.get("dataset_id"));
        Map<String, Object> dataset = datasets.get(datasetId);
        if (dataset == null || !String.valueOf(dataset.get("tenant_id")).equals(String.valueOf(payload.get("tenant_id")))) {
            Map<String, Object> precheckFailed = new LinkedHashMap<String, Object>();
            precheckFailed.put("dataset_id", datasetId);
            precheckFailed.put("status", "failed");
            precheckFailed.put("reason", "dataset binding validation failed");
            precheckFailed.put("checked_at", TimeUtil.nowIsoOffset());
            sandboxPrechecks.put(sandboxId, precheckFailed);
            throw new IllegalArgumentException("dataset binding validation failed");
        }
        Map<String, Object> precheckPassed = new LinkedHashMap<String, Object>();
        precheckPassed.put("dataset_id", datasetId);
        precheckPassed.put("status", "passed");
        precheckPassed.put("checked_at", TimeUtil.nowIsoOffset());
        sandboxPrechecks.put(sandboxId, precheckPassed);
        String eventId = emitAudit(
                String.valueOf(payload.get("tenant_id")),
                String.valueOf(payload.get("sandbox_id")),
                "onboarding-precheck",
                String.valueOf(payload.get("policy_version")),
                String.valueOf(payload.get("input_hash")),
                String.valueOf(payload.get("run_id")),
                datasetId,
                new HashMap<String, Object>()
        );
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("ok", true);
        out.put("dataset_id", datasetId);
        out.put("audit_event_id", eventId);
        return out;
    }

    public Map<String, Object> onboardingBind(Map<String, Object> payload) {
        Map<String, Object> run = runs.get(String.valueOf(payload.get("run_id")));
        if (run == null) {
            return null;
        }
        String datasetId = String.valueOf(payload.get("dataset_id"));
        Map<String, Object> dataset = datasets.get(datasetId);
        if (dataset == null || !String.valueOf(dataset.get("tenant_id")).equals(String.valueOf(payload.get("tenant_id")))) {
            markStage(run, "data_onboarded", "failed", "dataset binding validation failed");
            throw new IllegalArgumentException("dataset binding validation failed");
        }
        markStage(run, "data_onboarded", "succeeded", null);
        String sandboxId = String.valueOf(payload.get("sandbox_id"));
        
        // 1.3: Negotiate contract and get access token via Connector
        String consumerTenantId = String.valueOf(payload.get("tenant_id"));
        String providerTenantId = String.valueOf(dataset.get("tenant_id"));
        Map<String, Object> contract = connectorIntegrationService.negotiateContract(consumerTenantId, providerTenantId, datasetId);
        Map<String, Object> tokenResp = connectorIntegrationService.getAccessToken(String.valueOf(contract.get("contract_id")));

        List<Map<String, Object>> bindings = sandboxBindings.get(sandboxId);
        if (bindings == null) {
            bindings = Collections.synchronizedList(new ArrayList<Map<String, Object>>());
            sandboxBindings.put(sandboxId, bindings);
        }
        Map<String, Object> binding = new LinkedHashMap<String, Object>();
        binding.put("dataset_id", datasetId);
        binding.put("run_id", String.valueOf(payload.get("run_id")));
        binding.put("bound_at", TimeUtil.nowIsoOffset());
        binding.put("contract_id", contract.get("contract_id"));
        binding.put("data_endpoint", tokenResp.get("endpoint"));
        binding.put("access_token", tokenResp.get("access_token")); // In real scenario, store this securely and pass to init-container
        bindings.add(binding);

        String eventId = emitAudit(
                String.valueOf(payload.get("tenant_id")),
                String.valueOf(payload.get("sandbox_id")),
                "onboarding-bind",
                String.valueOf(payload.get("policy_version")),
                String.valueOf(payload.get("input_hash")),
                String.valueOf(payload.get("run_id")),
                datasetId,
                new HashMap<String, Object>()
        );
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("status", "bound");
        out.put("audit_event_id", eventId);
        out.put("run", run);
        return out;
    }

    public Map<String, Object> getSandboxDataAccess(String sandboxId) {
        Map<String, Object> sandbox = sandboxes.get(sandboxId);
        if (sandbox == null) {
            return null;
        }
        String tenantId = String.valueOf(sandbox.get("tenant_id"));
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("sandbox_id", sandboxId);
        out.put("tenant_id", tenantId);
        out.put("candidates", listDatasets(tenantId));
        List<Map<String, Object>> bindings = sandboxBindings.get(sandboxId);
        out.put("bindings", bindings == null ? new ArrayList<Map<String, Object>>() : new ArrayList<Map<String, Object>>(bindings));
        out.put("last_precheck", sandboxPrechecks.get(sandboxId));
        return out;
    }

    public Map<String, Object> completeDevelopment(Map<String, Object> payload) {
        Map<String, Object> run = runs.get(String.valueOf(payload.get("run_id")));
        if (run == null) {
            return null;
        }
        if (!stageSucceeded(run, "data_onboarded")) {
            throw new IllegalStateException("data_onboarded must be succeeded before development");
        }
        markStage(run, "development_completed", "succeeded", null);
        String eventId = emitAudit(
                String.valueOf(payload.get("tenant_id")),
                String.valueOf(payload.get("sandbox_id")),
                "development-complete",
                String.valueOf(payload.get("policy_version")),
                String.valueOf(payload.get("input_hash")),
                String.valueOf(payload.get("run_id")),
                null,
                new HashMap<String, Object>()
        );
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("status", "completed");
        out.put("audit_event_id", eventId);
        out.put("run", run);
        return out;
    }

    public Map<String, Object> createExportRequest(Map<String, Object> payload) {
        String runId = String.valueOf(payload.get("run_id"));
        Map<String, Object> run = runs.get(runId);
        if (run == null) {
            return null;
        }
        if (!stageSucceeded(run, "development_completed")) {
            throw new IllegalStateException("development_completed must be succeeded before export");
        }
        String requestId = "exp-" + UUID.randomUUID().toString().substring(0, 8);
        Map<String, Object> req = new LinkedHashMap<String, Object>();
        req.put("request_id", requestId);
        req.put("run_id", runId);
        req.put("tenant_id", String.valueOf(payload.get("tenant_id")));
        req.put("sandbox_id", String.valueOf(payload.get("sandbox_id")));
        
        // 3.2 Mock scheduling DLP Scanner Job
        req.put("status", "scanning"); 
        req.put("dlp_status", "pending");
        
        req.put("idempotency_key", String.valueOf(payload.get("idempotency_key")));
        req.put("created_at", TimeUtil.nowIsoOffset());
        exports.put(requestId, req);

        String eventId = emitAudit(
                String.valueOf(payload.get("tenant_id")),
                String.valueOf(payload.get("sandbox_id")),
                "export-requested",
                String.valueOf(payload.get("policy_version")),
                String.valueOf(payload.get("input_hash")),
                runId,
                null,
                req
        );

        // Async simulate scanner finishing
        new Thread(() -> {
            try {
                Thread.sleep(2000); // simulate scan time
                req.put("dlp_status", "PASS");
                req.put("status", "pending_approval"); // Moves to approval after scan
                req.put("updated_at", TimeUtil.nowIsoOffset());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }).start();

        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("request", req);
        out.put("audit_event_id", eventId);
        return out;
    }

    public List<Map<String, Object>> listExportRequests(String tenantId, String status) {
        List<Map<String, Object>> rows = new ArrayList<Map<String, Object>>(exports.values());
        List<Map<String, Object>> filtered = new ArrayList<Map<String, Object>>();
        for (Map<String, Object> row : rows) {
            boolean ok = true;
            if (tenantId != null && tenantId.length() > 0 && !tenantId.equals(row.get("tenant_id"))) {
                ok = false;
            }
            if (status != null && status.length() > 0 && !status.equals(row.get("status"))) {
                ok = false;
            }
            if (ok) {
                filtered.add(row);
            }
        }
        Collections.sort(filtered, new Comparator<Map<String, Object>>() {
            @Override
            public int compare(Map<String, Object> o1, Map<String, Object> o2) {
                return String.valueOf(o2.get("created_at")).compareTo(String.valueOf(o1.get("created_at")));
            }
        });
        return filtered;
    }

    public Map<String, Object> approveExportRequest(String requestId, Map<String, Object> payload) {
        Map<String, Object> req = exports.get(requestId);
        if (req == null) {
            return null;
        }
        req.put("status", "approved");
        req.put("approval_ref", String.valueOf(payload.getOrDefault("approval_ref", "APR-" + System.currentTimeMillis())));
        req.put("approved_at", TimeUtil.nowIsoOffset());
        String eventId = emitAudit(
                String.valueOf(payload.get("tenant_id")),
                String.valueOf(payload.get("sandbox_id")),
                "export-approved",
                String.valueOf(payload.get("policy_version")),
                String.valueOf(payload.get("input_hash")),
                String.valueOf(req.get("run_id")),
                null,
                req
        );
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("request", req);
        out.put("audit_event_id", eventId);
        return out;
    }

    public Map<String, Object> rejectExportRequest(String requestId, Map<String, Object> payload) {
        Map<String, Object> req = exports.get(requestId);
        if (req == null) {
            return null;
        }
        req.put("status", "rejected");
        req.put("rejection_reason", String.valueOf(payload.getOrDefault("reason", "manual rejection")));
        req.put("rejected_at", TimeUtil.nowIsoOffset());
        String eventId = emitAudit(
                String.valueOf(payload.get("tenant_id")),
                String.valueOf(payload.get("sandbox_id")),
                "export-rejected",
                String.valueOf(payload.get("policy_version")),
                String.valueOf(payload.get("input_hash")),
                String.valueOf(req.get("run_id")),
                null,
                req
        );
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("request", req);
        out.put("audit_event_id", eventId);
        return out;
    }

    public Map<String, Object> executeExport(Map<String, Object> payload) {
        String requestId = String.valueOf(payload.get("request_id"));
        Map<String, Object> req = exports.get(requestId);
        if (req == null) {
            return null;
        }
        if (!"approved".equals(req.get("status"))) {
            throw new IllegalStateException("request must be approved before execute");
        }

        // 4.1 & 4.2 Invoke Connector to transfer data
        Map<String, Object> transfer = connectorIntegrationService.transferData(
            String.valueOf(req.get("tenant_id")), 
            String.valueOf(payload.getOrDefault("consumer_tenant_id", "external-consumer")),
            "s3://exported-data/" + req.get("run_id")
        );

        req.put("status", "completed");
        req.put("execution_receipt_id", transfer.get("transfer_id"));
        req.put("transfer_status", transfer.get("status"));
        req.put("executed_at", TimeUtil.nowIsoOffset());

        Map<String, Object> run = runs.get(String.valueOf(req.get("run_id")));
        if (run != null) {
            markStage(run, "export_completed", "succeeded", null);
        }

        // 4.3 Log audit event for connector transfer
        String eventId = emitAudit(
                String.valueOf(req.get("tenant_id")),
                String.valueOf(req.get("sandbox_id")),
                "export-executed-via-connector",
                String.valueOf(payload.get("policy_version")),
                String.valueOf(payload.get("input_hash")),
                String.valueOf(req.get("run_id")),
                null,
                req
        );

        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("request", req);
        out.put("audit_event_id", eventId);
        return out;
    }

    public Map<String, Object> retryExport(String requestId, Map<String, Object> payload) {
        Map<String, Object> req = exports.get(requestId);
        if (req == null) {
            return null;
        }
        boolean forceFail = Boolean.TRUE.equals(payload.get("force_fail"));
        if (forceFail) {
            req.put("status", "failed");
            String eventId = emitAudit(
                    String.valueOf(req.get("tenant_id")),
                    String.valueOf(req.get("sandbox_id")),
                    "export-retry",
                    String.valueOf(payload.get("policy_version")),
                    String.valueOf(payload.get("input_hash")),
                    String.valueOf(req.get("run_id")),
                    null,
                    req
            );
            Map<String, Object> out = new LinkedHashMap<String, Object>();
            out.put("status", "failed");
            out.put("request", req);
            out.put("audit_event_id", eventId);
            return out;
        }
        req.put("status", "approved");
        return executeExport(new HashMap<String, Object>() {{
            put("request_id", requestId);
            put("policy_version", payload.get("policy_version"));
            put("input_hash", payload.get("input_hash"));
        }});
    }

    public Map<String, Object> acceptanceSummary(String tenantId, String sandboxId) {
        List<Map<String, Object>> rows = listAcceptanceRuns(tenantId, sandboxId);
        int total = rows.size();
        int closed = 0;
        int blocked = 0;
        String lastBlocker = null;
        for (Map<String, Object> row : rows) {
            String gate = String.valueOf(row.get("gate_status"));
            if ("ready".equals(gate)) {
                closed += 1;
            } else {
                blocked += 1;
                if (lastBlocker == null && row.get("last_blocker") != null) {
                    lastBlocker = String.valueOf(row.get("last_blocker"));
                }
            }
        }
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("total_runs", total);
        out.put("closed_runs", closed);
        out.put("blocked_runs", blocked);
        out.put("last_blocker", lastBlocker);
        return out;
    }

    public List<Map<String, Object>> listAuditEvents(String tenantId, String sandboxId, String runId, String eventId) {
        List<Map<String, Object>> rows = new ArrayList<Map<String, Object>>(auditEvents.values());
        List<Map<String, Object>> filtered = new ArrayList<Map<String, Object>>();
        for (Map<String, Object> row : rows) {
            boolean ok = true;
            if (tenantId != null && tenantId.length() > 0 && !tenantId.equals(row.get("tenant_id"))) {
                ok = false;
            }
            if (sandboxId != null && sandboxId.length() > 0 && !sandboxId.equals(row.get("sandbox_id"))) {
                ok = false;
            }
            if (runId != null && runId.length() > 0 && !runId.equals(row.get("run_id"))) {
                ok = false;
            }
            if (eventId != null && eventId.length() > 0 && !eventId.equals(row.get("event_id"))) {
                ok = false;
            }
            if (ok) {
                filtered.add(row);
            }
        }
        Collections.sort(filtered, new Comparator<Map<String, Object>>() {
            @Override
            public int compare(Map<String, Object> o1, Map<String, Object> o2) {
                return String.valueOf(o2.get("occurred_at")).compareTo(String.valueOf(o1.get("occurred_at")));
            }
        });
        return filtered;
    }

    public Map<String, Object> getAuditChain(String runId) {
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        List<Map<String, Object>> events = listAuditEvents(null, null, runId, null);
        out.put("run_id", runId);
        out.put("events", events);
        out.put("count", events.size());
        return out;
    }

    private String emitAudit(String tenantId,
                             String sandboxId,
                             String eventType,
                             String policyVersion,
                             String inputHash,
                             String runId,
                             String datasetId,
                             Map<String, Object> payload) {
        String eventId = UUID.randomUUID().toString();
        String occurredAt = TimeUtil.nowIsoOffset();

        AuditEventEntity entity = new AuditEventEntity();
        entity.setEventId(eventId);
        entity.setTenantId(tenantId);
        entity.setSandboxId(sandboxId);
        entity.setEventType(eventType);
        entity.setOccurredAt(occurredAt);
        entity.setPolicyVersion(policyVersion);
        entity.setInputHash(inputHash);
        entity.setPayload(payload.toString());
        auditEventMapper.insert(entity);

        Map<String, Object> event = new LinkedHashMap<String, Object>();
        event.put("event_id", eventId);
        event.put("tenant_id", tenantId);
        event.put("sandbox_id", sandboxId);
        event.put("run_id", runId);
        event.put("dataset_id", datasetId);
        event.put("event_type", eventType);
        event.put("occurred_at", occurredAt);
        event.put("policy_version", policyVersion);
        event.put("input_hash", inputHash);
        event.put("payload", payload);
        auditEvents.put(eventId, event);
        return eventId;
    }

    public Map<String, Object> uploadSnapshot(String agentId, Map<String, Object> payload) {
        Map<String, Object> state = agents.get(agentId);
        if (state == null) {
            state = new LinkedHashMap<String, Object>();
            state.put("agent_id", agentId);
            state.put("heartbeat_failures", 0);
            state.put("degraded", false);
        }
        state.put("snapshot_version", String.valueOf(payload.getOrDefault("version", "v1")));
        state.put("snapshot_updated_at", TimeUtil.nowIsoOffset());
        agents.put(agentId, state);
        return state;
    }

    public Map<String, Object> heartbeat(String agentId, boolean ok) {
        Map<String, Object> state = agents.get(agentId);
        if (state == null) {
            state = new LinkedHashMap<String, Object>();
            state.put("agent_id", agentId);
            state.put("snapshot_version", "v1");
            state.put("heartbeat_failures", 0);
            state.put("degraded", false);
        }
        int failures = ((Number) state.get("heartbeat_failures")).intValue();
        failures = ok ? 0 : failures + 1;
        state.put("heartbeat_failures", failures);
        state.put("degraded", failures >= 3);
        state.put("last_heartbeat_at", TimeUtil.nowIsoOffset());
        agents.put(agentId, state);
        return state;
    }

    public Map<String, Object> authorizeTask(String agentId, Map<String, Object> payload) {
        Map<String, Object> state = agents.get(agentId);
        boolean degraded = state != null && Boolean.TRUE.equals(state.get("degraded"));
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("allowed", !degraded);
        out.put("agent_id", agentId);
        out.put("reason", degraded ? "agent degraded" : "ok");
        out.put("task_id", payload.get("task_id"));
        return out;
    }

    public Map<String, Object> backfill(String agentId, List<Map<String, Object>> events) {
        Map<String, Object> out = new LinkedHashMap<String, Object>();
        out.put("agent_id", agentId);
        out.put("accepted", events == null ? 0 : events.size());
        out.put("duplicates", 0);
        out.put("status", "ok");
        return out;
    }

    public Map<String, Object> getAgentState(String agentId) {
        Map<String, Object> state = agents.get(agentId);
        if (state == null) {
            state = new LinkedHashMap<String, Object>();
            state.put("agent_id", agentId);
            state.put("snapshot_version", "v1");
            state.put("heartbeat_failures", 0);
            state.put("degraded", false);
        }
        return state;
    }
}
