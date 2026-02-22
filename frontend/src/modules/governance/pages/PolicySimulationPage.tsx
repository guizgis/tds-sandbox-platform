import { Button, Card, Space, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { governanceApi } from '../api/governanceApi';
import ActionResultPanel from '../components/ActionResultPanel';
import AuditTraceLink from '../components/AuditTraceLink';
import CommandPanel from '../components/CommandPanel';
import type { GovernanceActionResult } from '../model/types';

export default function PolicySimulationPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [result, setResult] = useState<GovernanceActionResult | null>(null);

  const load = async () => {
    const data = await governanceApi.listSimulations();
    setRows(data || []);
  };

  useEffect(() => {
    void load();
  }, []);

  const columns: ColumnsType<any> = [
    { title: 'Simulation ID', dataIndex: 'simulation_id' },
    { title: 'Coverage', dataIndex: 'coverage', render: (v) => `${(Number(v) * 100).toFixed(1)}%` },
    { title: 'False Block', dataIndex: 'false_block_rate', render: (v) => `${(Number(v) * 100).toFixed(2)}%` },
    {
      title: 'State',
      dataIndex: 'state',
      render: (v) => <Tag color={v === 'Enforced' ? 'green' : v === 'SimulationFailed' ? 'red' : 'blue'}>{v}</Tag>,
    },
    {
      title: 'Action',
      render: (_, row) => (
        <Button
          size="small"
          onClick={async () => {
            try {
              const r = await governanceApi.approveSimulation(row.simulation_id);
              setResult({
                id: `approve-${row.simulation_id}`,
                title: '审批完成',
                status: 'success',
                message: `策略状态: ${r.state}`,
                timestamp: new Date().toISOString(),
              });
              await load();
            } catch (e: any) {
              setResult({
                id: `approve-${row.simulation_id}`,
                title: '审批失败',
                status: 'error',
                message: e?.message ?? '审批失败',
                timestamp: new Date().toISOString(),
                retryable: true,
              });
            }
          }}
        >
          审批
        </Button>
      ),
    },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <CommandPanel title="策略仿真操作" subtitle="展示阈值、仿真报告与审批反馈。">
        <Space>
          <Button
            onClick={async () => {
              try {
                await governanceApi.createSimulation({
                  policy_version: 'v1',
                  samples: Array.from({ length: 20 }).map((_, i) => ({
                    matched: i % 20 !== 0,
                    false_block: i % 40 === 0,
                    impacted: i % 6 === 0,
                    decision: i % 5 === 0 ? 'DENY' : 'ALLOW',
                  })),
                });
                setResult({
                  id: 'create-sim',
                  title: '仿真创建成功',
                  status: 'success',
                  message: '已创建仿真并刷新列表。默认阈值 coverage>=95%, false_block<=1%',
                  timestamp: new Date().toISOString(),
                });
                await load();
              } catch (e: any) {
                setResult({
                  id: 'create-sim',
                  title: '仿真创建失败',
                  status: 'error',
                  message: e?.message ?? '请求失败',
                  timestamp: new Date().toISOString(),
                  retryable: true,
                });
              }
            }}
            aria-label="create-simulation"
          >
            创建仿真
          </Button>
          <Button onClick={() => void load()} aria-label="refresh-simulations">刷新</Button>
          <AuditTraceLink />
        </Space>
      </CommandPanel>
      <ActionResultPanel result={result} onRetry={() => void load()} />
      <Card title="仿真结果">
        <Table rowKey="simulation_id" columns={columns} dataSource={rows} pagination={false} />
      </Card>
    </Space>
  );
}
