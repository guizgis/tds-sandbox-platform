## Context

当前沙箱体系已具备基础生命周期与控制平面治理能力，但关键隔离链路未形成闭环：NetworkPolicy 未在每个沙箱命名空间强制创建、RuntimeClass 未启用、OPA 策略未加载且输入字段不一致、数据卷仍使用临时 EmptyDir、审计入口缺失导致关键操作不可追溯。该变更需要在不大改架构的前提下补齐最小闭环能力，满足可审计与可验收的独立沙箱环境。

## Goals / Non-Goals

**Goals:**
- 每个沙箱命名空间自动应用默认拒绝 NetworkPolicy，强制经由 egress proxy 出站。
- 按沙箱类型选择 RuntimeClass（DEV=gVisor，RUN=Kata）。
- 扩展 CRD/Spec 提供完整策略判定上下文（tenant_id、dataset_tier、algorithm_hash 等）。
- OPA 部署加载策略并与 Operator 输入结构对齐。
- 数据挂载改为受控只读卷（最小实现，允许后续接入真实数据管线）。
- 增加审计入口/事件，覆盖关键决策与出站行为。

**Non-Goals:**
- 不重构控制平面或引入新的策略引擎。
- 不实现完整计费/对账/审计链路，仅补齐最小入口与事件落库。
- 不实现跨集群的全量数据治理与审批系统。

## Decisions

1. **NetworkPolicy 由 Operator 在沙箱 Namespace 创建**
   - 由 Operator 在 `PROVISIONING` 阶段创建 default-deny 策略，并允许 DNS 与 egress proxy 端口。
   - 替代手工或离线部署，确保每个沙箱强制生效。

2. **RuntimeClass 显式绑定到沙箱类型**
   - DEV 运行时使用 gVisor，RUN 使用 Kata Containers。
   - Operator 在 Pod spec 中设置 `runtimeClassName`，避免环境漂移。

3. **OPA 通过 ConfigMap/Bundle 加载策略**
   - 将 `policies/policy.rego` 作为 ConfigMap 挂载到 OPA，启动时加载。
   - Operator 使用与策略一致的输入结构（tenant_id、dataset_tier、algorithm_hash 等）。

4. **受控数据卷最小实现**
   - 将数据卷从 `EmptyDir` 改为只读卷（PVC 或预配置卷），保持实现最小化但可替换。
   - 通过 init container 或 sidecar 进行数据准备与只读挂载。

5. **审计入口作为最小闭环**
   - 控制平面提供简单审计写入端点或事件通道，记录策略判定、出站与关键生命周期事件。

## Risks / Trade-offs

- **[Risk] RuntimeClass 在集群不可用** → **Mitigation**: 启动时校验并降级为安全失败（拒绝创建沙箱）。
- **[Risk] NetworkPolicy 误配导致任务无法联网** → **Mitigation**: 仅允许 DNS 与 egress proxy，提供回滚开关与灰度策略。
- **[Risk] OPA 输入变更影响既有策略** → **Mitigation**: 兼容旧字段并提供迁移期双写。
- **[Risk] 受控数据卷未接入真实管线** → **Mitigation**: 明确为最小实现，后续替换为正式数据管线。

## Migration Plan

1. 更新 CRD/Operator 逻辑（tenant_id、dataset_tier、algorithm_hash、runtimeClassName、NetworkPolicy 自动创建）。
2. 部署 OPA ConfigMap/Bundle 并验证策略加载。
3. 灰度开启新隔离策略与 egress proxy 强制规则。
4. 增加审计入口并在关键路径写入事件。
5. 观测一周后全量启用；如异常可回滚到旧 RuntimeClass/NetworkPolicy 模式。

## Open Questions

- 受控数据卷的 PVC 命名/生命周期如何与 dataset_id 对齐？
- 审计事件的最小字段集合与存储位置是否需要标准化？
- 运行时映射策略是否需要支持 per-tenant override？
