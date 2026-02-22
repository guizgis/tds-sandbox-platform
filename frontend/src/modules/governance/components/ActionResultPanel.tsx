import { Alert, Button, Space, Typography } from 'antd';
import type { GovernanceActionResult } from '../model/types';

interface Props {
  result: GovernanceActionResult | null;
  onRetry?: () => void;
}

export default function ActionResultPanel({ result, onRetry }: Props) {
  if (!result) return null;

  const type = result.status === 'error' ? 'error' : result.status === 'success' ? 'success' : 'info';

  return (
    <Alert
      type={type}
      showIcon
      message={result.title}
      description={
        <Space direction="vertical" size={4}>
          <Typography.Text>{result.message}</Typography.Text>
          <Typography.Text type="secondary">执行时间: {new Date(result.timestamp).toLocaleString()}</Typography.Text>
          {result.auditRef ? <Typography.Link href={result.auditRef}>查看审计记录</Typography.Link> : null}
          {result.retryable && onRetry ? (
            <Button size="small" onClick={onRetry} aria-label="retry-governance-action">
              重试
            </Button>
          ) : null}
        </Space>
      }
    />
  );
}
