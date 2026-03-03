## ADDED Requirements

### Requirement: Mandatory DLP Scanning on Export
系统 MUST 在每一次沙箱结果准出申请时，强制触发独立的 DLP (Data Loss Prevention) 扫描任务，主容器无权绕过该流程。

#### Scenario: Clean export data
- **WHEN** 导出的文件经扫描未发现高危特征（如明文手机号、身份证号）
- **THEN** DLP 扫描器 MUST 标记该请求为 `PASS`，并允许流程进入下一步

#### Scenario: Sensitive data detected
- **WHEN** 导出的文件包含命中 DLP 规则的敏感信息
- **THEN** 扫描器 MUST 阻断请求或标记为 `REVIEW`，并生成包含敏感数据位置摘要的审查报告

### Requirement: Invisible Watermarking
系统 SHOULD 在 DLP 扫描通过后，对符合条件的文件（如 CSV, 图像, 模型权重）注入不可见数字水印，包含追踪标识。

#### Scenario: Watermark injection
- **WHEN** 文件格式支持水印且导出状态变更为 `APPROVED`
- **THEN** 系统 MUST 修改文件并在其中嵌入包含 `tenant_id`、`sandbox_id` 和时间戳的水印，且不破坏文件可用性