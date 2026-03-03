## ADDED Requirements

### Requirement: Connector Identity and Contract Negotiation
系统 MUST 能够将本地沙箱租户身份 (`tenant_id`) 映射为 Dataspace 兼容的分布式身份，并代表租户发起使用控制合约（Usage Control Contract）协商。

#### Scenario: Successful data contract negotiation
- **WHEN** 租户尝试绑定某个外部数据集到沙箱
- **THEN** 系统 MUST 调用 Connector API 验证对方策略，成功后获取包含 Endpoint 和 Token 的拉取凭证

#### Scenario: Contract violation rejection
- **WHEN** 租户的沙箱环境（如网络隔离级别不足）不满足 Provider 策略要求
- **THEN** Connector 协商 MUST 失败，且系统 MUST 阻断数据绑定并记录审计

### Requirement: Credential Isolation
通过 Connector 获取的长期或短效访问凭证 MUST 仅由控制平面或特定的受限 Init-Container 持有，SHALL NOT 暴露给沙箱主业务容器。

#### Scenario: Credential usage in Sandbox
- **WHEN** 沙箱业务容器尝试读取外部数据拉取 Token
- **THEN** 容器内 MUST 找不到任何对应的环境变量或挂载文件