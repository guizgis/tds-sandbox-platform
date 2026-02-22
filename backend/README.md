# Control Plane Backend (Spring Boot)

## Run

```bash
cd backend
mvn spring-boot:run
```

Default port: `8093` (override with `CONTROL_PLANE_PORT`).

## Profiles
- `application.yml`: base config
- `application-dev.yml`: local dev overrides

## API Docs
- OpenAPI: `/v3/api-docs`
- Knife4j: `/doc.html`
