## MODIFIED Requirements

### Requirement: Pre-flight Policy Validation
在资源创建前，系统 MUST 使用 OPA 对沙箱请求执行预检验证，并确保请求包含 tenant_id、dataset_tier 与 algorithm_hash 等关键字段。

#### Scenario: Validation success
- **WHEN** 请求满足所有策略条件
- **THEN** 系统进入 PROVISIONING 并记录策略判定结果

#### Scenario: Validation failure
- **WHEN** 请求缺少关键字段或违反策略
- **THEN** 系统 MUST 拒绝创建并返回明确的拒绝原因

### Requirement: Required Sandbox Spec Fields
系统 MUST 在沙箱请求中强制要求 `tenant_id`、`dataset_tier` 与 `algorithm_hash` 字段存在，缺失时 SHALL NOT 进入 PROVISIONING。

#### Scenario: Missing required fields
- **WHEN** 沙箱请求缺少 `tenant_id` 或 `dataset_tier` 或 `algorithm_hash`
- **THEN** 系统 MUST 拒绝创建并返回缺失字段列表

### Requirement: Secure Resource Provisioning
在 PROVISIONING 阶段，系统 MUST 创建隔离资源（RuntimeClass、NetworkPolicy）并挂载只读受控数据卷后才允许容器启动。

#### Scenario: Data preprocessing injection
- **WHEN** 沙箱开始 PROVISIONING
- **THEN** 系统 MUST 先挂载只读数据卷并完成必要的数据准备

### Requirement: Dataset Volume Binding
系统 MUST 将受控数据卷与 `dataset_id` 绑定，挂载名称或引用 MUST 可从 `dataset_id` 映射得到并可审计。

#### Scenario: Dataset mount binding
- **WHEN** 沙箱请求包含 `dataset_id`
- **THEN** 系统 MUST 挂载与该 `dataset_id` 绑定的只读数据卷
