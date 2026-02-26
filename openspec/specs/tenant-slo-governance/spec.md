## Purpose
Define requirements for tenant slo governance.

## Requirements
### Requirement: SLO 违约判定必须定义统计窗口
系统 MUST 支持至少 5 分钟、1 小时、24 小时三个统计窗口，并允许按租户配置连续违约次数阈值；默认连续违约阈值 SHALL 为 3。

#### Scenario: 触发窗口化违约判定
- **WHEN** 某租户在 1 小时窗口内连续 3 次低于目标阈值
- **THEN** 系统将该租户状态标记为 SLO 违约

#### Scenario: 未达连续违约阈值
- **WHEN** 租户在统计窗口内发生单次违约但未连续达到阈值
- **THEN** 系统仅记录风险事件且不触发违约治理

#### Scenario: Frontend windowed SLO visibility
- **WHEN** 用户在治理台查看租户 SLO
- **THEN** 页面 MUST 提供 5m/1h/24h 窗口切换并展示连续违约计数

### Requirement: SLO 违约必须触发治理动作
系统 MUST 在检测到 SLO 违约时触发告警并支持自动化治理动作（限流、扩容建议或策略降级）。

#### Scenario: 触发 SLO 告警
- **WHEN** 租户被判定为 SLO 违约
- **THEN** 系统发送告警事件并写入告警中心

#### Scenario: 执行自动治理
- **WHEN** 违约策略配置为自动治理
- **THEN** 系统执行预设治理动作并记录执行结果

#### Scenario: Frontend governance action tracking
- **WHEN** 用户执行或查看 SLO 治理动作
- **THEN** 页面 MUST 展示动作状态、执行时间与结果回溯入口
