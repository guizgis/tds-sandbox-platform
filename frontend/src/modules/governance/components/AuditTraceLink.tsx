import { Typography } from 'antd';

interface Props {
  eventId?: string;
}

export default function AuditTraceLink({ eventId }: Props) {
  const href = eventId ? `/audit/logs?event_id=${encodeURIComponent(eventId)}` : '/audit';
  return <Typography.Link href={href}>审计追踪</Typography.Link>;
}
