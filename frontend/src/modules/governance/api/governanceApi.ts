import {
  approveSimulation,
  authorizeTask,
  approveExportRequest,
  completeDevelopment,
  createAcceptanceRun,
  createExportRequest,
  createSimulation,
  executeExport,
  getAcceptanceRun,
  getMigrationGateReport,
  getMigrationRuntimeOwnership,
  getAuditChain,
  evaluateSlo,
  getAgentState,
  ingestMeteringEvent,
  listSimulations,
  listSloConfigs,
  onboardingBind,
  onboardingPrecheck,
  queryBilling,
  queryQuota,
  retryExport,
  saveSloConfig,
  schedulerAllocate,
  schedulerPreempt,
  schedulerState,
  sendHeartbeat,
  submitBackfill,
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
  onboardingPrecheck: (payload: Record<string, unknown>) => withErrorNormalization(() => onboardingPrecheck(payload)),
  onboardingBind: (payload: Record<string, unknown>) => withErrorNormalization(() => onboardingBind(payload)),
  completeDevelopment: (payload: Record<string, unknown>) => withErrorNormalization(() => completeDevelopment(payload)),
  createExportRequest: (payload: Record<string, unknown>) => withErrorNormalization(() => createExportRequest(payload)),
  approveExportRequest: (requestId: string, payload: Record<string, unknown>) =>
    withErrorNormalization(() => approveExportRequest(requestId, payload)),
  executeExport: (payload: Record<string, unknown>) => withErrorNormalization(() => executeExport(payload)),
  retryExport: (requestId: string, payload: Record<string, unknown>) =>
    withErrorNormalization(() => retryExport(requestId, payload)),
  getAuditChain: (runId: string) => withErrorNormalization(() => getAuditChain(runId)),
  getMigrationGateReport: () => withErrorNormalization(() => getMigrationGateReport()),
  getMigrationRuntimeOwnership: () => withErrorNormalization(() => getMigrationRuntimeOwnership()),
};
