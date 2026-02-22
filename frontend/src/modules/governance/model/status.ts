export type HealthStatus = 'healthy' | 'degraded' | 'critical' | 'unknown';
export type RiskLevel = 'low' | 'medium' | 'high';
export type ActionState = 'idle' | 'running' | 'success' | 'failed';

export const healthMeta: Record<HealthStatus, { label: string; color: string }> = {
  healthy: { label: '健康', color: 'green' },
  degraded: { label: '降级', color: 'orange' },
  critical: { label: '严重', color: 'red' },
  unknown: { label: '未知', color: 'default' },
};

export const riskMeta: Record<RiskLevel, { label: string; color: string }> = {
  low: { label: '低风险', color: 'green' },
  medium: { label: '中风险', color: 'gold' },
  high: { label: '高风险', color: 'red' },
};

export function toHealthStatus(input?: string | null): HealthStatus {
  if (!input) return 'unknown';
  const lower = input.toLowerCase();
  if (lower.includes('enforced') || lower.includes('ok') || lower.includes('running') || lower.includes('false')) {
    return 'healthy';
  }
  if (lower.includes('degraded') || lower.includes('simulationfailed')) {
    return 'degraded';
  }
  if (lower.includes('failed') || lower.includes('deny') || lower.includes('error')) {
    return 'critical';
  }
  return 'unknown';
}
