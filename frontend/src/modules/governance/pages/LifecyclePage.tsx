import { Alert, Card, Space, Timeline, Typography } from 'antd';
import { useGovernanceContext } from '../context/GovernanceContext';
import AuditTraceLink from '../components/AuditTraceLink';

export default function LifecyclePage() {
  const { value } = useGovernanceContext();
  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Card title="生命周期视图">
        <Typography.Text type="secondary">sandbox_id: {value.sandboxId}</Typography.Text>
        <Timeline
          style={{ marginTop: 16 }}
          items={[
            { color: 'green', children: 'PRE-FLIGHT: 策略预检通过' },
            { color: 'green', children: 'PROVISIONING: 隔离资源创建完成' },
            { color: 'blue', children: 'RUNNING: 任务执行中' },
          ]}
        />
        <div style={{ marginTop: 12 }}>
          <AuditTraceLink />
        </div>
      </Card>
      <Alert
        type="warning"
        showIcon
        message="异常分支提示"
        description="若 PRE-FLIGHT 失败，优先检查 tenant_id/dataset_tier/algorithm_hash 及策略判定结果。"
      />
    </Space>
  );
}
