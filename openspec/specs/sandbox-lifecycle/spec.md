## Purpose
Define requirements for sandbox lifecycle.

## Requirements
### Requirement: Sandbox Lifecycle State Machine
The system SHALL manage the complete lifecycle of a sandbox using a strictly defined state machine: PRE-FLIGHT → PROVISIONING → RUNNING → SUBMITTED → EXPORTING → TERMINATED.

#### Scenario: Normal lifecycle flow
- **WHEN** a user requests a new sandbox and all policies are validated
- **THEN** the sandbox transitions through PROVISIONING to RUNNING status

#### Scenario: Abnormal termination
- **WHEN** a sandbox fails during execution or violates a policy
- **THEN** the system SHALL immediately transition to TERMINATED and trigger secure cleanup

#### Scenario: Frontend lifecycle visualization
- **WHEN** 用户在治理台查看指定 sandbox
- **THEN** 页面 MUST 展示当前生命周期状态、最近状态变更时间与异常分支原因

### Requirement: Pre-flight Policy Validation
在资源创建前，系统 MUST 使用 OPA 对沙箱请求执行预检验证，并确保请求包含 tenant_id、dataset_tier 与 algorithm_hash 等关键字段。

#### Scenario: Validation success
- **WHEN** 请求满足所有策略条件
- **THEN** 系统进入 PROVISIONING 并记录策略判定结果

#### Scenario: Validation failure
- **WHEN** 请求缺少关键字段或违反策略
- **THEN** 系统 MUST 拒绝创建并返回明确的拒绝原因

#### Scenario: Frontend pre-flight feedback
- **WHEN** 沙箱创建在 PRE-FLIGHT 阶段被拒绝
- **THEN** 页面 MUST 展示可读的拒绝原因并提供修复建议入口
