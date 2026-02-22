import os
import csv
import logging

logging.basicConfig(level=logging.INFO)

# Zero-Width Character Mapping
ZW_SPACE = '\u200b' # 0
ZW_NON_JOINER = '\u200c' # 1
ZW_JOINER = '\u200d' # Terminator

def encode_watermark(text):
    """Encodes text into zero-width characters based on binary representation."""
    binary = ''.join(format(ord(c), '08b') for c in text)
    encoded = ""
    for bit in binary:
        if bit == '0':
            encoded += ZW_SPACE
        else:
            encoded += ZW_NON_JOINER
    return encoded + ZW_JOINER

def decode_watermark(encoded_text):
    """Decodes zero-width characters back to text."""
    binary = ""
    for char in encoded_text:
        if char == ZW_SPACE:
            binary += '0'
        elif char == ZW_NON_JOINER:
            binary += '1'
        elif char == ZW_JOINER:
            break
            
    chars = [binary[i:i+8] for i in range(0, len(binary), 8)]
    decoded = "".join([chr(int(c, 2)) for c in chars])
    return decoded

def inject_watermark(file_path, watermark_text):
    logging.info(f"Injecting watermark '{watermark_text}' into {file_path}")
    
    encoded_wm = encode_watermark(watermark_text)
    output_path = file_path.replace(".csv", "_watermarked.csv")
    
    try:
        with open(file_path, 'r', encoding='utf-8') as f_in, 
             open(output_path, 'w', encoding='utf-8', newline='') as f_out:
            
            # Simple line-by-line injection (append to end of line)
            for line in f_in:
                # Remove newline, add watermark, add newline back
                watermarked_line = line.rstrip('
') + encoded_wm + '
'
                f_out.write(watermarked_line)
                
        logging.info(f"Watermark injected successfully: {output_path}")
        return True
        
    except Exception as e:
        logging.error(f"Watermark injection failed: {e}")
        return False

def main():
    result_path = os.environ.get("RESULT_PATH", "/data/output/result.csv")
    sandbox_id = os.environ.get("SANDBOX_ID", "UNKNOWN-SANDBOX")
    
    if not os.path.exists(result_path):
        logging.error(f"Result file not found: {result_path}")
        exit(1)

    if inject_watermark(result_path, sandbox_id):
        exit(0)
    else:
        exit(1)

if __name__ == "__main__":
    main()
