## 1. CRD & Spec Updates

- [x] 1.1 Extend Sandbox CRD with `tenant_id`, `dataset_tier`, and `algorithm_hash` fields
- [x] 1.2 Update Java SandboxSpec model to include new fields
- [x] 1.3 Validate required fields and backward compatibility for existing manifests
- [x] 1.4 Enforce missing-field rejection in pre-flight validation

## 2. Network & Runtime Isolation

- [x] 2.1 Add NetworkPolicy creation per sandbox namespace in Operator provisioning
- [x] 2.2 Enforce RuntimeClass mapping (DEV=gVisor, RUN=Kata) in sandbox Pod spec
- [x] 2.3 Inject proxy environment variables into sandbox containers

## 3. OPA Policy Integration

- [x] 3.1 Package and mount `policies/policy.rego` into OPA Deployment
- [x] 3.2 Align Operator policy input JSON with OPA policy fields
- [x] 3.3 Add failure behavior when OPA is unreachable or returns deny (fail-closed)

## 4. Controlled Data Mounts

- [x] 4.1 Replace EmptyDir data volume with read-only PVC or pre-provisioned volume
- [x] 4.2 Ensure dataset mount is read-only and tied to dataset_id
- [x] 4.3 Document expected dataset volume naming convention

## 5. Audit Minimal Closure

- [x] 5.1 Add audit ingestion endpoint or event hook in control-plane API
- [x] 5.2 Emit audit records for policy decision and egress access
- [x] 5.3 Store audit events with tenant_id and sandbox_id

## 6. Verification & Docs

- [x] 6.1 Add tests/validation for NetworkPolicy and RuntimeClass injection
- [x] 6.2 Add tests for OPA input mapping and policy denial handling
- [x] 6.3 Update rollout checklist for isolation and audit verification
