## Why

当前沙箱 MVP 解决了“执行隔离”问题，但数据挂载仍依赖静态配置，结果导出缺乏自动化审查，且无法与广义的“可信数据空间（Dataspace）”生态互联。为了实现跨机构的数据安全流通，平台需要与“可信空间连接器 (Connector)”打通，将零散的隔离能力组装成一条“握手协商 -> 短效授权拉取 -> 强制只读计算 -> DLP扫描阻断 -> 连接器回传”的自动化数据流水线。

## What Changes

- **连接器握手与身份映射**：控制平面新增能力，将沙箱的 `tenant_id` 与 Connector 的数字身份绑定，支持代发合约协商（Usage Control Contract）。
- **数据拉取边车 (Data Fetcher Init-Container)**：在沙箱 Pod 启动的 PROVISIONING 阶段，动态注入 Init-Container，通过 Connector API 拉取数据并固化到只读本地卷，拒绝流式直连。
- **DLP 与水印扫描任务 (DLP Result Scanner)**：在用户发起导出申请时，触发异步扫描 Job，执行敏感数据发现（防泄漏）和追踪水印注入，扫描通过后才允许生成导出凭证。
- **连接器驱动的结果路由**：导出审批通过后，控制平面不直接提供下载，而是将结果交由 Consumer Connector 进行路由回传。

## Capabilities

### New Capabilities
- `connector-integration`: 管理与外部可信空间连接器的对接，包含身份映射、合约解析和 Token 换取。
- `dlp-result-scanner`: 自动化导出审查组件，提供基于规则和正则的敏感数据防泄漏检查及隐形水印注入。

### Modified Capabilities
- `sandbox-lifecycle`: 扩展生命周期，在 PROVISIONING 阶段增加 Init-Container 数据预热阻塞点；在 EXPORTING 阶段增加 DLP 阻塞点。

## Impact

- 控制平面需新增与 Connector 交互的网关模块。
- Sandbox CRD 需新增 `data_contracts` 和 `export_routes` 声明。
- Java Operator 需要重构 Pod 生成逻辑，支持 Init-Container 动态注入。
- 引入新的独立服务或 Job 模板运行 DLP 扫描器。