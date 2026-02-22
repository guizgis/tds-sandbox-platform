# P0 Domain Migration Backlog (Phase 1)

## Selected P0 Domains
1. Policy simulation + approval endpoints
2. SLO config + evaluation endpoints
3. Metering ingest + billing/quota read endpoints
4. Audit ingest + chain query endpoints

## Backlog
- [ ] Freeze endpoint contracts for P0 set (owner: control-plane-backend)
- [ ] Build dual-stack replay dataset from latest 7-day production-like traffic
- [ ] Implement java shadow handlers for each endpoint
- [ ] Wire contract diff into CI gate
- [ ] Prepare canary routing rules by tenant bucket
- [ ] Complete rollback drill before production cutover

## Definition of Ready
- Endpoint contract baselines stored under `data/migration/contracts/`.
- Stage gate G1 and G2 prechecks automated in CI.
