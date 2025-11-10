import { Button, Card, Col, DatePicker, Form, Input, InputNumber, Row, Typography, message, Alert, Spin } from 'antd';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { initXfyunService } from '../services/xfyunService';
import { getXunfeiConfig } from '../services/apiKeyService';
import { generateStructuredTravelPlan, callAlibabaBailianModelAPI } from '../services/alibabaService';
import { supabase, type Inserts } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';
import type { Database } from '../types/database.types';
import type { CreatePlanFormData, TripPlanResponse } from '../types/travelPlan.types';
import dayjs, { Dayjs } from 'dayjs';

const { TextArea } = Input;

type TravelPlanRow = Database['public']['Tables']['travel_plans']['Row'];

function CreatePlanPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [isRecording, setIsRecording] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [xfyunService, setXfyunService] = useState<ReturnType<typeof initXfyunService> | null>(null);

  useEffect(() => {
    // 从用户配置中初始化科大讯飞服务
    const initService = async () => {
      if (!user) {
        console.log('未登录，无法初始化科大讯飞服务');
        return;
      }

      try {
        const { config, error: configError } = await getXunfeiConfig(user.id);

        if (configError) {
          console.error('获取科大讯飞配置失败:', configError);
          return;
        }

        if (config && config.appId && config.apiKey && config.apiSecret) {
          const service = initXfyunService({
            appId: config.appId,
            apiKey: config.apiKey,
            apiSecret: config.apiSecret,
          });
          setXfyunService(service);
          console.log('✓ 科大讯飞语音识别服务已初始化');
        } else {
          console.log('科大讯飞配置不完整，请在设置中配置');
        }
      } catch (err) {
        console.error('初始化科大讯飞服务失败:', err);
      }
    };

    initService();
  }, [user]);

  const handleVoiceClick = async () => {
    if (!user) {
      message.error('请先登录');
      return;
    }

    if (!xfyunService) {
      message.error('语音识别服务未配置，请在设置中配置科大讯飞 API');
      return;
    }

    if (isRecording) {
      // 停止录音
      xfyunService.stopRecognition();
      setIsRecording(false);
      message.info('录音已停止');
    } else {
      // 开始录音
      setError('');
      setRecognizedText('');
      setIsRecording(true);

      try {
        await xfyunService.startRecognition(
          (result) => {
            // 识别结果回调 - 累积文本
            setRecognizedText((prev) => prev + result.text);

            // 识别完成
            if (result.isFinal) {
              setIsRecording(false);
              message.success(`识别完成: ${result.text}`);
              console.log('✓ 语音识别完成，完整文本:', result.text);
            } else {
              // 中间结果
              console.log('→ 识别中间结果:', result.text);
            }
          },
          (errorMsg) => {
            // 错误回调
            setError(errorMsg);
            setIsRecording(false);
            message.error(errorMsg);
          }
        );

        message.info('开始录音，请说话...');
      } catch (err) {
        setIsRecording(false);
        const errorMsg = err instanceof Error ? err.message : '启动录音失败';
        setError(errorMsg);
        message.error(errorMsg);
      }
    }
  };

  // 使用大模型解析语音识别文本并填充表单
  const parseVoiceInput = async (text: string) => {
    if (!user) {
      message.error('请先登录');
      return;
    }

    try {
      message.loading({ content: '正在智能识别旅行信息...', key: 'parsing', duration: 0 });

      // 使用模型API进行信息提取（更快速、更准确）
      const systemPrompt = `你是一个旅行信息提取助手。请从用户的旅行需求描述中提取关键信息，并以JSON格式返回。
如果某个字段无法从文本中提取，请设置为null。今天是${dayjs().format('YYYY-MM-DD')}，推断用户的出发日期时请考虑这一点，若用户未提供出发时间，请设置为明天。
严格按照以下JSON格式输出，不要包含任何其他文字：
{
  "origin": "出发地（城市名称）",
  "destination": "目的地（城市或国家名称）",
  "departure_date": "出发日期（YYYY-MM-DD）",
  "total_days": 天数（整数），
  "budget": 预算（人民币元，整数，如果提到万元请转换为元），
  "travelers_count": 同行人数（整数），
  "preferences": "旅行偏好和备注（提取用户的兴趣点、要求等）"
}`;

      const userPrompt = `用户描述：${text}`;

      const result = await callAlibabaBailianModelAPI(user.id, userPrompt, systemPrompt);

      message.destroy('parsing');

      if (!result.success || !result.data) {
        throw new Error(result.error || '解析失败');
      }

      // 清理可能的markdown代码块
      let jsonText = result.data.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }

      // 解析JSON
      const formValues = JSON.parse(jsonText);

      // 优先使用模型返回的出发日期；若无则尝试从原始文本中提取自然语言日期；仍无则默认明天
      const parsedDate = (() => {
        if (formValues.departure_date) {
          // 模型可能返回 YYYY-MM-DD 或其他可解析格式
          try {
            return dayjs(formValues.departure_date);
          } catch (e) {
            // fallthrough
          }
        }

        // 默认：明天
        return dayjs().add(1, 'day');
      })();

      formValues.departure_date = parsedDate;

      // 移除null值
      Object.keys(formValues).forEach(key => {
        if (formValues[key] === null) {
          delete formValues[key];
        }
      });

      form.setFieldsValue(formValues);
      message.success('智能识别完成！已自动填充表单');

    } catch (error) {
      message.destroy('parsing');
      console.error('解析语音输入失败:', error);
      message.error('智能识别失败，请手动填写表单');
    }
  };

  // 通过语音输入生成行程
  const handleGenerateFromVoice = async () => {
    if (!recognizedText) {
      message.warning('请先进行语音输入');
      return;
    }

    if (!user) {
      message.error('请先登录');
      return;
    }

    // 解析语音文本（现在是异步的）
    await parseVoiceInput(recognizedText);
  };

  // 保存旅行计划到数据库
  const saveTravelPlan = async (planData: TripPlanResponse): Promise<TravelPlanRow> => {
    if (!user) {
      throw new Error('用户未登录');
    }

    const { trip_plan } = planData;
    const { meta_info } = trip_plan;

    // 计算结束日期
    const startDate = new Date(meta_info.departure_date);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + meta_info.total_days - 1);

    // 构建插入数据
    const insertData: Inserts<'travel_plans'> = {
      user_id: user.id,
      title: `${meta_info.destination}${meta_info.total_days}日游`,
      destination: meta_info.destination,
      start_date: meta_info.departure_date,
      end_date: endDate.toISOString().split('T')[0],
      total_budget: meta_info.budget?.total || 0,
      travelers_count: meta_info.travelers?.count || 1,
      plan_data: planData as any
    };

    // 插入数据库
    const { data, error } = await supabase
      .from('travel_plans')
      .insert(insertData as any)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data as TravelPlanRow;
  };

  // 表单提交处理
  const handleFormSubmit = async (values: any) => {
    if (!user) {
      message.error('请先登录');
      return;
    }

    setIsGenerating(true);
    setError('');

    try {
      // 构建表单数据
      const formData: CreatePlanFormData = {
        origin: values.origin,
        destination: values.destination,
        departure_date: values.departure_date.format('YYYY-MM-DD'),
        total_days: values.total_days,
        budget: values.budget,
        travelers_count: values.travelers_count,
        preferences: values.preferences
      };

      // 调用API生成旅行计划
      message.loading({ content: '正在生成旅行计划，请稍候...', key: 'generating', duration: 0 });

      const result = await generateStructuredTravelPlan(user.id, formData);

      message.destroy('generating');

      if (!result.success || !result.data) {
        throw new Error(result.error || '生成旅行计划失败');
      }

      // 保存到数据库
      const savedPlan = await saveTravelPlan(result.data);

      message.success('旅行计划生成成功！');

      // 跳转到详情页
      setTimeout(() => {
        navigate(`/itinerary/${savedPlan.id}`);
      }, 500);

    } catch (err) {
      console.error('生成旅行计划失败:', err);
      const errorMsg = err instanceof Error ? err.message : '生成失败，请重试';
      setError(errorMsg);
      message.error(errorMsg);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>✨ 创建旅行行程</Typography.Title>
        <Button
          onClick={() => navigate('/dashboard')}
          disabled={isGenerating}
        >
          返回首页
        </Button>
      </div>
      <Typography.Paragraph type="secondary">支持语音输入与表单输入</Typography.Paragraph>

      <Card style={{ marginBottom: 16 }} className="proto-panel">
        <div style={{ textAlign: 'center', margin: '20px 0' }}>
          <button
            className={`voice-button ${isRecording ? 'recording' : ''}`}
            onClick={handleVoiceClick}
            disabled={!xfyunService || isGenerating}
          >
            {isRecording ? '🔴' : '🎤'}
          </button>
          <div style={{ color: '#999', marginTop: 8 }}>
            {isRecording
              ? '正在录音中，点击停止...'
              : xfyunService
                ? '点击开始语音输入 | 示例：我从北京出发，想去日本，5天，预算1万元，喜欢美食和动漫，带孩子'
                : '语音识别服务未配置，请在设置中配置科大讯飞 API'
            }
          </div>
        </div>

        {error && (
          <Alert
            message={error}
            type="error"
            closable
            onClose={() => setError('')}
            style={{ marginBottom: 12 }}
          />
        )}

        {recognizedText && (
          <div style={{
            padding: '16px',
            background: isRecording ? '#e6f7ff' : '#f6ffed',
            border: `1px solid ${isRecording ? '#91d5ff' : '#b7eb8f'}`,
            borderRadius: '8px',
            marginBottom: 12,
            minHeight: '80px',
            transition: 'all 0.3s'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
              <Typography.Text strong style={{ fontSize: '14px' }}>
                {isRecording ? '🎤 识别中...' : '✅ 识别完成（点击文本进行编辑）'}
              </Typography.Text>
            </div>
            <TextArea
              value={recognizedText}
              onChange={e => setRecognizedText(e.target.value)}
              autoSize={{ minRows: 2, maxRows: 6 }}
              style={{
                marginTop: 8,
                fontSize: '15px',
                lineHeight: '1.8',
                color: '#262626',
                background: 'transparent',
                border: 'none',
                resize: 'vertical',
                padding: 0,
              }}
              disabled={isGenerating}
            />
          </div>
        )}

        <Button
          block
          className="mock-button"
          type="default"
          onClick={handleGenerateFromVoice}
          disabled={!recognizedText || isGenerating}
        >
          🤖 智能填充表单
        </Button>
      </Card>

      <Typography.Title level={5}>表单填写方式</Typography.Title>
      <Spin spinning={isGenerating} tip="正在生成旅行计划...">
        <Form
          form={form}
          layout="vertical"
          style={{ marginTop: 12 }}
          className="mock-input"
          onFinish={handleFormSubmit}
          initialValues={{
            travelers_count: 1,
            departure_date: dayjs().add(1, 'day')
          }}
        >
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item
                label="📍 出发地"
                name="origin"
                rules={[{ required: true, message: '请输入出发地' }]}
              >
                <Input placeholder="例如：北京" disabled={isGenerating} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                label="🎯 目的地"
                name="destination"
                rules={[{ required: true, message: '请输入目的地' }]}
              >
                <Input placeholder="例如：日本东京" disabled={isGenerating} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                label="📅 出行日期"
                name="departure_date"
                rules={[{ required: true, message: '请选择出行日期' }]}
              >
                <DatePicker
                  style={{ width: '100%' }}
                  disabled={isGenerating}
                  disabledDate={(current) => current && current < dayjs().startOf('day')}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                label="⏰ 出行天数"
                name="total_days"
                rules={[{ required: true, message: '请输入出行天数' }]}
              >
                <InputNumber
                  min={1}
                  max={30}
                  style={{ width: '100%' }}
                  placeholder="例如：5"
                  disabled={isGenerating}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                label="💰 旅行预算（元）"
                name="budget"
                rules={[{ required: true, message: '请输入旅行预算' }]}
              >
                <InputNumber
                  min={0}
                  style={{ width: '100%' }}
                  placeholder="例如：10000"
                  disabled={isGenerating}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                label="👥 同行人数"
                name="travelers_count"
                rules={[{ required: true, message: '请输入同行人数' }]}
              >
                <InputNumber
                  min={1}
                  max={20}
                  style={{ width: '100%' }}
                  placeholder="例如：2"
                  disabled={isGenerating}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={16}>
              <Form.Item
                label="📝 补充信息"
                name="preferences"
              >
                <TextArea
                  rows={4}
                  placeholder="例如：喜欢美食和动漫，带孩子出行，希望安排一些亲子活动..."
                  disabled={isGenerating}
                />
              </Form.Item>
            </Col>
          </Row>
          <Button
            type="primary"
            size="large"
            htmlType="submit"
            className="mock-button"
            loading={isGenerating}
            disabled={isGenerating}
          >
            🚀 开始规划
          </Button>
        </Form>
      </Spin>
    </div>
  );
}

export default CreatePlanPage;


