import { Button, Card, Col, DatePicker, Form, Input, InputNumber, Row, Select, Typography } from 'antd';

function CreatePlanPage() {
  return (
    <div>
      <Typography.Title level={4}>✨ 创建旅行行程</Typography.Title>
      <Typography.Paragraph type="secondary">支持语音输入与表单输入</Typography.Paragraph>

      <Card style={{ marginBottom: 16 }} className="proto-panel">
        <div style={{ textAlign: 'center', margin: '20px 0' }}>
          <button className="voice-button">🎤</button>
          <div style={{ color: '#999', marginTop: 8 }}>示例：我想去日本，5天，预算1万元，喜欢美食和动漫，带孩子</div>
        </div>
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
          <Col xs={24} md={8}>
            <Form.Item label="🎨 旅行偏好">
              <Select mode="multiple" allowClear options={[
                { label: '美食', value: '美食' },
                { label: '文化', value: '文化' },
                { label: '动漫', value: '动漫' },
                { label: '户外', value: '户外' },
                { label: '购物', value: '购物' }
              ]} />
            </Form.Item>
          </Col>
        </Row>
        <Button size="large" className="mock-button">🚀 开始规划</Button>
      </Form>
    </div>
  );
}

export default CreatePlanPage;


