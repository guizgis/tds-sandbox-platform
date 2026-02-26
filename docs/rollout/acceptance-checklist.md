# Acceptance Checklist

## Full-Flow Gate
- [ ] 环境创建 -> 数据接入 -> 数据开发 -> 结果导出四阶段全部为 succeeded
- [ ] `gate_status=ready` 且 `criteria_unmet` 为空
- [ ] 失败分支可区分 recoverable 与 terminal，并对下游阶段体现 block 行为
- [ ] 全流程审计链（onboarding-bind/development-complete/export-executed）完整可查询

## SLO Stability
- [ ] warm-hit startup P95 <= 30s
- [ ] tenant SLO breach alerts trigger within configured windows

## Isolation & Egress
- [ ] sandbox namespaces have default-deny NetworkPolicy applied
- [ ] sandbox pods run with correct RuntimeClass (DEV=gVisor, RUN=Kata)
- [ ] egress traffic only allowed via egress proxy with allowlist
- [ ] JupyterHub profile `DEV Standard`/`RUN Batch` can launch notebook pods in `tds-sandbox-dev`/`tds-sandbox-run`
- [ ] sandbox pod label includes `tds.io/sandbox-id` + `tds.io/expires-at`, and TTL janitor can recycle expired pod

## Metering Consistency
- [ ] required fields validation enforced on metering ingest
- [ ] duplicate event dedupe works by event_id
- [ ] billing view includes aggregation_version
- [ ] reconciliation 视图可追踪导出计量到 approval_ref 与 execution_receipt_id

## Audit Integrity
- [ ] audit-event stream has no missing sequence for sampled task_id
- [ ] backfill events are idempotent after reconnect
- [ ] policy decisions are recorded with tenant_id and sandbox_id
- [ ] 关键事件强制包含 tenant_id/sandbox_id/policy_version/input_hash

## Event Idempotency
- [ ] duplicate idempotency_key does not apply state twice
- [ ] out-of-order task events are reordered before commit
- [ ] dead-letter routing triggers after retry limit
