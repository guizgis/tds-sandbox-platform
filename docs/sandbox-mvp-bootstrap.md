# 集中式沙箱最小可用实施（K8s + 容器 + Notebook）

本方案提供三件事：
- 集中式命名空间隔离与资源配额
- 受控网络与容器安全基线
- JupyterHub + KubeSpawner 的最小可用 Notebook 运行面

## 已落地清单

- `k8s/environments/mvp/namespaces.yaml`
- `k8s/environments/mvp/pod-security.yaml`
- `k8s/environments/mvp/resource-governance.yaml`
- `k8s/environments/mvp/network-policies.yaml`
- `k8s/environments/mvp/notebook-rbac.yaml`
- `k8s/environments/mvp/sandbox-pod-template-configmap.yaml`
- `k8s/environments/mvp/ttl-cleanup-cronjob.yaml`
- `k8s/environments/mvp/jupyterhub-values.yaml`
- `scripts/bootstrap_sandbox_mvp.sh`

## 一次性部署步骤

1. 准备环境变量和镜像 digest
- 替换 `jupyterhub-values.yaml` 和 `sandbox-pod-template-configmap.yaml` 中的：
  - `REPLACE_DEV_DIGEST`
  - `REPLACE_RUN_DIGEST`
  - OIDC 配置项

2. 应用基础 K8s 资源

```bash
./scripts/bootstrap_sandbox_mvp.sh
```

3. 部署 JupyterHub

```bash
helm repo add jupyterhub https://jupyterhub.github.io/helm-chart/
helm repo update
helm upgrade --install tds-jupyter jupyterhub/jupyterhub \
  --namespace tds-jupyter \
  --create-namespace \
  -f k8s/environments/mvp/jupyterhub-values.yaml
```

## 验收项（最小闭环）

1. 命名空间/配额
- `kubectl get ns tds-sandbox-dev tds-sandbox-run tds-jupyter`
- `kubectl get resourcequota -n tds-sandbox-dev`
- `kubectl get resourcequota -n tds-sandbox-run`

2. 网络与安全
- `kubectl get networkpolicy -n tds-sandbox-dev`
- `kubectl get networkpolicy -n tds-sandbox-run`
- 任意 Notebook Pod 满足：`runAsNonRoot=true`、`allowPrivilegeEscalation=false`

3. Notebook 运行
- 用户通过 OIDC 登录 JupyterHub
- 选择 `DEV Standard`/`RUN Batch` profile 成功拉起单用户 Pod
- Pod 落在对应 namespace 且带 `tds.io/sandbox-pool` 选择器

4. TTL 回收
- Pod 带标签：
  - `tds.io/sandbox-id`
  - `tds.io/expires-at=<unix epoch>`
- 到期后由 `sandbox-ttl-janitor` 清理

## 与控制面联动建议

- 控制面创建沙箱时：
  - 写入 `namespace` 与 `profile`
  - 注入 `tds.io/sandbox-id`、`tds.io/expires-at`
- 控制面终止沙箱时：
  - 主动删除 Pod/PVC
  - 写审计事件
- 控制面延长 TTL 时：
  - 更新 Pod 标签 `tds.io/expires-at`
