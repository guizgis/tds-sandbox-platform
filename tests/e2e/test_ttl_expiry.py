import time
import logging
import pytest
from kubernetes import client, config

logging.basicConfig(level=logging.INFO)

def test_sandbox_ttl_expiry():
    """Verify that a Sandbox with short TTL is automatically terminated."""
    
    # Setup K8s client
    try:
        config.load_kube_config()
    except Exception:
        pytest.skip("Kubeconfig not found, skipping E2E test")
        
    api = client.CustomObjectsApi()
    
    sandbox_name = "test-ttl-expiry"
    manifest = {
        "apiVersion": "tds.io/v1",
        "kind": "Sandbox",
        "metadata": {"name": sandbox_name, "namespace": "default"},
        "spec": {
            "type": "DEV",
            "image": "nginx:alpine",
            "datasetIds": ["ds-123"],
            "resourceSpec": {"cpu": "100m", "memory": "128Mi"},
            "ttlHours": 0.0028 # Approx 10 seconds
        }
    }
    
    try:
        # 1. Create Sandbox
        logging.info(f"Creating sandbox {sandbox_name} with 10s TTL...")
        api.create_namespaced_custom_object(
            group="tds.io", version="v1", namespace="default", plural="sandboxes", body=manifest
        )
        
        # 2. Wait for RUNNING state
        running = False
        for _ in range(20):
            obj = api.get_namespaced_custom_object("tds.io", "v1", "default", "sandboxes", sandbox_name)
            state = obj.get("status", {}).get("state")
            if state == "RUNNING":
                logging.info("Sandbox entered RUNNING state.")
                running = True
                break
            time.sleep(1)
            
        if not running:
            pytest.fail("Sandbox failed to reach RUNNING state within 20s")
            
        # 3. Wait for TTL Expiry (10s + buffer)
        logging.info("Waiting for TTL expiry...")
        time.sleep(15)
        
        # 4. Verify TERMINATED state
        obj = api.get_namespaced_custom_object("tds.io", "v1", "default", "sandboxes", sandbox_name)
        final_state = obj.get("status", {}).get("state")
        logging.info(f"Final state: {final_state}")
        
        assert final_state == "TERMINATED", f"Expected TERMINATED, got {final_state}"
        
    except Exception as e:
        pytest.fail(f"Test failed with exception: {e}")
        
    finally:
        # Cleanup
        try:
            api.delete_namespaced_custom_object("tds.io", "v1", "default", "sandboxes", sandbox_name)
            logging.info("Cleanup complete.")
        except:
            pass

if __name__ == "__main__":
    pytest.main([__file__])
