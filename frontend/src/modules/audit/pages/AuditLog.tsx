import React, { useState } from 'react';
import { Button, Card, DatePicker, Input, Select, Space, Table, Tag, Typography } from 'antd';
import { HistoryOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { governanceApi } from '../../governance/api/governanceApi';
import { formatLocalDateTimeWithZone, getLogTimeZone } from '../../../shared/utils/time';

const { RangePicker } = DatePicker;
const { Text } = Typography;

type AuditEventRow = {
  event_id: string;
  occurred_at: string;
  sandbox_id: string;
  tenant_id: string;
  run_id: string;
  event_type: string;
  policy_version: string;
};

const AuditLog: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [tenantId, setTenantId] = useState(searchParams.get('tenant_id') ?? '');
  const [sandboxId, setSandboxId] = useState(searchParams.get('sandbox_id') ?? '');
  const [runId, setRunId] = useState(searchParams.get('run_id') ?? '');
  const [eventType, setEventType] = useState('');
  const [eventId, setEventId] = useState(searchParams.get('event_id') ?? '');

  const query = useQuery({
    queryKey: ['audit-events', tenantId, sandboxId, runId, eventId],
    queryFn: () =>
      governanceApi.listAuditEvents({
        tenant_id: tenantId || undefined,
        sandbox_id: sandboxId || undefined,
        run_id: runId || undefined,
        event_id: eventId || undefined,
      }),
  });

  const rows = ((query.data ?? []) as AuditEventRow[]).filter((row) => (!eventType ? true : row.event_type === eventType));

  const columns: ColumnsType<AuditEventRow> = [
    {
      title: '发生时间',
      dataIndex: 'occurred_at',
      key: 'occurred_at',
      width: 220,
      render: (text) => <Text code className="text-[12px]">{formatLocalDateTimeWithZone(text)}</Text>,
    },
    {
      title: '事件 ID',
      dataIndex: 'event_id',
      key: 'event_id',
      render: (text) => <Text copyable>{text}</Text>,
    },
    {
      title: '沙箱 ID',
      dataIndex: 'sandbox_id',
      key: 'sandbox_id',
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Run ID',
      dataIndex: 'run_id',
      key: 'run_id',
    },
    {
      title: '事件类型',
      dataIndex: 'event_type',
      key: 'event_type',
      render: (event) => <Tag color="blue">{event}</Tag>,
    },
    {
      title: '策略版本',
      dataIndex: 'policy_version',
      key: 'policy_version',
      render: (v) => <Tag>{v || '-'}</Tag>,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <HistoryOutlined /> 平台审计日志
        </h2>
        <Text type="secondary">时区: {getLogTimeZone()}</Text>
      </div>

      <Card className="shadow-sm border-gray-100 mb-4" size="small">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">租户</span>
            <Input prefix={<SearchOutlined />} placeholder="tenant_id" className="w-48" value={tenantId} onChange={(e) => setTenantId(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">沙箱</span>
            <Input placeholder="sandbox_id" className="w-56" value={sandboxId} onChange={(e) => setSandboxId(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">Run</span>
            <Input placeholder="run_id" className="w-56" value={runId} onChange={(e) => setRunId(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">事件 ID</span>
            <Input placeholder="event_id" className="w-56" value={eventId} onChange={(e) => setEventId(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">事件类型</span>
            <Select allowClear placeholder="选择类型" className="w-56" value={eventType || undefined} onChange={(v) => setEventType(v || '')}>
              <Select.Option value="onboarding-precheck">onboarding-precheck</Select.Option>
              <Select.Option value="onboarding-bind">onboarding-bind</Select.Option>
              <Select.Option value="development-complete">development-complete</Select.Option>
              <Select.Option value="export-requested">export-requested</Select.Option>
              <Select.Option value="export-approved">export-approved</Select.Option>
              <Select.Option value="export-executed">export-executed</Select.Option>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">起止时间</span>
            <RangePicker disabled />
          </div>
          <Space>
            <Button type="primary" onClick={() => void query.refetch()}>执行查询</Button>
            <Button
              onClick={() => {
                setTenantId('');
                setSandboxId('');
                setRunId('');
                setEventId('');
                setEventType('');
              }}
            >
              重置
            </Button>
          </Space>
        </div>
      </Card>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-1">
        <Table rowKey="event_id" columns={columns} dataSource={rows} loading={query.isLoading} pagination={{ pageSize: 15 }} size="small" rowClassName="hover:bg-slate-50" />
      </div>
    </div>
  );
};

export default AuditLog;
