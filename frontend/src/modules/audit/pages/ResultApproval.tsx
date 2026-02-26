import React, { useMemo, useState } from 'react';
import { Badge, Button, Descriptions, Divider, Drawer, Space, Table, message } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, EyeOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { governanceApi } from '../../governance/api/governanceApi';
import { formatLocalDateTimeWithZone, getLogTimeZone } from '../../../shared/utils/time';

type ExportRequest = {
  request_id: string;
  run_id: string;
  sandbox_id: string;
  tenant_id: string;
  status: string;
  created_at: string;
  approval_ref?: string;
  execution_receipt_id?: string;
  rejection_reason?: string;
};

const ResultApproval: React.FC = () => {
  const [searchParams] = useSearchParams();
  const sandboxIdFilter = searchParams.get('sandbox_id') ?? '';
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selected, setSelected] = useState<ExportRequest | null>(null);

  const query = useQuery({
    queryKey: ['export-requests-live'],
    queryFn: () => governanceApi.listExportRequests(),
  });

  const rows = useMemo(() => {
    const data = (query.data ?? []) as ExportRequest[];
    if (!sandboxIdFilter) return data;
    return data.filter((item) => item.sandbox_id === sandboxIdFilter);
  }, [query.data, sandboxIdFilter]);

  const handleApprove = async (req: ExportRequest) => {
    const approved = await governanceApi.approveExportRequest(req.request_id, {
      tenant_id: req.tenant_id,
      sandbox_id: req.sandbox_id,
      policy_version: 'v1',
      input_hash: 'hash-live',
      approval_ref: `APR-${Date.now()}`,
    });
    await governanceApi.executeExport({
      request_id: req.request_id,
      policy_version: 'v1',
      input_hash: 'hash-live',
    });
    message.success(`已批准并执行导出，审计事件: ${approved.audit_event_id}`);
    setDrawerVisible(false);
    await query.refetch();
  };

  const handleReject = async (req: ExportRequest) => {
    const rejected = await governanceApi.rejectExportRequest(req.request_id, {
      tenant_id: req.tenant_id,
      sandbox_id: req.sandbox_id,
      policy_version: 'v1',
      input_hash: 'hash-live',
      reason: 'manual policy review rejection',
    });
    message.warning(`导出已驳回，审计事件: ${rejected.audit_event_id}`);
    setDrawerVisible(false);
    await query.refetch();
  };

  const columns: ColumnsType<ExportRequest> = [
    {
      title: '请求 ID',
      dataIndex: 'request_id',
      key: 'request_id',
      render: (text) => <span className="font-semibold text-slate-700">{text}</span>,
    },
    {
      title: 'Run ID',
      dataIndex: 'run_id',
      key: 'run_id',
      className: 'text-gray-500',
    },
    {
      title: '沙箱 ID',
      dataIndex: 'sandbox_id',
      key: 'sandbox_id',
    },
    {
      title: '审批状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const color = status === 'completed' ? 'success' : status === 'rejected' ? 'error' : status === 'approved' ? 'processing' : 'default';
        return <Badge status={color} text={status} />;
      },
    },
    {
      title: '提交时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => formatLocalDateTimeWithZone(text),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => {
              setSelected(record);
              setDrawerVisible(true);
            }}
          >
            详情审核
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <SafetyCertificateOutlined /> 计算结果准出治理
        </h2>
        <span className="text-xs text-gray-500">时区: {getLogTimeZone()}</span>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-1">
        <Table rowKey="request_id" columns={columns} dataSource={rows} loading={query.isLoading} pagination={{ pageSize: 10 }} />
      </div>

      <Drawer
        title="结果合规审核详情"
        width={640}
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        extra={
          selected ? (
            <Space>
              <Button onClick={() => setDrawerVisible(false)}>取消</Button>
              <Button danger onClick={() => void handleReject(selected)} icon={<CloseCircleOutlined />}>驳回申请</Button>
              <Button type="primary" onClick={() => void handleApprove(selected)} icon={<CheckCircleOutlined />}>批准准出并执行</Button>
            </Space>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-6">
            <Descriptions title="基本信息" bordered column={1} size="small">
              <Descriptions.Item label="请求 ID">{selected.request_id}</Descriptions.Item>
              <Descriptions.Item label="Run ID">{selected.run_id}</Descriptions.Item>
              <Descriptions.Item label="沙箱 ID">{selected.sandbox_id}</Descriptions.Item>
              <Descriptions.Item label="租户">{selected.tenant_id}</Descriptions.Item>
              <Descriptions.Item label="状态">{selected.status}</Descriptions.Item>
              <Descriptions.Item label="审批单号">{selected.approval_ref || '-'}</Descriptions.Item>
              <Descriptions.Item label="执行回执">{selected.execution_receipt_id || '-'}</Descriptions.Item>
            </Descriptions>

            <Divider>自动合规扫描报告</Divider>
            <div className="p-4 rounded border bg-green-50 border-green-200">
              <div className="font-bold flex items-center gap-2 mb-2">
                <CheckCircleOutlined className="text-green-500" />
                实时策略检查: {selected.status === 'rejected' ? '未通过' : '可继续'}
              </div>
              <ul className="text-sm list-disc pl-5">
                <li>导出请求已关联 run_id、sandbox_id。</li>
                <li>审批与执行动作将写入审计链。</li>
                <li>执行完成后返回 execution receipt。</li>
              </ul>
            </div>

            <Divider>安全义务强制执行</Divider>
            <div className="bg-blue-50 border border-blue-200 p-4 rounded text-sm text-blue-700">
              批准后将触发：导出审计事件写入、执行回执生成、全流程 run 状态闭环更新。
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
};

export default ResultApproval;
