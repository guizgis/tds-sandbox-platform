import React, { useState } from 'react';
import { Table, Tag, Button, Space, Tooltip, Modal, Progress, Typography } from 'antd';
import { PlusOutlined, ReloadOutlined, StopOutlined, CodeOutlined, RocketOutlined, DesktopOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { ColumnsType } from 'antd/es/table';
import { useSandboxStore } from '../services/sandboxStore';
import type { Sandbox } from '../services/sandboxStore';

const { Text } = Typography;

const SandboxList: React.FC = () => {
  const navigate = useNavigate();
  const { sandboxes, terminateSandbox } = useSandboxStore();
  const [loadingModal, setLoadingModal] = useState(false);
  const [loadingPercent, setLoadingPercent] = useState(0);
  const [activeSb, setActiveSb] = useState('');

  const handleOpenNotebook = (name: string) => {
    setActiveSb(name);
    setLoadingModal(true);
    setLoadingPercent(0);
    
    // 模拟连接 Pod 的进度条
    const timer = setInterval(() => {
      setLoadingPercent(prev => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            setLoadingModal(false);
            window.open(`https://notebook.sandbox.tds/user/admin/${name}`, '_blank');
          }, 500);
          return 100;
        }
        return prev + 20;
      });
    }, 300);
  };

  const columns: ColumnsType<Sandbox> = [
    {
      title: '沙箱名称',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <Text strong className="text-blue-600">{text}</Text>,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type) => (
        <Tag color={type === 'DEV' ? 'blue' : 'purple'} icon={type === 'DEV' ? <CodeOutlined /> : null}>
          {type === 'DEV' ? '交互式开发' : '生产批处理'}
        </Tag>
      ),
    },
    {
      title: '当前状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color: "default" | "success" | "processing" | "error" = 'default';
        if (status === '运行中') color = 'success';
        if (status === '已终止') color = 'default';
        if (status === '配置中') color = 'processing';
        if (status === '已失败') color = 'error';
        return <Tag color={color}>{status}</Tag>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      className: 'text-gray-400 text-[12px]',
    },
    {
      title: '有效期 (TTL)',
      dataIndex: 'ttl',
      key: 'ttl',
      render: (ttl) => <Text code>{ttl}</Text>
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          {record.status === '运行中' && (
             <Tooltip title="手动终止并擦除数据">
                <Button 
                  type="text" 
                  danger 
                  icon={<StopOutlined />} 
                  size="small" 
                  onClick={() => terminateSandbox(record.key)}
                />
             </Tooltip>
          )}
          {record.type === 'DEV' && (record.status === '运行中' || record.status === '配置中') && (
             <Button 
               type="primary" 
               size="small" 
               icon={<DesktopOutlined />}
               onClick={() => handleOpenNotebook(record.name)}
             >
               进入 Notebook
             </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <RocketOutlined /> 沙箱实例管理
        </h2>
        <Space>
           <Button icon={<ReloadOutlined />} onClick={() => window.location.reload()}>刷新列表</Button>
           <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('new')}>
             申请新沙箱
           </Button>
        </Space>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-1">
        <Table 
           columns={columns} 
           dataSource={sandboxes} 
           pagination={{ pageSize: 10 }} 
           size="middle"
        />
      </div>

      <Modal
        title="正在建立安全隧道..."
        open={loadingModal}
        footer={null}
        closable={false}
        centered
      >
        <div className="py-8 text-center space-y-4">
          <Progress type="circle" percent={loadingPercent} />
          <div className="text-gray-500">
            正在通过受控网关接入沙箱: <Text strong>{activeSb}</Text><br/>
            正在校验 OIDC 身份凭证...
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SandboxList;
