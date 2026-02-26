## Context

当前前端存在“双轨状态源”：一部分页面调用控制面 API，一部分关键页面（沙箱管理、结果准出、审计日志）仍使用本地 mock/store。该结构导致：
- 生命周期流程看似完整，但无法证明真实运行闭环。
- run_id/sandbox_id 的跨页面追踪不一致，证据链断裂。
- 运维排障时页面状态与后端事实状态可能不一致。

约束：
- 现有 Spring Boot 控制面已提供部分治理接口，需要在此基础上补齐编排、目录、导出与审计查询接口。
- 前端应保持现有信息架构（沙箱管理/治理控制台/审计）并逐步替换数据源。

## Goals / Non-Goals

**Goals:**
- 统一前端生命周期状态来源为后端运行态。
- 打通创建、接入、开发、导出、审计追溯的真实闭环。
- 形成 run_id/sandbox_id 维度的跨域证据链查询。
- 将 mock 页替换为真实 API，失败时展示阻塞态而非伪成功。

**Non-Goals:**
- 不重做 UI 信息架构与视觉系统。
- 不在本变更中引入新的工作流引擎，仅在现有控制面能力上补齐。
- 不覆盖联邦任务等非闭环主链路页面。

## Decisions

### Decision 1: Lifecycle Orchestrator API 作为前端唯一状态源
- 前端 `SandboxList/SandboxCreate/AcceptanceFlow` 全部改为查询与提交 orchestrator API。
- 本地 `sandboxStore` 仅保留临时 UI 态（如加载态），不保存业务真值。
- 备选：继续混用本地 store 与 API（否决，状态分叉风险高）。

### Decision 2: 以 run_id + sandbox_id 作为跨阶段关联键
- 在 onboarding、development、export、audit 事件中统一返回并持久化关联键。
- 审计查询 API 支持按 run_id/sandbox_id 聚合返回。
- 备选：仅用 request_id（否决，无法覆盖多阶段聚合视图）。

### Decision 3: ResultApproval 页面并入真实导出工作流
- 列表数据来自导出申请查询接口，审批动作直接调用 approve/reject/execute。
- 所有操作结果必须携带 `audit_event_id` 与可追溯回执。
- 备选：保留独立 mock 审批页（否决，不可验收）。

### Decision 4: Governance Overview 增加“闭环健康”聚合卡
- 聚合展示四阶段完成度、当前阻塞原因、最近失败阶段。
- 与迁移治理卡并列，统一治理入口。
- 备选：仅在 Acceptance 页显示（否决，缺少总览可观测性）。

## Risks / Trade-offs

- [后端接口补齐工作量增加] → 分阶段落地：先保证闭环主路径，再补充高级筛选。
- [前端一次性替换导致回归风险] → 引入 API 适配层与回归冒烟脚本，按页面灰度切换。
- [历史 mock 数据清理不彻底] → 增加 lint 规则与代码扫描，禁止新增 mock 常量驱动业务页面。
- [跨域关联键不一致] → DTO 层统一字段命名与 contract test 校验。

## Migration Plan

1. 后端新增/补齐 orchestrator、dataset catalog、export review list、audit correlation API。
2. 前端抽象统一 lifecycle API client，替换 `sandboxStore` 真值来源。
3. 改造 `SandboxCreate/SandboxList` 为真实创建、终止、状态刷新流程。
4. 改造 `ResultApproval/AuditLog` 为真实查询与动作页面，移除静态 mock 数据。
5. 改造 `GovernanceOverview` 聚合闭环状态并接入阻塞原因。
6. 执行本地 API 冒烟 + 前端动态验证 + 端到端场景脚本。
7. 回滚策略：保留旧路由开关一版，异常时回切到只读治理页并阻断变更动作。

## Open Questions

- 是否需要在闭环健康卡引入租户级过滤优先级（默认全局 vs 当前租户）？
- 导出审批列表是否需要分页/游标接口，还是先用时间窗查询即可？
- 审计关联查询的保留周期与归档策略是否需要在本变更同步定义？
