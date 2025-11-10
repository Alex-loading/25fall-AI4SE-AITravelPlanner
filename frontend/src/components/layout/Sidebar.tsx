import { Menu } from 'antd';
import {
  DashboardOutlined,
  DollarOutlined,
  SettingOutlined,
  LoginOutlined,
  HistoryOutlined
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

function Sidebar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  return (
    <div>
      <div className="proto-sider__brand">AI Trip Planner</div>
      <Menu
        mode="inline"
        selectedKeys={[pathname]}
        onClick={async (e) => {
          if (e.key === 'logout') {
            await signOut();
            navigate('/login');
            return;
          }
          navigate(e.key);
        }}
        items={[
          { key: '/dashboard', icon: <DashboardOutlined />, label: '首页仪表板' },
          { key: '/history', icon: <HistoryOutlined />, label: '历史行程' },
          { key: '/budget', icon: <DollarOutlined />, label: '费用管理' },
          { key: '/settings', icon: <SettingOutlined />, label: '设置' },
          user
            ? { key: 'logout', icon: <LoginOutlined />, label: '退出登录' }
            : { key: '/login', icon: <LoginOutlined />, label: '登录/注册' }
        ]}
      />
    </div>
  );
}

export default Sidebar;


