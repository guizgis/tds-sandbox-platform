## 1. 基础设施与环境搭建

- [x] 1.1 在 K8s 集群部署并配置 Kata Containers 与 gVisor 运行时
- [x] 1.2 配置 NetworkPolicy CNI 插件（如 Calico/Cilium）
- [x] 1.3 部署并初始化 OPA (Open Policy Agent) 实例

## 2. 核心控制平面（Sandbox Controller）

- [x] 2.1 定义 Sandbox CRD 及相关领域模型
- [x] 2.2 实现 Sandbox Operator 基础状态转换逻辑 (PRE-FLIGHT -> TERMINATED)
- [x] 2.3 开发 DEV/RUN 模式下的 Pod 模板调度逻辑
- [x] 2.4 实现基于 TTL 的自动清理任务

## 3. 策略与安全（Policy & Security）

- [x] 3.1 编写交付策略（脱敏/采样）的前置预处理脚本
- [x] 3.2 实现 OPA PEP（策略执行点）拦截器，集成至 Sandbox 启动流程
- [x] 3.3 开发 Secret Manager 客户端，实现 Init-Container 凭证注入
- [x] 3.4 配置受控出口网关（Egress Proxy）及域名白名单

## 4. 审计与结果管理

- [x] 4.1 集成 Fluentd/Loki 采集沙箱日志，并实现日志实时脱敏边车
- [x] 4.2 实现结果提交（Submit）与自动合规扫描流水线
- [x] 4.3 开发不可见水印注入组件
- [x] 4.4 实现 ExecutionProof 签名与血缘溯源元数据存储

## 5. 分布式联邦组件

- [x] 5.1 开发 Local Execution Agent (Agent-driven 模式)
- [x] 5.2 定义 FederatedTask 模型及分发调度协议
- [x] 5.3 实现分布式执行证明（ExecutionProof）的签名验证逻辑
- [x] 5.4 开发简单的结果汇聚（Aggregator）服务框架

## 6. 验证与集成测试

- [x] 6.1 编写端到端测试用例：验证时间到期自动销毁
- [x] 6.2 编写端到端测试用例：验证非法网络访问阻断
- [x] 6.3 编写端到端测试用例：验证数据脱敏交付的正确性
