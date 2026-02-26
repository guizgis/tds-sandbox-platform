#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
MVP_DIR="${ROOT_DIR}/k8s/environments/mvp"

if ! command -v kubectl >/dev/null 2>&1; then
  echo "kubectl not found" >&2
  exit 1
fi

if ! kubectl config current-context >/dev/null 2>&1; then
  echo "kubectl context is not configured. Please set kubeconfig/current-context first." >&2
  exit 1
fi

echo "[1/6] applying namespaces"
kubectl apply -f "${MVP_DIR}/namespaces.yaml"
kubectl apply -f "${MVP_DIR}/pod-security.yaml"
kubectl create namespace tds-system --dry-run=client -o yaml | kubectl apply -f -

echo "[2/6] applying quotas and limit ranges"
kubectl apply -f "${MVP_DIR}/resource-governance.yaml"

echo "[3/6] applying network policies"
kubectl apply -f "${MVP_DIR}/network-policies.yaml"

echo "[4/6] applying notebook rbac"
kubectl apply -f "${MVP_DIR}/notebook-rbac.yaml"

echo "[5/6] applying sandbox pod template"
kubectl apply -f "${MVP_DIR}/sandbox-pod-template-configmap.yaml"

echo "[6/6] applying ttl janitor"
kubectl apply -f "${MVP_DIR}/ttl-cleanup-cronjob.yaml"

echo "Done."
echo "Next: helm upgrade --install tds-jupyter jupyterhub/jupyterhub -n tds-jupyter -f ${MVP_DIR}/jupyterhub-values.yaml"
