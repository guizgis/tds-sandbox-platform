package io.tds.controlplane;

import io.tds.controlplane.model.AuditEventEntity;
import io.tds.controlplane.model.MeteringEventEntity;
import io.tds.controlplane.model.PolicySimulationEntity;
import io.tds.controlplane.api.GovernanceController;
import io.tds.controlplane.api.HealthController;
import io.tds.controlplane.service.GovernanceService;
import io.tds.controlplane.service.InitDbService;
import io.tds.controlplane.service.MigrationGovernanceService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {GovernanceController.class, HealthController.class})
@Import(TestSecurityConfig.class)
class GovernanceApiContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private GovernanceService governanceService;

    @MockBean
    private MigrationGovernanceService migrationGovernanceService;

    @MockBean
    private InitDbService initDbService;

    @Test
    void healthEndpointContract() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void policySimulationContract() throws Exception {
        PolicySimulationEntity entity = new PolicySimulationEntity();
        entity.setSimulationId("sim-1");
        entity.setState("SIMULATION");
        when(governanceService.listSimulations()).thenReturn(Collections.singletonList(entity));
        when(governanceService.createSimulation(ArgumentMatchers.anyMap())).thenReturn(entity);

        mockMvc.perform(get("/v1/policies/simulations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].simulationId").value("sim-1"));

        mockMvc.perform(post("/v1/policies/simulations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"policy_version\":\"v1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.simulationId").value("sim-1"));
    }

    @Test
    void meteringAndAuditContracts() throws Exception {
        Map<String, Object> ok = new HashMap<String, Object>();
        ok.put("inserted", true);
        when(governanceService.saveMetering(ArgumentMatchers.any(MeteringEventEntity.class))).thenReturn(ok);
        when(governanceService.saveAudit(ArgumentMatchers.any(AuditEventEntity.class))).thenReturn(ok);

        mockMvc.perform(post("/v1/metering/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tenantId\":\"tenant-a\",\"taskId\":\"t-1\",\"eventType\":\"cpu_seconds\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.inserted").value(true));

        mockMvc.perform(post("/v1/audit/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tenantId\":\"tenant-a\",\"sandboxId\":\"sb-1\",\"eventType\":\"test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.inserted").value(true));
    }

    @Test
    void migrationDashboardContracts() throws Exception {
        Map<String, Object> gate = new HashMap<String, Object>();
        gate.put("approved", true);
        Map<String, Object> ownership = new HashMap<String, Object>();
        ownership.put("generated_at", "2026-02-22T10:00:00Z");
        when(migrationGovernanceService.latestGateReport()).thenReturn(gate);
        when(migrationGovernanceService.runtimeOwnershipOverview()).thenReturn(ownership);

        mockMvc.perform(get("/v1/migration/gate-report"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approved").value(true));

        mockMvc.perform(get("/v1/migration/runtime-ownership"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.generated_at").value("2026-02-22T10:00:00Z"));
    }
}
