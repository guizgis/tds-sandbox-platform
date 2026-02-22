import { describe, expect, it } from 'vitest';
import {
  GOVERNANCE_CONTEXT_STORAGE_KEY,
  loadGovernanceContextFromStorage,
} from '../src/modules/governance/context/GovernanceContext';

describe('governance context persistence', () => {
  it('loads defaults if storage is empty', () => {
    localStorage.removeItem(GOVERNANCE_CONTEXT_STORAGE_KEY);
    const ctx = loadGovernanceContextFromStorage();
    expect(ctx.tenantId).toBe('tenant-a');
  });

  it('loads persisted values', () => {
    localStorage.setItem(
      GOVERNANCE_CONTEXT_STORAGE_KEY,
      JSON.stringify({ tenantId: 'tenant-z', sandboxId: 'sb-2', taskId: 'task-2' }),
    );
    const ctx = loadGovernanceContextFromStorage();
    expect(ctx.tenantId).toBe('tenant-z');
    expect(ctx.sandboxId).toBe('sb-2');
    expect(ctx.taskId).toBe('task-2');
  });
});
