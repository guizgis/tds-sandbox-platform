## ADDED Requirements

### Requirement: Immutable Audit Logging
系统 MUST 为关键操作提供审计入口并记录不可变审计事件（至少包含 policy decision、egress 访问、sandbox 生命周期状态变更）。

#### Scenario: Tamper-proof log verification
- **WHEN** 审计事件写入
- **THEN** 系统 MUST 记录事件摘要并保留可验证的完整性信息

### Requirement: Data Lineage Capture
The system SHALL record the lineage of every result, linking it to the dataset version, algorithm hash, and sandbox instance.

#### Scenario: Lineage lookup
- **WHEN** a result ID is queried
- **THEN** the system SHALL return a complete graph showing all inputs and processes used to generate that result

### Requirement: ExecutionProof Generation
The system SHALL generate a structured, signed ExecutionProof for every completed RUN task.

#### Scenario: Proof verification
- **WHEN** a third party verifies an ExecutionProof
- **THEN** the signatures of the Data Provider and Sandbox Platform MUST be valid
