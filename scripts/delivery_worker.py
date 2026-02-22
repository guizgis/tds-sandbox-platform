import os
import json
import pandas as pd
import logging

# 配置日志
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

def mask_phone(val):
    """手机号脱敏: 13812345678 -> 138****5678"""
    val_str = str(val)
    if len(val_str) == 11:
        return val_str[:3] + "****" + val_str[7:]
    return val_str

def mask_id_card(val):
    """身份证脱敏: 110101199001011234 -> 110***********1234"""
    val_str = str(val)
    if len(val_str) == 18:
        return val_str[:3] + "*" * 11 + val_str[14:]
    return val_str

def apply_policy(df, policy):
    """应用脱敏策略"""
    action = policy.get("action")
    columns = policy.get("columns", [])

    if action == "mask":
        for col in columns:
            if col in df.columns:
                logging.info(f"Masking column: {col}")
                # 根据列名猜测类型，或者策略中应明确指定类型
                if "phone" in col.lower():
                    df[col] = df[col].apply(mask_phone)
                elif "id" in col.lower():
                    df[col] = df[col].apply(mask_id_card)
                else:
                    # 默认全掩码
                    df[col] = "******"
    
    # 支持采样
    sample_ratio = policy.get("sample_ratio")
    if sample_ratio and 0 < sample_ratio < 1:
        logging.info(f"Sampling data with ratio: {sample_ratio}")
        df = df.sample(frac=sample_ratio)

    return df

def main():
    source_path = os.environ.get("DATA_SOURCE_PATH")
    target_path = os.environ.get("DATA_TARGET_PATH")
    policy_str = os.environ.get("POLICY_JSON", "{}")

    if not source_path or not target_path:
        logging.error("Missing DATA_SOURCE_PATH or DATA_TARGET_PATH env vars")
        exit(1)

    try:
        policy = json.loads(policy_str)
        logging.info(f"Processing {source_path} -> {target_path} with policy: {policy}")

        # 读取数据 (假设 CSV)
        # TODO: 支持 Parquet/JSON 等更多格式
        df = pd.read_csv(source_path)

        # 执行策略
        df_processed = apply_policy(df, policy)

        # 写入目标 (不带索引)
        os.makedirs(os.path.dirname(target_path), exist_ok=True)
        df_processed.to_csv(target_path, index=False)
        logging.info("Data delivery processing complete.")

    except Exception as e:
        logging.error(f"Processing failed: {e}")
        exit(1)

if __name__ == "__main__":
    main()
