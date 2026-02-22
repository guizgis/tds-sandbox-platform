import { Button, Card, Form, Input, InputNumber, Segmented, Space, Table, Tag } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { governanceApi } from '../api/governanceApi';
import ActionResultPanel from '../components/ActionResultPanel';
import AuditTraceLink from '../components/AuditTraceLink';
import CommandPanel from '../components/CommandPanel';
import type { GovernanceActionResult } from '../model/types';

export default function SloGovernancePage() {
  const [rows, setRows] = useState<any[]>([]);
  const [window, setWindow] = useState<'5m' | '1h' | '24h'>('1h');
  const [result, setResult] = useState<GovernanceActionResult | null>(null);

  const load = async () => {
    const data = await governanceApi.listSloConfigs();
    setRows(data || []);
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => rows.map((r) => ({ ...r, activeWindow: window })), [rows, window]);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <CommandPanel title="SLO 治理操作" subtitle="支持窗口化视图与治理动作跟踪。">
        <Form
          layout="inline"
          onFinish={async (v) => {
            try {
              await governanceApi.saveSloConfig({
                tenant_id: v.tenant_id,
                startup_latency_p95_ms: v.startup_latency_p95_ms,
                job_success_rate: v.job_success_rate,
                audit_integrity_rate: v.audit_integrity_rate,
                windows: ['5m', '1h', '24h'],
                continuous_breach_threshold: v.continuous_breach_threshold,
              });
              setResult({
                id: 'save-slo',
                title: 'SLO 已保存',
                status: 'success',
                message: '配置已生效，可执行评估并查看动作回溯。',
                timestamp: new Date().toISOString(),
              });
              await load();
            } catch (e: any) {
              setResult({
                id: 'save-slo',
                title: '保存失败',
                status: 'error',
                message: e?.message ?? '请求失败',
                timestamp: new Date().toISOString(),
                retryable: true,
              });
            }
          }}
        >
          <Form.Item name="tenant_id" rules={[{ required: true }]}><Input placeholder="tenant-a" /></Form.Item>
          <Form.Item name="startup_latency_p95_ms" initialValue={2000}><InputNumber min={100} /></Form.Item>
          <Form.Item name="job_success_rate" initialValue={0.99}><InputNumber min={0} max={1} step={0.01} /></Form.Item>
          <Form.Item name="audit_integrity_rate" initialValue={1}><InputNumber min={0} max={1} step={0.01} /></Form.Item>
          <Form.Item name="continuous_breach_threshold" initialValue={3}><InputNumber min={1} /></Form.Item>
          <Button htmlType="submit" type="primary">保存</Button>
          <Button onClick={() => void load()}>刷新</Button>
          <Button
            onClick={async () => {
              const r = await governanceApi.evaluateSlo({
                tenant_id: 'tenant-a',
                snapshot: { startup_latency_p95_ms: 4000, job_success_rate: 0.95, audit_integrity_rate: 0.98 },
                consecutive_breaches: 3,
              });
              setResult({
                id: 'eval-slo',
                title: 'SLO 评估完成',
                status: r.breached ? 'info' : 'success',
                message: `breached=${r.breached}, actions=${(r.actions || []).join(',')}`,
                timestamp: new Date().toISOString(),
              });
            }}
          >
            执行评估
          </Button>
          <AuditTraceLink />
        </Form>
      </CommandPanel>
      <ActionResultPanel result={result} onRetry={() => void load()} />
      <Card title="窗口化视图" extra={<Segmented options={['5m', '1h', '24h']} value={window} onChange={(v) => setWindow(v as any)} />}>
        <Table
          rowKey="tenant_id"
          pagination={false}
          columns={[
            { title: 'Tenant', dataIndex: 'tenant_id' },
            { title: 'Window', dataIndex: 'activeWindow' },
            { title: 'Latency P95', dataIndex: 'startup_latency_p95_ms' },
            { title: 'Success', dataIndex: 'job_success_rate' },
            { title: 'Threshold', dataIndex: 'continuous_breach_threshold' },
            {
              title: '治理状态',
              render: () => <Tag color="processing">可执行治理</Tag>,
            },
          ]}
          dataSource={filtered}
        />
      </Card>
    </Space>
  );
}
