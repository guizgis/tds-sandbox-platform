package io.tds.controlplane;

import io.tds.controlplane.service.FullflowService;
import io.tds.controlplane.service.InitDbService;
import io.tds.controlplane.api.FullflowController;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = FullflowController.class)
@Import(TestSecurityConfig.class)
class FullflowApiContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private FullflowService fullflowService;

    @MockBean
    private InitDbService initDbService;

    @Test
    void sandboxContracts() throws Exception {
        Map<String, Object> sandbox = new HashMap<String, Object>();
        sandbox.put("sandbox_id", "sb-1");
        sandbox.put("status", "running");

        when(fullflowService.listSandboxes(ArgumentMatchers.any())).thenReturn(Collections.singletonList(sandbox));
        when(fullflowService.createSandbox(ArgumentMatchers.anyMap())).thenReturn(sandbox);
        when(fullflowService.getSandbox("sb-1")).thenReturn(sandbox);
        when(fullflowService.adjustSandboxTtl(ArgumentMatchers.eq("sb-1"), ArgumentMatchers.isNull(), ArgumentMatchers.eq(2)))
                .thenReturn(sandbox);
        when(fullflowService.getSandboxDataAccess("sb-1")).thenReturn(Collections.singletonMap("sandbox_id", "sb-1"));

        mockMvc.perform(get("/v1/sandboxes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].sandbox_id").value("sb-1"));

        mockMvc.perform(post("/v1/sandboxes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"demo\",\"tenant_id\":\"tenant-a\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sandbox_id").value("sb-1"));

        mockMvc.perform(get("/v1/sandboxes/sb-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sandbox_id").value("sb-1"));

        mockMvc.perform(patch("/v1/sandboxes/sb-1/ttl")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"delta_hours\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sandbox_id").value("sb-1"));

        mockMvc.perform(get("/v1/sandboxes/sb-1/data-access"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sandbox_id").value("sb-1"));
    }

    @Test
    void acceptanceAndExportContracts() throws Exception {
        Map<String, Object> run = new HashMap<String, Object>();
        run.put("run_id", "run-1");
        when(fullflowService.createAcceptanceRun(ArgumentMatchers.anyMap())).thenReturn(run);
        when(fullflowService.getAcceptanceRun("run-1")).thenReturn(run);

        Map<String, Object> exportResp = new HashMap<String, Object>();
        Map<String, Object> req = new HashMap<String, Object>();
        req.put("request_id", "exp-1");
        exportResp.put("request", req);
        when(fullflowService.createExportRequest(ArgumentMatchers.anyMap())).thenReturn(exportResp);

        mockMvc.perform(post("/v1/acceptance/runs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tenant_id\":\"tenant-a\",\"sandbox_id\":\"sb-1\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.run_id").value("run-1"));

        mockMvc.perform(get("/v1/acceptance/runs/run-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.run_id").value("run-1"));

        mockMvc.perform(post("/v1/exports/requests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tenant_id\":\"tenant-a\",\"sandbox_id\":\"sb-1\",\"run_id\":\"run-1\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.request.request_id").value("exp-1"));
    }

    @Test
    void auditAndAgentContracts() throws Exception {
        Map<String, Object> agentState = new HashMap<String, Object>();
        agentState.put("agent_id", "agent-1");
        agentState.put("degraded", false);
        when(fullflowService.getAgentState("agent-1")).thenReturn(agentState);

        mockMvc.perform(get("/v1/audit/events"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/v1/agents/agent-1/state"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.agent_id").value("agent-1"));
    }
}
