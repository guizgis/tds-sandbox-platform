import os
import json
import base64
import logging
import sys
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import load_pem_public_key

logging.basicConfig(level=logging.INFO)

# 模拟公钥仓库
PUBLIC_KEYS = {
    "org-agent-01": "/secrets/public_keys/org-agent-01.pem",
    "sb-test-123": "/secrets/public_keys/sb-test-123.pem" # Simplified: map sandbox to key directly
}

def verify_signature(data_bytes, signature_b64, public_key_path):
    """Verifies RSA signature."""
    try:
        with open(public_key_path, "rb") as key_file:
            public_key = load_pem_public_key(key_file.read())
        
        signature = base64.b64decode(signature_b64)
        
        public_key.verify(
            signature,
            data_bytes,
            padding.PSS(
                mgf=padding.MGF1(hashes.SHA256()),
                salt_length=padding.PSS.MAX_LENGTH
            ),
            hashes.SHA256()
        )
        return True
    except Exception as e:
        logging.error(f"Signature verification failed: {e}")
        return False

def main():
    proof_path = os.environ.get("PROOF_PATH", "proof.json")
    
    if not os.path.exists(proof_path):
        logging.error(f"Proof file not found: {proof_path}")
        sys.exit(1)

    try:
        with open(proof_path, "r") as f:
            proof = json.load(f)
            
        signature = proof.pop("signature", None)
        sandbox_id = proof.get("sandbox_id")
        
        if not signature or not sandbox_id:
            logging.error("Invalid proof format: Missing signature or sandbox_id")
            sys.exit(1)
            
        # Reconstruct signed data (must match generator logic exactly)
        proof_bytes = json.dumps(proof, sort_keys=True).encode('utf-8')
        
        # Get public key
        # In real system: Look up Agent ID -> Public Key from DB
        # Here: Simple map lookup
        pub_key_path = PUBLIC_KEYS.get(sandbox_id)
        if not pub_key_path or not os.path.exists(pub_key_path):
            logging.error(f"Public key not found for sandbox: {sandbox_id}")
            sys.exit(1)
            
        if verify_signature(proof_bytes, signature, pub_key_path):
            logging.info(f"Proof VERIFIED for sandbox {sandbox_id}")
            sys.exit(0)
        else:
            logging.error(f"Proof REJECTED for sandbox {sandbox_id}")
            sys.exit(1)
            
    except Exception as e:
        logging.error(f"Verification error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
