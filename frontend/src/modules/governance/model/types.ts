export interface GovernanceContextValue {
  tenantId: string;
  sandboxId: string;
  taskId: string;
}

export interface GovernanceActionResult {
  id: string;
  title: string;
  status: 'success' | 'error' | 'info';
  message: string;
  timestamp: string;
  retryable?: boolean;
  auditRef?: string;
}

export interface NormalizedError {
  code: string;
  message: string;
}
