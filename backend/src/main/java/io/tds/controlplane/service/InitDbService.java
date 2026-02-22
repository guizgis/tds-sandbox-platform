package io.tds.controlplane.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class InitDbService {
    private final JdbcTemplate jdbcTemplate;

    public InitDbService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void ensureSchema() {
        jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS policy_simulations (simulation_id VARCHAR(64) PRIMARY KEY, policy_version VARCHAR(64), state VARCHAR(64), coverage DOUBLE PRECISION, false_block_rate DOUBLE PRECISION, approved BOOLEAN)");
        jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS slo_configs (tenant_id VARCHAR(128) PRIMARY KEY, startup_latency_p95_ms INTEGER, job_success_rate DOUBLE PRECISION, audit_integrity_rate DOUBLE PRECISION)");
        jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS metering_events (event_id VARCHAR(64) PRIMARY KEY, schema_version VARCHAR(32), tenant_id VARCHAR(128), task_id VARCHAR(128), event_type VARCHAR(64), occurred_at VARCHAR(64), trace_id VARCHAR(128), value DOUBLE PRECISION, unit VARCHAR(32), metadata TEXT)");
        jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS audit_events (event_id VARCHAR(64) PRIMARY KEY, tenant_id VARCHAR(128), sandbox_id VARCHAR(128), event_type VARCHAR(64), occurred_at VARCHAR(64), policy_version VARCHAR(64), input_hash VARCHAR(128), payload TEXT)");
    }
}
