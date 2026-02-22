## ADDED Requirements

### Requirement: Agent 必须缓存签名策略快照并校验有效期
系统 MUST 向边缘 Agent 下发已签名策略快照，Agent MUST 在执行前完成签名校验并检查 TTL；超过 TTL 的快照 SHALL NOT 用于决策。

#### Scenario: 使用有效签名快照
- **WHEN** Agent 获取到签名正确且未过期的策略快照
- **THEN** Agent 使用该快照进行本地策略判定并记录快照版本

#### Scenario: 快照过期或签名无效
- **WHEN** Agent 检测到快照过期或签名校验失败
- **THEN** Agent 拒绝使用该快照并将任务标记为待重试

### Requirement: 控制平面不可达时必须进入受限降级模式
系统 MUST 在控制平面不可达时启用受限降级模式，仅允许低风险、已授权类型任务继续执行，高风险任务 MUST 被拒绝。

#### Scenario: 进入受限降级模式
- **WHEN** Agent 连续心跳失败达到阈值
- **THEN** Agent 切换到降级模式并限制可执行任务类型

#### Scenario: 降级模式拒绝高风险任务
- **WHEN** 高风险任务在降级模式下提交
- **THEN** Agent 拒绝执行并返回控制面不可达的策略原因

### Requirement: 恢复联通后必须补报审计与决策记录
系统 MUST 在恢复联通后补报降级期间的策略决策和审计事件，补报过程 MUST 保证幂等。

#### Scenario: 网络恢复触发补报
- **WHEN** Agent 与控制平面连接恢复
- **THEN** Agent 按时间顺序补报降级期间事件并标记补报批次号

#### Scenario: 补报重试去重
- **WHEN** 补报请求因网络抖动重复发送
- **THEN** 控制平面按幂等键去重并仅落库一次
