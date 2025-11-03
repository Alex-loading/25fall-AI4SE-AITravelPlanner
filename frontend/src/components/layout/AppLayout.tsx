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
      <Sider width={220} theme="light" className="proto-sider">
        <Sidebar />
      </Sider>
      <Layout>
        <Header className="proto-header" style={{ background: colorBgContainer }}>
          <div className="proto-header__tape" />
          <div style={{ fontWeight: 600, color: '#4a4a4a' }}>🌍 AI智能旅行规划助手</div>
        </Header>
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


