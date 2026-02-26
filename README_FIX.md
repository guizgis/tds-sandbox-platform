# Sandbox MVP Fixes

We have applied fixes for the reported issues:
1.  **Duplicate Pages**: Fixed in `frontend/src/modules/core/pages/SandboxList.tsx` by refactoring the notebook open logic to prevent multiple triggers.
2.  **Jupyter Not Starting**: Updated `k8s/environments/local-kind/kind-config.yaml` to expose port 8088, which the frontend expects for accessing JupyterHub.

## Usage Steps

### 1. Recreate Kind Cluster
Since the `kind` configuration has changed (port mappings), you must recreate the cluster:

```bash
kind delete cluster
kind create cluster --config k8s/environments/local-kind/kind-config.yaml
```

### 2. Redeploy MVP Manifests
Apply the Kubernetes manifests again:

```bash
kubectl apply -f k8s/environments/mvp/
```

### 3. Restart Frontend
Restart your frontend development server to pick up the code changes:

```bash
cd frontend
npm run dev
```

Now, clicking "Enter Notebook" should open a single tab, and `http://127.0.0.1:8088` will be reachable (assuming the JupyterHub pods are running).
