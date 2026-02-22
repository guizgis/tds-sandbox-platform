import { Button, Card, Col, Descriptions, Input, Row, Space, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import ActionResultPanel from '../components/ActionResultPanel';
import CommandPanel from '../components/CommandPanel';
import { useGovernanceContext } from '../context/GovernanceContext';
import { governanceApi } from '../api/governanceApi';
import type { GovernanceActionResult } from '../model/types';

type AcceptanceRun = {
  run_id: string;
  status: string;
  gate_status: string;
  criteria_unmet: string[];
  stages: Record<string, { state: string; failure_reason?: string | null }>;
  reconciliation_needed?: boolean;
};

const stageLabels: Record<string, string> = {
  environment_ready: '环境创建',
  data_onboarded: '数据接入',
  development_completed: '数据开发',
  export_completed: '结果导出',
};

export default function AcceptanceFlowPage() {
  const { value } = useGovernanceContext();
  const [run, setRun] = useState<AcceptanceRun | null>(null);
  const [requestId, setRequestId] = useState<string>('');
  const [policyVersion, setPolicyVersion] = useState('v1');
  const [inputHash, setInputHash] = useState('hash-demo');
  const [datasetId, setDatasetId] = useState('dataset-1');
  const [result, setResult] = useState<GovernanceActionResult | null>(null);

  const basePayload = useMemo(
    () => ({
      tenant_id: value.tenantId,
      sandbox_id: value.sandboxId,
      run_id: run?.run_id,
      policy_version: policyVersion,
      input_hash: inputHash,
    }),
    [value.tenantId, value.sandboxId, run?.run_id, policyVersion, inputHash],
  );

  const setSuccess = (title: string, message: string, auditRef?: string) =>
    setResult({ id: crypto.randomUUID(), title, message, status: 'success', timestamp: new Date().toISOString(), auditRef });
  const setError = (title: string, message: string, retryable = false) =>
    setResult({ id: crypto.randomUUID(), title, message, status: 'error', timestamp: new Date().toISOString(), retryable });

  async function refreshRun(runId: string) {
    const latest = await governanceApi.getAcceptanceRun(runId);
    setRun(latest);
  }

  async function createRun() {
    try {
      const created = await governanceApi.createAcceptanceRun({
        tenant_id: value.tenantId,
        sandbox_id: value.sandboxId,
        environment_assertions: { runtime: true, network: true, egress: true },
      });
      setRun(created);
      setSuccess('验收实例已创建', `run_id=${created.run_id}`);
    } catch (err) {
      setError('创建失败', (err as { message?: string }).message ?? '创建验收实例失败');
    }
  }

  async function doPrecheck() {
    if (!run) return;
    try {
      const resp = await governanceApi.onboardingPrecheck({ ...basePayload, dataset_id: datasetId });
      setSuccess('预检通过', `dataset=${datasetId}`, `/audit/logs?event_id=${resp.audit_event_id}`);
      await refreshRun(run.run_id);
    } catch (err) {
      setError('预检失败', (err as { message?: string }).message ?? 'onboarding precheck 失败', true);
    }
  }

  async function doBind() {
    if (!run) return;
    try {
      const resp = await governanceApi.onboardingBind({ ...basePayload, dataset_id: datasetId });
      setSuccess('数据接入完成', `run=${run.run_id}`, `/audit/logs?event_id=${resp.audit_event_id}`);
      await refreshRun(run.run_id);
    } catch (err) {
      setError('接入失败', (err as { message?: string }).message ?? 'onboarding bind 失败', true);
    }
  }

  async function completeDev() {
    if (!run) return;
    try {
      const resp = await governanceApi.completeDevelopment({ ...basePayload, units: 2 });
      setSuccess('数据开发完成', `units=2`, `/audit/logs?event_id=${resp.audit_event_id}`);
      await refreshRun(run.run_id);
    } catch (err) {
      setError('开发阶段失败', (err as { message?: string }).message ?? 'development complete 失败', true);
    }
  }

  async function createExport() {
    if (!run) return;
    try {
      const resp = await governanceApi.createExportRequest({ ...basePayload, idempotency_key: `${run.run_id}-export` });
      const id = resp.request.request_id as string;
      setRequestId(id);
      setSuccess('导出申请已提交', `request_id=${id}`, `/audit/logs?event_id=${resp.audit_event_id}`);
    } catch (err) {
      setError('导出申请失败', (err as { message?: string }).message ?? 'create export request 失败');
    }
  }

  async function approveExport() {
    if (!requestId) return;
    try {
      const resp = await governanceApi.approveExportRequest(requestId, {
        tenant_id: value.tenantId,
        sandbox_id: value.sandboxId,
        approval_ref: `APR-${Date.now()}`,
        policy_version: policyVersion,
        input_hash: inputHash,
      });
      setSuccess('审批完成', `approval_ref=${resp.request.approval_ref}`, `/audit/logs?event_id=${resp.audit_event_id}`);
    } catch (err) {
      setError('审批失败', (err as { message?: string }).message ?? 'approve export 失败');
    }
  }

  async function execute() {
    if (!requestId || !run) return;
    try {
      const resp = await governanceApi.executeExport({ request_id: requestId, policy_version: policyVersion, input_hash: inputHash });
      setSuccess('导出执行完成', `receipt=${resp.request.execution_receipt_id}`, `/audit/logs?event_id=${resp.audit_event_id}`);
      await refreshRun(run.run_id);
    } catch (err) {
      setError('导出执行失败', (err as { message?: string }).message ?? 'execute export 失败', true);
    }
  }

  async function retryExecute() {
    if (!requestId || !run) return;
    try {
      const resp = await governanceApi.retryExport(requestId, { policy_version: policyVersion, input_hash: inputHash, force_fail: false });
      setSuccess('重试完成', `status=${resp.status}`, `/audit/logs?event_id=${resp.audit_event_id}`);
      await refreshRun(run.run_id);
    } catch (err) {
      setError('重试失败', (err as { message?: string }).message ?? 'retry export 失败');
    }
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Typography.Title level={5} style={{ margin: 0 }}>
        全流程验收
      </Typography.Title>
      <Card>
        <Space wrap>
          <Input value={policyVersion} onChange={(e) => setPolicyVersion(e.target.value)} addonBefore="policy_version" />
          <Input value={inputHash} onChange={(e) => setInputHash(e.target.value)} addonBefore="input_hash" />
          <Input value={datasetId} onChange={(e) => setDatasetId(e.target.value)} addonBefore="dataset_id" />
          <Button type="primary" onClick={createRun}>
            创建验收实例
          </Button>
          {run ? (
            <Tag color={run.gate_status === 'ready' ? 'success' : 'warning'}>
              Gate: {run.gate_status}
            </Tag>
          ) : null}
        </Space>
      </Card>

      {run ? (
        <Card title="阶段状态">
          <Descriptions column={1} size="small">
            {Object.entries(run.stages).map(([key, value]) => (
              <Descriptions.Item key={key} label={stageLabels[key] ?? key}>
                <Tag color={value.state === 'succeeded' ? 'success' : value.state === 'failed' ? 'error' : 'default'}>
                  {value.state}
                </Tag>
                {value.failure_reason ? <Typography.Text type="danger"> {value.failure_reason}</Typography.Text> : null}
              </Descriptions.Item>
            ))}
            <Descriptions.Item label="阻塞项">{(run.criteria_unmet || []).join(', ') || '无'}</Descriptions.Item>
          </Descriptions>
        </Card>
      ) : null}

      <Row gutter={[12, 12]}>
        <Col xs={24} md={8}>
          <CommandPanel title="数据接入" subtitle="预检 + 绑定">
            <Button onClick={doPrecheck} disabled={!run}>
              执行预检
            </Button>
            <Button onClick={doBind} disabled={!run}>
              执行绑定
            </Button>
          </CommandPanel>
        </Col>
        <Col xs={24} md={8}>
          <CommandPanel title="数据开发" subtitle="标记开发阶段完成">
            <Button onClick={completeDev} disabled={!run}>
              完成开发阶段
            </Button>
          </CommandPanel>
        </Col>
        <Col xs={24} md={8}>
          <CommandPanel title="结果导出" subtitle="申请 + 审批 + 执行">
            <Button onClick={createExport} disabled={!run}>
              提交导出申请
            </Button>
            <Button onClick={approveExport} disabled={!requestId}>
              审批导出申请
            </Button>
            <Button onClick={execute} disabled={!requestId}>
              执行导出
            </Button>
            <Button onClick={retryExecute} disabled={!requestId}>
              重试导出
            </Button>
          </CommandPanel>
        </Col>
      </Row>

      <ActionResultPanel result={result} onRetry={result?.retryable ? retryExecute : undefined} />
    </Space>
  );
}
