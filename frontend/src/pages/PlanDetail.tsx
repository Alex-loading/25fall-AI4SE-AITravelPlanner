import { Button, Card, Typography } from 'antd';

function PlanDetailPage() {
  return (
    <div>
      <Typography.Title level={4}>🗺️ 行程详情（示例）</Typography.Title>
      <Typography.Paragraph type="secondary">
        地图为中心的行程展示，按天展示路线。点击标记可查看详情并跳转高德地图。
      </Typography.Paragraph>

      <div className="map-mockup">高德地图占位（后续接入）</div>

      <Typography.Title level={5} style={{ marginTop: 24 }}>📅 每日行程安排（示例）</Typography.Title>
      <Card style={{ marginBottom: 12 }} className="proto-panel">
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Day 1 - 抵达与适应</div>
        <div>🏨 入住酒店：新宿王子大饭店</div>
        <div>🍽️ 晚餐：一兰拉面（新宿店）</div>
      </Card>
      <Card className="proto-panel">
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Day 2 - 东京市区游览</div>
        <div>🎫 浅草寺 | 🎫 东京塔</div>
      </Card>

      <div style={{ marginTop: 16 }}>
        <Button className="mock-button">📤 导出行程</Button>
        <Button className="mock-button secondary" style={{ marginLeft: 8 }}>🔗 分享</Button>
      </div>
    </div>
  );
}

export default PlanDetailPage;


