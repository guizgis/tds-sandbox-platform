import { Button, Card, Progress, Space, Statistic, Table, Tag } from 'antd';
import { useState } from 'react';
import { governanceApi } from '../api/governanceApi';
import { useGovernanceContext } from '../context/GovernanceContext';
import ActionResultPanel from '../components/ActionResultPanel';
import AuditTraceLink from '../components/AuditTraceLink';
import CommandPanel from '../components/CommandPanel';
import type { GovernanceActionResult } from '../model/types';

export default function SchedulerPage() {
  const { value } = useGovernanceContext();
  const [metrics, setMetrics] = useState<{ warm_hit_p95?: number; pool?: string; fairnessReason?: string }>({});
  const [stateRow, setStateRow] = useState<any>(null);
  const [result, setResult] = useState<GovernanceActionResult | null>(null);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <CommandPanel title="调度治理操作" subtitle="观测 warm 命中和公平性约束。">
        <Space>
          <Button
            onClick={async () => {
              const r = await governanceApi.schedulerAllocate({
                task_id: value.taskId,
                tenant_id: value.tenantId,
                risk_level: 'low',
                latency_target_s: 20,
                runtime_profile: 'cpu',
                priority: 1,
              });
              setMetrics((m) => ({ ...m, warm_hit_p95: r.warm_hit_p95, pool: r.pool }));
              setResult({
                id: 'scheduler-allocate',
                title: '分配完成',
                status: 'success',
                message: `pool=${r.pool}, warm_p95=${r.warm_hit_p95}`,
                timestamp: new Date().toISOString(),
              });
            }}
          >
            执行分配
          </Button>
          <Button
            onClick={async () => {
              const r = await governanceApi.schedulerPreempt({
                winner_tenant: value.tenantId,
                loser_tenant: 'tenant-b',
                winner_running: 1,
                loser_running: 2,
              });
              setMetrics((m) => ({ ...m, fairnessReason: r.allowed ? '符合公平性约束' : '命中公平性限制' }));
              setResult({
                id: 'scheduler-preempt',
                title: '抢占执行完成',
                status: r.allowed ? 'info' : 'error',
                message: `allowed=${r.allowed}`,
                timestamp: new Date().toISOString(),
              });
            }}
          >
            执行抢占
          </Button>
          <Button onClick={async () => setStateRow(await governanceApi.schedulerState(value.tenantId))}>刷新租户状态</Button>
          <AuditTraceLink />
        </Space>
      </CommandPanel>
      <ActionResultPanel result={result} />
      <Card title="Warm 命中可观测性">
        <Space size="large">
          <Statistic title="分配池" value={metrics.pool ?? 'N/A'} />
          <Statistic title="Warm P95(s)" value={metrics.warm_hit_p95 ?? 0} />
          <Progress percent={Math.min(100, ((metrics.warm_hit_p95 ?? 0) / 30) * 100)} status={(metrics.warm_hit_p95 ?? 0) > 30 ? 'exception' : 'success'} />
          {metrics.fairnessReason ? <Tag color="purple">{metrics.fairnessReason}</Tag> : null}
        </Space>
      </Card>
      <Card title="公平性诊断">
        <Table
          rowKey="tenant_id"
          dataSource={stateRow ? [stateRow] : []}
          pagination={false}
          columns={[
            { title: 'Tenant', dataIndex: 'tenant_id' },
            { title: 'Preemption Share', dataIndex: 'preemption_share' },
            { title: 'Running Slots', dataIndex: 'running_slots' },
            { title: 'Constraint', render: () => <Tag color="blue">share &lt;= 20%, min slots &gt;= 1</Tag> },
          ]}
        />
      </Card>
    </Space>
  );
}
