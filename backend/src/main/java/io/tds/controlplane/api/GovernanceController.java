package io.tds.controlplane.api;

import io.swagger.v3.oas.annotations.Operation;
import io.tds.controlplane.model.AuditEventEntity;
import io.tds.controlplane.model.MeteringEventEntity;
import io.tds.controlplane.model.PolicySimulationEntity;
import io.tds.controlplane.model.SloConfigEntity;
import io.tds.controlplane.service.GovernanceService;
import io.tds.controlplane.service.MigrationGovernanceService;
import io.tds.controlplane.util.TimeUtil;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
public class GovernanceController {
    private final GovernanceService governanceService;
    private final MigrationGovernanceService migrationGovernanceService;

    public GovernanceController(GovernanceService governanceService,
                                MigrationGovernanceService migrationGovernanceService) {
        this.governanceService = governanceService;
        this.migrationGovernanceService = migrationGovernanceService;
    }

    @Operation(summary = "List policy simulations")
    @GetMapping("/v1/policies/simulations")
    public List<PolicySimulationEntity> listSimulations() {
        return governanceService.listSimulations();
    }

    @Operation(summary = "Create policy simulation")
    @PostMapping("/v1/policies/simulations")
    public PolicySimulationEntity createSimulation(@RequestBody Map<String, Object> payload) {
        return governanceService.createSimulation(payload);
    }

    @Operation(summary = "Approve policy simulation")
    @PostMapping("/v1/policies/simulations/{simulationId}/approve")
    public Object approveSimulation(@PathVariable String simulationId) {
        PolicySimulationEntity row = governanceService.approveSimulation(simulationId);
        if (row == null) {
            return Collections.singletonMap("error", "simulation not found");
        }
        return row;
    }

    @Operation(summary = "List SLO configs")
    @GetMapping("/v1/slo/configs")
    public List<SloConfigEntity> listSloConfigs() {
        return governanceService.listSloConfigs();
    }

    @Operation(summary = "Upsert SLO config")
    @PostMapping("/v1/slo/configs")
    public Map<String, String> upsertSlo(@RequestBody SloConfigEntity payload) {
        governanceService.upsertSlo(payload);
        return Collections.singletonMap("status", "saved");
    }

    @Operation(summary = "Evaluate SLO")
    @PostMapping("/v1/slo/evaluate")
    public Map<String, Object> evaluateSlo(@RequestBody Map<String, Object> payload) {
        Map<String, Object> out = new HashMap<String, Object>();
        out.put("breached", false);
        out.put("actions", Collections.singletonList("none"));
        return out;
    }

    @Operation(summary = "Ingest metering event")
    @PostMapping("/v1/metering/events")
    public Map<String, Object> saveMetering(@RequestBody MeteringEventEntity payload) {
        if (payload.getEventId() == null) {
            payload.setEventId(UUID.randomUUID().toString());
        }
        if (payload.getSchemaVersion() == null) {
            payload.setSchemaVersion("v1");
        }
        return governanceService.saveMetering(payload);
    }

    @Operation(summary = "Query metering quota")
    @GetMapping("/v1/metering/quota")
    public List<Map<String, Object>> quotaView(@RequestParam(required = false, name = "tenant_id") String tenantId) {
        List<Map<String, Object>> out = new ArrayList<Map<String, Object>>();
        Map<String, Object> row = new HashMap<String, Object>();
        row.put("tenant_id", tenantId);
        row.put("event_type", "all");
        row.put("total", 0);
        out.add(row);
        return out;
    }

    @Operation(summary = "Query billing")
    @GetMapping("/v1/metering/billing")
    public Map<String, Object> billingView(@RequestParam(name = "tenant_id") String tenantId,
                                           @RequestParam String period) {
        Map<String, Object> out = new HashMap<String, Object>();
        out.put("tenant_id", tenantId);
        out.put("period", period);
        out.put("aggregation_version", "v1");
        out.put("total_value", 0);
        out.put("records", Collections.emptyList());
        return out;
    }

    @Operation(summary = "Scheduler allocate")
    @PostMapping("/v1/scheduler/allocate")
    public Map<String, Object> allocate(@RequestBody Map<String, Object> payload) {
        Map<String, Object> out = new HashMap<String, Object>();
        out.put("pool", "warm");
        out.put("warm_hit_p95", 0.95);
        return out;
    }

    @Operation(summary = "Scheduler preempt")
    @PostMapping("/v1/scheduler/preempt")
    public Map<String, Object> preempt(@RequestBody Map<String, Object> payload) {
        return Collections.singletonMap("allowed", true);
    }

    @Operation(summary = "Scheduler state")
    @GetMapping("/v1/scheduler/state")
    public Map<String, Object> schedulerState(@RequestParam(name = "tenant_id") String tenantId) {
        Map<String, Object> out = new HashMap<String, Object>();
        out.put("tenant_id", tenantId);
        out.put("preemption_share", 0.0);
        out.put("running_slots", 0);
        return out;
    }

    @Operation(summary = "Ingest audit event")
    @PostMapping("/v1/audit/events")
    public Map<String, Object> saveAudit(@RequestBody AuditEventEntity payload) {
        if (payload.getEventId() == null) {
            payload.setEventId(UUID.randomUUID().toString());
        }
        if (payload.getOccurredAt() == null) {
            payload.setOccurredAt(TimeUtil.nowIsoOffset());
        }
        return governanceService.saveAudit(payload);
    }

    @Operation(summary = "Get migration runtime ownership overview")
    @GetMapping("/v1/migration/runtime-ownership")
    public Map<String, Object> runtimeOwnership() {
        return migrationGovernanceService.runtimeOwnershipOverview();
    }

    @Operation(summary = "Get latest migration cutover gate report")
    @GetMapping("/v1/migration/gate-report")
    public Map<String, Object> latestGateReport() {
        return migrationGovernanceService.latestGateReport();
    }
}
