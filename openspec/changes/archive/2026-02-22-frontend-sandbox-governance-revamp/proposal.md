## Why

当前治理页面信息架构混乱、操作路径分散、状态语义不清晰，导致用户无法稳定完成沙箱能力管理与故障定位。随着底层沙箱能力扩展（策略、调度、SLO、计量、Agent 韧性），需要一个可读、可操作、可追踪的统一前端治理体验。

## What Changes

- 重构治理前端信息架构，按“沙箱生命周期 + 治理域能力”组织页面与操作流。
- 建立统一的状态模型与字段语义（健康、风险、配额、策略状态、调度状态），减少重复信息与歧义。
- 建立“查看 -> 操作 -> 反馈 -> 审计”的完整交互闭环，确保关键操作可追踪。
- 增加能力总览与细分管理视图，支持按租户、沙箱、任务维度过滤与联动。
- 补齐前端对底层能力的展示映射：策略仿真、SLO 治理、计量账单、分级调度、Agent 韧性。
- **BREAKING**: `/governance` 下现有页面布局、交互入口和部分组件结构将调整。

## Capabilities

### New Capabilities
- `frontend-sandbox-governance`: 定义治理前端统一信息架构、能力映射与交互闭环要求。

### Modified Capabilities
- `sandbox-lifecycle`: 增加前端对生命周期关键状态与异常分支的可视化与可操作要求。
- `policy-simulation`: 增加仿真结果展示、审批动作反馈与风险说明的前端要求。
- `tenant-slo-governance`: 增加窗口化指标可视化、告警与治理动作联动的前端要求。
- `quota-billing-metering`: 增加按租户/账期聚合展示、口径版本标识与追溯入口的前端要求。
- `tiered-scheduling`: 增加调度池命中、抢占公平性与容量建议的前端可视化要求。
- `agent-policy-cache-resilience`: 增加降级状态、快照有效性与补报状态的前端观测要求。

## Impact

- Frontend: `frontend/src/modules/governance/*`, `frontend/src/shared/api/controlPlaneApi.ts`, `frontend/src/shared/components/*`
- API 契约映射: `services/control_plane_api.py`（前端字段和交互反馈对齐）
- 规格体系: `openspec/specs/*` 对应能力的展示与交互要求补充
