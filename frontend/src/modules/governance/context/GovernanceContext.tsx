import React, { createContext, useContext, useMemo, useState } from 'react';
import type { GovernanceContextValue } from '../model/types';

export const GOVERNANCE_CONTEXT_STORAGE_KEY = 'governance-context-v1';

type GovernanceContextState = {
  value: GovernanceContextValue;
  setValue: (next: Partial<GovernanceContextValue>) => void;
};

const defaultValue: GovernanceContextValue = {
  tenantId: 'tenant-a',
  sandboxId: 'sb-default',
  taskId: 'task-default',
};

const GovernanceContext = createContext<GovernanceContextState | null>(null);

function loadInitial(): GovernanceContextValue {
  return loadGovernanceContextFromStorage();
}

export function loadGovernanceContextFromStorage(): GovernanceContextValue {
  try {
    const raw = localStorage.getItem(GOVERNANCE_CONTEXT_STORAGE_KEY);
    if (!raw) return defaultValue;
    const parsed = JSON.parse(raw) as Partial<GovernanceContextValue>;
    return {
      tenantId: parsed.tenantId || defaultValue.tenantId,
      sandboxId: parsed.sandboxId || defaultValue.sandboxId,
      taskId: parsed.taskId || defaultValue.taskId,
    };
  } catch {
    return defaultValue;
  }
}

export const GovernanceContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [value, setLocalValue] = useState<GovernanceContextValue>(loadInitial);

  const setValue = (next: Partial<GovernanceContextValue>) => {
    setLocalValue((prev) => {
      const merged = { ...prev, ...next };
      localStorage.setItem(GOVERNANCE_CONTEXT_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    });
  };

  const state = useMemo(() => ({ value, setValue }), [value]);
  return <GovernanceContext.Provider value={state}>{children}</GovernanceContext.Provider>;
};

export function useGovernanceContext() {
  const context = useContext(GovernanceContext);
  if (!context) {
    throw new Error('useGovernanceContext must be used within GovernanceContextProvider');
  }
  return context;
}
