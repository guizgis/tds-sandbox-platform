## MODIFIED Requirements

### Requirement: Data Pre-fetching via Init-Container
系统 MUST 修改沙箱启动流程，在 `PROVISIONING` 阶段使用专门的 Init-Container，利用控制面下发的临时凭证将数据从 Connector 节点拉取到本地存储卷。

#### Scenario: Init-Container successfully fetches data
- **WHEN** Init-Container 启动并接收到有效拉取凭证
- **THEN** 数据被完整下载并解压到指定的临时存储卷，Init-Container 成功退出，允许主容器启动

#### Scenario: Fetch failure blocks startup
- **WHEN** Init-Container 拉取数据失败（超时或凭证失效）
- **THEN** 沙箱启动流程 MUST 中止，沙箱状态标记为 `FAILED`

### Requirement: Read-Only Data Mounts
系统 MUST 确保包含原始数据的存储卷以 `ReadOnly` 模式挂载到主业务容器中。

#### Scenario: App attempting to modify dataset
- **WHEN** 运行在主容器中的算法代码尝试覆盖、修改或删除原始数据目录中的文件
- **THEN** 文件系统 MUST 拒绝操作并抛出 `Read-only file system` 错误