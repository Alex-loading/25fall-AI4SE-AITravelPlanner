import { Layout, theme } from 'antd';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

const { Sider, Content, Header } = Layout;

function AppLayout() {
  const {
    token: { colorBgContainer, borderRadiusLG }
  } = theme.useToken();

  return (
    <Layout style={{ minHeight: '100vh' }} className="proto-container">
      <Header className="proto-header" style={{ background: colorBgContainer, display: 'flex', alignItems: 'center', paddingLeft: 24 }}>
        <div className="proto-header__tape" />
        <div style={{ fontWeight: 600, color: '#4a4a4a' }}>🌍 AI Travel Planner</div>
      </Header>
      <Layout>
        <Sider width={220} theme="light" className="proto-sider">
          <Sidebar />
        </Sider>
        <Content style={{ margin: 16 }}>
          <div className="proto-panel proto-panel__grid-bg" style={{ padding: 16, background: colorBgContainer, borderRadius: borderRadiusLG }}>
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}

export default AppLayout;


