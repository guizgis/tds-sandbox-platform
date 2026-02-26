# Control Plane Governance API

## Start API service

```bash
PYTHONPATH=. python3 services/control_plane_api.py
```

Default listen: `0.0.0.0:8090`

## Database

Default DB connection:
- host: `172.16.0.212`
- port: `5432`
- user: `sde`
- password: `sde`
- db: `tds_control_plane`
- schema: `control_plane`

Environment variables:
- `TDS_DB_HOST`
- `TDS_DB_PORT`
- `TDS_DB_USER`
- `TDS_DB_PASSWORD`
- `TDS_DB_NAME`
- `TDS_DB_SCHEMA`

Initialize schema:

```bash
PYTHONPATH=. python3 scripts/init_control_plane_db.py
```

## Frontend

Set `frontend/.env`:

```bash
VITE_CONTROL_PLANE_API=http://localhost:8090
```

Open `/governance` in UI for:
- policy simulation
- SLO management
- metering & billing
- scheduler operations
- agent resilience

## Lifecycle APIs (live fullflow)

- `GET /v1/sandboxes`
- `POST /v1/sandboxes`
- `POST /v1/sandboxes/{sandboxId}/terminate`
- `GET /v1/datasets`
- `POST /v1/acceptance/runs`
- `GET /v1/acceptance/runs/{runId}`
- `GET /v1/acceptance/summary`
- `POST /v1/onboarding/precheck`
- `POST /v1/onboarding/bind`
- `POST /v1/development/complete`
- `GET /v1/exports/requests`
- `POST /v1/exports/requests`
- `POST /v1/exports/requests/{requestId}/approve`
- `POST /v1/exports/requests/{requestId}/reject`
- `POST /v1/exports/execute`
- `POST /v1/exports/requests/{requestId}/retry`
- `GET /v1/audit/events`
- `GET /v1/audit/chain`
