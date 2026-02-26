import {
  adjustSandboxTtl,
  createSandbox,
  approveSimulation,
  authorizeTask,
  approveExportRequest,
  completeDevelopment,
  createAcceptanceRun,
  createExportRequest,
  createSimulation,
  executeExport,
  getAcceptanceSummary,
  getAcceptanceRun,
  getSandboxDataAccess,
  getSandbox,
  getMigrationGateReport,
  getMigrationRuntimeOwnership,
  getAuditChain,
  evaluateSlo,
  getAgentState,
  ingestMeteringEvent,
  listAuditEvents,
  listAcceptanceRuns,
  listDatasets,
  listExportRequests,
  listSandboxes,
  listSimulations,
  listSloConfigs,
  onboardingBind,
  onboardingPrecheck,
  queryBilling,
  queryQuota,
  rejectExportRequest,
  retryExport,
  saveSloConfig,
  schedulerAllocate,
  schedulerPreempt,
  schedulerState,
  sendHeartbeat,
  submitBackfill,
  terminateSandbox,
  uploadAgentSnapshot,
} from '../../../shared/api/controlPlaneApi';
import type { NormalizedError } from '../model/types';

export async function withErrorNormalization<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err: unknown) {
    const e = err as { response?: { status?: number; data?: { error?: string } }; message?: string };
    const normalized: NormalizedError = {
      code: String(e.response?.status ?? 'UNKNOWN'),
      message: e.response?.data?.error ?? e.message ?? '请求失败',
    };
    throw normalized;
  }
}

export const governanceApi = {
  listSandboxes: (tenantId?: string) => withErrorNormalization(() => listSandboxes(tenantId)),
  createSandbox: (payload: Record<string, unknown>) => withErrorNormalization(() => createSandbox(payload)),
  getSandbox: (sandboxId: string) => withErrorNormalization(() => getSandbox(sandboxId)),
  getSandboxDataAccess: (sandboxId: string) => withErrorNormalization(() => getSandboxDataAccess(sandboxId)),
  adjustSandboxTtl: (sandboxId: string, payload: { ttl_hours?: number; delta_hours?: number }) =>
    withErrorNormalization(() => adjustSandboxTtl(sandboxId, payload)),
  terminateSandbox: (sandboxId: string) => withErrorNormalization(() => terminateSandbox(sandboxId)),
  listDatasets: (tenantId?: string) => withErrorNormalization(() => listDatasets(tenantId)),
  listSimulations: () => withErrorNormalization(() => listSimulations()),
  createSimulation: (payload: Parameters<typeof createSimulation>[0]) => withErrorNormalization(() => createSimulation(payload)),
  approveSimulation: (simulationId: string) => withErrorNormalization(() => approveSimulation(simulationId)),
  listSloConfigs: () => withErrorNormalization(() => listSloConfigs()),
  saveSloConfig: (payload: Record<string, unknown>) => withErrorNormalization(() => saveSloConfig(payload)),
  evaluateSlo: (payload: Record<string, unknown>) => withErrorNormalization(() => evaluateSlo(payload)),
  ingestMeteringEvent: (payload: Record<string, unknown>) => withErrorNormalization(() => ingestMeteringEvent(payload)),
  queryBilling: (tenantId: string, period: string) => withErrorNormalization(() => queryBilling(tenantId, period)),
  queryQuota: (tenantId?: string) => withErrorNormalization(() => queryQuota(tenantId)),
  schedulerAllocate: (payload: Record<string, unknown>) => withErrorNormalization(() => schedulerAllocate(payload)),
  schedulerPreempt: (payload: Record<string, unknown>) => withErrorNormalization(() => schedulerPreempt(payload)),
  schedulerState: (tenantId: string) => withErrorNormalization(() => schedulerState(tenantId)),
  uploadAgentSnapshot: (agentId: string, payload: Record<string, unknown>) =>
    withErrorNormalization(() => uploadAgentSnapshot(agentId, payload)),
  sendHeartbeat: (agentId: string, ok: boolean) => withErrorNormalization(() => sendHeartbeat(agentId, ok)),
  authorizeTask: (agentId: string, payload: Record<string, unknown>) =>
    withErrorNormalization(() => authorizeTask(agentId, payload)),
  submitBackfill: (agentId: string, events: Array<Record<string, unknown>>) =>
    withErrorNormalization(() => submitBackfill(agentId, events)),
  getAgentState: (agentId: string) => withErrorNormalization(() => getAgentState(agentId)),
  createAcceptanceRun: (payload: Record<string, unknown>) => withErrorNormalization(() => createAcceptanceRun(payload)),
  getAcceptanceRun: (runId: string) => withErrorNormalization(() => getAcceptanceRun(runId)),
  listAcceptanceRuns: (params?: { tenant_id?: string; sandbox_id?: string }) =>
    withErrorNormalization(() => listAcceptanceRuns(params)),
  onboardingPrecheck: (payload: Record<string, unknown>) => withErrorNormalization(() => onboardingPrecheck(payload)),
  onboardingBind: (payload: Record<string, unknown>) => withErrorNormalization(() => onboardingBind(payload)),
  completeDevelopment: (payload: Record<string, unknown>) => withErrorNormalization(() => completeDevelopment(payload)),
  createExportRequest: (payload: Record<string, unknown>) => withErrorNormalization(() => createExportRequest(payload)),
  listExportRequests: (params?: { tenant_id?: string; status?: string }) =>
    withErrorNormalization(() => listExportRequests(params)),
  approveExportRequest: (requestId: string, payload: Record<string, unknown>) =>
    withErrorNormalization(() => approveExportRequest(requestId, payload)),
  rejectExportRequest: (requestId: string, payload: Record<string, unknown>) =>
    withErrorNormalization(() => rejectExportRequest(requestId, payload)),
  executeExport: (payload: Record<string, unknown>) => withErrorNormalization(() => executeExport(payload)),
  retryExport: (requestId: string, payload: Record<string, unknown>) =>
    withErrorNormalization(() => retryExport(requestId, payload)),
  listAuditEvents: (params?: { tenant_id?: string; sandbox_id?: string; run_id?: string; event_id?: string }) =>
    withErrorNormalization(() => listAuditEvents(params)),
  getAuditChain: (runId: string) => withErrorNormalization(() => getAuditChain(runId)),
  getAcceptanceSummary: (params?: { tenant_id?: string; sandbox_id?: string }) =>
    withErrorNormalization(() => getAcceptanceSummary(params)),
  getMigrationGateReport: () => withErrorNormalization(() => getMigrationGateReport()),
  getMigrationRuntimeOwnership: () => withErrorNormalization(() => getMigrationRuntimeOwnership()),
};
