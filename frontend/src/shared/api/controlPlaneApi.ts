import axios from 'axios';

const baseURL = import.meta.env.VITE_CONTROL_PLANE_API ?? 'http://localhost:8090';

export const cpApi = axios.create({ baseURL, timeout: 10000 });

export async function initControlPlaneDb() {
  const { data } = await cpApi.post('/v1/admin/init-db');
  return data;
}

export async function listSimulations() {
  const { data } = await cpApi.get('/v1/policies/simulations');
  return data;
}

export async function createSimulation(payload: {
  policy_version: string;
  samples: Array<Record<string, unknown>>;
}) {
  const { data } = await cpApi.post('/v1/policies/simulations', payload);
  return data;
}

export async function approveSimulation(simulationId: string) {
  const { data } = await cpApi.post(`/v1/policies/simulations/${simulationId}/approve`);
  return data;
}

export async function listSloConfigs() {
  const { data } = await cpApi.get('/v1/slo/configs');
  return data;
}

export async function saveSloConfig(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/slo/configs', payload);
  return data;
}

export async function evaluateSlo(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/slo/evaluate', payload);
  return data;
}

export async function ingestMeteringEvent(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/metering/events', payload);
  return data;
}

export async function queryBilling(tenantId: string, period: string) {
  const { data } = await cpApi.get('/v1/metering/billing', { params: { tenant_id: tenantId, period } });
  return data;
}

export async function queryQuota(tenantId?: string) {
  const { data } = await cpApi.get('/v1/metering/quota', { params: tenantId ? { tenant_id: tenantId } : {} });
  return data;
}

export async function schedulerAllocate(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/scheduler/allocate', payload);
  return data;
}

export async function schedulerPreempt(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/scheduler/preempt', payload);
  return data;
}

export async function schedulerState(tenantId: string) {
  const { data } = await cpApi.get('/v1/scheduler/state', { params: { tenant_id: tenantId } });
  return data;
}

export async function uploadAgentSnapshot(agentId: string, payload: Record<string, unknown>) {
  const { data } = await cpApi.post(`/v1/agents/${agentId}/snapshot`, payload);
  return data;
}

export async function sendHeartbeat(agentId: string, ok: boolean) {
  const { data } = await cpApi.post(`/v1/agents/${agentId}/heartbeat`, { ok });
  return data;
}

export async function authorizeTask(agentId: string, payload: Record<string, unknown>) {
  const { data } = await cpApi.post(`/v1/agents/${agentId}/authorize`, payload);
  return data;
}

export async function submitBackfill(agentId: string, events: Array<Record<string, unknown>>) {
  const { data } = await cpApi.post(`/v1/agents/${agentId}/backfill`, { events });
  return data;
}

export async function getAgentState(agentId: string) {
  const { data } = await cpApi.get(`/v1/agents/${agentId}/state`);
  return data;
}

export async function createAcceptanceRun(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/acceptance/runs', payload);
  return data;
}

export async function getAcceptanceRun(runId: string) {
  const { data } = await cpApi.get(`/v1/acceptance/runs/${runId}`);
  return data;
}

export async function onboardingPrecheck(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/onboarding/precheck', payload);
  return data;
}

export async function onboardingBind(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/onboarding/bind', payload);
  return data;
}

export async function completeDevelopment(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/development/complete', payload);
  return data;
}

export async function createExportRequest(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/exports/requests', payload);
  return data;
}

export async function approveExportRequest(requestId: string, payload: Record<string, unknown>) {
  const { data } = await cpApi.post(`/v1/exports/requests/${requestId}/approve`, payload);
  return data;
}

export async function executeExport(payload: Record<string, unknown>) {
  const { data } = await cpApi.post('/v1/exports/execute', payload);
  return data;
}

export async function retryExport(requestId: string, payload: Record<string, unknown>) {
  const { data } = await cpApi.post(`/v1/exports/requests/${requestId}/retry`, payload);
  return data;
}

export async function getAuditChain(runId: string) {
  const { data } = await cpApi.get('/v1/audit/chain', { params: { run_id: runId } });
  return data;
}

export async function getMigrationGateReport() {
  const { data } = await cpApi.get('/v1/migration/gate-report');
  return data;
}

export async function getMigrationRuntimeOwnership() {
  const { data } = await cpApi.get('/v1/migration/runtime-ownership');
  return data;
}
