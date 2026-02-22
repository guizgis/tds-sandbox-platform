import { Card, Col, Row, Space, Statistic, Tag, Typography } from 'antd';
import { useMemo } from 'react';
import { useGovernanceContext } from '../context/GovernanceContext';
import { healthMeta, toHealthStatus } from '../model/status';

export default function GovernanceOverviewPage() {
  const { value } = useGovernanceContext();
  const lifecycle = useMemo(() => toHealthStatus('running'), []);
  const policy = useMemo(() => toHealthStatus('enforced'), []);
  const agent = useMemo(() => toHealthStatus('degraded'), []);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Typography.Title level={5} style={{ margin: 0 }}>治理总览</Typography.Title>
      <Row gutter={[12, 12]}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic title="当前租户" value={value.tenantId} />
            <Tag color={healthMeta[lifecycle].color}>{healthMeta[lifecycle].label}</Tag>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Statistic title="策略健康" value={healthMeta[policy].label} />
            <Tag color={healthMeta[policy].color}>{healthMeta[policy].label}</Tag>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Statistic title="Agent 状态" value={healthMeta[agent].label} />
            <Tag color={healthMeta[agent].color}>{healthMeta[agent].label}</Tag>
          </Card>
        </Col>
      </Row>
    </Space>
  );
}
