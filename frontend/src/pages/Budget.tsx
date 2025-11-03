import { Card, Col, Row, Typography } from 'antd';

function BudgetPage() {
  return (
    <div>
      <Typography.Title level={4}>💰 费用预算管理</Typography.Title>
      <Typography.Paragraph type="secondary">AI智能预算分析与开销记录（占位）</Typography.Paragraph>

      <div className="cost-grid">
        <div className="cost-item"><h3>总预算</h3><div className="amount">¥10,000</div></div>
        <div className="cost-item"><h3>已花费</h3><div className="amount" style={{ color: '#c0aa91' }}>¥6,580</div></div>
        <div className="cost-item"><h3>剩余</h3><div className="amount" style={{ color: '#806f5c' }}>¥3,420</div></div>
        <div className="cost-item"><h3>预算使用</h3><div className="amount">66%</div></div>
      </div>
    </div>
  );
}

export default BudgetPage;


