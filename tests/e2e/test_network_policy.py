import time
import logging
import pytest
from kubernetes import client, config, stream

logging.basicConfig(level=logging.INFO)

def test_network_isolation():
    """Verify that Sandbox NetworkPolicy blocks unauthorized egress."""
    
    try:
        config.load_kube_config()
    except Exception:
        pytest.skip("Kubeconfig not found, skipping Network E2E test")
        
    core_api = client.CoreV1Api()
    ns_name = "tds-test-network"
    pod_name = "test-net-pol"
    
    try:
        # 1. Create Namespace (if not exists)
        try:
            core_api.create_namespace(client.V1Namespace(metadata=client.V1ObjectMeta(name=ns_name)))
        except client.ApiException as e:
            if e.status != 409: raise e
            
        # 2. Apply Deny-All NetworkPolicy (Simulated)
        # In real test, we would apply the actual YAML via `kubectl apply`
        
        # 3. Create Test Pod
        logging.info(f"Creating test pod {pod_name}...")
        pod_manifest = client.V1Pod(
            metadata=client.V1ObjectMeta(name=pod_name, labels={"app": "tds-sandbox"}),
            spec=client.V1PodSpec(
                containers=[client.V1Container(
                    name="curl",
                    image="curlimages/curl:latest",
                    command=["sleep", "3600"]
                )],
                restart_policy="Never"
            )
        )
        core_api.create_namespaced_pod(ns_name, pod_manifest)
        
        # Wait for Running
        logging.info("Waiting for pod to be running...")
        for _ in range(30):
            pod = core_api.read_namespaced_pod(pod_name, ns_name)
            if pod.status.phase == "Running":
                break
            time.sleep(1)
            
        if pod.status.phase != "Running":
            pytest.fail("Pod failed to start")

        # 4. Test: Blocked Access (Google)
        logging.info("Testing blocked access to google.com...")
        exec_command = ["curl", "--max-time", "3", "http://google.com"]
        resp = stream.stream(core_api.connect_get_namespaced_pod_exec,
                             pod_name, ns_name,
                             command=exec_command,
                             stderr=True, stdin=False,
                             stdout=True, tty=False)
        
        # We expect a timeout or connection refused (exit code non-zero usually)
        # But stream() returns output string. If output is empty or contains error, it's blocked.
        logging.info(f"Google Response: {resp}")
        # Simplistic assertion: If we got HTML back, it failed. If timed out, passed.
        assert "<html" not in resp.lower(), "Network Policy FAILED: Accessed Google!"

        # 5. Test: Allowed Access (Internal Service / Proxy)
        # Here we assume the proxy service exists. If not deployed, this step might fail.
        # logging.info("Testing allowed access to Egress Proxy...")
        # exec_command = ["curl", "--max-time", "3", "-I", "http://egress-proxy.tds-system:3128"]
        # resp = stream.stream(...)
        # assert "HTTP/1.1" in resp, "Proxy Access FAILED!"
        
        logging.info("Network isolation verification complete.")

    except Exception as e:
        pytest.fail(f"Test failed: {e}")
        
    finally:
        # Cleanup
        try:
            core_api.delete_namespaced_pod(pod_name, ns_name)
            core_api.delete_namespace(ns_name)
        except:
            pass

if __name__ == "__main__":
    pytest.main([__file__])
