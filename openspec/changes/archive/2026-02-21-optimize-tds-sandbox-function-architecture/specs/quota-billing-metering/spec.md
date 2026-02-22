## ADDED Requirements

### Requirement: 系统必须统一采集可计量事件
系统 MUST 对沙箱资源消耗、合规扫描调用、跨机构任务分发与结果导出操作采集标准化计量事件。

#### Scenario: 沙箱运行产生计量事件
- **WHEN** 沙箱任务开始、运行与结束
- **THEN** 系统按阶段写入包含租户、任务、资源用量和时间戳的事件

#### Scenario: 跨机构任务分发计量
- **WHEN** 控制平面向远端机构分发任务
- **THEN** 系统记录分发次数、成功状态和目标机构标识

### Requirement: 计量事件必须满足最小字段与去重要求
系统 MUST 为每条计量事件包含 `event_id`、`schema_version`、`tenant_id`、`task_id`、`event_type`、`occurred_at`、`trace_id` 字段，并基于 `event_id` 实现幂等写入。

#### Scenario: 缺少必填字段
- **WHEN** 计量事件缺失任一必填字段
- **THEN** 系统拒绝写入并返回字段校验错误

#### Scenario: 重复事件写入
- **WHEN** 系统接收到相同 `event_id` 的重复事件
- **THEN** 系统仅保留第一条有效记录并标记重复计数

### Requirement: 系统必须提供可对账的聚合视图
系统 MUST 基于不可变事件流生成配额使用视图和账单明细视图，且支持按租户和时间窗口查询。

#### Scenario: 查询租户账单明细
- **WHEN** 财务或运营用户按月查询租户账单
- **THEN** 系统返回按计量项汇总且可追溯到原始事件的明细结果

#### Scenario: 事件缺失检测
- **WHEN** 聚合任务发现事件序列不连续
- **THEN** 系统标记账单状态为待校验并触发补偿任务

### Requirement: 聚合口径必须版本化
系统 MUST 对聚合逻辑维护 `aggregation_version`，并在账单明细中输出对应版本号以支持跨版本对账。

#### Scenario: 聚合规则升级
- **WHEN** 计量聚合逻辑发布新版本
- **THEN** 新生成账单记录携带新的 `aggregation_version` 且历史账单保持原版本

#### Scenario: 版本化对账查询
- **WHEN** 用户按账期执行对账
- **THEN** 系统返回每笔账单对应的聚合版本与明细追溯链接
