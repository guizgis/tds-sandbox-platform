import { Card, Space, Typography } from 'antd';

interface Props {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export default function CommandPanel({ title, subtitle, children }: Props) {
  return (
    <Card title={title} aria-label={`command-panel-${title}`}>
      <Space direction="vertical" style={{ width: '100%' }}>
        {subtitle ? <Typography.Text type="secondary">{subtitle}</Typography.Text> : null}
        {children}
      </Space>
    </Card>
  );
}
