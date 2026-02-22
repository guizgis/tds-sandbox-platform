import os
import re
import csv
import logging
import sys

# 配置日志
logging.basicConfig(level=logging.INFO)

# 敏感信息正则
REGEX_PHONE = re.compile(r'1[3-9]\d{9}')
REGEX_EMAIL = re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+')
REGEX_ID_CARD = re.compile(r'\d{17}[\dXx]')

def scan_file(file_path):
    logging.info(f"Scanning file: {file_path}")
    violation_count = 0
    
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            # 简单按行扫描 (实际可更精细，如按列)
            for line_no, line in enumerate(f, 1):
                if REGEX_PHONE.search(line):
                    logging.warning(f"Line {line_no}: Found PHONE NUMBER")
                    violation_count += 1
                if REGEX_EMAIL.search(line):
                    logging.warning(f"Line {line_no}: Found EMAIL ADDRESS")
                    violation_count += 1
                if REGEX_ID_CARD.search(line):
                    logging.warning(f"Line {line_no}: Found ID CARD")
                    violation_count += 1
                
                if violation_count >= 10: # 超过阈值直接熔断
                    logging.error("Too many violations! Scanning aborted.")
                    return False

    except Exception as e:
        logging.error(f"Scan error: {e}")
        return False

    if violation_count > 0:
        logging.error(f"Scan FAILED: Found {violation_count} sensitive records.")
        return False
    
    logging.info("Scan PASSED: No sensitive data found.")
    return True

def main():
    result_path = os.environ.get("RESULT_PATH", "/data/output/result.csv")
    
    if not os.path.exists(result_path):
        logging.error(f"Result file not found: {result_path}")
        sys.exit(1)

    if scan_file(result_path):
        sys.exit(0) # Success
    else:
        sys.exit(1) # Failure (Sensitive data found)

if __name__ == "__main__":
    main()
