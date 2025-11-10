import { Button, Card, Typography, Spin, Empty, message, Pagination, Select, Input } from 'antd';
import { useAuthStore } from '../stores/authStore';
import { useEffect, useState } from 'react';
import { travelService } from '../services/travelService';
import type { TravelPlan } from '../services/travelService';
import { useNavigate } from 'react-router-dom';
import { SearchOutlined } from '@ant-design/icons';

const { Option } = Select;

function HistoryPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [allPlans, setAllPlans] = useState<TravelPlan[]>([]);
  const [filteredPlans, setFilteredPlans] = useState<TravelPlan[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState('');
  const pageSize = 10;

  // 加载所有旅行计划
  useEffect(() => {
    if (!user) return;

    const loadAllPlans = async () => {
      try {
        setLoading(true);
        const plans = await travelService.getPlans();
        setAllPlans(plans);
        setFilteredPlans(plans);
      } catch (error: any) {
        console.error('加载历史行程失败:', error);
        message.error('加载数据失败，请刷新页面重试');
      } finally {
        setLoading(false);
      }
    };

    loadAllPlans();
  }, [user]);

  // 过滤和搜索
  useEffect(() => {
    let filtered = allPlans;

    // 状态过滤
    if (statusFilter !== 'all') {
      filtered = filtered.filter(plan => plan.status === statusFilter);
    }

    // 搜索过滤
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter(plan =>
        plan.title?.toLowerCase().includes(searchLower) ||
        plan.destination?.toLowerCase().includes(searchLower)
      );
    }

    setFilteredPlans(filtered);
    setCurrentPage(1); // 重置到第一页
  }, [statusFilter, searchText, allPlans]);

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

  // 获取状态文本
  const getStatusText = (status: string | null) => {
    switch (status) {
      case 'planning': return '规划中';
      case 'confirmed': return '已确认';
      case 'ongoing': return '进行中';
      case 'completed': return '已完成';
      case 'cancelled': return '已取消';
      default: return '未知';
    }
  };

  // 格式化金额
  const formatMoney = (amount: number) => {
    return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  // 分页数据
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentPlans = filteredPlans.slice(startIndex, endIndex);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <Typography.Title level={4}>📚 历史行程</Typography.Title>
          <Typography.Paragraph type="secondary">
            共 {filteredPlans.length} 个行程
          </Typography.Paragraph>
        </div>
        <Button
          type="primary"
          onClick={() => navigate('/create')}
        >
          ✨ 创建新计划
        </Button>
      </div>

      {/* 过滤和搜索栏 */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Input
            placeholder="搜索目的地或标题..."
            prefix={<SearchOutlined />}
            style={{ width: 250 }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
          />
          <Select
            style={{ width: 150 }}
            value={statusFilter}
            onChange={setStatusFilter}
          >
            <Option value="all">全部状态</Option>
            <Option value="planning">📝 规划中</Option>
            <Option value="confirmed">✅ 已确认</Option>
            <Option value="ongoing">🚀 进行中</Option>
            <Option value="completed">✨ 已完成</Option>
            <Option value="cancelled">❌ 已取消</Option>
          </Select>
        </div>
      </Card>

      {/* 行程列表 */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin size="large" tip="加载中..." />
        </div>
      ) : filteredPlans.length === 0 ? (
        <Empty
          description={searchText || statusFilter !== 'all' ? '没有找到匹配的行程' : '还没有旅行计划，创建第一个吧！'}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          {!searchText && statusFilter === 'all' && (
            <Button
              type="primary"
              onClick={() => navigate('/create')}
            >
              创建旅行计划
            </Button>
          )}
        </Empty>
      ) : (
        <>
          {currentPlans.map((plan) => (
            <Card
              key={plan.id}
              style={{ marginBottom: 12 }}
              className="proto-panel"
              hoverable
              onClick={() => navigate(`/itinerary/${plan.id}`)}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: '16px' }}>
                      {getStatusEmoji(plan.status)} {plan.title}
                    </span>
                    <span style={{
                      fontSize: '12px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: plan.status === 'completed' ? '#f6ffed' :
                        plan.status === 'ongoing' ? '#e6f7ff' :
                          plan.status === 'confirmed' ? '#fff7e6' : '#f5f5f5',
                      color: plan.status === 'completed' ? '#52c41a' :
                        plan.status === 'ongoing' ? '#1890ff' :
                          plan.status === 'confirmed' ? '#fa8c16' : '#666'
                    }}>
                      {getStatusText(plan.status)}
                    </span>
                  </div>
                  <div style={{ color: '#666', fontSize: '14px' }}>
                    📅 {formatDate(plan.start_date)} 至 {formatDate(plan.end_date)} |
                    💰 {plan.total_budget ? formatMoney(Number(plan.total_budget)) : '未设置预算'} |
                    👥 {plan.travelers_count || 1}人 |
                    📍 {plan.destination}
                  </div>
                </div>
                <Button className="mock-button secondary">查看详情</Button>
              </div>
            </Card>
          ))}

          {/* 分页 */}
          {filteredPlans.length > pageSize && (
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <Pagination
                current={currentPage}
                total={filteredPlans.length}
                pageSize={pageSize}
                onChange={setCurrentPage}
                showSizeChanger={false}
                showTotal={(total) => `共 ${total} 条`}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default HistoryPage;
