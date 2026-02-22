## Why

当前后端以 Python/Flask 为主，已无法满足企业级统一技术栈、标准化安全组件与多数据库治理要求。需要迁移到 Java 1.8 + Spring Boot 2.7.18 体系，统一工程能力、运维规范和合规基线。

## What Changes

- 将控制面后端从 Python 服务迁移为 Spring Boot 单体服务（保留现有 API 语义并提供迁移兼容窗口）。
- 引入 MyBatis Plus + Druid，重建持久层并支持 PostgreSQL / MySQL / Oracle 多数据源配置。
- 引入 Apache Shiro + JWT + Bouncy Castle，重建认证鉴权和加密能力。
- 引入 Knife4j OpenAPI3，统一接口文档与调试入口。
- 引入 Hutool / Guava / Lombok / Apache HttpClient 作为标准工具链。
- 统一 `application.yml` / `application-dev.yml` 等配置体系，采用 Spring Boot + Logback 日志模式。
- **BREAKING**: 后端运行时、配置结构、部署包形态、部分错误码/拦截链行为将发生变化。

## Capabilities

### New Capabilities
- `java-control-plane-runtime`: 定义基于 Java 1.8 + Spring Boot 2.7.18 + Maven 的后端运行与工程规范。
- `backend-multi-database-support`: 定义 PostgreSQL/MySQL/Oracle 多数据源配置、连接池与数据访问标准。
- `backend-security-foundation`: 定义 Shiro + JWT + Bouncy Castle 的认证、鉴权与加密基线。
- `backend-api-documentation-standard`: 定义 Knife4j/OpenAPI3 文档发布与契约对齐要求。

### Modified Capabilities
- `control-plane-domain-split`: 调整域服务在 Spring Boot 分层结构下的实现与兼容接口约束。
- `policy-enforcement`: 调整策略接口在新安全链路下的认证与授权前置要求。
- `audit-provenance`: 调整审计事件写入在新鉴权与多数据源架构下的一致性与可追溯约束。

## Impact

- Backend codebase: 新增 `backend/` Maven 工程，逐步替换 `services/` Python API。
- API contracts: 控制面 REST 接口迁移到 Spring MVC（保持路径兼容或明确版本化）。
- Persistence: 新增 MyBatis Plus mapper/entity，接入 Druid 与多数据源配置。
- Security: 新增 Shiro filter chain、JWT 鉴权中间层、密钥管理与加密组件。
- DevOps: 新增 Maven 构建、profiles、YAML 配置与 Logback 规范。
- Docs/tests: 补充迁移文档、契约测试、冒烟测试与回滚预案。
