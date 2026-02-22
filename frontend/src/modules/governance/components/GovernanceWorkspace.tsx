import React from 'react';
import { Card, Col, Grid, Input, Row, Segmented, Space, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { useGovernanceContext } from '../context/GovernanceContext';

const domains = [
  { label: '总览', value: '/governance/overview' },
  { label: '全流程验收', value: '/governance/acceptance' },
  { label: '生命周期', value: '/governance/lifecycle' },
  { label: '策略仿真', value: '/governance/policy' },
  { label: 'SLO', value: '/governance/slo' },
  { label: '计量账单', value: '/governance/metering' },
  { label: '分级调度', value: '/governance/scheduler' },
  { label: 'Agent韧性', value: '/governance/agent' },
  { label: '迁移治理', value: '/governance/migration' },
];

export default function GovernanceWorkspace({ children }: { children: React.ReactNode }) {
  const { value, setValue } = useGovernanceContext();
  const location = useLocation();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="large">
      <Card>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Typography.Title level={4} style={{ marginBottom: 0 }}>沙箱治理工作台</Typography.Title>
          <Typography.Text type="secondary">
            统一查看并管理策略仿真、SLO、计量、调度和 Agent 韧性。
          </Typography.Text>
          <Segmented
            block
            options={domains}
            value={domains.find((d) => location.pathname.startsWith(d.value))?.value ?? '/governance/overview'}
            onChange={(v) => navigate(String(v))}
            aria-label="governance-domain-switch"
          />
          <Row gutter={[12, 12]}>
            <Col xs={24} sm={8}>
              <Input
                placeholder="tenant_id"
                value={value.tenantId}
                onChange={(e) => setValue({ tenantId: e.target.value })}
                aria-label="tenant-filter"
              />
            </Col>
            <Col xs={24} sm={8}>
              <Input
                placeholder="sandbox_id"
                value={value.sandboxId}
                onChange={(e) => setValue({ sandboxId: e.target.value })}
                aria-label="sandbox-filter"
              />
            </Col>
            <Col xs={24} sm={8}>
              <Input
                placeholder="task_id"
                value={value.taskId}
                onChange={(e) => setValue({ taskId: e.target.value })}
                aria-label="task-filter"
              />
            </Col>
          </Row>
          {!screens.md ? <Typography.Text type="secondary">移动端已启用简化流程视图，保留核心操作。</Typography.Text> : null}
        </Space>
      </Card>
      {children}
    </Space>
  );
}
