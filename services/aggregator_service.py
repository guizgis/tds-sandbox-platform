from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import logging

app = Flask(__name__)
CORS(app) # Enable CORS for all routes
logging.basicConfig(level=logging.INFO)

UPLOAD_FOLDER = os.path.join(os.getcwd(), 'data', 'aggregated')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# 模拟任务元数据: {task_id: {expected_count: 2, current_count: 0}}
TASK_STATE = {}

@app.route('/v1/tasks/<task_id>/init', methods=['POST'])
def init_task(task_id):
    """Initialize aggregation state for a task."""
    data = request.json
    expected = data.get('expected_participants', 1)
    TASK_STATE[task_id] = {'expected': expected, 'received': set()}
    return jsonify({"status": "initialized"}), 200

@app.route('/v1/tasks/<task_id>/results', methods=['POST'])
def upload_result(task_id):
    """Receive result from a participant."""
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
        
    file = request.files['file']
    agent_id = request.form.get('agent_id')
    
    if not agent_id:
        return jsonify({"error": "Missing agent_id"}), 400

    if task_id not in TASK_STATE:
        return jsonify({"error": "Task not initialized"}), 404

    # Save file
    task_dir = os.path.join(UPLOAD_FOLDER, task_id)
    os.makedirs(task_dir, exist_ok=True)
    file_path = os.path.join(task_dir, f"{agent_id}_result.csv")
    file.save(file_path)
    
    # Update state
    state = TASK_STATE[task_id]
    state['received'].add(agent_id)
    
    logging.info(f"Received result for {task_id} from {agent_id}. Progress: {len(state['received'])}/{state['expected']}")

    if len(state['received']) >= state['expected']:
        logging.info(f"Task {task_id} aggregation COMPLETE. Triggering final processing...")
        # TODO: Trigger final merge/compute job
        return jsonify({"status": "received", "aggregation": "complete"}), 200

    return jsonify({"status": "received", "aggregation": "pending"}), 200

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8081)
