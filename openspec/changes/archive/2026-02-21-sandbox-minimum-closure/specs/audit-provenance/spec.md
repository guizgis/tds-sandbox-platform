## MODIFIED Requirements

### Requirement: Immutable Audit Logging
系统 MUST 为关键操作提供审计入口并记录不可变审计事件（至少包含 policy decision、egress 访问、sandbox 生命周期状态变更）。

#### Scenario: Tamper-proof log verification
- **WHEN** 审计事件写入
- **THEN** 系统 MUST 记录事件摘要并保留可验证的完整性信息
