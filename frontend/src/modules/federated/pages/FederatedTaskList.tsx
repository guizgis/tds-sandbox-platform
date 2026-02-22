import React from 'react';
import { Table, Tag, Button, Space, Progress } from 'antd';
import { ShareAltOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

interface FederatedTask {
  key: string;
  taskId: string;
  algorithm: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  progress: number;
  participants: string[];
}

const mockTasks: FederatedTask[] = [
  {
    key: '1',
    taskId: 'ftask-2026-001',
    algorithm: '联邦平均 (Federated Averaging)',
    status: 'RUNNING',
    progress: 65,
    participants: ['机构A', '机构B', '核心节点'],
  },
  {
    key: '2',
    taskId: 'ftask-2026-002',
    algorithm: '联合统计 - 逻辑回归',
    status: 'COMPLETED',
    progress: 100,
    participants: ['机构C', '机构D'],
  },
];

const FederatedTaskList: React.FC = () => {
  const columns: ColumnsType<FederatedTask> = [
    {
      title: '任务 ID',
      dataIndex: 'taskId',
      key: 'taskId',
      render: (text) => <span className="font-mono font-bold text-purple-600">{text}</span>,
    },
    {
      title: '算法模型',
      dataIndex: 'algorithm',
      key: 'algorithm',
    },
    {
      title: '参与机构',
      dataIndex: 'participants',
      key: 'participants',
      render: (orgs: string[]) => (
        <Space size={[0, 4]} wrap>
          {orgs.map(org => <Tag key={org}>{org}</Tag>)}
        </Space>
      ),
    },
    {
      title: '任务进度',
      dataIndex: 'progress',
      key: 'progress',
      render: (p) => <Progress percent={p} size="small" strokeColor="#722ed1" />,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'RUNNING' ? 'processing' : status === 'COMPLETED' ? 'success' : 'default'}>
          {status}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: () => (
        <Button type="link" size="small">详情</Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <ShareAltOutlined /> 分布式联邦任务
        </h2>
        <Space>
           <Button icon={<ReloadOutlined />}>刷新</Button>
           <Button type="primary" icon={<PlusOutlined />} style={{ backgroundColor: '#722ed1' }}>
             新建联邦任务
           </Button>
        </Space>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-1">
        <Table columns={columns} dataSource={mockTasks} />
      </div>
    </div>
  );
};

export default FederatedTaskList;
