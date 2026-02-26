## Purpose
Define requirements for policy simulation.

## Requirements
### Requirement: 策略必须先通过仿真再允许生效
系统 MUST 支持策略版本的仿真生命周期，策略在未通过仿真审批前 SHALL NOT 进入强制执行状态。

#### Scenario: 发布新策略进入仿真轨
- **WHEN** 安全管理员提交新策略版本
- **THEN** 系统将该版本标记为 `Simulation` 并阻止其用于生产拦截

#### Scenario: 仿真通过后切换生效
- **WHEN** 策略版本满足仿真门禁条件且审批通过
- **THEN** 系统将该版本切换为 `Enforced` 并记录生效时间与审批记录

#### Scenario: Frontend approval workflow
- **WHEN** 用户在治理台执行仿真审批
- **THEN** 页面 MUST 显示审批结果、当前状态变化与失败原因（若失败）

### Requirement: 策略仿真必须输出可审计评估结果
系统 MUST 输出策略命中统计、误拦截风险评估和影响任务列表，并将评估结果写入审计系统。

#### Scenario: 生成仿真报告
- **WHEN** 仿真任务完成
- **THEN** 系统产出包含命中率、拒绝率、影响范围与门禁判定结果的结构化报告

#### Scenario: 仿真失败处理
- **WHEN** 仿真任务执行失败
- **THEN** 系统标记策略版本为 `SimulationFailed` 并禁止发布

#### Scenario: Frontend simulation report clarity
- **WHEN** 用户查看仿真报告
- **THEN** 页面 MUST 同时展示关键指标、门禁阈值与审计追踪入口
