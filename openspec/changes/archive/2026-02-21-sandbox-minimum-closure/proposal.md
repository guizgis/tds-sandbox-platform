## Why

当前版本存在关键隔离与受控链路缺口：沙箱未强制网络隔离/运行时隔离、OPA 策略输入不匹配且未加载、受控数据挂载与审计闭环不完整。这些缺口使“独立沙箱 + 受控数据开发”无法被证明与验收，需要最小闭环修复以满足安全与合规基线。

## What Changes

- 为每个沙箱 Namespace 自动创建默认拒绝 NetworkPolicy，并强制经由 egress proxy 出站。
- 启用 RuntimeClass 选择（DEV 使用 gVisor，RUN 使用 Kata）。
- 扩展 SandboxSpec/CRD 增加 `tenant_id`、数据等级/策略上下文字段，确保策略判定输入完整。
- OPA 部署挂载并加载策略；Operator 发送与策略一致的输入结构。
- 沙箱数据挂载从 EmptyDir 过渡到受控只读数据卷（最小实现）。
- 增补审计 API 或事件入口，实现关键动作可追溯记录。

## Capabilities

### New Capabilities
- `sandbox-egress-control`: 强制沙箱出站走 egress proxy 的网络隔离能力与默认拒绝策略。

### Modified Capabilities
- `secure-isolation`: 新增强制 RuntimeClass 与 NetworkPolicy 自动注入要求。
- `policy-enforcement`: 明确 OPA 输入结构与策略加载机制，保证策略可执行。
- `sandbox-lifecycle`: 在生命周期中强制创建隔离资源与受控数据挂载。
- `audit-provenance`: 增加关键操作审计入口/事件要求。

## Impact

- K8s/Operator: `k8s/*`, `java-operator/src/main/java/io/tds/sandbox/*`
- CRD: `k8s/sandbox-crd.yaml`
- Policy/OPA: `policies/policy.rego`, `k8s/opa-deployment.yaml`
- 控制平面与审计: `services/control_plane_api.py`, `services/control_plane/*`
