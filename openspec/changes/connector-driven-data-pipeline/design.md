## Context

在数据空间（Dataspace）架构下，数据不应随意暴露接口。连接器（Connector）负责验证数据使用控制（Usage Control, UC）策略。现有的沙箱系统虽然内部安全，但缺乏与这种外部控制协议的联动。本次设计旨在使用“权限降级”和“空间隔离”的原则，打通 Connector 与 Sandbox。

## Goals / Non-Goals

**Goals:**
- 实现平台代理租户与 Provider Connector 协商数据使用权。
- 通过 Init-Container 拉取数据，使得主业务容器彻底断网且不接触长期凭证。
- 在结果导出时，强制经过 DLP (Data Loss Prevention) 扫描，防止原始数据直接流出。
- 将合规结果通过 Connector 进行标准化回传。

**Non-Goals:**
- 不实现自己的 Connector（使用现成的如 Eclipse Dataspace Connector (EDC) 或内部 IDS 兼容实现）。
- 不开发复杂的 AI 智能 DLP 算法，本期基于正则匹配、字典匹配和基础规则。
- 不支持运行中（Runtime）的流式跨域数据拉取（必须在启动前预热固化）。

## Decisions

1. **采用“前置拉取+固化”而非“流式代理”**
   - **Decision**: 使用 Init-Container 在沙箱业务容器启动前将数据一次性拉取到共享 Volume，并以 ReadOnly 模式挂载给主容器。
   - **Rationale**: 彻底切断主容器与外部数据源的网络连接，防止恶意代码利用数据拉取通道进行内网探测或数据渗出。

2. **DLP 扫描以旁路 Job 运行**
   - **Decision**: 当用户在 `/mnt/export` 目录产生结果并触发“申请准出”时，控制面拉起一个独立的只读挂载了该目录的 DLP Scanner Job。
   - **Rationale**: 与沙箱运行时解耦，保障扫描器本身的安全性，防止被恶意用户篡改扫描规则。

3. **结果回传由 Connector 代理**
   - **Decision**: 审查通过的结果不直接提供 HTTP 下载，而是由控制面调用 Consumer Connector 的 Data Transfer API 推送给目标消费方。
   - **Rationale**: 保障数据流转全生命周期受 UC（使用控制）协议监管。

## Risks / Trade-offs

- **[Risk] 海量数据拉取导致沙箱启动极慢 (Init-Container 超时)**
  - **Mitigation**: 在 Connector 层面约定切片拉取或限制单次任务最大数据量（如 50GB），对于超大数据集回退到预先挂载的共享分布式只读文件系统。
- **[Risk] DLP 误报率高导致流程阻塞**
  - **Mitigation**: DLP 扫描结果分为 `PASS`, `BLOCK`, `REVIEW`。对于处于灰色地带的数据标记为 `REVIEW`，转入人工审批流，而非直接拒绝。

## Migration Plan

1. 上线 Connector Integration SDK，在控制面实现模拟握手。
2. 升级 Operator，支持根据 Sandbox CRD 中的 `data_contracts` 自动注入 Data Fetcher Init-Container。
3. 部署基于规则的 DLP Scanner 镜像和任务触发器。
4. 在前端接入“数据拉取进度”与“DLP 扫描进度”的状态展示。