## Purpose
Define requirements for tiered scheduling.

## Requirements
### Requirement: 预热池命中目标必须可度量
系统 MUST 记录 warm pool 命中率与启动耗时，并支持租户级目标配置；默认 warm 命中任务的启动 P95 SHALL <= 30 秒。

#### Scenario: 命中预热池性能达标
- **WHEN** 租户任务命中 warm pool
- **THEN** 该租户 warm 命中任务的启动耗时被纳入 P95 指标统计

#### Scenario: 预热池性能不达标
- **WHEN** warm 命中任务启动 P95 连续两个统计窗口超过阈值
- **THEN** 系统触发调度性能告警并生成容量调优建议

#### Scenario: Frontend warm-pool observability
- **WHEN** 用户查看调度治理页面
- **THEN** 页面 MUST 展示 warm 命中率、P95 与阈值偏差

### Requirement: 抢占公平性必须有默认阈值
系统 MUST 支持租户公平性参数配置，且默认单租户日抢占占比 SHALL <= 20%，每租户保底可用并发槽位 SHALL >= 1。

#### Scenario: 超过默认抢占占比
- **WHEN** 某租户当日抢占占比超过 20%
- **THEN** 系统停止该租户后续抢占并记录公平性违规事件

#### Scenario: 保障最小并发槽位
- **WHEN** 调度器执行全局资源重平衡
- **THEN** 系统保留每租户至少 1 个可调度并发槽位

#### Scenario: Frontend fairness diagnostics
- **WHEN** 用户查看抢占操作结果
- **THEN** 页面 MUST 显示公平性约束命中原因与当前租户配额状态
