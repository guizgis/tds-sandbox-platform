## Purpose
Define requirements for policy enforcement.

## Requirements
### Requirement: Policy Decision Point (PDP)
系统 MUST 通过集中式 PDP 评估沙箱请求，并使用一致的输入结构（至少包含 tenant_id、sandbox_id、dataset_tier、algorithm_hash、sandbox_type）。

#### Scenario: Successful policy evaluation
- **WHEN** 提交包含完整策略上下文的请求
- **THEN** PDP MUST 返回 ALLOW/DENY 决策并附带义务信息

### Requirement: Policy Bundle Loading And Fail-Closed
系统 MUST 在 OPA 启动时加载策略 bundle/ConfigMap；当 OPA 不可用或策略未加载时，平台 MUST 以失败关闭方式拒绝沙箱创建。

#### Scenario: Policy bundle loaded
- **WHEN** OPA 服务启动
- **THEN** 策略 MUST 被加载并可用于 PDP 判定

#### Scenario: OPA unavailable
- **WHEN** PDP 无法访问 OPA 或策略未就绪
- **THEN** 系统 MUST 拒绝沙箱创建并返回明确错误

### Requirement: Real-time Usage Enforcement
The system SHALL continuously monitor sandbox behavior and enforce usage policies such as algorithm authorization and egress control.

#### Scenario: Unauthorized algorithm detection
- **WHEN** an unapproved script hash is detected during RUN mode
- **THEN** the PEP SHALL immediately trigger a sandbox shutdown

### Requirement: Multi-dimensional Constraint Checking
The system SHALL validate constraints across time, subject, location, and purpose dimensions.

#### Scenario: Geographical boundary violation
- **WHEN** a sandbox access request originates from a non-whitelisted IP/Region
- **THEN** the system SHALL deny access immediately

### Requirement: Policy Versioning and Traceability
系统 MUST 记录每个沙箱使用的策略版本与策略判定输入摘要，以支持审计与回放。

#### Scenario: Audit policy lookup
- **WHEN** 审计人员查询已完成沙箱
- **THEN** 系统 MUST 返回对应策略版本与输入摘要
