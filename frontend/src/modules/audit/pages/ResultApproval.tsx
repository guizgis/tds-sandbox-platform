import React, { useState } from 'react';
import { Table, Tag, Button, Space, Drawer, Descriptions, Divider, Badge, message } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, EyeOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

interface ResultSubmission {
  key: string;
  sandboxId: string;
  resultPath: string;
  submittedAt: string;
  scanStatus: '通过' | '违规' | '扫描中';
  status: '待审批' | '已准出' | '已驳回';
  piiViolations: number;
}

const mockSubmissions: ResultSubmission[] = [
  {
    key: '1',
    sandboxId: 'sb-run-101',
    resultPath: '/data/output/monthly_summary.csv',
    submittedAt: '2023-10-27 15:30:12',
    scanStatus: '通过',
    status: '待审批',
    piiViolations: 0,
  },
  {
    key: '2',
    sandboxId: 'sb-dev-054',
    resultPath: '/data/output/model_weights.bin',
    submittedAt: '2023-10-27 16:15:00',
    scanStatus: '违规',
    status: '已驳回',
    piiViolations: 4,
  },
  {
    key: '3',
    sandboxId: 'sb-run-205',
    resultPath: '/data/output/prediction_results.json',
    submittedAt: '2023-10-27 16:45:22',
    scanStatus: '扫描中',
    status: '待审批',
    piiViolations: 0,
  },
];

const ResultApproval: React.FC = () => {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedResult, setSelectedResult] = useState<ResultSubmission | null>(null);

  const handleApprove = (_id: string) => {
    message.success('结果审批通过，系统正在植入不可见水印并进行签名...');
    setDrawerVisible(false);
  };

  const columns: ColumnsType<ResultSubmission> = [
    {
      title: '所属沙箱 ID',
      dataIndex: 'sandboxId',
      key: 'sandboxId',
      render: (text) => <span className="font-semibold text-slate-700">{text}</span>,
    },
    {
      title: '结果路径',
      dataIndex: 'resultPath',
      key: 'resultPath',
      ellipsis: true,
      className: 'text-gray-500',
    },
    {
      title: '合规扫描',
      dataIndex: 'scanStatus',
      key: 'scanStatus',
      render: (status, record) => (
        <Space direction="vertical" size={0}>
          <Tag color={status === '通过' ? 'success' : status === '违规' ? 'error' : 'processing'}>
            {status}
          </Tag>
          {status === '违规' && <span className="text-[10px] text-red-500">检测到 {record.piiViolations} 处敏感字段</span>}
        </Space>
      ),
    },
    {
      title: '审批状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Badge status={status === '已准出' ? 'success' : status === '已驳回' ? 'error' : 'processing'} text={status} />
      ),
    },
    {
      title: '提交时间',
      dataIndex: 'submittedAt',
      key: 'submittedAt',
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
               setSelectedResult(record);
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
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-1">
        <Table 
           columns={columns} 
           dataSource={mockSubmissions} 
           pagination={{ pageSize: 10 }}
        />
      </div>

      <Drawer
        title="结果合规审核详情"
        width={640}
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        extra={
          <Space>
            <Button onClick={() => setDrawerVisible(false)}>取消</Button>
            <Button danger onClick={() => setDrawerVisible(false)} icon={<CloseCircleOutlined />}>驳回申请</Button>
            <Button type="primary" onClick={() => handleApprove('1')} icon={<CheckCircleOutlined />}>批准准出并加注水印</Button>
          </Space>
        }
      >
        {selectedResult && (
          <div className="space-y-6">
            <Descriptions title="基本信息" bordered column={1} size="small">
              <Descriptions.Item label="沙箱 ID">{selectedResult.sandboxId}</Descriptions.Item>
              <Descriptions.Item label="结果物理路径">{selectedResult.resultPath}</Descriptions.Item>
              <Descriptions.Item label="提交时间">{selectedResult.submittedAt}</Descriptions.Item>
            </Descriptions>

            <Divider>自动合规扫描报告</Divider>
            <div className={`p-4 rounded border ${selectedResult.scanStatus === '通过' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
               <div className="font-bold flex items-center gap-2 mb-2">
                 {selectedResult.scanStatus === '通过' ? <CheckCircleOutlined className="text-green-500" /> : <CloseCircleOutlined className="text-red-500" />}
                 PII 检测结果: {selectedResult.scanStatus}
               </div>
               <ul className="text-sm list-disc pl-5">
                 {selectedResult.scanStatus === '通过' ? (
                   <li>在前 1000 行采样中未发现敏感标识符。</li>
                 ) : (
                   <li className="text-red-600 font-medium">在 'user_phone' 列中发现 {selectedResult.piiViolations} 处手机号。</li>
                 )}
                 <li>信息熵检测：正常 (符合聚合特征)。</li>
                 <li>差分隐私校验：已应用 (Epsilon=0.8)。</li>
               </ul>
            </div>

            <Divider>安全义务强制执行</Divider>
            <div className="bg-blue-50 border border-blue-200 p-4 rounded text-sm text-blue-700">
               审批通过后，系统将自动执行：
               <ul className="list-disc pl-5 mt-2">
                 <li>植入不可见数字水印 (零宽字符编码)。</li>
                 <li>对执行证明 (ExecutionProof) 进行 RSA-PSS 数字签名。</li>
                 <li>使用接收方公钥对文件进行加密。</li>
               </ul>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default ResultApproval;
