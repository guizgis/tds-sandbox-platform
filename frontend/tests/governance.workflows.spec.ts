// UI workflow test skeleton for governance critical paths.
// Intended for Playwright/Jest DOM runner in CI.

describe('governance critical workflows', () => {
  it('sandbox runtime list and create path uses live control-plane APIs', () => {
    // 1) Navigate /sandboxes and verify rows come from /v1/sandboxes
    // 2) Navigate /sandboxes/new and submit form
    // 3) Assert list refresh shows returned sandbox_id and status
  });

  it('fullflow acceptance workspace can complete create->onboard->develop->export loop', () => {
    // 1) Navigate /governance/acceptance
    // 2) Click "创建验收实例" and confirm stage "环境创建" is succeeded
    // 3) Click "执行预检" and "执行绑定"
    // 4) Click "完成开发阶段"
    // 5) Click "提交导出申请" -> "审批导出申请" -> "执行导出"
    // 6) Assert Gate status is ready and ActionResultPanel contains audit link
  });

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

  it('audit log and result approval pages render live workflow data', () => {
    // 1) Navigate /audit and filter by run_id
    // 2) Navigate /audit/results and open an export request detail
    // 3) Approve/reject and assert audit_event_id is returned
  });
});
