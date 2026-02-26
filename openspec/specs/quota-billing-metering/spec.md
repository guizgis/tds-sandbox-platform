## Purpose
Define requirements for quota billing metering.

## Requirements
### Requirement: 系统必须提供可对账的聚合视图
系统 MUST 基于不可变事件流生成配额使用视图和账单明细视图，且支持按租户和时间窗口查询。

#### Scenario: 查询租户账单明细
- **WHEN** 财务或运营用户按月查询租户账单
- **THEN** 系统返回按计量项汇总且可追溯到原始事件的明细结果

#### Scenario: 事件缺失检测
- **WHEN** 聚合任务发现事件序列不连续
- **THEN** 系统标记账单状态为待校验并触发补偿任务

#### Scenario: Frontend billing drill-down
- **WHEN** 用户在治理台查看租户账单
- **THEN** 页面 MUST 支持从汇总下钻到事件明细并展示追溯标识

### Requirement: 聚合口径必须版本化
系统 MUST 对聚合逻辑维护 `aggregation_version`，并在账单明细中输出对应版本号以支持跨版本对账。

#### Scenario: 聚合规则升级
- **WHEN** 计量聚合逻辑发布新版本
- **THEN** 新生成账单记录携带新的 `aggregation_version` 且历史账单保持原版本

#### Scenario: 版本化对账查询
- **WHEN** 用户按账期执行对账
- **THEN** 系统返回每笔账单对应的聚合版本与明细追溯链接

#### Scenario: Frontend version visibility
- **WHEN** 用户查看账单详情
- **THEN** 页面 MUST 显示 `aggregation_version` 并支持按版本过滤
