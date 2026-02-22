# Dataset Volume Naming Convention

## Purpose

Sandbox pods mount a read-only PVC per dataset. The operator derives the PVC name from the requested dataset ID to keep the mapping deterministic and auditable.

## Convention

- **PVC name**: `dataset-<dataset_id>`
- **Example**: dataset ID `ds-1234` → PVC `dataset-ds-1234`

## Multiple Datasets

- When multiple `dataset_id` values are provided, the sandbox pod MUST mount one PVC per dataset.
- Each dataset is mounted under `/data/input/<dataset_id>` as read-only.

## Notes

- The PVC MUST be created out of band by the data pipeline or platform admin.
- The PVC MUST be read-only when mounted into the sandbox pod.
- If the PVC does not exist, sandbox provisioning is expected to fail and return a clear error.
