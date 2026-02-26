## Why

当前前端已具备治理操作台，但关键流程仍存在 mock 数据和本地状态管理，无法证明“环境创建→数据接入→数据开发→结果导出→审计追溯”的真实闭环。需要将前端与控制面后端、审计链和运行态数据打通，形成可验收的端到端全生命周期操作。

## What Changes

- 将沙箱创建/终止从前端本地 store 切换为真实后端 API，返回并展示真实运行状态。
- 将数据接入从静态数据集选项切换为后端数据目录查询与接入校验流程。
- 将数据开发阶段接入真实任务/作业状态与阶段完成信号，替代纯手工标记。
- 将结果导出页从 mock 审批切换为真实导出申请、审批、执行与重试链路。
- 打通审计日志与全流程验收事件，支持按 run_id/sandbox_id 追溯完整证据链。
- 在治理总览新增生命周期闭环状态卡与阻塞项提示，支持快速定位卡点。
- **BREAKING**: 前端页面不再依赖本地 mock 生命周期状态；缺失后端接口时将直接显示阻塞态并禁止推进下一阶段。

## Capabilities

### New Capabilities
- `sandbox-lifecycle-runtime-integration`: 前端生命周期操作必须绑定真实控制面运行态与状态机。
- `sandbox-audit-evidence-linkage`: 生命周期各阶段动作必须产生日志并可在前端统一追溯。

### Modified Capabilities
- `sandbox-lifecycle`: 将“可视化阶段”升级为“可执行且可校验的真实阶段流转”。
- `frontend-sandbox-governance`: 新增全生命周期闭环看板与阻塞态治理交互。
- `result-governance`: 结果准出从静态展示改为真实审批执行与回执跟踪。
- `audit-provenance`: 增加 run_id/sandbox_id 维度的跨阶段审计查询约束。
- `control-plane-domain-split`: 明确前端依赖的编排/审计/导出域接口契约。

## Impact

- Frontend: `core`、`governance`、`audit` 模块路由、页面与 API 适配层。
- Backend: 增补生命周期编排、数据目录、结果审批、审计查询接口与 DTO。
- Data model: 增加生命周期运行记录、阶段事件、导出回执关联字段。
- Ops/Test: 更新端到端冒烟脚本与动态测试清单，覆盖真实闭环路径。
