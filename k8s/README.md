# K8s Manifests Layout

This directory is organized by layering and environment scope.

## Structure

- `base/`
  - Shared primitives and templates.
  - `base/crds/`: CRDs (`sandbox`, `federated-task`)
  - `base/runtime/`: runtime classes
  - `base/network/`: default network policy template
- `addons/`
  - Optional platform addons.
  - `addons/network/`: egress proxy
  - `addons/security/`: OPA admission policy service
- `environments/`
  - Environment-specific, directly executable bundles.
  - `environments/local-kind/`: kind cluster config
  - `environments/mvp/`: centralized sandbox MVP rollout manifests

## Current rollout path

For local MVP rollout, use:

- `k8s/environments/mvp/*.yaml`
- `scripts/bootstrap_sandbox_mvp.sh`

## Compatibility

Legacy paths are currently kept for backward compatibility only:

- `k8s/sandbox-mvp/`
- old top-level `k8s/*.yaml`

New updates should target the layered paths above.
Top-level yaml files now contain `# DEPRECATED` headers and should not be used for new rollout scripts.
