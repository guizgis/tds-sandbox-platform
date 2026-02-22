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
