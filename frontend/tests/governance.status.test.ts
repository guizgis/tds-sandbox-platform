import { describe, expect, it } from 'vitest';
import { toHealthStatus } from '../src/modules/governance/model/status';

describe('governance status dictionary', () => {
  it('maps known healthy states', () => {
    expect(toHealthStatus('Enforced')).toBe('healthy');
    expect(toHealthStatus('running')).toBe('healthy');
  });

  it('maps degraded and critical states', () => {
    expect(toHealthStatus('SimulationFailed')).toBe('degraded');
    expect(toHealthStatus('deny')).toBe('critical');
  });
});
