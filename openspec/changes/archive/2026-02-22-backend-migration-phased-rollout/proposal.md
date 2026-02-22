## Why

后端是否统一迁移到 Java 已完成评估：核心控制面服务迁移收益高，但高变更/实验域全量迁移收益低且风险高。需要一份分层、可执行、可验收的迁移实施规格，避免“一刀切”导致交付风险。

## What Changes

- 建立“迁移决策矩阵”到实施映射：按服务分级（P0/P1/P2）定义迁移或保留策略。
- 建立双栈并行与灰度切流规范（契约对齐、回滚门禁、观察指标）。
- 明确核心域（控制面主链路）迁移到 Java 的必达验收标准。
- 明确保留 Python 的实验域边界、接口契约与维护要求。
- 定义迁移节奏、阶段门禁和失败退出条件。
- **BREAKING**: 核心域服务运行时将逐步从 Python 切换到 Java，运维与发布流程同步调整。

## Capabilities

### New Capabilities
- `backend-migration-governance`: 迁移决策矩阵、优先级与阶段门禁治理。
- `backend-service-tiering`: 服务分层策略（迁移 Java vs 保留 Python）及边界约束。
- `backend-cutover-control`: 双栈并行、流量切换、回滚控制与验证标准。

### Modified Capabilities
- `control-plane-domain-split`: 补充分层迁移后的域职责与运行时归属要求。
- `policy-enforcement`: 补充迁移期间跨栈一致的鉴权与策略执行约束。
- `audit-provenance`: 补充跨栈迁移期间审计链连续性要求。

## Impact

- OpenSpec: 新增迁移治理与切换能力规格，更新既有域规格。
- Backend: 核心控制面服务迁移到 Java；实验/脚本域保留 Python。
- Delivery: CI 增加跨栈契约比对、灰度放量与回滚自动检查。
- Ops: 发布、监控、告警、值班手册需按双栈阶段更新。
