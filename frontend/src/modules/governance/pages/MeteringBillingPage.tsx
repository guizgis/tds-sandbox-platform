import { Button, Card, Descriptions, Input, Space, Table, Tag } from 'antd';
import { useState } from 'react';
import { governanceApi } from '../api/governanceApi';
import { useGovernanceContext } from '../context/GovernanceContext';
import ActionResultPanel from '../components/ActionResultPanel';
import AuditTraceLink from '../components/AuditTraceLink';
import CommandPanel from '../components/CommandPanel';
import type { GovernanceActionResult } from '../model/types';

export default function MeteringBillingPage() {
  const { value } = useGovernanceContext();
  const [quota, setQuota] = useState<any[]>([]);
  const [billing, setBilling] = useState<any | null>(null);
  const [versionFilter, setVersionFilter] = useState('');
  const [result, setResult] = useState<GovernanceActionResult | null>(null);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <CommandPanel title="计量与账单操作" subtitle="支持汇总下钻、版本可见和审计追踪。">
        <Space wrap>
          <Button
            onClick={async () => {
              await governanceApi.ingestMeteringEvent({
                event_id: `evt-${Date.now()}`,
                schema_version: 'v1',
                tenant_id: value.tenantId,
                task_id: value.taskId,
                event_type: 'cpu_seconds',
                occurred_at: new Date().toISOString(),
                trace_id: `tr-${Date.now()}`,
                value: 30,
                unit: 'seconds',
                metadata: { source: 'governance-workspace' },
              });
              setResult({
                id: 'metering-write',
                title: '计量事件已写入',
                status: 'success',
                message: '可刷新用量并查看账单下钻。',
                timestamp: new Date().toISOString(),
              });
            }}
          >
            写入事件
          </Button>
          <Button onClick={async () => setQuota(await governanceApi.queryQuota(value.tenantId))}>刷新用量</Button>
          <Button
            onClick={async () => {
              const period = new Date().toISOString().slice(0, 7);
              const b = await governanceApi.queryBilling(value.tenantId, period);
              setBilling(b);
            }}
          >
            查询账单
          </Button>
          <AuditTraceLink />
        </Space>
      </CommandPanel>
      <ActionResultPanel result={result} />
      <Card title="配额汇总">
        <Table
          rowKey={(r) => `${r.tenant_id}-${r.event_type}`}
          pagination={false}
          dataSource={quota}
          columns={[
            { title: 'Tenant', dataIndex: 'tenant_id' },
            { title: 'Event Type', dataIndex: 'event_type' },
            { title: 'Total', dataIndex: 'total' },
          ]}
        />
      </Card>
      <Card title="账单下钻" extra={<Input placeholder="版本过滤 (如 v2)" value={versionFilter} onChange={(e) => setVersionFilter(e.target.value)} style={{ width: 180 }} />}>
        {billing ? (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Descriptions column={2}>
              <Descriptions.Item label="租户">{billing.tenant_id}</Descriptions.Item>
              <Descriptions.Item label="账期">{billing.period}</Descriptions.Item>
              <Descriptions.Item label="口径版本">
                <Tag color="blue">{billing.aggregation_version}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="总量">{billing.total_value}</Descriptions.Item>
            </Descriptions>
            {versionFilter && billing.aggregation_version !== versionFilter ? <Tag color="warning">版本不匹配</Tag> : null}
            <Table
              rowKey="event_id"
              pagination={false}
              dataSource={billing.records || []}
              columns={[
                { title: 'Event ID', dataIndex: 'event_id' },
                { title: 'Task ID', dataIndex: 'task_id' },
                { title: 'Type', dataIndex: 'event_type' },
                { title: 'Value', dataIndex: 'value' },
                { title: 'Occurred At', dataIndex: 'occurred_at' },
              ]}
            />
          </Space>
        ) : (
          '暂无账单数据'
        )}
      </Card>
    </Space>
  );
}
