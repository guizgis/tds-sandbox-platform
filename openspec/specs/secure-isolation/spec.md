## Purpose
Define requirements for secure isolation.

## Requirements
### Requirement: Kernel-level Container Isolation
系统 MUST 根据沙箱类型选择强隔离运行时：DEV 使用 gVisor，RUN 使用 Kata Containers，并在 Pod 规范中显式设置 `runtimeClassName`。

#### Scenario: Runtime verification
- **WHEN** 一个沙箱 Pod 被调度创建
- **THEN** 平台 MUST 使用与沙箱类型匹配的 `runtimeClassName`

### Requirement: Zero-Trust Network Policy
系统 MUST 为每个沙箱命名空间自动创建默认拒绝的 NetworkPolicy，并仅允许 DNS 与 egress proxy 的出站流量。

#### Scenario: Blocked internet access
- **WHEN** 沙箱内进程尝试直接访问外部域名
- **THEN** NetworkPolicy MUST 阻断该流量

### Requirement: Managed Egress Proxy
所有沙箱出站流量 MUST 通过受管 egress proxy 路由，平台 MUST 注入代理配置并保证白名单策略生效。

#### Scenario: Allowed domain access
- **WHEN** 沙箱尝试访问白名单域名
- **THEN** egress proxy MUST 按 Host 规则放行并记录审计

### Requirement: Secure Volume Erasure
Temporary volumes and derived data zones SHALL be erased using secure protocols upon sandbox termination.

#### Scenario: Disk cleanup
- **WHEN** a sandbox is terminated
- **THEN** the underlying storage blocks MUST be overwritten before being released back to the pool
