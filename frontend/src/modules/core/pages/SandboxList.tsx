import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Descriptions,
  Dropdown,
  InputNumber,
  List,
  message,
  Modal,
  Progress,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  DesktopOutlined,
  EyeOutlined,
  FileSearchOutlined,
  PlusOutlined,
  ReloadOutlined,
  RocketOutlined,
  StopOutlined,
  ToolOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { governanceApi } from '../../governance/api/governanceApi';
import { GOVERNANCE_CONTEXT_STORAGE_KEY } from '../../governance/context/GovernanceContext';

const { Text } = Typography;

type RuntimeSandbox = {
  sandbox_id: string;
  tenant_id: string;
  name: string;
  type: 'DEV' | 'RUN';
  status: string;
  image: string;
  resource: string;
  created_at: string;
  ttl_hours: number;
  current_stage: string;
  latest_run_id?: string | null;
  latest_run_status?: string | null;
  latest_gate_status?: string | null;
  latest_export_status?: string | null;
  last_blocker?: string | null;
};

type AcceptanceRun = {
  run_id: string;
  status: string;
  gate_status: string;
  created_at: string;
};

type AcceptanceSummary = {
  total_runs: number;
  closed_runs: number;
  blocked_runs: number;
  last_blocker?: string | null;
};

type SandboxDataAccess = {
  sandbox_id: string;
  tenant_id: string;
  candidates: Array<{ dataset_id: string; name: string; tier: string }>;
  bindings: Array<{ dataset_id: string; run_id: string; bound_at: string }>;
  last_precheck?: { dataset_id: string; status: string; checked_at: string; reason?: string };
};

const statusMap: Record<string, string> = {
  running: '运行中',
  terminated: '已终止',
  provisioning: '配置中',
  failed: '已失败',
};

const statusColorMap: Record<string, 'default' | 'success' | 'processing' | 'error'> = {
  running: 'success',
  terminated: 'default',
  provisioning: 'processing',
  failed: 'error',
};

const stageLabelMap: Record<string, string> = {
  environment_ready: '环境创建',
  data_onboarded: '数据接入',
  development_completed: '数据开发',
  export_completed: '结果导出',
  terminated: '已终止',
  failed: '失败',
};

function setGovernanceContext(tenantId: string, sandboxId: string) {
  try {
    const raw = localStorage.getItem(GOVERNANCE_CONTEXT_STORAGE_KEY);
    const prev = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    localStorage.setItem(
      GOVERNANCE_CONTEXT_STORAGE_KEY,
      JSON.stringify({
        tenantId,
        sandboxId,
        taskId: prev.taskId || `task-${sandboxId}`,
      }),
    );
  } catch {
    localStorage.setItem(
      GOVERNANCE_CONTEXT_STORAGE_KEY,
      JSON.stringify({
        tenantId,
        sandboxId,
        taskId: `task-${sandboxId}`,
      }),
    );
  }
}

const SandboxList: React.FC = () => {
  const navigate = useNavigate();
  const [loadingModal, setLoadingModal] = useState(false);
  const [loadingPercent, setLoadingPercent] = useState(0);
  // 解耦标识 ID 与 显示名称
  const [activeSbId, setActiveSbId] = useState('');
  const [activeSbName, setActiveSbName] = useState('');
  const openTimerRef = useRef<number | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailSandbox, setDetailSandbox] = useState<RuntimeSandbox | null>(null);
  const [detailSummary, setDetailSummary] = useState<AcceptanceSummary | null>(null);
  const [detailRuns, setDetailRuns] = useState<AcceptanceRun[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [datasetOpen, setDatasetOpen] = useState(false);
  const [datasetRelation, setDatasetRelation] = useState<SandboxDataAccess | null>(null);

  const [ttlOpen, setTtlOpen] = useState(false);
  const [ttlTarget, setTtlTarget] = useState<RuntimeSandbox | null>(null);
  const [ttlValue, setTtlValue] = useState<number>(8);

  const sandboxesQuery = useQuery({
    queryKey: ['sandboxes-runtime'],
    queryFn: () => governanceApi.listSandboxes(),
  });

  const rows = useMemo(() => {
    const data = (sandboxesQuery.data ?? []) as RuntimeSandbox[];
    return data.map((item) => ({
      key: item.sandbox_id,
      ...item,
    }));
  }, [sandboxesQuery.data]);

  const notebookBaseUrl =
    import.meta.env.VITE_NOTEBOOK_BASE_URL ??
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://127.0.0.1:8088'
      : 'https://notebook.sandbox.tds');

  const handleOpenNotebook = (record: RuntimeSandbox) => {
    if (loadingModal) return; // Prevent double click
    
    // 设置物理标识用于 URL，设置友好名称用于 Modal
    setActiveSbId(record.sandbox_id);
    setActiveSbName(record.name);
    
    setLoadingModal(true);
    setLoadingPercent(0);

    if (openTimerRef.current) clearInterval(openTimerRef.current);

    const timer = window.setInterval(() => {
      setLoadingPercent((prev) => {
        if (prev >= 100) {
          if (openTimerRef.current) {
            clearInterval(openTimerRef.current);
            openTimerRef.current = null;
          }
          return 100;
        }
        return prev + 20;
      });
    }, 300);
    openTimerRef.current = timer;

    // 存储当前点击的沙箱规格信息
    notebookTypeRef.current = record.type;
    notebookResourceRef.current = record.resource;
  };

  const notebookTypeRef = useRef<string>('DEV');
  const notebookResourceRef = useRef<string>('standard');

  useEffect(() => {
    if (loadingPercent >= 100 && loadingModal) {
      const openWindow = () => {
        setLoadingModal(false);
        // 使用 sandbox_id (sb-xxxx) 代替中文名称，确保 DNS 与 K8s Label 合规
        const url = `${notebookBaseUrl}/hub/spawn/admin/${encodeURIComponent(activeSbId)}?sandbox_type=${notebookTypeRef.current}&resource=${notebookResourceRef.current}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      };
      
      const timer = setTimeout(openWindow, 500);
      return () => clearTimeout(timer);
    }
  }, [loadingPercent, loadingModal, activeSbId, notebookBaseUrl]);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearInterval(openTimerRef.current);
    };
  }, []);

  const handleTerminate = async (record: RuntimeSandbox) => {
    Modal.confirm({
      title: `终止沙箱 ${record.name}`,
      content: '该操作会停止实例并结束当前运行态。',
      okText: '确认终止',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        await governanceApi.terminateSandbox(record.sandbox_id);
        message.success('沙箱已终止');
        await sandboxesQuery.refetch();
      },
    });
  };

  const handleOpenDetail = async (record: RuntimeSandbox) => {
    setDetailLoading(true);
    setDetailError('');
    setDetailSandbox(null);
    setDetailSummary(null);
    setDetailRuns([]);
    setDetailOpen(true);
    try {
      const [sandbox, summary, runs] = await Promise.all([
        governanceApi.getSandbox(record.sandbox_id),
        governanceApi.getAcceptanceSummary({ tenant_id: record.tenant_id, sandbox_id: record.sandbox_id }),
        governanceApi.listAcceptanceRuns({ tenant_id: record.tenant_id, sandbox_id: record.sandbox_id }),
      ]);
      setDetailSandbox(sandbox as RuntimeSandbox);
      setDetailSummary(summary as AcceptanceSummary);
      setDetailRuns((runs as AcceptanceRun[]).slice(0, 5));
    } catch (err) {
      const msg = (err as { message?: string }).message ?? '加载实例详情失败';
      setDetailError(msg);
      message.error(`实例详情加载失败: ${msg}`);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenDatasets = async (record: RuntimeSandbox) => {
    try {
      const relation = (await governanceApi.getSandboxDataAccess(record.sandbox_id)) as SandboxDataAccess;
      setDatasetRelation(relation);
      setDatasetOpen(true);
    } catch (err) {
      message.error((err as { message?: string }).message ?? '加载数据接入关系失败');
    }
  };

  const handleCreateAcceptanceRun = async (record: RuntimeSandbox) => {
    const run = await governanceApi.createAcceptanceRun({
      tenant_id: record.tenant_id,
      sandbox_id: record.sandbox_id,
      environment_assertions: { runtime: true, network: true, egress: true },
    });
    setGovernanceContext(record.tenant_id, record.sandbox_id);
    message.success(`验收实例已创建: ${(run as { run_id: string }).run_id}`);
    navigate('/governance/acceptance');
  };

  const goAcceptanceFlow = (tenantId: string, sandboxId: string) => {
    setGovernanceContext(tenantId, sandboxId);
    navigate('/governance/acceptance');
  };

  const handleOpenTtl = (record: RuntimeSandbox) => {
    setTtlTarget(record);
    setTtlValue(Math.max(1, (record.ttl_hours || 8) + 4));
    setTtlOpen(true);
  };

  const submitTtl = async () => {
    if (!ttlTarget) return;
    await governanceApi.adjustSandboxTtl(ttlTarget.sandbox_id, { ttl_hours: ttlValue });
    message.success('TTL 已更新');
    setTtlOpen(false);
    await sandboxesQuery.refetch();
  };

  const columns: ColumnsType<RuntimeSandbox & { key: string }> = [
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
      render: (type: string) => <Tag color={type === 'DEV' ? 'blue' : 'purple'}>{type === 'DEV' ? '交互式开发' : '生产批处理'}</Tag>,
    },
    {
      title: '当前状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const color = statusColorMap[status] ?? 'default';
        return <Tag color={color}>{statusMap[status] ?? status}</Tag>;
      },
    },
    {
      title: '阶段',
      dataIndex: 'current_stage',
      key: 'current_stage',
      render: (stage: string) => <Tag>{stageLabelMap[stage] ?? stage}</Tag>,
    },
    {
      title: '闭环状态',
      key: 'closure',
      render: (_, record) => (
        <Space size={4} direction="vertical">
          <Tag color={record.latest_gate_status === 'ready' ? 'success' : 'warning'}>
            Gate: {record.latest_gate_status || '-'}
          </Tag>
          <Text type="secondary" className="text-[12px]">Run: {record.latest_run_id || '-'}</Text>
          <Text type="secondary" className="text-[12px]">Export: {record.latest_export_status || '-'}</Text>
        </Space>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      className: 'text-gray-400 text-[12px]',
    },
    {
      title: '有效期 (TTL)',
      dataIndex: 'ttl_hours',
      key: 'ttl_hours',
      render: (ttl) => <Text code>剩余 {ttl} 小时</Text>,
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => {
        const operationItems: MenuProps['items'] = [
          {
            key: 'detail',
            label: '实例详情',
            icon: <EyeOutlined />,
            onClick: () => void handleOpenDetail(record),
          },
          {
            key: 'datasets',
            label: '数据接入关系',
            icon: <FileSearchOutlined />,
            onClick: () => void handleOpenDatasets(record),
          },
          {
            key: 'acceptance',
            label: '创建验收 Run',
            icon: <CheckCircleOutlined />,
            disabled: record.status !== 'running',
            onClick: () => void handleCreateAcceptanceRun(record),
          },
          {
            key: 'ttl',
            label: '调整 TTL',
            icon: <ClockCircleOutlined />,
            disabled: record.status !== 'running',
            onClick: () => handleOpenTtl(record),
          },
          {
            key: 'audit',
            label: '查看审计日志',
            icon: <FileSearchOutlined />,
            onClick: () => navigate(`/audit/logs?sandbox_id=${record.sandbox_id}`),
          },
          {
            key: 'export',
            label: '查看准出审批',
            icon: <FileSearchOutlined />,
            onClick: () => navigate(`/audit/results?sandbox_id=${record.sandbox_id}`),
          },
        ];
        return (
          <Space size="small">
            {record.type === 'DEV' && record.status === 'running' ? (
              <Button
                type="primary"
                size="small"
                icon={<DesktopOutlined />}
                loading={loadingModal && activeSbId === record.sandbox_id}
                onClick={() => handleOpenNotebook(record)}
              >
                进入 Notebook
              </Button>
            ) : null}
            {record.status === 'running' ? (
              <Tooltip title="手动终止并擦除数据">
                <Button type="text" danger icon={<StopOutlined />} size="small" onClick={() => void handleTerminate(record)} />
              </Tooltip>
            ) : null}
            <Dropdown menu={{ items: operationItems }} trigger={['click']}>
              <Button size="small" icon={<ToolOutlined />}>更多操作</Button>
            </Dropdown>
          </Space>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <RocketOutlined /> 沙箱实例管理
        </h2>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => void sandboxesQuery.refetch()}>刷新列表</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('new')}>申请新沙箱</Button>
        </Space>
      </div>

      {sandboxesQuery.isError ? <Alert type="error" showIcon message="沙箱列表加载失败" /> : null}

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-1">
        <Table
          columns={columns}
          dataSource={rows}
          loading={sandboxesQuery.isLoading}
          pagination={{ pageSize: 10 }}
          size="middle"
        />
      </div>

      <Modal title="正在建立安全隧道..." open={loadingModal} footer={null} closable={false} centered>
        <div className="py-8 text-center space-y-4">
          <Progress type="circle" percent={loadingPercent} />
          <div className="text-gray-500">
            正在通过受控网关接入沙箱: <Text strong>{activeSbName}</Text>
            <br />
            正在校验 OIDC 身份凭证...
          </div>
        </div>
      </Modal>

      <Modal
        title="沙箱实例详情"
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={720}
      >
        {detailLoading ? (
          <Alert type="info" showIcon message="正在加载实例详情..." />
        ) : null}
        {detailError ? (
          <Alert type="error" showIcon message="实例详情加载失败" description={detailError} />
        ) : null}
        {detailSandbox && !detailLoading && !detailError ? (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="沙箱 ID">{detailSandbox.sandbox_id}</Descriptions.Item>
              <Descriptions.Item label="租户">{detailSandbox.tenant_id}</Descriptions.Item>
              <Descriptions.Item label="名称">{detailSandbox.name}</Descriptions.Item>
              <Descriptions.Item label="状态">{detailSandbox.status}</Descriptions.Item>
              <Descriptions.Item label="类型">{detailSandbox.type}</Descriptions.Item>
              <Descriptions.Item label="阶段">{stageLabelMap[detailSandbox.current_stage] ?? detailSandbox.current_stage}</Descriptions.Item>
              <Descriptions.Item label="最新 Run">{detailSandbox.latest_run_id || '-'}</Descriptions.Item>
              <Descriptions.Item label="Gate">{detailSandbox.latest_gate_status || '-'}</Descriptions.Item>
              <Descriptions.Item label="导出状态">{detailSandbox.latest_export_status || '-'}</Descriptions.Item>
              <Descriptions.Item label="阻塞原因">{detailSandbox.last_blocker || '-'}</Descriptions.Item>
              <Descriptions.Item label="TTL">{detailSandbox.ttl_hours} 小时</Descriptions.Item>
              <Descriptions.Item label="镜像">{detailSandbox.image}</Descriptions.Item>
            </Descriptions>
            <Descriptions bordered column={2} size="small" title="全流程验收摘要">
              <Descriptions.Item label="总 Run">{detailSummary?.total_runs ?? 0}</Descriptions.Item>
              <Descriptions.Item label="闭环 Run">{detailSummary?.closed_runs ?? 0}</Descriptions.Item>
              <Descriptions.Item label="阻塞 Run">{detailSummary?.blocked_runs ?? 0}</Descriptions.Item>
              <Descriptions.Item label="最近阻塞原因">{detailSummary?.last_blocker || '-'}</Descriptions.Item>
            </Descriptions>
            <List
              size="small"
              bordered
              header="最近验收 Runs"
              dataSource={detailRuns}
              renderItem={(item) => (
                <List.Item>
                  <Space>
                    <Text code>{item.run_id}</Text>
                    <Tag color={item.gate_status === 'ready' ? 'success' : 'warning'}>{item.gate_status}</Tag>
                    <Text type="secondary">{item.created_at}</Text>
                  </Space>
                </List.Item>
              )}
            />
            <Alert
              type="info"
              showIcon
              message="执行职责说明"
              description="创建验收 Run、数据接入预检/绑定、开发完成与导出申请由数据开发者执行；导出审批由治理审批人执行；导出执行由系统完成。每一步执行后会回写当前实例的阶段、Gate、导出状态与审计链。"
            />
          </Space>
        ) : null}
      </Modal>

      <Modal
        title="可接入数据集"
        open={datasetOpen}
        onCancel={() => setDatasetOpen(false)}
        footer={null}
      >
        {datasetRelation ? (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Alert
              type="info"
              showIcon
              message="关系说明"
              description="候选数据集=当前租户可申请接入的数据；已绑定数据集=当前实例在验收 Run 中已通过绑定的数据。仅查看列表不改变实例状态，需在验收流程中执行预检和绑定。"
            />
            <List
              size="small"
              bordered
              header="候选数据集（租户范围）"
              dataSource={datasetRelation.candidates}
              renderItem={(item) => {
                const bound = datasetRelation.bindings.find((b) => b.dataset_id === item.dataset_id);
                const isLastPrecheck = datasetRelation.last_precheck?.dataset_id === item.dataset_id;
                return (
                  <List.Item
                    actions={[
                      <Button
                        key="acceptance"
                        type="link"
                        size="small"
                        onClick={() => goAcceptanceFlow(datasetRelation.tenant_id, datasetRelation.sandbox_id)}
                      >
                        去执行预检/绑定
                      </Button>,
                    ]}
                  >
                    <Space>
                      <Text code>{item.dataset_id}</Text>
                      <Text>{item.name}</Text>
                      <Tag>{item.tier}</Tag>
                      {bound ? <Tag color="success">已绑定</Tag> : <Tag>未绑定</Tag>}
                      {isLastPrecheck ? (
                        <Tag color={datasetRelation.last_precheck?.status === 'passed' ? 'success' : 'error'}>
                          最近预检: {datasetRelation.last_precheck?.status}
                        </Tag>
                      ) : null}
                    </Space>
                  </List.Item>
                );
              }}
            />
            <List
              size="small"
              bordered
              header="已绑定记录（当前实例）"
              dataSource={datasetRelation.bindings}
              locale={{ emptyText: '暂无绑定记录' }}
              renderItem={(item) => (
                <List.Item>
                  <Space>
                    <Text code>{item.dataset_id}</Text>
                    <Text type="secondary">run: {item.run_id}</Text>
                    <Text type="secondary">{item.bound_at}</Text>
                  </Space>
                </List.Item>
              )}
            />
          </Space>
        ) : (
          <Alert type="warning" showIcon message="未找到数据接入关系信息" />
        )}
      </Modal>

      <Modal
        title="调整沙箱 TTL"
        open={ttlOpen}
        onCancel={() => setTtlOpen(false)}
        onOk={() => void submitTtl()}
        okText="保存"
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Text type="secondary">设置新的 TTL（小时），用于延长/收缩沙箱有效期。</Text>
          <InputNumber min={1} value={ttlValue} onChange={(v) => setTtlValue(Number(v || 1))} style={{ width: '100%' }} />
        </Space>
      </Modal>
    </div>
  );
};

export default SandboxList;
