package io.tds.controlplane.api;

import io.swagger.v3.oas.annotations.Operation;
import io.tds.controlplane.service.FullflowService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
public class FullflowController {
    private final FullflowService fullflowService;

    public FullflowController(FullflowService fullflowService) {
        this.fullflowService = fullflowService;
    }

    @Operation(summary = "List sandboxes")
    @GetMapping("/v1/sandboxes")
    public List<Map<String, Object>> listSandboxes(@RequestParam(name = "tenant_id", required = false) String tenantId) {
        return fullflowService.listSandboxes(tenantId);
    }

    @Operation(summary = "Create sandbox")
    @PostMapping("/v1/sandboxes")
    public ResponseEntity<Map<String, Object>> createSandbox(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fullflowService.createSandbox(payload));
    }

    @Operation(summary = "Get sandbox detail")
    @GetMapping("/v1/sandboxes/{sandboxId}")
    public ResponseEntity<Map<String, Object>> getSandbox(@PathVariable String sandboxId) {
        Map<String, Object> row = fullflowService.getSandbox(sandboxId);
        if (row == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "sandbox not found"));
        }
        return ResponseEntity.ok(row);
    }

    @Operation(summary = "Adjust sandbox ttl")
    @PatchMapping("/v1/sandboxes/{sandboxId}/ttl")
    public ResponseEntity<Map<String, Object>> adjustSandboxTtl(@PathVariable String sandboxId,
                                                                @RequestBody Map<String, Object> payload) {
        Integer ttlHours = payload.get("ttl_hours") == null ? null : Integer.valueOf(String.valueOf(payload.get("ttl_hours")));
        Integer deltaHours = payload.get("delta_hours") == null ? null : Integer.valueOf(String.valueOf(payload.get("delta_hours")));
        Map<String, Object> row = fullflowService.adjustSandboxTtl(sandboxId, ttlHours, deltaHours);
        if (row == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "sandbox not found"));
        }
        return ResponseEntity.ok(row);
    }

    @Operation(summary = "Get sandbox data access relation")
    @GetMapping("/v1/sandboxes/{sandboxId}/data-access")
    public ResponseEntity<Map<String, Object>> getSandboxDataAccess(@PathVariable String sandboxId) {
        Map<String, Object> out = fullflowService.getSandboxDataAccess(sandboxId);
        if (out == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "sandbox not found"));
        }
        return ResponseEntity.ok(out);
    }

    @Operation(summary = "Terminate sandbox")
    @PostMapping("/v1/sandboxes/{sandboxId}/terminate")
    public ResponseEntity<Map<String, Object>> terminateSandbox(@PathVariable String sandboxId) {
        Map<String, Object> row = fullflowService.terminateSandbox(sandboxId);
        if (row == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "sandbox not found"));
        }
        return ResponseEntity.ok(row);
    }

    @Operation(summary = "List datasets")
    @GetMapping("/v1/datasets")
    public List<Map<String, Object>> listDatasets(@RequestParam(name = "tenant_id", required = false) String tenantId) {
        return fullflowService.listDatasets(tenantId);
    }

    @Operation(summary = "Create acceptance run")
    @PostMapping("/v1/acceptance/runs")
    public ResponseEntity<Map<String, Object>> createAcceptanceRun(@RequestBody Map<String, Object> payload) {
        if (payload.get("tenant_id") == null || payload.get("sandbox_id") == null) {
            return ResponseEntity.badRequest().body(Collections.singletonMap("error", "tenant_id and sandbox_id required"));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(fullflowService.createAcceptanceRun(payload));
    }

    @Operation(summary = "Get acceptance run")
    @GetMapping("/v1/acceptance/runs/{runId}")
    public ResponseEntity<Map<String, Object>> getAcceptanceRun(@PathVariable String runId) {
        Map<String, Object> run = fullflowService.getAcceptanceRun(runId);
        if (run == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "acceptance run not found"));
        }
        return ResponseEntity.ok(run);
    }

    @Operation(summary = "List acceptance runs")
    @GetMapping("/v1/acceptance/runs")
    public List<Map<String, Object>> listAcceptanceRuns(@RequestParam(name = "tenant_id", required = false) String tenantId,
                                                        @RequestParam(name = "sandbox_id", required = false) String sandboxId) {
        return fullflowService.listAcceptanceRuns(tenantId, sandboxId);
    }

    @Operation(summary = "Get acceptance summary")
    @GetMapping("/v1/acceptance/summary")
    public Map<String, Object> acceptanceSummary(@RequestParam(name = "tenant_id", required = false) String tenantId,
                                                 @RequestParam(name = "sandbox_id", required = false) String sandboxId) {
        return fullflowService.acceptanceSummary(tenantId, sandboxId);
    }

    @Operation(summary = "Onboarding precheck")
    @PostMapping("/v1/onboarding/precheck")
    public ResponseEntity<Map<String, Object>> onboardingPrecheck(@RequestBody Map<String, Object> payload) {
        try {
            Map<String, Object> out = fullflowService.onboardingPrecheck(payload);
            if (out == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "acceptance run not found"));
            }
            return ResponseEntity.ok(out);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Collections.singletonMap("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @Operation(summary = "Onboarding bind")
    @PostMapping("/v1/onboarding/bind")
    public ResponseEntity<Map<String, Object>> onboardingBind(@RequestBody Map<String, Object> payload) {
        try {
            Map<String, Object> out = fullflowService.onboardingBind(payload);
            if (out == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "acceptance run not found"));
            }
            return ResponseEntity.ok(out);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @Operation(summary = "Complete development stage")
    @PostMapping("/v1/development/complete")
    public ResponseEntity<Map<String, Object>> completeDevelopment(@RequestBody Map<String, Object> payload) {
        try {
            Map<String, Object> out = fullflowService.completeDevelopment(payload);
            if (out == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "acceptance run not found"));
            }
            return ResponseEntity.ok(out);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @Operation(summary = "Create export request")
    @PostMapping("/v1/exports/requests")
    public ResponseEntity<Map<String, Object>> createExportRequest(@RequestBody Map<String, Object> payload) {
        try {
            Map<String, Object> out = fullflowService.createExportRequest(payload);
            if (out == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "acceptance run not found"));
            }
            return ResponseEntity.status(HttpStatus.CREATED).body(out);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @Operation(summary = "List export requests")
    @GetMapping("/v1/exports/requests")
    public List<Map<String, Object>> listExportRequests(@RequestParam(name = "tenant_id", required = false) String tenantId,
                                                        @RequestParam(name = "status", required = false) String status) {
        return fullflowService.listExportRequests(tenantId, status);
    }

    @Operation(summary = "Approve export request")
    @PostMapping("/v1/exports/requests/{requestId}/approve")
    public ResponseEntity<Map<String, Object>> approveExportRequest(@PathVariable String requestId,
                                                                    @RequestBody Map<String, Object> payload) {
        Map<String, Object> out = fullflowService.approveExportRequest(requestId, payload);
        if (out == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "request not found"));
        }
        return ResponseEntity.ok(out);
    }

    @Operation(summary = "Reject export request")
    @PostMapping("/v1/exports/requests/{requestId}/reject")
    public ResponseEntity<Map<String, Object>> rejectExportRequest(@PathVariable String requestId,
                                                                   @RequestBody Map<String, Object> payload) {
        Map<String, Object> out = fullflowService.rejectExportRequest(requestId, payload);
        if (out == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "request not found"));
        }
        return ResponseEntity.ok(out);
    }

    @Operation(summary = "Execute export")
    @PostMapping("/v1/exports/execute")
    public ResponseEntity<Map<String, Object>> executeExport(@RequestBody Map<String, Object> payload) {
        try {
            Map<String, Object> out = fullflowService.executeExport(payload);
            if (out == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "request not found"));
            }
            return ResponseEntity.ok(out);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    @Operation(summary = "Retry export")
    @PostMapping("/v1/exports/requests/{requestId}/retry")
    public ResponseEntity<Map<String, Object>> retryExport(@PathVariable String requestId,
                                                           @RequestBody Map<String, Object> payload) {
        Map<String, Object> out = fullflowService.retryExport(requestId, payload);
        if (out == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "request not found"));
        }
        return ResponseEntity.ok(out);
    }

    @Operation(summary = "Get audit chain by run")
    @GetMapping("/v1/audit/chain")
    public Map<String, Object> getAuditChain(@RequestParam(name = "run_id") String runId) {
        return fullflowService.getAuditChain(runId);
    }

    @Operation(summary = "List audit events")
    @GetMapping("/v1/audit/events")
    public List<Map<String, Object>> listAuditEvents(@RequestParam(name = "tenant_id", required = false) String tenantId,
                                                      @RequestParam(name = "sandbox_id", required = false) String sandboxId,
                                                      @RequestParam(name = "run_id", required = false) String runId,
                                                      @RequestParam(name = "event_id", required = false) String eventId) {
        return fullflowService.listAuditEvents(tenantId, sandboxId, runId, eventId);
    }

    @Operation(summary = "Upload agent snapshot")
    @PostMapping("/v1/agents/{agentId}/snapshot")
    public Map<String, Object> uploadAgentSnapshot(@PathVariable String agentId,
                                                   @RequestBody Map<String, Object> payload) {
        return fullflowService.uploadSnapshot(agentId, payload);
    }

    @Operation(summary = "Agent heartbeat")
    @PostMapping("/v1/agents/{agentId}/heartbeat")
    public Map<String, Object> heartbeat(@PathVariable String agentId,
                                         @RequestBody Map<String, Object> payload) {
        boolean ok = Boolean.TRUE.equals(payload.get("ok"));
        return fullflowService.heartbeat(agentId, ok);
    }

    @Operation(summary = "Authorize task")
    @PostMapping("/v1/agents/{agentId}/authorize")
    public Map<String, Object> authorizeTask(@PathVariable String agentId,
                                             @RequestBody Map<String, Object> payload) {
        return fullflowService.authorizeTask(agentId, payload);
    }

    @Operation(summary = "Submit agent backfill events")
    @PostMapping("/v1/agents/{agentId}/backfill")
    public Map<String, Object> backfill(@PathVariable String agentId,
                                        @RequestBody Map<String, Object> payload) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> events = (List<Map<String, Object>>) payload.get("events");
        return fullflowService.backfill(agentId, events);
    }

    @Operation(summary = "Get agent state")
    @GetMapping("/v1/agents/{agentId}/state")
    public Map<String, Object> getAgentState(@PathVariable String agentId) {
        return fullflowService.getAgentState(agentId);
    }
}
