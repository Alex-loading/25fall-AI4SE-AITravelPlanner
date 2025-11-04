import { Alert, Button, Card, Form, Input, Tabs, Typography, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { supabase } from '../services/supabase';
import { useState } from 'react';

function LoginPage() {
  const navigate = useNavigate();
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const error = useAuthStore((s) => s.error);
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Card style={{ width: 380 }}>
        <Typography.Title level={4} style={{ textAlign: 'center' }}>🔐 登录/注册</Typography.Title>

        {emailSent && (
          <Alert
            type="success"
            showIcon
            style={{ marginBottom: 12 }}
            message="注册成功！"
            description={
              <>
                <p>我们已向 <strong>{registeredEmail}</strong> 发送了确认邮件。</p>
                <p>请查看您的邮箱并点击确认链接以完成注册。</p>
                <p style={{ marginTop: 8, fontSize: '12px', color: '#666' }}>
                  确认后，请使用您的邮箱和密码登录。
                </p>
              </>
            }
          />
        )}

        {error && (
          <Alert type="error" showIcon style={{ marginBottom: 12 }} message={error} />
        )}
        <Tabs
          defaultActiveKey="login"
          items={[
            {
              key: 'login',
              label: '登录',
              children: (
                <Form
                  layout="vertical"
                  onFinish={async (values) => {
                    await signIn(values.email, values.password);
                    navigate('/dashboard');
                  }}
                >
                  <Form.Item label="邮箱" name="email" rules={[{ required: true, message: '请输入邮箱' }]}>
                    <Input type="email" placeholder="邮箱地址" />
                  </Form.Item>
                  <Form.Item label="密码" name="password" rules={[{ required: true, message: '请输入密码' }]}>
                    <Input.Password placeholder="密码（至少8位，含大小写字母和数字）" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block>登录</Button>
                </Form>
              )
            },
            {
              key: 'signup',
              label: '注册',
              children: (
                <Form
                  layout="vertical"
                  onFinish={async (values) => {
                    setLoading(true);
                    try {
                      await signUp(values.email, values.password, values.username, values.phone);

                      // 检查是否需要邮箱确认
                      const { data: { user } } = await supabase.auth.getUser();

                      if (user && !user.email_confirmed_at) {
                        // 需要邮箱确认
                        setRegisteredEmail(values.email);
                        setEmailSent(true);
                        message.info({
                          content: '请查看您的邮箱并点击确认链接以完成注册',
                          duration: 6
                        });
                      } else {
                        // 邮箱已确认或不需要确认
                        message.success('注册成功！');
                        navigate('/dashboard');
                      }
                    } catch (err) {
                      console.error('注册失败:', err);
                      message.error('注册失败，请查看控制台了解详情');
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                    <Input placeholder="请输入用户名" />
                  </Form.Item>
                  <Form.Item label="手机号" name="phone" rules={[
                    { required: true, message: '请输入手机号' },
                    { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号' }
                  ]}>
                    <Input placeholder="请输入手机号" />
                  </Form.Item>
                  <Form.Item label="邮箱" name="email" rules={[{ required: true, message: '请输入邮箱' }]}>
                    <Input type="email" placeholder="邮箱地址" />
                  </Form.Item>
                  <Form.Item
                    label="密码"
                    name="password"
                    rules={[
                      { required: true, message: '请输入密码' },
                      { min: 8, message: '至少8位' }
                    ]}
                  >
                    <Input.Password placeholder="密码（至少8位，含大小写字母和数字）" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block loading={loading}>注册</Button>
                </Form>
              )
            }
          ]}
        />
      </Card>
    </div>
  );
}

export default LoginPage;


