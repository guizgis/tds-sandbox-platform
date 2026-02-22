## Why

当前沙箱平台已具备多项基础能力，但“环境创建 -> 数据接入 -> 数据开发 -> 结果导出”仍未形成可重复、可审计、可验收的端到端闭环。需要以验收门禁为核心补齐关键缺口，确保全流程在功能、审计与运维层面稳定走通。

## What Changes

- 建立全流程验收能力，覆盖环境创建、数据接入、数据开发、结果导出四大阶段。
- 补齐结果导出闭环（申请、审批、执行、回执、幂等、失败重试）。
- 将数据接入从“PVC 约定”升级为可执行流程（绑定校验、失败反馈、审计记录）。
- 强化策略与审计追踪，确保 `policy_version`、`input_hash`、`tenant_id`、`sandbox_id` 全链路可查询。
- 建立前端治理台验收门禁，确保关键流程具备“查看 -> 操作 -> 反馈 -> 审计”闭环。
- **BREAKING**: 结果导出与数据接入相关 API/流程将增加强校验与审计字段要求。

## Capabilities

### New Capabilities
- `sandbox-fullflow-acceptance`: 定义沙箱全流程端到端验收标准、门禁规则与自动化回归要求。

### Modified Capabilities
- `sandbox-lifecycle`: 增加全流程验收态与失败分支可验证要求。
- `secure-isolation`: 增加环境创建阶段隔离验收断言（runtime/network/egress）要求。
- `policy-enforcement`: 增加策略版本追踪与导出/接入环节策略校验要求。
- `quota-billing-metering`: 增加全流程计量、导出计量与对账可追溯要求。
- `audit-provenance`: 增加从接入到导出的关键审计事件完整性要求。
- `result-governance`: 增加结果导出审批、执行回执、失败重试与幂等要求。
- `frontend-sandbox-governance`: 增加全流程验收视图与跨阶段联动验收要求。

## Impact

- Backend/API: `services/control_plane_api.py`, `services/control_plane_db.py`, `services/control_plane/*`
- Operator/K8s: `java-operator/src/main/java/io/tds/sandbox/*`, `k8s/*`
- Frontend: `frontend/src/modules/governance/*`, `frontend/src/shared/api/*`
- Specs/Tests/Docs: `openspec/specs/*`, `tests/e2e/*`, `docs/rollout/*`
