import { Button, Card, Col, Row, Typography } from 'antd';
import { useAuthStore } from '../stores/authStore';

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <Card className="stat-card">
      <div className="proto-strip" />
      <Typography.Title level={2} style={{ marginBottom: 8 }}>{value}</Typography.Title>
      <Typography.Text style={{ color: '#806f5c' }}>{title}</Typography.Text>
    </Card>
  );
}

function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Typography.Title level={4}>🏠 首页仪表板</Typography.Title>
        <Typography.Paragraph type="secondary">快速概览与常用操作</Typography.Paragraph>
        <Button className="mock-button">✨ 创建新的旅行计划</Button>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}><StatCard title="计划中的旅行" value="3" /></Col>
        <Col xs={24} md={8}><StatCard title="已完成的旅行" value="12" /></Col>
        <Col xs={24} md={8}><StatCard title="累计旅行花费" value="¥45,680" /></Col>
      </Row>

      {user && (
        <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
          当前登录：{user.email}
        </Typography.Paragraph>
      )}

      <Typography.Title level={5} style={{ marginTop: 24 }}>📅 当前旅行计划</Typography.Title>
      <Card style={{ marginBottom: 12 }} className="proto-panel">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 600 }}>🗾 日本东京5日游</div>
            <div style={{ color: '#666' }}>📅 2025-12-01 至 2025-12-05 | 💰 ¥10,000 | 👥 2人</div>
          </div>
          <Button className="mock-button secondary">查看详情</Button>
        </div>
      </Card>
      <Card className="proto-panel">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 600 }}>🏔️ 成都-九寨沟7日游</div>
            <div style={{ color: '#666' }}>📅 2025-11-15 至 2025-11-21 | 💰 ¥8,000 | 👥 4人</div>
          </div>
          <Button className="mock-button secondary">查看详情</Button>
        </div>
      </Card>
    </div>
  );
}

export default DashboardPage;


