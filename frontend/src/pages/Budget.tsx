import {
  Card,
  Typography,
  Button,
  Table,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  message,
  Statistic,
  Row,
  Col,
  Tag,
  Space,
  Popconfirm,
  Empty
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  DollarOutlined,
  ShoppingOutlined,
  CarOutlined,
  HomeOutlined,
  CoffeeOutlined,
  TagOutlined
} from '@ant-design/icons';
import { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';
import type { Database } from '../types/database.types';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { TextArea } = Input;

type TravelPlanRow = Database['public']['Tables']['travel_plans']['Row'];
type ExpenseRow = Database['public']['Tables']['expenses']['Row'];

interface ExpenseFormData {
  plan_id: string;
  amount: number;
  category: string;
  description: string;
  expense_date: string;
  location?: string;
}

const categoryOptions = [
  { label: '交通', value: 'transportation', icon: <CarOutlined />, color: 'blue' },
  { label: '住宿', value: 'accommodation', icon: <HomeOutlined />, color: 'orange' },
  { label: '餐饮', value: 'dining', icon: <CoffeeOutlined />, color: 'green' },
  { label: '门票', value: 'tickets', icon: <TagOutlined />, color: 'purple' },
  { label: '购物', value: 'shopping', icon: <ShoppingOutlined />, color: 'magenta' },
  { label: '其他', value: 'other', icon: <DollarOutlined />, color: 'default' }
];

function BudgetPage() {
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<TravelPlanRow[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRow | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    if (user) {
      loadPlans();
    }
  }, [user]);

  useEffect(() => {
    if (selectedPlanId) {
      loadExpenses(selectedPlanId);
    }
  }, [selectedPlanId]);

  const loadPlans = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('travel_plans')
        .select('*')
        .eq('user_id', user.id)
        .order('start_date', { ascending: false });

      if (error) throw error;

      const typedData = (data || []) as TravelPlanRow[];
      setPlans(typedData);
      if (typedData.length > 0 && !selectedPlanId) {
        setSelectedPlanId(typedData[0].id);
      }
    } catch (err) {
      console.error('加载行程失败:', err);
      message.error('加载行程失败');
    } finally {
      setLoading(false);
    }
  };

  const loadExpenses = async (planId: string) => {
    if (!user) return;

    try {
      setLoading(true);
      // @ts-ignore - Supabase type issue
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('plan_id', planId)
        .eq('user_id', user.id)
        .order('expense_date', { ascending: false });

      if (error) throw error;

      setExpenses(data || []);
    } catch (err) {
      console.error('加载费用记录失败:', err);
      message.error('加载费用记录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = () => {
    if (!selectedPlanId) {
      message.warning('请先选择一个行程');
      return;
    }
    setEditingExpense(null);
    form.resetFields();
    form.setFieldsValue({
      plan_id: selectedPlanId,
      expense_date: dayjs()
    });
    setModalVisible(true);
  };

  const handleEditExpense = (expense: ExpenseRow) => {
    setEditingExpense(expense);
    form.setFieldsValue({
      ...expense,
      expense_date: expense.expense_date ? dayjs(expense.expense_date) : dayjs()
    });
    setModalVisible(true);
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!user) return;

    try {
      // @ts-ignore - Supabase type issue
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', expenseId)
        .eq('user_id', user.id);

      if (error) throw error;

      message.success('删除成功');
      if (selectedPlanId) {
        loadExpenses(selectedPlanId);
      }
    } catch (err) {
      console.error('删除费用记录失败:', err);
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    if (!user) return;

    try {
      const values = await form.validateFields();
      const expenseData: any = {
        ...values,
        expense_date: values.expense_date.toISOString(),
        user_id: user.id
      };

      if (editingExpense) {
        // 更新
        // @ts-ignore - Supabase type issue
        const { error } = await supabase
          .from('expenses')
          // @ts-ignore - Supabase type issue
          .update(expenseData)
          .eq('id', editingExpense.id)
          .eq('user_id', user.id);

        if (error) throw error;
        message.success('更新成功');
      } else {
        // 新增
        // @ts-ignore - Supabase type issue
        const { error } = await supabase
          .from('expenses')
          // @ts-ignore - Supabase type issue
          .insert(expenseData);

        if (error) throw error;
        message.success('添加成功');
      }

      setModalVisible(false);
      if (selectedPlanId) {
        loadExpenses(selectedPlanId);
      }
    } catch (err) {
      console.error('保存费用记录失败:', err);
      message.error('保存失败');
    }
  };

  const getCategoryInfo = (category: string) => {
    return categoryOptions.find(opt => opt.value === category) || categoryOptions[5];
  };

  const selectedPlan = plans.find(p => p.id === selectedPlanId);

  // 计算统计数据
  const totalExpense = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
  const totalBudget = selectedPlan?.total_budget || 0;
  const remaining = totalBudget - totalExpense;
  const usagePercent = totalBudget > 0 ? ((totalExpense / totalBudget) * 100).toFixed(1) : '0';

  // 按类别统计
  const categoryStats = categoryOptions.map(cat => {
    const total = expenses
      .filter(exp => exp.category === cat.value)
      .reduce((sum, exp) => sum + Number(exp.amount), 0);
    return { ...cat, total };
  }).filter(stat => stat.total > 0);

  const columns = [
    {
      title: '日期',
      dataIndex: 'expense_date',
      key: 'expense_date',
      width: 120,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD')
    },
    {
      title: '类别',
      dataIndex: 'category',
      key: 'category',
      width: 100,
      render: (category: string) => {
        const info = getCategoryInfo(category);
        return (
          <Tag color={info.color} icon={info.icon}>
            {info.label}
          </Tag>
        );
      }
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true
    },
    {
      title: '地点',
      dataIndex: 'location',
      key: 'location',
      width: 120,
      ellipsis: true
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (amount: number) => (
        <Text strong style={{ color: '#f5222d' }}>¥{amount.toFixed(2)}</Text>
      )
    },
    {
      title: '操作',
      key: 'action',
      width: 240,
      render: (_: any, record: ExpenseRow) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEditExpense(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这条记录吗？"
            onConfirm={() => handleDeleteExpense(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Typography.Title level={4}>💰 费用管理</Typography.Title>
        <Typography.Paragraph type="secondary">管理您的旅行费用</Typography.Paragraph>
      </div>

      {/* 选择行程 */}
      <Card style={{ marginBottom: 16 }}>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <Text strong>选择行程：</Text>
            <Select
              style={{ width: 400, marginLeft: 12 }}
              placeholder="请选择行程"
              value={selectedPlanId}
              onChange={setSelectedPlanId}
              loading={loading}
            >
              {plans.map(plan => (
                <Select.Option key={plan.id} value={plan.id}>
                  {plan.title} ({plan.destination}) - {plan.start_date}
                </Select.Option>
              ))}
            </Select>
          </div>

          {selectedPlan && (
            <Row gutter={16}>
              <Col span={6}>
                <Card>
                  <Statistic
                    title="总预算"
                    value={totalBudget}
                    precision={2}
                    prefix="¥"
                    valueStyle={{ color: '#3f8600' }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card>
                  <Statistic
                    title="已花费"
                    value={totalExpense}
                    precision={2}
                    prefix="¥"
                    valueStyle={{ color: '#cf1322' }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card>
                  <Statistic
                    title="剩余预算"
                    value={remaining}
                    precision={2}
                    prefix="¥"
                    valueStyle={{ color: remaining >= 0 ? '#1890ff' : '#cf1322' }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card>
                  <Statistic
                    title="预算使用率"
                    value={usagePercent}
                    suffix="%"
                    valueStyle={{
                      color: Number(usagePercent) > 100 ? '#cf1322' :
                        Number(usagePercent) > 80 ? '#fa8c16' : '#3f8600'
                    }}
                  />
                </Card>
              </Col>
            </Row>
          )}
        </Space>
      </Card>

      {/* 分类统计 */}
      {selectedPlan && categoryStats.length > 0 && (
        <Card title="📊 分类统计" style={{ marginBottom: 16 }}>
          <Row gutter={[16, 16]}>
            {categoryStats.map(stat => (
              <Col span={8} key={stat.value}>
                <Card size="small">
                  <Space>
                    <span style={{ fontSize: 24 }}>{stat.icon}</span>
                    <div>
                      <Text type="secondary">{stat.label}</Text>
                      <div>
                        <Text strong style={{ fontSize: 18, color: '#f5222d' }}>
                          ¥{stat.total.toFixed(2)}
                        </Text>
                      </div>
                    </div>
                  </Space>
                </Card>
              </Col>
            ))}
          </Row>
        </Card>
      )}

      {/* 费用记录列表 */}
      <Card
        title="📝 费用记录"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAddExpense}
            disabled={!selectedPlanId}
          >
            添加记录
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={expenses}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 10,
            showTotal: (total) => `共 ${total} 条记录`
          }}
          locale={{
            emptyText: selectedPlanId ? (
              <Empty description="暂无费用记录，点击上方按钮添加" />
            ) : (
              <Empty description="请先选择一个行程" />
            )
          }}
        />
      </Card>

      {/* 添加/编辑费用模态框 */}
      <Modal
        title={editingExpense ? '编辑费用记录' : '添加费用记录'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
        okText="保存"
        cancelText="取消"
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            expense_date: dayjs()
          }}
        >
          <Form.Item name="plan_id" hidden>
            <Input />
          </Form.Item>

          <Form.Item
            label="费用类别"
            name="category"
            rules={[{ required: true, message: '请选择费用类别' }]}
          >
            <Select placeholder="选择类别">
              {categoryOptions.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>
                  <Space>
                    {opt.icon}
                    {opt.label}
                  </Space>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="金额"
            name="amount"
            rules={[
              { required: true, message: '请输入金额' },
              { type: 'number', min: 0, message: '金额不能为负数' }
            ]}
          >
            <InputNumber
              style={{ width: '100%' }}
              prefix="¥"
              precision={2}
              placeholder="0.00"
            />
          </Form.Item>

          <Form.Item
            label="描述"
            name="description"
            rules={[{ required: true, message: '请输入描述' }]}
          >
            <TextArea
              rows={3}
              placeholder="请描述具体花费项，如：早餐、出租车、景点门票等"
            />
          </Form.Item>

          <Form.Item
            label="日期"
            name="expense_date"
            rules={[{ required: true, message: '请选择日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            label="地点"
            name="location"
          >
            <Input placeholder="消费地点（可选）" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default BudgetPage;


