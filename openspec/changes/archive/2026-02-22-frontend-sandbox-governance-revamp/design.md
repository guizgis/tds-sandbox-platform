## Context

当前 `frontend/src/modules/governance/pages/GovernanceConsole.tsx` 以单页堆叠方式承载多域能力，信息密度高但结构弱，状态语义与操作反馈分散，导致用户难以完成“定位问题 -> 执行治理 -> 校验结果”的闭环。后端已提供策略仿真、SLO、计量、调度、Agent 韧性 API，但前端缺乏统一领域模型和任务导向交互。

## Goals / Non-Goals

**Goals:**
- 建立面向治理任务的页面结构：总览、生命周期视图、能力域视图、审计回溯。
- 统一状态模型与字段映射（健康、风险、治理动作、执行反馈）。
- 所有关键操作提供可见反馈与可追溯记录入口。
- 支持租户/沙箱/任务维度过滤并跨模块联动。
- 页面在桌面与移动端均可用，保证信息分层与操作可达性。

**Non-Goals:**
- 不在本变更重写后端治理 API。
- 不引入新的设计系统，仅在现有 React + antd 范式下重构。
- 不实现完整 BI 报表，仅提供治理所需的关键指标与 drill-down。

## Decisions

### 1) 采用“总览 + 能力域工作台”双层信息架构
- Decision: `/governance` 拆分为总览入口与能力域子页面（Policy/SLO/Metering/Scheduler/Agent/Lifecycle）。
- Rationale: 单页堆叠模式无法支撑复杂治理任务，分层后可降低认知负担并增强可定位性。
- Alternative: 保持单页 Tabs 并增补卡片。该方案改造小，但无法解决全局状态与跨域联动。

### 2) 前端建立统一治理状态字典
- Decision: 引入统一状态枚举与展示规则（风险等级、健康态、动作执行态、数据新鲜度）。
- Rationale: 避免同一概念在不同模块用不同词汇造成误判。
- Alternative: 模块各自维护状态映射。将继续放大一致性问题。

### 3) 操作采用“命令面板 + 结果回显 + 审计链接”模式
- Decision: 每个能力域页面对关键操作提供标准流程：输入参数、执行、结果提示、审计记录入口。
- Rationale: 强化可操作性与可追溯性，减少“操作后无反馈”的不确定性。
- Alternative: 仅保留 message toast。反馈不可复查，不利于治理与审计。

### 4) API 适配层集中化
- Decision: 在 `frontend/src/shared/api/controlPlaneApi.ts` 与 governance hooks 中统一数据转换和错误语义。
- Rationale: 让页面组件关注展示与交互，避免分散的数据处理逻辑。
- Alternative: 每个页面独立处理 API。会导致逻辑重复与行为漂移。

### 5) 响应式布局按任务优先级降级
- Decision: 桌面端提供多列总览，移动端按任务流纵向展开并保留核心操作入口。
- Rationale: 治理页面必须在告警/巡检场景下可快速操作。
- Alternative: 仅做视觉缩放。移动端可读性和可操作性不足。

## Risks / Trade-offs

- [Risk] 重构期间用户路径变化导致短期学习成本上升 -> Mitigation: 保留旧入口跳转与页面内引导。
- [Risk] 多模块重构引入回归 -> Mitigation: 补齐关键交互测试与 smoke checklist。
- [Risk] 后端字段不稳定影响展示一致性 -> Mitigation: 适配层兜底与数据缺省策略。
- [Risk] 页面拆分后跨域联动复杂度提升 -> Mitigation: 先落地统一筛选上下文（tenant/sandbox/task）再扩展。

## Migration Plan

1. 增加 governance 路由骨架与总览页面，不移除旧页面。
2. 分模块迁移现有操作（Policy/SLO/Metering/Scheduler/Agent）到子页面。
3. 接入统一状态字典和 API 适配层，完成展示语义统一。
4. 添加审计入口与结果回显组件，打通操作闭环。
5. 完成桌面/移动端验收后，将旧单页入口重定向到新总览。

## Open Questions

- 是否需要为不同角色（运营/安全/管理员）提供定制视图与操作权限分级？
- 生命周期视图是否需要时间轴组件展示状态演进历史？
- 是否需要引入前端缓存策略以降低治理台高频刷新压力？
