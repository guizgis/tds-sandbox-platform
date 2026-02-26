import { Alert, Card, Col, Row, Space, Statistic, Tag, Typography } from 'antd';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useGovernanceContext } from '../context/GovernanceContext';
import { governanceApi } from '../api/governanceApi';
import { healthMeta, toHealthStatus } from '../model/status';

export default function GovernanceOverviewPage() {
  const { value } = useGovernanceContext();
  const lifecycle = useMemo(() => toHealthStatus('running'), []);
  const policy = useMemo(() => toHealthStatus('enforced'), []);
  const agent = useMemo(() => toHealthStatus('degraded'), []);

  const summaryQuery = useQuery({
    queryKey: ['acceptance-summary', value.tenantId, value.sandboxId],
    queryFn: () => governanceApi.getAcceptanceSummary({ tenant_id: value.tenantId, sandbox_id: value.sandboxId }),
  });

  const summary = (summaryQuery.data ?? {
    total_runs: 0,
    closed_runs: 0,
    blocked_runs: 0,
    last_blocker: null,
  }) as { total_runs: number; closed_runs: number; blocked_runs: number; last_blocker: string | null };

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

      <Row gutter={[12, 12]}>
        <Col xs={24} md={6}>
          <Card><Statistic title="全流程总数" value={summary.total_runs} loading={summaryQuery.isLoading} /></Card>
        </Col>
        <Col xs={24} md={6}>
          <Card><Statistic title="闭环完成" value={summary.closed_runs} loading={summaryQuery.isLoading} /></Card>
        </Col>
        <Col xs={24} md={6}>
          <Card><Statistic title="阻塞中" value={summary.blocked_runs} loading={summaryQuery.isLoading} /></Card>
        </Col>
        <Col xs={24} md={6}>
          <Card>
            <Space direction="vertical" size={0}>
              <Typography.Text type="secondary">最近阻塞原因</Typography.Text>
              <Typography.Text>{summary.last_blocker || '无'}</Typography.Text>
            </Space>
          </Card>
        </Col>
      </Row>

      {summary.blocked_runs > 0 ? (
        <Alert type="warning" showIcon message="存在生命周期阻塞" description={summary.last_blocker || '请进入全流程验收页面查看阶段详情。'} />
      ) : null}

      {summaryQuery.isError ? <Alert type="error" showIcon message="闭环状态加载失败" /> : null}
    </Space>
  );
}
