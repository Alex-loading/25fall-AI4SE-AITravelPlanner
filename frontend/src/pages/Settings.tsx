import { Button, Card, Form, Input, Select, Typography } from 'antd';

function SettingsPage() {
  return (
    <div>
      <Typography.Title level={4}>⚙️ 设置</Typography.Title>
      <Typography.Paragraph type="secondary">个人信息、偏好、API密钥配置（占位）</Typography.Paragraph>

      <Typography.Title level={5}>👤 个人信息</Typography.Title>
      <Card style={{ marginBottom: 16 }} className="proto-panel">
        <Form layout="vertical" style={{ maxWidth: 600 }}>
          <Form.Item label="用户名"><Input placeholder="张三" /></Form.Item>
          <Form.Item label="邮箱"><Input type="email" placeholder="zhangsan@example.com" /></Form.Item>
          <Form.Item label="手机号"><Input placeholder="138****8888" /></Form.Item>
        </Form>
      </Card>

      <Typography.Title level={5}>🎨 旅行偏好设置</Typography.Title>
      <Card style={{ marginBottom: 16, maxWidth: 600 }} className="proto-panel">
        <Form layout="vertical" className="mock-input">
          <Form.Item label="旅行主题偏好">
            <Select mode="multiple" options={[
              { label: '美食', value: '美食' },
              { label: '文化', value: '文化' },
              { label: '动漫', value: '动漫' },
              { label: '户外', value: '户外' },
              { label: '购物', value: '购物' }
            ]} />
          </Form.Item>
          <Form.Item label="预算范围偏好">
            <Select options={[
              { label: '经济型（<5000元）', value: 'low' },
              { label: '舒适型（5000-10000元）', value: 'mid' },
              { label: '豪华型（>10000元）', value: 'high' }
            ]} defaultValue={'mid'} />
          </Form.Item>
        </Form>
      </Card>

      <Typography.Title level={5}>🔑 API密钥配置</Typography.Title>
      <Card style={{ maxWidth: 600 }} className="proto-panel">
        <Form layout="vertical" className="mock-input">
          <Form.Item label="🗣️ 科大讯飞语音识别 API Key"><Input.Password placeholder="请输入API Key" /></Form.Item>
          <Form.Item label="🗺️ 高德地图 API Key"><Input.Password placeholder="请输入API Key" /></Form.Item>
          <Form.Item label="🤖 LLM 平台"><Select options={[{label:'OpenAI GPT-4',value:'openai'},{label:'Anthropic Claude',value:'claude'},{label:'Google Gemini',value:'gemini'}]} /></Form.Item>
          <Form.Item label="🤖 LLM API Key"><Input.Password placeholder="请输入API Key" /></Form.Item>
          <Button className="mock-button" block>💾 保存API配置</Button>
        </Form>
      </Card>
    </div>
  );
}

export default SettingsPage;


