import os
import re
import sys
import json
import logging

logging.basicConfig(level=logging.INFO)

SENSITIVE_PATTERNS = {
    "id_card": re.compile(r"\b\d{17}[\dXx]\b"),
    "phone_number": re.compile(r"\b1[3-9]\d{9}\b"),
    "email": re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b")
}

def scan_file(filepath):
    results = []
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            lines = f.readlines()
            for line_no, line in enumerate(lines):
                for p_name, pattern in SENSITIVE_PATTERNS.items():
                    matches = pattern.findall(line)
                    if matches:
                        results.append({
                            "type": p_name,
                            "line": line_no + 1,
                            "matches": len(matches)
                        })
    except Exception as e:
        logging.warning(f"Skipping file {filepath}: {e}")
    return results

def inject_watermark(filepath, tenant_id, sandbox_id):
    try:
        with open(filepath, 'a', encoding='utf-8') as f:
            f.write(f"
<!-- TDS_WATERMARK: {tenant_id} | {sandbox_id} -->
")
    except Exception as e:
        logging.warning(f"Failed to inject watermark to {filepath}: {e}")

def main():
    export_dir = os.environ.get("EXPORT_DIR", "/mnt/export")
    tenant_id = os.environ.get("TENANT_ID", "unknown")
    sandbox_id = os.environ.get("SANDBOX_ID", "unknown")

    report = {
        "status": "PASS",
        "findings": []
    }

    if not os.path.exists(export_dir):
        logging.info(f"Export dir {export_dir} does not exist.")
        print(json.dumps(report))
        return

    for root, dirs, files in os.walk(export_dir):
        for file in files:
            filepath = os.path.join(root, file)
            findings = scan_file(filepath)
            if findings:
                report["findings"].append({
                    "file": filepath,
                    "issues": findings
                })
            else:
                inject_watermark(filepath, tenant_id, sandbox_id)

    if report["findings"]:
        report["status"] = "REVIEW"

    # In a real cluster, this would write to a result file or send an API request
    with open("/tmp/dlp_result.json", "w") as f:
        json.dump(report, f)
    
    print(json.dumps(report))

if __name__ == "__main__":
    main()
