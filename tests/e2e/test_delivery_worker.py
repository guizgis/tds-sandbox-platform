import os
import csv
import json
import logging
import pytest
from scripts import delivery_worker

logging.basicConfig(level=logging.INFO)

def test_delivery_masking():
    """Verify that sensitive data is correctly masked by delivery worker."""
    
    # 1. Prepare Test Data
    raw_csv = "tests/data/raw_users.csv"
    masked_csv = "tests/data/masked_users.csv"
    os.makedirs(os.path.dirname(raw_csv), exist_ok=True)
    
    with open(raw_csv, "w", newline='') as f:
        writer = csv.writer(f)
        writer.writerow(["id", "name", "phone", "id_card"])
        writer.writerow(["1", "Alice", "13800138000", "110101199001011234"])
        writer.writerow(["2", "Bob", "13912345678", "310101200001010001"])
        
    # 2. Set Env & Policy
    os.environ["DATA_SOURCE_PATH"] = raw_csv
    os.environ["DATA_TARGET_PATH"] = masked_csv
    os.environ["POLICY_JSON"] = json.dumps({
        "action": "mask",
        "columns": ["phone", "id_card"]
    })
    
    try:
        # 3. Run Worker
        delivery_worker.main()
        
        # 4. Verify Output
        assert os.path.exists(masked_csv), "Masked file not created"
        
        with open(masked_csv, "r") as f:
            reader = csv.DictReader(f)
            rows = list(reader)
            
            # Row 1
            assert rows[0]["phone"] == "138****8000", f"Phone masking failed: {rows[0]['phone']}"
            assert rows[0]["id_card"] == "110***********1234", f"ID masking failed: {rows[0]['id_card']}"
            
            # Row 2
            assert rows[1]["phone"] == "139****5678", f"Phone masking failed: {rows[1]['phone']}"
            
            # Non-sensitive data remains
            assert rows[0]["name"] == "Alice"
            
        logging.info("Delivery worker masking verified successfully.")
            
    finally:
        # Cleanup
        if os.path.exists(raw_csv): os.remove(raw_csv)
        if os.path.exists(masked_csv): os.remove(masked_csv)

if __name__ == "__main__":
    pytest.main([__file__])
