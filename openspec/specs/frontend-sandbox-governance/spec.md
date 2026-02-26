## Purpose
Define requirements for frontend sandbox governance.

## Requirements
### Requirement: Governance Information Architecture
系统 MUST 提供统一治理信息架构，至少包含总览页与能力域页面（策略仿真、SLO、计量、调度、Agent 韧性、生命周期）。

#### Scenario: Enter governance workspace
- **WHEN** 用户进入 `/governance`
- **THEN** 系统 MUST 展示总览入口并可导航至各能力域页面

### Requirement: Unified Governance Context Filters
系统 MUST 在治理页面提供统一筛选上下文（tenant_id、sandbox_id、task_id），并在各能力域页面保持上下文一致。

#### Scenario: Cross-module context persistence
- **WHEN** 用户在总览中选择 tenant_id 与 sandbox_id
- **THEN** 后续进入任一能力域页面 MUST 继承相同筛选上下文

### Requirement: Action Feedback And Audit Trace
系统 MUST 为关键治理操作提供执行反馈、状态回显与审计入口。

#### Scenario: Governance action executed
- **WHEN** 用户执行审批、限流、回补或调度操作
- **THEN** 页面 MUST 返回结果状态并提供对应审计记录入口

### Requirement: Responsive Governance UX
系统 MUST 同时支持桌面与移动端治理操作，移动端 SHALL 保留核心状态与关键操作入口。

#### Scenario: Mobile governance operation
- **WHEN** 用户在移动端访问治理台
- **THEN** 页面 MUST 可查看关键状态并执行核心治理动作
