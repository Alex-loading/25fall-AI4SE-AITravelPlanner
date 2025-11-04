import { Button, Card, Col, DatePicker, Form, Input, InputNumber, Row, Typography, message, Alert } from 'antd';
import { useState, useEffect } from 'react';
import { initXfyunService } from '../services/xfyunService';
import { getXunfeiConfig } from '../services/apiKeyService';
import { useAuthStore } from '../stores/authStore';

const { TextArea } = Input;

function CreatePlanPage() {
  const user = useAuthStore((s) => s.user);
  const [isRecording, setIsRecording] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [error, setError] = useState('');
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
  return (
    <div>
      <Typography.Title level={4}>✨ 创建旅行行程</Typography.Title>
      <Typography.Paragraph type="secondary">支持语音输入与表单输入</Typography.Paragraph>

      <Card style={{ marginBottom: 16 }} className="proto-panel">
        <div style={{ textAlign: 'center', margin: '20px 0' }}>
          <button
            className={`voice-button ${isRecording ? 'recording' : ''}`}
            onClick={handleVoiceClick}
            disabled={!xfyunService}
          >
            {isRecording ? '🔴' : '🎤'}
          </button>
          <div style={{ color: '#999', marginTop: 8 }}>
            {isRecording
              ? '正在录音中，点击停止...'
              : xfyunService
                ? '点击开始语音输入 | 示例：我想去日本，5天，预算1万元，喜欢美食和动漫，带孩子'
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
            />
          </div>
        )}

        <Button block className="mock-button" type="default">🤖 生成行程方案</Button>
      </Card>

      <Typography.Title level={5}>表单填写方式</Typography.Title>
      <Form layout="vertical" style={{ marginTop: 12 }} className="mock-input">
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item label="🎯 目的地" required>
              <Input placeholder="例如：日本东京" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="📅 出行日期" required>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="⏰ 出行天数" required>
              <InputNumber min={1} style={{ width: '100%' }} placeholder="例如：5" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="💰 旅行预算" required>
              <InputNumber min={0} style={{ width: '100%' }} placeholder="例如：10000" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="👥 同行人数" required>
              <InputNumber min={1} style={{ width: '100%' }} placeholder="例如：2" />
            </Form.Item>
          </Col>
          <Col xs={24} md={16}>
            <Form.Item label="📝 补充信息">
              <TextArea
                rows={4}
                placeholder="例如：喜欢美食和动漫，带孩子出行，希望安排一些亲子活动..."
              />
            </Form.Item>
          </Col>
        </Row>
        <Button size="large" className="mock-button">🚀 开始规划</Button>
      </Form>
    </div>
  );
}

export default CreatePlanPage;


