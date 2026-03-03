## 1. 控制平面与 Connector 集成

- [x] 1.1 定义 Connector API 客户端接口（Negotiate Contract, Get Access Token, Transfer Data）。
- [x] 1.2 实现 `tenant_id` 到 Connector DID (Decentralized Identifier) 的身份映射配置。
- [x] 1.3 在数据绑定 API 中接入合约协商流程，获取用于初始化的短效数据访问凭证。

## 2. Sandbox Operator 及生命周期演进

- [x] 2.1 扩展 Sandbox CRD，支持 `data_contracts` (包含拉取端点与短效 Token 引用) 和 `export_routes`。
- [x] 2.2 修改 Operator 的 `PROVISIONING` 阶段：为 Pod 注入 `data-fetcher` Init-Container。
- [x] 2.3 配置 `EmptyDir` (或临时 PVC) 挂载：在 Init-Container 为 `ReadWrite`，在业务 Container 为 `ReadOnly`。
- [x] 2.4 实现控制平面向前端报告 Init-Container 阶段拉取进度的机制。

## 3. DLP 与结果审查 (Result Scanner)

- [x] 3.1 打包构建基础的 DLP Scanner 镜像（支持正则、身份证/手机号探测）。
- [x] 3.2 在控制平面实现 `ScannerJob` 调度逻辑：在收到导出请求时，拉起 Job 并只读挂载沙箱的 `/mnt/export` 卷。
- [x] 3.3 实现扫描结果解析，自动更新导出请求状态 (`approved`, `rejected`, `needs_review`)。
- [x] 3.4 (可选) 在 Scanner 镜像中集成隐形文本/图像水印注入功能。

## 4. 结果准出与回传闭环

- [x] 4.1 当导出请求状态变为 `approved` 时，控制平接触发数据传输流水线。
- [x] 4.2 调用 Consumer Connector 接口，将扫描后、打上水印的数据包推送到消费方的注册终点。
- [x] 4.3 将数据拉取、DLP 拦截和连接器回传记录写入审计事件表。