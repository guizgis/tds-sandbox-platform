import React from 'react';
import { Table, Tag, Input, Select, DatePicker, Space, Card, Typography, Button } from 'antd';
import { SearchOutlined, HistoryOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

const { RangePicker } = DatePicker;
const { Text } = Typography;

interface AuditEvent {
  key: string;
  timestamp: string;
  sandboxId: string;
  actor: string;
  event: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  details: string;
}

const mockAuditData: AuditEvent[] = [
  {
    key: '1',
    timestamp: '2023-10-27 12:45:01',
    sandboxId: 'sb-dev-001',
    actor: 'alice@company.com',
    event: '数据访问',
    level: 'INFO',
    details: '访问了 Tier 2 脱敏数据集: 用户行为分析_2023',
  },
  {
    key: '2',
    timestamp: '2023-10-27 12:50:33',
    sandboxId: 'sb-run-992',
    actor: '系统拦截器',
    event: '策略违规',
    level: 'ERROR',
    details: '尝试非法连接外部公网 IP，已被 PEP 强制拦截并熔断',
  },
  {
    key: '3',
    timestamp: '2023-10-27 13:00:12',
    sandboxId: 'sb-dev-001',
    actor: 'alice@company.com',
    event: '结果提交',
    level: 'INFO',
    details: '提交了计算结果进行合规审核: /data/output/monthly_report.csv',
  },
];

const AuditLog: React.FC = () => {
  const columns: ColumnsType<AuditEvent> = [
    {
      title: '发生时间',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 180,
      render: (text) => <Text code className="text-[12px]">{text}</Text>,
    },
    {
      title: '沙箱 ID',
      dataIndex: 'sandboxId',
      key: 'sandboxId',
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: '事件类型',
      dataIndex: 'event',
      key: 'event',
      render: (event) => {
        const colors: Record<string, string> = {
          '数据访问': 'blue',
          '策略违规': 'red',
          '结果提交': 'green',
          '沙箱启动': 'cyan',
        };
        return <Tag color={colors[event] || 'default'}>{event}</Tag>;
      },
    },
    {
      title: '操作主体',
      dataIndex: 'actor',
      key: 'actor',
    },
    {
      title: '日志级别',
      dataIndex: 'level',
      key: 'level',
      render: (level) => (
        <Tag color={level === 'ERROR' ? 'error' : level === 'WARN' ? 'warning' : 'success'}>
          {level}
        </Tag>
      ),
    },
    {
      title: '详细描述',
      dataIndex: 'details',
      key: 'details',
      ellipsis: true,
      className: 'text-gray-500 italic',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <HistoryOutlined /> 平台审计日志
        </h2>
      </div>

      <Card className="shadow-sm border-gray-100 mb-4" size="small">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">搜索沙箱或操作人</span>
            <Input prefix={<SearchOutlined />} placeholder="输入 ID 或 邮箱" className="w-64" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">事件类型</span>
            <Select placeholder="选择类型" className="w-48">
              <Select.Option value="DATA_ACCESS">数据访问</Select.Option>
              <Select.Option value="POLICY_VIOLATION">策略违规</Select.Option>
              <Select.Option value="RESULT_SUBMITTED">结果提交</Select.Option>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-gray-400">起止时间</span>
            <RangePicker />
          </div>
          <Space>
             <Button type="primary">执行查询</Button>
             <Button>重置</Button>
          </Space>
        </div>
      </Card>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-1">
        <Table 
          columns={columns} 
          dataSource={mockAuditData} 
          pagination={{ pageSize: 15 }} 
          size="small"
          rowClassName="hover:bg-slate-50"
        />
      </div>
    </div>
  );
};

export default AuditLog;
