## Context

本项目当前控制面后端由 Flask + psycopg 组成，接口能力已覆盖治理场景，但工程治理、统一安全组件、企业 Java 生态兼容与多数据库扩展能力不足。目标是迁移为 Java 1.8 + Spring Boot 2.7.18 + Maven，并接入指定组件：MyBatis Plus、Druid、Shiro、JWT、Bouncy Castle、Knife4j、Hutool、Guava、Lombok、HttpClient，同时保持核心 API 可迁移。

## Goals / Non-Goals

**Goals:**
- 交付可运行的 Spring Boot 后端基线，并承载现有控制面关键 API。
- 建立多数据库连接能力（PostgreSQL 核心，MySQL/Oracle 可配置启用）。
- 建立标准认证鉴权链路（Shiro + JWT）与加密能力（Bouncy Castle）。
- 建立 OpenAPI3/Knife4j 文档发布机制与契约校验流程。
- 通过配置中心化（YAML）与 Logback 规范，提升可运维性。

**Non-Goals:**
- 不在本次迁移中重构业务规则本身（策略逻辑语义保持不变）。
- 不一次性替换所有 Python 辅助脚本；仅迁移控制面核心后端。
- 不引入微服务拆分，先保持单体服务结构。

## Decisions

### Decision 1: 采用“并行双栈 + 分阶段切流”迁移策略
- 方案：先实现 Java 服务并通过契约测试，阶段性将流量从 Flask 切换到 Spring Boot。
- 原因：降低一次性替换风险，保留回滚路径。
- 备选：一次性替换（风险高，回滚复杂）。

### Decision 2: Spring Boot 分层架构（controller/service/repository）+ 领域模块分包
- 方案：围绕 governance 域拆分包结构，避免按技术组件散落。
- 原因：与现有 capability 对齐，便于迁移验证和后续扩展。
- 备选：按技术分层平铺（可行但业务边界不清）。

### Decision 3: MyBatis Plus + Druid + 动态多数据源
- 方案：PostgreSQL 作为默认主库；MySQL/Oracle 通过 profile 和 datasource key 启用。
- 原因：满足当前与潜在异构数据库接入需求，同时保持统一 ORM 使用方式。
- 备选：纯 JDBC（模板代码多，维护成本高）。

### Decision 4: Shiro 负责鉴权链，JWT 承载无状态身份令牌
- 方案：Shiro Filter + JWT Realm，关键接口强制鉴权，保留白名单健康检查。
- 原因：满足企业权限治理要求，并兼容 API 网关模式。
- 备选：Spring Security（本次不采用，按指定栈落实）。

### Decision 5: OpenAPI3 以 Knife4j 为文档门户，契约优先
- 方案：接口注解 + DTO schema + 统一错误模型，生成 OpenAPI 文档。
- 原因：减少迁移后“接口可用但不可见”的交付风险。
- 备选：仅 markdown 文档（易漂移）。

## Risks / Trade-offs

- [迁移期间双栈维护成本上升] → 严格限定兼容窗口，按域逐步下线 Flask。
- [多数据库配置复杂导致环境差异问题] → 提供 profile 模板与启动前配置校验。
- [鉴权链改造引入接口访问回归] → 增加白名单清单与鉴权回归测试。
- [Java 1.8 生态约束影响依赖选择] → 锁定组件版本并在 CI 加依赖冲突检查。

## Migration Plan

1. 初始化 `backend/` Maven 工程与基础依赖（Spring Boot 2.7.18，Java 1.8）。
2. 落地配置体系：`application.yml` + `application-dev.yml` + Logback。
3. 建立数据层（MyBatis Plus、Druid、多数据源）并迁移关键表访问。
4. 建立安全层（Shiro + JWT + Bouncy Castle）并配置接口白名单/权限。
5. 迁移控制面核心 API（优先 health/init/audit/governance 主链路）。
6. 接入 Knife4j，完成 OpenAPI 契约与联调验证。
7. 执行并行双栈冒烟与回归，逐步切流并下线 Python API。

## Open Questions

- 现网部署是否要求单 jar 直启，还是需要容器镜像与 Helm 发布同步改造。
- 多数据源场景下读写路由是否仅按业务域，还是需细粒度按租户隔离。
- JWT 密钥轮换是否由应用自管，还是对接外部 KMS/密钥平台。
