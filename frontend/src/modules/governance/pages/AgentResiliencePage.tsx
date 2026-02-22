import { Button, Card, Space, Tag, Typography } from 'antd';
import { useState } from 'react';
import { governanceApi } from '../api/governanceApi';
import ActionResultPanel from '../components/ActionResultPanel';
import AuditTraceLink from '../components/AuditTraceLink';
import CommandPanel from '../components/CommandPanel';
import type { GovernanceActionResult } from '../model/types';

const AGENT_ID = 'org-agent-01';

export default function AgentResiliencePage() {
  const [agentState, setAgentState] = useState<any>(null);
  const [result, setResult] = useState<GovernanceActionResult | null>(null);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <CommandPanel title="Agent 韧性操作" subtitle="展示降级状态、快照有效性与补报追踪。">
        <Space wrap>
          <Button
            onClick={async () => {
              await governanceApi.uploadAgentSnapshot(AGENT_ID, { version: 'v1', policy: { allow: true }, ttl_seconds: 300 });
              setResult({
                id: 'agent-snapshot',
                title: '快照下发完成',
                status: 'success',
                message: '已刷新策略快照，请继续查看状态。',
                timestamp: new Date().toISOString(),
              });
            }}
          >
            下发快照
          </Button>
          <Button
            onClick={async () => {
              const r = await governanceApi.sendHeartbeat(AGENT_ID, false);
              setResult({
                id: 'agent-heartbeat',
                title: '心跳执行完成',
                status: 'info',
                message: `degraded=${r.degraded}, failures=${r.heartbeat_failures}`,
                timestamp: new Date().toISOString(),
              });
            }}
          >
            心跳失败
          </Button>
          <Button
            onClick={async () => {
              const r = await governanceApi.submitBackfill(AGENT_ID, [
                { event_id: `bf-${Date.now()}`, type: 'audit' },
                { event_id: `bf-${Date.now() + 1}`, type: 'decision' },
              ]);
              setResult({
                id: 'agent-backfill',
                title: '补报提交完成',
                status: 'success',
                message: `accepted=${r.accepted}, duplicates=${r.duplicates}`,
                timestamp: new Date().toISOString(),
              });
            }}
          >
            提交补报
          </Button>
          <Button onClick={async () => setAgentState(await governanceApi.getAgentState(AGENT_ID))}>刷新状态</Button>
          <AuditTraceLink />
        </Space>
      </CommandPanel>
      <ActionResultPanel result={result} />
      <Card title="Agent 状态观测">
        {agentState ? (
          <Space direction="vertical">
            <Typography.Text>Agent ID: {agentState.agent_id}</Typography.Text>
            <Typography.Text>
              Degraded: {agentState.degraded ? <Tag color="orange">true</Tag> : <Tag color="green">false</Tag>}
            </Typography.Text>
            <Typography.Text>Heartbeat Failures: {agentState.heartbeat_failures}</Typography.Text>
            <Typography.Text>Snapshot Version: {agentState.snapshot_version}</Typography.Text>
          </Space>
        ) : (
          '暂无数据，请先刷新状态。'
        )}
      </Card>
    </Space>
  );
}
