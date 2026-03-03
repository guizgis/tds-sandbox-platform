import React, { useMemo, useState } from 'react';
import { Alert, Button, Card, Divider, Form, Input, Select, Space, Steps, Typography, message } from 'antd';
import { ArrowLeftOutlined, DatabaseOutlined, FileTextOutlined, RocketOutlined, SaveOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { governanceApi } from '../../governance/api/governanceApi';

const { Option } = Select;
const { Text } = Typography;

type CreateSandboxForm = {
  name: string;
  type: 'DEV' | 'RUN';
  ttl: number;
  image: string;
  datasets?: string[];
  agreement?: 'yes';
};

const SandboxCreate: React.FC = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm<CreateSandboxForm>();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedResource, setSelectedResource] = useState('standard');

  const values = Form.useWatch([], form) as Partial<CreateSandboxForm> | undefined;
  const tenantId = 'tenant-a';

  const datasetsQuery = useQuery({
    queryKey: ['dataset-catalog', tenantId],
    queryFn: () => governanceApi.listDatasets(tenantId),
  });

  const generatedManifest = useMemo(() => {
    return `
apiVersion: tds.io/v1
kind: Sandbox
metadata:
  name: ${values?.name || 'pending'}
  namespace: tds-sandbox
spec:
  type: ${values?.type || 'DEV'}
  image: ${values?.image || 'default-image'}
  ttlHours: ${values?.ttl || 8}
  resourceSpec:
    cpu: ${selectedResource === 'gpu' ? '8' : selectedResource === 'compute' ? '4' : '2'}
    memory: ${selectedResource === 'gpu' ? '32Gi' : selectedResource === 'compute' ? '16Gi' : '4Gi'}
  datasetIds: ${JSON.stringify(values?.datasets || [])}
    `.trim();
  }, [selectedResource, values]);

  const handleNext = async () => {
    try {
      if (currentStep === 0) {
        await form.validateFields(['name', 'type', 'ttl', 'image']);
      } else if (currentStep === 1) {
        await form.validateFields(['datasets']);
      }
      setCurrentStep(currentStep + 1);
    } catch {
      message.error('请完善当前步骤的必填项');
    }
  };

  const onFinish = async () => {
    // 使用 getFieldsValue(true) 确保获取到所有步骤（包括当前未显示的）的字段值
    const formValues = form.getFieldsValue(true);
    
    try {
      await governanceApi.createSandbox({
        tenant_id: tenantId,
        name: formValues.name,
        type: formValues.type,
        ttl: formValues.ttl,
        image: formValues.image,
        resource: selectedResource,
        datasets: formValues.datasets || [],
      });
      message.success('沙箱已提交到控制面，生命周期状态将实时更新。');
      setTimeout(() => navigate('/sandboxes'), 700);
    } catch (err) {
      message.error('创建沙箱失败: ' + (err as Error).message);
    }
  };

  const resourceOptions = [
    { key: 'standard', label: '标准型', desc: '2核 CPU / 4GB 内存' },
    { key: 'compute', label: '计算型', desc: '4核 CPU / 16GB 内存' },
    { key: 'gpu', label: 'GPU 增强型', desc: '8核 / 32GB / T4 卡' },
  ];

  const datasetRows = (datasetsQuery.data ?? []) as Array<{ dataset_id: string; name: string; tier: string }>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>返回</Button>
        <h2 className="text-2xl font-bold text-gray-800">申请新的数据沙箱</h2>
      </div>

      <Steps
        current={currentStep}
        items={[
          { title: '环境配置', icon: <RocketOutlined /> },
          { title: '数据授权', icon: <DatabaseOutlined /> },
          { title: '策略预览', icon: <FileTextOutlined /> },
        ]}
        className="mb-8"
      />

      <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ type: 'DEV', ttl: 8, image: 'tds/python-3.9-data-science:v2' }} preserve={true}>
        {/* Step 0: 环境配置 */}
        <div style={{ display: currentStep === 0 ? 'block' : 'none' }}>
          <Card title="基础环境配置" bordered={false} className="shadow-sm">
            <Form.Item label="沙箱名称" name="name" rules={[{ required: true, message: '请输入沙箱名称' }]}>
              <Input placeholder="例如: 财务指标分析-2026Q1" size="large" />
            </Form.Item>

            <div className="grid grid-cols-2 gap-6">
              <Form.Item label="运行模式" name="type" rules={[{ required: true }]}>
                <Select size="large">
                  <Option value="DEV">DEV (交互式 Notebook 调试)</Option>
                  <Option value="RUN">RUN (正式生产批处理任务)</Option>
                </Select>
              </Form.Item>

              <Form.Item label="有效期 (TTL)" name="ttl" rules={[{ required: true }]}>
                <Input type="number" min={1} max={24} size="large" suffix="小时" />
              </Form.Item>
            </div>

            <Form.Item label="计算镜像 (算法栈)" name="image" rules={[{ required: true }]}>
              <Select size="large" placeholder="选择预置的计算环境">
                <Option value="tds/python-3.9-data-science:v2">Python 3.9 数据科学版</Option>
                <Option value="tds/pytorch-1.13-cuda:v1">PyTorch 1.13</Option>
                <Option value="tds/spark-3.3:v1">Spark 3.3</Option>
              </Select>
            </Form.Item>

            <Form.Item label="资源配额">
              <div className="flex gap-4">
                {resourceOptions.map((opt) => (
                  <Card
                    key={opt.key}
                    size="small"
                    className={`w-1/3 cursor-pointer transition-all border-2 ${selectedResource === opt.key ? 'border-blue-500 bg-blue-50' : 'border-gray-100'}`}
                    onClick={() => setSelectedResource(opt.key)}
                  >
                    <div className={`font-bold ${selectedResource === opt.key ? 'text-blue-600' : ''}`}>{opt.label}</div>
                    <div className="text-[12px] text-gray-500">{opt.desc}</div>
                  </Card>
                ))}
              </div>
            </Form.Item>
          </Card>
        </div>

        {/* Step 1: 数据授权 */}
        <div style={{ display: currentStep === 1 ? 'block' : 'none' }}>
          <Card title="数据授权与范围" bordered={false} className="shadow-sm">
            <Alert message="合规提示" description="DEV 模式仅支持挂载样例数据或脱敏数据，具体以策略判定为准。" type="warning" showIcon className="mb-4" />
            <Form.Item label="待分析数据集" name="datasets" rules={[{ required: true, message: '请至少选择一个数据集' }]}>
              <Select mode="multiple" size="large" placeholder="搜索并选择数据集" loading={datasetsQuery.isLoading}>
                {datasetRows.map((row) => (
                  <Option key={row.dataset_id} value={row.dataset_id}>
                    {row.name} ({row.tier})
                  </Option>
                ))}
              </Select>
            </Form.Item>
            {datasetsQuery.isError ? <Alert type="error" showIcon message="数据集目录加载失败" /> : null}
          </Card>
        </div>

        {/* Step 2: 策略预览与确认 */}
        <div style={{ display: currentStep === 2 ? 'block' : 'none' }}>
          <div className="grid grid-cols-2 gap-6">
            <Card title="安全合规承诺" bordered={false} className="shadow-sm">
              <div className="space-y-4 text-[13px] text-gray-600">
                <ul className="list-disc pl-5 space-y-2">
                  <li><Text strong>零信任隔离</Text>: 默认禁止访问公网。</li>
                  <li><Text strong>凭证托管</Text>: 自动注入临时 Token。</li>
                  <li><Text strong>结果审核</Text>: 出域必审且自动加注水印。</li>
                  <li><Text strong>物理擦除</Text>: 销毁时执行磁盘 Secure Erase。</li>
                </ul>
                <Divider />
                <Form.Item name="agreement" rules={[{ required: true, message: '请确认合规要求' }]}>
                  <Select placeholder="确认遵守 TDS 合规管理规范">
                    <Option value="yes">本人已确认并接受上述安全约束</Option>
                  </Select>
                </Form.Item>
              </div>
            </Card>
            <Card title="生成配置预览 (K8s CRD)" bordered={false} className="shadow-sm bg-slate-900 overflow-hidden">
              <pre className="text-[11px] text-green-400 font-mono h-64 overflow-auto">{generatedManifest}</pre>
            </Card>
          </div>
        </div>

        <div className="flex justify-between items-center mt-6">
          <Button disabled={currentStep === 0} onClick={() => setCurrentStep(currentStep - 1)}>上一步</Button>
          <Space>
            <Button onClick={() => navigate('/sandboxes')}>取消</Button>
            {currentStep < 2 ? (
              <Button type="primary" onClick={handleNext}>下一步</Button>
            ) : (
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />} size="large">立即启动沙箱</Button>
            )}
          </Space>
        </div>
      </Form>
    </div>
  );
};

export default SandboxCreate;
