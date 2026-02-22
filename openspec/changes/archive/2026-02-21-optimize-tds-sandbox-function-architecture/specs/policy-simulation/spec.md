## ADDED Requirements

### Requirement: 策略必须先通过仿真再允许生效
系统 MUST 支持策略版本的仿真生命周期，策略在未通过仿真审批前 SHALL NOT 进入强制执行状态。

#### Scenario: 发布新策略进入仿真轨
- **WHEN** 安全管理员提交新策略版本
- **THEN** 系统将该版本标记为 `Simulation` 并阻止其用于生产拦截

#### Scenario: 仿真通过后切换生效
- **WHEN** 策略版本满足仿真门禁条件且审批通过
- **THEN** 系统将该版本切换为 `Enforced` 并记录生效时间与审批记录

### Requirement: 策略仿真门禁必须量化且可配置
系统 MUST 支持仿真门禁参数配置，且在未显式配置时使用默认值：样本覆盖率 SHALL >= 95%，高优任务误拦截率 SHALL <= 1%。

#### Scenario: 使用默认门禁阈值
- **WHEN** 租户未提供自定义门禁参数
- **THEN** 系统按默认阈值执行仿真判定

#### Scenario: 仿真未达门禁阈值
- **WHEN** 样本覆盖率或误拦截率任一指标不满足阈值
- **THEN** 系统将策略版本保持在 `SimulationFailed` 且禁止发布

### Requirement: 策略仿真必须输出可审计评估结果
系统 MUST 输出策略命中统计、误拦截风险评估和影响任务列表，并将评估结果写入审计系统。

#### Scenario: 生成仿真报告
- **WHEN** 仿真任务完成
- **THEN** 系统产出包含命中率、拒绝率、影响范围与门禁判定结果的结构化报告

#### Scenario: 仿真失败处理
- **WHEN** 仿真任务执行失败
- **THEN** 系统标记策略版本为 `SimulationFailed` 并禁止发布
