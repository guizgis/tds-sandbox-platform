import os
import json
import hashlib
import time
import base64
import logging
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import load_pem_private_key

logging.basicConfig(level=logging.INFO)

def calculate_file_hash(file_path):
    """Calculates SHA-256 hash of a file."""
    sha256_hash = hashlib.sha256()
    with open(file_path, "rb") as f:
        for byte_block in iter(lambda: f.read(4096), b""):
            sha256_hash.update(byte_block)
    return sha256_hash.hexdigest()

def sign_data(data_bytes, private_key_path):
    """Signs data using RSA private key."""
    try:
        with open(private_key_path, "rb") as key_file:
            private_key = load_pem_private_key(
                key_file.read(),
                password=None,
            )
        
        signature = private_key.sign(
            data_bytes,
            padding.PSS(
                mgf=padding.MGF1(hashes.SHA256()),
                salt_length=padding.PSS.MAX_LENGTH
            ),
            hashes.SHA256()
        )
        return base64.b64encode(signature).decode('utf-8')
    except Exception as e:
        logging.error(f"Failed to sign data: {e}")
        return None

def main():
    sandbox_id = os.environ.get("SANDBOX_ID")
    result_path = os.environ.get("RESULT_PATH", "/data/output/result.csv")
    private_key_path = os.environ.get("PRIVATE_KEY_PATH", "/secrets/tds_private.pem")
    
    if not sandbox_id:
        logging.error("Missing SANDBOX_ID")
        exit(1)

    # 1. Calculate Result Hash
    result_hash = calculate_file_hash(result_path)
    
    # 2. Build Proof Object
    proof = {
        "version": "v1",
        "timestamp": int(time.time()),
        "sandbox_id": sandbox_id,
        "dataset_hash": os.environ.get("DATASET_HASH", "UNKNOWN"), # Assume passed from upstream
        "algorithm_hash": os.environ.get("ALGORITHM_HASH", "UNKNOWN"),
        "result_hash": result_hash
    }
    
    # 3. Generate Signature
    proof_bytes = json.dumps(proof, sort_keys=True).encode('utf-8')
    signature = sign_data(proof_bytes, private_key_path)
    
    if not signature:
        exit(1)
        
    proof["signature"] = signature
    
    # 4. Save Proof
    proof_path = result_path.replace(".csv", "_proof.json")
    with open(proof_path, "w") as f:
        json.dump(proof, f, indent=2)
        
    logging.info(f"ExecutionProof generated: {proof_path}")

if __name__ == "__main__":
    main()
