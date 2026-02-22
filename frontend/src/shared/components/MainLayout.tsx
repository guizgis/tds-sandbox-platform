import { Layout, Menu, theme } from 'antd';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { DesktopOutlined, AuditOutlined, SettingOutlined, UserOutlined, ShareAltOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import React, { useState } from 'react';

const { Header, Sider, Content } = Layout;

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();
  const navigate = useNavigate();
  const location = useLocation();

  const selectedKey = location.pathname.startsWith('/sandboxes')
    ? 'sandboxes'
    : location.pathname.startsWith('/federated')
    ? 'federated'
    : location.pathname.startsWith('/governance')
    ? 'governance'
    : location.pathname.startsWith('/audit')
    ? 'audit'
    : 'sandboxes';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
        <div className="h-8 m-4 bg-white/20 rounded flex items-center justify-center text-white font-bold tracking-wider text-[12px]">
           {collapsed ? 'TDS' : '可信数据空间沙箱 V2'}
        </div>
        <Menu
          theme="dark"
          selectedKeys={[selectedKey]}
          mode="inline"
          items={[
            {
              key: 'sandboxes',
              icon: <DesktopOutlined />,
              label: '沙箱管理',
              onClick: () => navigate('/sandboxes'),
            },
            {
              key: 'federated',
              icon: <ShareAltOutlined />,
              label: '分布式联邦',
              onClick: () => navigate('/federated'),
            },
            {
              key: 'results',
              icon: <SafetyCertificateOutlined />,
              label: '结果准出',
              onClick: () => navigate('/audit/results'),
            },
            {
              key: 'governance',
              icon: <SettingOutlined />,
              label: '治理控制台',
              onClick: () => navigate('/governance'),
            },
            {
              key: 'audit',
              icon: <AuditOutlined />,
              label: '审计日志',
              onClick: () => navigate('/audit'),
            },
          ]}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: 0, background: colorBgContainer }} className="px-6 flex items-center justify-between shadow-sm z-10">
           <h1 className="text-xl font-semibold m-0 text-slate-800">TDS 数据沙箱平台</h1>
           <div className="flex items-center gap-4 pr-6">
             <div className="text-sm text-gray-500 flex items-center gap-2">
                <UserOutlined />
                当前用户: <span className="font-medium text-gray-800">管理员 (Administrator)</span>
             </div>
             <SettingOutlined className="text-lg cursor-pointer hover:text-blue-500 transition-colors" />
           </div>
        </Header>
        <Content style={{ margin: '16px 24px' }}>
          <div
            className="h-full overflow-auto"
            style={{
              padding: 24,
              minHeight: 'calc(100vh - 112px)',
              background: colorBgContainer,
              borderRadius: borderRadiusLG,
            }}
          >
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
