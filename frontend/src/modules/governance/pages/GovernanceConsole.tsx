import React, { useState } from 'react';
import { Alert, Button, Card, Descriptions, Form, Input, InputNumber, message, Space, Table, Tabs, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  approveSimulation,
  authorizeTask,
  createSimulation,
  evaluateSlo,
  getAgentState,
  ingestMeteringEvent,
  initControlPlaneDb,
  listSimulations,
  listSloConfigs,
  queryBilling,
  queryQuota,
  saveSloConfig,
  schedulerAllocate,
  schedulerPreempt,
  sendHeartbeat,
  submitBackfill,
  uploadAgentSnapshot,
} from '../../../shared/api/controlPlaneApi';

const GovernanceConsole: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [simulations, setSimulations] = useState<any[]>([]);
  const [sloConfigs, setSloConfigs] = useState<any[]>([]);
  const [quota, setQuota] = useState<any[]>([]);
  const [billing, setBilling] = useState<any>();
  const [agentState, setAgentState] = useState<any>();

  const simulationColumns: ColumnsType<any> = [
    { title: 'Simulation ID', dataIndex: 'simulation_id', key: 'simulation_id' },
    { title: 'Policy Version', dataIndex: 'policy_version', key: 'policy_version' },
    { title: 'Coverage', dataIndex: 'coverage', key: 'coverage', render: (v) => `${(v * 100).toFixed(1)}%` },
    { title: 'False Block', dataIndex: 'false_block_rate', key: 'false_block_rate', render: (v) => `${(v * 100).toFixed(2)}%` },
    {
      title: 'State',
      dataIndex: 'state',
      key: 'state',
      render: (v) => <Tag color={v === 'Enforced' ? 'green' : v === 'SimulationFailed' ? 'red' : 'blue'}>{v}</Tag>,
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, row) => (
        <Button size="small" onClick={async () => {
          await approveSimulation(row.simulation_id);
          message.success('仿真已审批');
          await reloadSimulations();
        }}>
          审批
        </Button>
      ),
    },
  ];

  const reloadSimulations = async () => {
    const data = await listSimulations();
    setSimulations(data);
  };

  const reloadSlo = async () => {
    const data = await listSloConfigs();
    setSloConfigs(data);
  };

  const reloadQuota = async () => {
    const data = await queryQuota();
    setQuota(data);
  };

  return (
    <div className="space-y-4">
      <Alert
        type="info"
        message="控制平面治理台"
        description="已接线策略仿真、SLO、计量、调度、Agent 韧性，所有操作调用后端 API 并写入 PostgreSQL。"
        showIcon
      />

      <Space>
        <Button
          type="primary"
          loading={loading}
          onClick={async () => {
            setLoading(true);
            try {
              await initControlPlaneDb();
              message.success('数据库与 schema 初始化完成');
            } finally {
              setLoading(false);
            }
          }}
        >
          初始化数据库
        </Button>
      </Space>

      <Tabs
        items={[
          {
            key: 'policy',
            label: '策略仿真',
            children: (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Card title="创建仿真">
                  <Button
                    onClick={async () => {
                      await createSimulation({
                        policy_version: 'v1',
                        samples: Array.from({ length: 20 }).map((_, i) => ({
                          matched: i % 20 !== 0,
                          false_block: i % 40 === 0,
                          impacted: i % 6 === 0,
                          decision: i % 5 === 0 ? 'DENY' : 'ALLOW',
                        })),
                      });
                      message.success('仿真已创建');
                      await reloadSimulations();
                    }}
                  >
                    生成示例仿真
                  </Button>
                  <Button style={{ marginLeft: 8 }} onClick={reloadSimulations}>刷新列表</Button>
                </Card>
                <Table rowKey="simulation_id" columns={simulationColumns} dataSource={simulations} pagination={false} />
              </Space>
            ),
          },
          {
            key: 'slo',
            label: 'SLO 治理',
            children: (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Card title="租户 SLO 配置">
                  <Form
                    layout="inline"
                    onFinish={async (v) => {
                      await saveSloConfig({
                        tenant_id: v.tenant_id,
                        startup_latency_p95_ms: v.startup_latency_p95_ms,
                        job_success_rate: v.job_success_rate,
                        audit_integrity_rate: v.audit_integrity_rate,
                        windows: ['5m', '1h', '24h'],
                        continuous_breach_threshold: v.continuous_breach_threshold,
                      });
                      message.success('SLO 已保存');
                      await reloadSlo();
                    }}
                  >
                    <Form.Item name="tenant_id" rules={[{ required: true }]}><Input placeholder="tenant-a" /></Form.Item>
                    <Form.Item name="startup_latency_p95_ms" initialValue={2000}><InputNumber min={100} /></Form.Item>
                    <Form.Item name="job_success_rate" initialValue={0.99}><InputNumber min={0} max={1} step={0.01} /></Form.Item>
                    <Form.Item name="audit_integrity_rate" initialValue={1}><InputNumber min={0} max={1} step={0.01} /></Form.Item>
                    <Form.Item name="continuous_breach_threshold" initialValue={3}><InputNumber min={1} /></Form.Item>
                    <Button htmlType="submit" type="primary">保存</Button>
                    <Button onClick={reloadSlo}>刷新</Button>
                    <Button onClick={async () => {
                      const r = await evaluateSlo({
                        tenant_id: 'tenant-a',
                        snapshot: { startup_latency_p95_ms: 4000, job_success_rate: 0.95, audit_integrity_rate: 0.98 },
                        consecutive_breaches: 3,
                      });
                      message.info(`违约=${r.breached}, 动作=${(r.actions || []).join(',')}`);
                    }}>触发一次评估</Button>
                  </Form>
                </Card>
                <Table rowKey="tenant_id" columns={[
                  { title: 'Tenant', dataIndex: 'tenant_id' },
                  { title: 'Latency P95(ms)', dataIndex: 'startup_latency_p95_ms' },
                  { title: 'Success', dataIndex: 'job_success_rate' },
                  { title: 'Audit', dataIndex: 'audit_integrity_rate' },
                  { title: 'Threshold', dataIndex: 'continuous_breach_threshold' },
                ]} dataSource={sloConfigs} pagination={false} />
              </Space>
            ),
          },
          {
            key: 'metering',
            label: '计量账单',
            children: (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Card title="写入计量事件">
                  <Button onClick={async () => {
                    await ingestMeteringEvent({
                      event_id: `evt-${Date.now()}`,
                      schema_version: 'v1',
                      tenant_id: 'tenant-a',
                      task_id: 'task-001',
                      event_type: 'cpu_seconds',
                      occurred_at: new Date().toISOString(),
                      trace_id: `tr-${Date.now()}`,
                      value: 30,
                      unit: 'seconds',
                      metadata: { source: 'console' },
                    });
                    message.success('计量事件已写入');
                    await reloadQuota();
                  }}>写入示例事件</Button>
                  <Button style={{ marginLeft: 8 }} onClick={reloadQuota}>刷新用量</Button>
                  <Button style={{ marginLeft: 8 }} onClick={async () => {
                    const b = await queryBilling('tenant-a', new Date().toISOString().slice(0, 7));
                    setBilling(b);
                  }}>查询账单</Button>
                </Card>
                <Table rowKey={(r) => `${r.tenant_id}-${r.event_type}`} columns={[
                  { title: 'Tenant', dataIndex: 'tenant_id' },
                  { title: 'Event Type', dataIndex: 'event_type' },
                  { title: 'Total', dataIndex: 'total' },
                ]} dataSource={quota} pagination={false} />
                {billing && (
                  <Card title="账单视图">
                    <Descriptions column={2}>
                      <Descriptions.Item label="租户">{billing.tenant_id}</Descriptions.Item>
                      <Descriptions.Item label="账期">{billing.period}</Descriptions.Item>
                      <Descriptions.Item label="口径版本">{billing.aggregation_version}</Descriptions.Item>
                      <Descriptions.Item label="总量">{billing.total_value}</Descriptions.Item>
                    </Descriptions>
                  </Card>
                )}
              </Space>
            ),
          },
          {
            key: 'scheduler',
            label: '分级调度',
            children: (
              <Card title="调度与抢占">
                <Space>
                  <Button onClick={async () => {
                    const r = await schedulerAllocate({
                      task_id: `task-${Date.now()}`,
                      tenant_id: 'tenant-a',
                      risk_level: 'low',
                      latency_target_s: 20,
                      runtime_profile: 'cpu',
                      priority: 1,
                    });
                    message.success(`分配池: ${r.pool}, warm P95: ${r.warm_hit_p95}`);
                  }}>执行分配</Button>
                  <Button onClick={async () => {
                    const r = await schedulerPreempt({ winner_tenant: 'tenant-a', loser_tenant: 'tenant-b', winner_running: 1, loser_running: 2 });
                    message.info(`抢占结果: ${r.allowed}`);
                  }}>执行抢占</Button>
                </Space>
              </Card>
            ),
          },
          {
            key: 'agent',
            label: 'Agent 韧性',
            children: (
              <Card title="Agent 快照/降级/补报">
                <Space wrap>
                  <Button onClick={async () => {
                    await uploadAgentSnapshot('org-agent-01', { version: 'v1', policy: { allow: true }, ttl_seconds: 300 });
                    message.success('快照已下发');
                  }}>下发快照</Button>
                  <Button onClick={async () => {
                    const r = await sendHeartbeat('org-agent-01', false);
                    message.info(`degraded=${r.degraded}, failures=${r.heartbeat_failures}`);
                  }}>心跳失败</Button>
                  <Button onClick={async () => {
                    const r = await authorizeTask('org-agent-01', { risk_level: 'high', authorized: true });
                    message.info(`高风险授权结果: ${r.allowed}`);
                  }}>校验高风险任务</Button>
                  <Button onClick={async () => {
                    const r = await submitBackfill('org-agent-01', [
                      { event_id: 'bf-1', type: 'audit' },
                      { event_id: 'bf-1', type: 'audit' },
                    ]);
                    message.info(`accepted=${r.accepted}, duplicates=${r.duplicates}`);
                  }}>提交补报</Button>
                  <Button onClick={async () => {
                    const r = await getAgentState('org-agent-01');
                    setAgentState(r);
                  }}>刷新 Agent 状态</Button>
                </Space>
                {agentState && (
                  <Card size="small" style={{ marginTop: 12 }}>
                    <pre className="text-xs">{JSON.stringify(agentState, null, 2)}</pre>
                  </Card>
                )}
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
};

export default GovernanceConsole;
