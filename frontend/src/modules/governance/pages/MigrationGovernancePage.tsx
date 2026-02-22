import { useQuery } from '@tanstack/react-query';
import { Alert, Card, Col, Row, Space, Table, Tag, Typography } from 'antd';
import { governanceApi } from '../api/governanceApi';

interface RuntimeDomainRow {
  domain: string;
  current_runtime: string;
  target_runtime: string;
  tier: string;
  owner: string;
}

function colorByRuntime(runtime: string) {
  if (runtime === 'java') return 'green';
  if (runtime === 'retain-python') return 'gold';
  return 'blue';
}

export default function MigrationGovernancePage() {
  const gateQuery = useQuery({
    queryKey: ['migration-gate-report'],
    queryFn: governanceApi.getMigrationGateReport,
  });

  const ownershipQuery = useQuery({
    queryKey: ['migration-runtime-ownership'],
    queryFn: governanceApi.getMigrationRuntimeOwnership,
  });

  const domains = (ownershipQuery.data?.domains ?? []) as RuntimeDomainRow[];
  const approved = Boolean(gateQuery.data?.approved);
  const reasons = (gateQuery.data?.reasons ?? []) as string[];

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Typography.Title level={5} style={{ margin: 0 }}>迁移治理看板</Typography.Title>
      <Row gutter={[12, 12]}>
        <Col xs={24} lg={8}>
          <Card title="Cutover Gate 状态">
            <Tag color={approved ? 'green' : 'red'}>{approved ? 'APPROVED' : 'BLOCKED'}</Tag>
            {!approved && reasons.length > 0 ? (
              <Alert
                style={{ marginTop: 12 }}
                type="error"
                showIcon
                message={reasons.join('; ')}
              />
            ) : null}
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card title="Runtime Ownership">
            <Table<RuntimeDomainRow>
              rowKey="domain"
              size="small"
              loading={ownershipQuery.isLoading}
              dataSource={domains}
              pagination={false}
              columns={[
                { title: 'Domain', dataIndex: 'domain' },
                {
                  title: 'Current',
                  dataIndex: 'current_runtime',
                  render: (value: string) => <Tag color={colorByRuntime(value)}>{value}</Tag>,
                },
                {
                  title: 'Target',
                  dataIndex: 'target_runtime',
                  render: (value: string) => <Tag color={colorByRuntime(value)}>{value}</Tag>,
                },
                { title: 'Tier', dataIndex: 'tier' },
                { title: 'Owner', dataIndex: 'owner' },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </Space>
  );
}
