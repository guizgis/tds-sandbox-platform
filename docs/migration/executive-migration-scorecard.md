# Executive Migration Scorecard

## KPI
- P0 migration completion: target 100%
- P1 roadmap on-time ratio: target >= 90%
- P2 quarterly review completion: target 100%
- Cutover rollback incidents per wave: target <= 1

## Current Snapshot
- P0 domains planned: 4
- P0 domains cut over: 0
- P1 waves planned this year: 2
- P2 retained services: 3

## Go / No-Go Rules
- Go: all P0 domains pass G3 and no unresolved CRITICAL parity issue.
- No-Go: any unresolved audit continuity gap or auth mismatch in P0.

## Steering Meeting Inputs
- Latest gate report (`data/migration/gate-report.json`)
- Latest runtime ownership snapshot (`data/migration/runtime-ownership.json`)
- Decision logs and exceptions summary
