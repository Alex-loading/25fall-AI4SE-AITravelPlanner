import { Button, Card, Col, Row, Typography, Spin, Empty, message } from 'antd';
import { useAuthStore } from '../stores/authStore';
import { useEffect, useState } from 'react';
import { travelService, expenseService } from '../services/travelService';
import type { TravelPlan } from '../services/travelService';
import { useNavigate } from 'react-router-dom';

interface DashboardStats {
  planningCount: number;
  completedCount: number;
  totalExpenses: number;
}

function StatCard({ title, value, loading }: { title: string; value: string; loading?: boolean }) {
  return (
    <Card className="stat-card">
      <div className="proto-strip" />
      {loading ? (
        <Spin />
      ) : (
        <>
          <Typography.Title level={2} style={{ marginBottom: 8 }}>{value}</Typography.Title>
          <Typography.Text style={{ color: '#806f5c' }}>{title}</Typography.Text>
        </>
      )}
    </Card>
  );
}

function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    planningCount: 0,
    completedCount: 0,
    totalExpenses: 0,
  });
  const [recentPlans, setRecentPlans] = useState<TravelPlan[]>([]);

  // 加载仪表板数据
  useEffect(() => {
    if (!user) return;

    const loadDashboardData = async () => {
      try {
        setLoading(true);

        // 获取统计数据
        const travelStats = await travelService.getUserStats();
        const totalExpenses = await expenseService.getUserTotalExpenses();

        setStats({
          planningCount: travelStats.planningCount + travelStats.confirmedCount + travelStats.ongoingCount,
          completedCount: travelStats.completedCount,
          totalExpenses,
        });

        // 获取最近的旅行计划（最多显示3个）
        const plans = await travelService.getPlans({ limit: 3 });
        setRecentPlans(plans);

      } catch (error: any) {
        console.error('加载仪表板数据失败:', error);
        message.error('加载数据失败，请刷新页面重试');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [user]);

  // 格式化日期
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('zh-CN');
  };

  // 获取状态标签
  const getStatusEmoji = (status: string | null) => {
    switch (status) {
      case 'planning': return '📝';
      case 'confirmed': return '✅';
      case 'ongoing': return '🚀';
      case 'completed': return '✨';
      case 'cancelled': return '❌';
      default: return '📅';
    }
  };

  // 格式化金额
  const formatMoney = (amount: number) => {
    return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Typography.Title level={4}>🏠 首页仪表板</Typography.Title>
        <Typography.Paragraph type="secondary">快速概览与常用操作</Typography.Paragraph>
        <Button
          className="mock-button"
          onClick={() => navigate('/create')}
        >
          ✨ 创建新的旅行计划
        </Button>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <StatCard
            title="计划中的旅行"
            value={loading ? '...' : String(stats.planningCount)}
            loading={loading}
          />
        </Col>
        <Col xs={24} md={8}>
          <StatCard
            title="已完成的旅行"
            value={loading ? '...' : String(stats.completedCount)}
            loading={loading}
          />
        </Col>
        <Col xs={24} md={8}>
          <StatCard
            title="累计旅行花费"
            value={loading ? '...' : formatMoney(stats.totalExpenses)}
            loading={loading}
          />
        </Col>
      </Row>

      {user && (
        <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
          当前登录：{user.email}
        </Typography.Paragraph>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 }}>
        <Typography.Title level={5} style={{ margin: 0 }}>
          📅 最近的旅行计划
        </Typography.Title>
        {recentPlans.length > 0 && (
          <Button
            type="link"
            onClick={() => navigate('/history')}
          >
            查看全部
          </Button>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin size="large" tip="加载中..." />
        </div>
      ) : recentPlans.length === 0 ? (
        <Empty
          description="还没有旅行计划，创建第一个吧！"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <Button
            type="primary"
            onClick={() => navigate('/create')}
          >
            创建旅行计划
          </Button>
        </Empty>
      ) : (
        recentPlans.map((plan) => (
          <Card
            key={plan.id}
            style={{ marginBottom: 12 }}
            className="proto-panel"
            hoverable
            onClick={() => navigate(`/itinerary/${plan.id}`)}
          >
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 600 }}>
                  {getStatusEmoji(plan.status)} {plan.title}
                </div>
                <div style={{ color: '#666', fontSize: '14px', marginTop: 4 }}>
                  📅 {formatDate(plan.start_date)} 至 {formatDate(plan.end_date)} |
                  💰 {plan.total_budget ? formatMoney(Number(plan.total_budget)) : '未设置预算'} |
                  👥 {plan.travelers_count || 1}人 |
                  📍 {plan.destination}
                </div>
              </div>
              <Button className="mock-button secondary">查看详情</Button>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

export default DashboardPage;



