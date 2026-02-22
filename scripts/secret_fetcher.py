import os
import requests
import logging

logging.basicConfig(level=logging.INFO)

SECRET_SERVICE_URL = os.environ.get("SECRET_SERVICE_URL", "http://secret-manager.tds-system")
SANDBOX_ID = os.environ.get("SANDBOX_ID")
DATASET_IDS = os.environ.get("DATASET_IDS")
TOKEN_PATH = "/secrets/token"

def fetch_token():
    if not SANDBOX_ID:
        logging.error("Missing SANDBOX_ID")
        exit(1)

    logging.info(f"Fetching secret token for Sandbox: {SANDBOX_ID}, Datasets: {DATASET_IDS}")
    
    try:
        # 模拟向 Secret Manager 请求
        # resp = requests.post(f"{SECRET_SERVICE_URL}/v1/token", json={...})
        # token = resp.json()["token"]
        
        # 为了演示，生成一个模拟 Token
        token = f"TDS-TOKEN-{SANDBOX_ID}-TEMP-ACCESS"
        
        os.makedirs(os.path.dirname(TOKEN_PATH), exist_ok=True)
        with open(TOKEN_PATH, "w") as f:
            f.write(token)
            
        logging.info("Token injected successfully.")
        
    except Exception as e:
        logging.error(f"Failed to fetch secret: {e}")
        exit(1)

if __name__ == "__main__":
    fetch_token()
