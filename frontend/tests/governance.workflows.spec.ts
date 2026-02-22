// UI workflow test skeleton for governance critical paths.
// Intended for Playwright/Jest DOM runner in CI.

describe('governance critical workflows', () => {
  it('policy simulation approval path shows result feedback and audit link', () => {
    // 1) Navigate /governance/policy
    // 2) Trigger create simulation
    // 3) Approve one simulation
    // 4) Assert ActionResultPanel and AuditTraceLink are visible
  });

  it('slo evaluate path renders action state under selected window', () => {
    // 1) Navigate /governance/slo
    // 2) Select 1h window
    // 3) Execute evaluate
    // 4) Assert result panel shows breached/actions
  });

  it('shows normalized error message on failed API action', () => {
    // 1) Mock API 500 response
    // 2) Trigger governance action
    // 3) Assert normalized message from governanceApi adapter
  });
});
