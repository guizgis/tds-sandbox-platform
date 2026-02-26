## Purpose
Define requirements for sandbox egress control.

## Requirements
### Requirement: Default-Deny Egress With Proxy Allowlist
系统 MUST 在每个沙箱命名空间强制默认拒绝的出站策略，且仅允许访问 DNS 与 egress proxy 服务。

#### Scenario: Block direct internet access
- **WHEN** 沙箱 Pod 直接访问外部地址而未经过代理
- **THEN** 网络策略 MUST 阻断该出站连接

#### Scenario: Allow proxy egress
- **WHEN** 沙箱 Pod 通过 egress proxy 发起出站请求
- **THEN** 网络策略 MUST 允许连接至代理服务端口

### Requirement: Proxy Enforcement Configuration
系统 MUST 为沙箱容器注入代理环境变量并禁止直连出站，以确保所有 HTTP/HTTPS 请求经由代理。

#### Scenario: Proxy variables present
- **WHEN** 沙箱容器启动
- **THEN** `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY` MUST 由平台配置并可审计

### Requirement: Egress Access Audit
系统 MUST 记录所有 egress 访问的决策与目标域名，以支持审计追溯。

#### Scenario: Egress audit record
- **WHEN** 沙箱通过代理访问外部域名
- **THEN** 系统 MUST 记录租户、sandbox_id、目标域名与时间戳
