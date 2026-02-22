# Contract Diff + Cutover Gate Pipeline

## Local Run
```bash
scripts/migration/run_cutover_gate.sh
```

## Outputs
- `data/migration/contract-diff-report.json`
- `data/migration/rollback-trigger-report.json`
- `data/migration/gate-report.json`

## CI Gate Rule
- Block release if `gate-report.json.approved` is `false`.
- Require explicit governance exception for any contract breaking change.
