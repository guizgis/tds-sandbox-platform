#!/usr/bin/env bash
set -euo pipefail
REPORT_DIR="$1"
BASE_API="http://127.0.0.1:8093"
BASE_WEB="http://127.0.0.1:5173"

req(){
  local method="$1"; shift
  local path="$1"; shift
  local out="$1"; shift
  if [ "$method" = "GET" ]; then
    curl -sS "$BASE_API$path" > "$REPORT_DIR/$out"
  else
    local body="$1"
    curl -sS -X "$method" "$BASE_API$path" -H 'Content-Type: application/json' -d "$body" > "$REPORT_DIR/$out"
  fi
}

req GET "/health" "01-health.json"
req POST "/v1/admin/init-db" "02-init-db.json" '{}'

req POST "/v1/sandboxes" "10-create-sandbox.json" '{"tenant_id":"tenant-a","name":"auto-fullflow","type":"DEV","ttl":8,"image":"tds/python","resource":"standard"}'
SB=$(python3 -c "import json;print(json.load(open('$REPORT_DIR/10-create-sandbox.json'))['sandbox_id'])")

req GET "/v1/sandboxes?tenant_id=tenant-a" "11-list-sandboxes.json"
req GET "/v1/datasets?tenant_id=tenant-a" "12-list-datasets.json"

req POST "/v1/acceptance/runs" "20-create-run.json" "{\"tenant_id\":\"tenant-a\",\"sandbox_id\":\"$SB\",\"environment_assertions\":{\"runtime\":true,\"network\":true,\"egress\":true}}"
RUN=$(python3 -c "import json;print(json.load(open('$REPORT_DIR/20-create-run.json'))['run_id'])")

req POST "/v1/onboarding/precheck" "21-onboarding-precheck.json" "{\"tenant_id\":\"tenant-a\",\"sandbox_id\":\"$SB\",\"run_id\":\"$RUN\",\"dataset_id\":\"dataset-1\",\"policy_version\":\"v1\",\"input_hash\":\"auto-h\"}"
req POST "/v1/onboarding/bind" "22-onboarding-bind.json" "{\"tenant_id\":\"tenant-a\",\"sandbox_id\":\"$SB\",\"run_id\":\"$RUN\",\"dataset_id\":\"dataset-1\",\"policy_version\":\"v1\",\"input_hash\":\"auto-h\"}"
req POST "/v1/development/complete" "23-development-complete.json" "{\"tenant_id\":\"tenant-a\",\"sandbox_id\":\"$SB\",\"run_id\":\"$RUN\",\"policy_version\":\"v1\",\"input_hash\":\"auto-h\"}"

req POST "/v1/exports/requests" "24-export-create.json" "{\"tenant_id\":\"tenant-a\",\"sandbox_id\":\"$SB\",\"run_id\":\"$RUN\",\"idempotency_key\":\"$RUN-export\",\"policy_version\":\"v1\",\"input_hash\":\"auto-h\"}"
EXP=$(python3 -c "import json;print(json.load(open('$REPORT_DIR/24-export-create.json'))['request']['request_id'])")
req POST "/v1/exports/requests/$EXP/approve" "25-export-approve.json" "{\"tenant_id\":\"tenant-a\",\"sandbox_id\":\"$SB\",\"approval_ref\":\"APR-AUTO\",\"policy_version\":\"v1\",\"input_hash\":\"auto-h\"}"
req POST "/v1/exports/execute" "26-export-execute.json" "{\"request_id\":\"$EXP\",\"policy_version\":\"v1\",\"input_hash\":\"auto-h\"}"
req GET "/v1/exports/requests?tenant_id=tenant-a" "27-export-list.json"

req GET "/v1/acceptance/runs/$RUN" "28-run-final.json"
req GET "/v1/acceptance/summary?tenant_id=tenant-a&sandbox_id=$SB" "29-acceptance-summary.json"

req GET "/v1/audit/events?run_id=$RUN" "30-audit-by-run.json"
req GET "/v1/audit/events?sandbox_id=$SB" "31-audit-by-sandbox.json"
req GET "/v1/audit/chain?run_id=$RUN" "32-audit-chain.json"

req POST "/v1/policies/simulations" "40-policy-create.json" '{"simulation_id":"auto-policy-1","policy_version":"v1","coverage":0.99,"false_block_rate":0.0}'
req POST "/v1/policies/simulations/auto-policy-1/approve" "41-policy-approve.json" '{}'
req GET "/v1/policies/simulations" "42-policy-list.json"

req POST "/v1/slo/configs" "50-slo-save.json" '{"tenant_id":"tenant-a","startup_latency_p95_ms":2000,"job_success_rate":0.99,"audit_integrity_rate":1.0}'
req POST "/v1/slo/evaluate" "51-slo-evaluate.json" '{"tenant_id":"tenant-a","snapshot":{"startup_latency_p95_ms":2500}}'
req GET "/v1/slo/configs" "52-slo-list.json"

req POST "/v1/metering/events" "60-metering-write.json" '{"event_id":"auto-meter-1","schema_version":"v1","tenant_id":"tenant-a","task_id":"task-a","event_type":"cpu_seconds","occurred_at":"2026-02-22T03:00:00Z","trace_id":"tr-a","value":10,"unit":"seconds","metadata":"{}"}'
req GET "/v1/metering/quota?tenant_id=tenant-a" "61-metering-quota.json"
req GET "/v1/metering/billing?tenant_id=tenant-a&period=2026-02" "62-metering-billing.json"

req POST "/v1/scheduler/allocate" "70-scheduler-allocate.json" '{"task_id":"task-a","tenant_id":"tenant-a"}'
req POST "/v1/scheduler/preempt" "71-scheduler-preempt.json" '{"winner_tenant":"tenant-a","loser_tenant":"tenant-b"}'
req GET "/v1/scheduler/state?tenant_id=tenant-a" "72-scheduler-state.json"

req POST "/v1/agents/org-agent-01/snapshot" "80-agent-snapshot.json" '{"version":"v1","policy":{"allow":true},"ttl_seconds":300}'
req POST "/v1/agents/org-agent-01/heartbeat" "81-agent-heartbeat.json" '{"ok":false}'
req POST "/v1/agents/org-agent-01/backfill" "82-agent-backfill.json" '{"events":[{"event_id":"bf-1","type":"audit"}]}'
req GET "/v1/agents/org-agent-01/state" "83-agent-state.json"

req GET "/v1/migration/gate-report" "90-migration-gate-report.json"
req GET "/v1/migration/runtime-ownership" "91-migration-runtime-ownership.json"

for p in / /sandboxes /sandboxes/new /governance/overview /governance/acceptance /governance/policy /governance/slo /governance/metering /governance/scheduler /governance/agent /governance/migration /audit /audit/results; do
  code=$(curl -sS -o /dev/null -w "%{http_code}" "$BASE_WEB$p")
  echo "$p $code" >> "$REPORT_DIR/99-frontend-routes.txt"
done

python3 - <<PY
import json, pathlib
r=pathlib.Path("$REPORT_DIR")
health=json.load(open(r/'01-health.json')).get('status')
run=json.load(open(r/'28-run-final.json'))
exp=json.load(open(r/'26-export-execute.json')).get('request',{})
audit=json.load(open(r/'30-audit-by-run.json'))
summary={
  'health':health,
  'run_id':run.get('run_id'),
  'run_gate_status':run.get('gate_status'),
  'run_status':run.get('status'),
  'export_status':exp.get('status'),
  'execution_receipt_id':exp.get('execution_receipt_id'),
  'audit_event_count_for_run':len(audit),
}
open(r/'00-summary.json','w').write(json.dumps(summary,indent=2,ensure_ascii=False))
print(json.dumps(summary,ensure_ascii=False))
PY
