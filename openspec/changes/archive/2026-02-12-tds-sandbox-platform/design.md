## Context

当前在可信数据空间（TDS）环境下，缺乏一个统一的、合规性可强制执行的受控计算环境。本项目通过构建 TDS Sandbox 平台，利用 K8s 强隔离技术（Kata/gVisor）和策略引擎（OPA），实现数据安全共享。

## Goals / Non-Goals

**Goals:**
- 实现 DEV/RUN 双模式隔离运行。
- 构建基于 OPA 的实时策略执行框架（PDP/PEP）。
- 实现零知识凭证管理与动态注入。
- 支持全链路血缘采集与不可篡改审计。
- 提供“控制集中、执行分布”的分布式沙箱架构。

**Non-Goals:**
- 不开发底层的隐私计算算法（如具体的 MPC 算子），仅负责其沙箱化部署与调度。
- 不涉及数据源本身的持久化存储管理，仅负责数据在沙箱内的交付与临时挂载。

## Decisions

### 1. 核心架构：K8s Operator 模式
- **Rationale**: 利用 K8s CRD（Custom Resource Definition）定义 `Sandbox` 和 `FederatedTask` 对象，通过自定义 Operator 监听并管理其全生命周期。
- **Alternatives**: 传统的 Web Service 直接控制 K8s API，但缺乏状态自愈能力和声明式管理的优势。

### 2. 安全运行时：Kata Containers + gVisor
- **Rationale**: 容器逃逸是沙箱面临的最大威胁。Kata 提供硬件级虚拟化隔离，gVisor 提供内核级系统调用过滤。系统将根据安全等级（Tier）动态选择运行时。
- **Alternatives**: 普通 Docker 容器隔离性不足；全量虚拟机开销过大且启动慢。

### 3. 策略引擎：Open Policy Agent (OPA)
- **Rationale**: OPA 提供了强大的 Rego 语言来定义复杂的 ABAC 策略，且具备标准的 API 接口，易于集成到控制平面。
- **Alternatives**: 硬编码策略逻辑灵活性差；定制化的策略引擎维护成本高。

### 4. 凭证注入：Init-Container + Unix Domain Socket/Volume
- **Rationale**: 使用 K8s Init-Container 从 Vault 预取临时 Token 并写入只读卷，确保用户主进程启动前凭证已就绪且受控。
- **Alternatives**: 环境变量注入（易泄露）；Sidecar 注入（增加进程管理复杂度）。

### 5. 分布式通信：反向长连接代理 (Agent-driven)
- **Rationale**: 机构内网通常禁止主动入站连接。本地执行节点作为 Agent 主动向云端控制平面建立 WebSocket/gRPC 连接，拉取任务。
- **Alternatives**: 直接下发指令（需开放防火墙，不合规）。

## Risks / Trade-offs

- **[Risk]** 强隔离容器（Kata）启动性能较慢 → **[Mitigation]** 引入 Warm Pool（预热池）机制，提前拉取常用镜像并预启动 Pod。
- **[Risk]** 复杂策略导致计算延迟 → **[Mitigation]** 在本地 Agent 缓存策略副本，实现近端决策。
- **[Risk]** 网络分区导致分布式任务状态不一致 → **[Mitigation]** 引入两阶段提交或最终一致性补偿逻辑。
