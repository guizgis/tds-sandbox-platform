import os
import time
import logging
import kubernetes.client
from kubernetes import config, client
import requests

logging.basicConfig(level=logging.INFO)

CONTROL_PLANE_URL = os.environ.get("CONTROL_PLANE_URL", "http://control-plane.tds-system")
AGENT_ID = os.environ.get("AGENT_ID", "org-agent-01")
NAMESPACE = "tds-execution"

def get_k8s_client():
    try:
        config.load_incluster_config()
    except:
        config.load_kube_config()
    return client.CustomObjectsApi()

def fetch_task():
    """Poll control plane for new tasks."""
    try:
        resp = requests.get(f"{CONTROL_PLANE_URL}/v1/agents/{AGENT_ID}/tasks/pop")
        if resp.status_code == 200:
            return resp.json()
    except Exception as e:
        logging.error(f"Failed to fetch task: {e}")
    return None

def execute_task(task):
    """Launch a local sandbox for the task."""
    k8s = get_k8s_client()
    task_id = task.get("task_id")
    image = task.get("image")
    dataset_ids = task.get("dataset_ids", [])
    
    logging.info(f"Received task {task_id}. Launching sandbox...")
    
    sandbox_manifest = {
        "apiVersion": "tds.io/v1",
        "kind": "Sandbox",
        "metadata": {
            "name": f"task-{task_id}",
            "namespace": NAMESPACE
        },
        "spec": {
            "type": "RUN", # Federated tasks are always RUN mode
            "image": image,
            "datasetIds": dataset_ids,
            "resourceSpec": {
                "cpu": "1",
                "memory": "2Gi"
            },
            "ttlHours": 2
        }
    }
    
    try:
        k8s.create_namespaced_custom_object(
            group="tds.io",
            version="v1",
            namespace=NAMESPACE,
            plural="sandboxes",
            body=sandbox_manifest
        )
        logging.info(f"Sandbox task-{task_id} created successfully.")
        # TODO: Await completion and upload proof
    except Exception as e:
        logging.error(f"Failed to create sandbox: {e}")

def main():
    logging.info(f"Starting Federated Agent {AGENT_ID}...")
    
    while True:
        task = fetch_task()
        if task:
            execute_task(task)
        else:
            time.sleep(5) # Poll interval

if __name__ == "__main__":
    main()
