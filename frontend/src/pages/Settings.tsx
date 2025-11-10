import { Button, Card, Form, Input, Select, Typography, message, Alert } from 'antd';
import { useEffect, useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { supabase } from '../services/supabase';
import {
  getCachedProfile,
  saveCachedProfile,
  clearCachedProfile,
  isCacheValid
} from '../utils/profileCache';
import {
  saveAlibabaBailianApiKey,
  getAlibabaBailianApiKey,
  saveXunfeiConfig,
  getXunfeiConfig,
  saveAmapApiKey,
  getAmapApiKey,
  saveAmapSecurityKey,
  getAmapSecurityKey,
  validateApiKey,
  ALIBABA_BAILIAN_CONFIG,
  type XunfeiConfig
} from '../services/apiKeyService';

interface UserProfile {
  id: string;
  username: string | null;
  phone: string | null;
  travel_themes: string[] | null;
  travel_pace: string | null;
}

function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [preferencesLoading, setPreferencesLoading] = useState(false);
  const [apiKeyLoading, setApiKeyLoading] = useState(false);
  const [xunfeiKeyLoading, setXunfeiKeyLoading] = useState(false);
  const [amapKeyLoading, setAmapKeyLoading] = useState(false);
  const [amapSecurityKeyLoading, setAmapSecurityKeyLoading] = useState(false);
  const [form] = Form.useForm();
  const [preferencesForm] = Form.useForm();
  const [apiKeyForm] = Form.useForm();
  const [xunfeiKeyForm] = Form.useForm();
  const [amapKeyForm] = Form.useForm();
  const [amapSecurityKeyForm] = Form.useForm();
  const [hasApiKey, setHasApiKey] = useState(false);
  const [hasXunfeiKey, setHasXunfeiKey] = useState(false);
  const [hasAmapKey, setHasAmapKey] = useState(false);
  const [hasAmapSecurityKey, setHasAmapSecurityKey] = useState(false);

  // 加载用户资料
  useEffect(() => {
    const loadProfile = async () => {
      if (!user) {
        clearCachedProfile();
        return;
      }

      // 先尝试从缓存加载
      if (isCacheValid(user.id)) {
        const cachedProfile = getCachedProfile();
        if (cachedProfile) {
          console.log('✓ 从缓存加载用户资料');
          setProfile(cachedProfile);
          form.setFieldsValue({
            username: cachedProfile.username,
            email: user.email,
            phone: cachedProfile.phone,
          });
          preferencesForm.setFieldsValue({
            travel_themes: cachedProfile.travel_themes || [],
            travel_pace: cachedProfile.travel_pace || 'moderate',
          });
          return;
        }
      }

      // 缓存不存在或无效，从数据库加载
      console.log('✓ 从数据库加载用户资料');
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('加载用户资料失败:', error);
          message.error('加载用户资料失败');
        } else if (data) {
          const profileData = data as any;
          setProfile(profileData);

          // 保存到缓存
          saveCachedProfile(profileData);

          form.setFieldsValue({
            username: profileData.username,
            email: user.email,
            phone: profileData.phone,
          });
          preferencesForm.setFieldsValue({
            travel_themes: profileData.travel_themes || [],
            travel_pace: profileData.travel_pace || 'moderate',
          });
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  // 加载API Key状态
  useEffect(() => {
    const loadApiKeyStatus = async () => {
      if (!user) return;

      const { apiKey } = await getAlibabaBailianApiKey(user.id);
      setHasApiKey(!!apiKey);

      const { config: xunfeiConfig } = await getXunfeiConfig(user.id);
      setHasXunfeiKey(!!xunfeiConfig);

      const { apiKey: amapKey } = await getAmapApiKey(user.id);
      setHasAmapKey(!!amapKey);

      const { securityKey: amapSecKey } = await getAmapSecurityKey(user.id);
      setHasAmapSecurityKey(!!amapSecKey);
    };

    loadApiKeyStatus();
  }, [user]);

  // 更新用户资料
  const handleUpdateProfile = async (values: { username: string; phone: string }) => {
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        // @ts-ignore - Supabase type issue
        .update({
          username: values.username,
          phone: values.phone
        })
        .eq('id', user.id);

      if (error) {
        console.error('更新用户资料失败:', error);
        message.error('更新失败');
      } else {
        message.success('更新成功');
        const updatedProfile = {
          ...profile,
          username: values.username,
          phone: values.phone
        } as UserProfile;
        setProfile(updatedProfile);

        // 更新缓存
        saveCachedProfile(updatedProfile);
        console.log('用户资料已更新到缓存');
      }
    } finally {
      setLoading(false);
    }
  };

  // 更新旅行偏好
  const handleUpdatePreferences = async (values: { travel_themes: string[]; travel_pace: string }) => {
    if (!user) return;

    setPreferencesLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        // @ts-ignore - Supabase type issue
        .update({
          travel_themes: values.travel_themes,
          travel_pace: values.travel_pace
        })
        .eq('id', user.id);

      if (error) {
        console.error('更新旅行偏好失败:', error);
        message.error('更新失败');
      } else {
        message.success('旅行偏好更新成功');
        const updatedProfile = {
          ...profile,
          travel_themes: values.travel_themes,
          travel_pace: values.travel_pace
        } as UserProfile;
        setProfile(updatedProfile);

        // 更新缓存
        saveCachedProfile(updatedProfile);
        console.log('旅行偏好已更新到缓存');
      }
    } finally {
      setPreferencesLoading(false);
    }
  };

  // 保存API Key
  const handleSaveApiKey = async (values: { apiKey: string }) => {
    if (!user) return;

    // 验证API Key格式
    if (!validateApiKey(values.apiKey)) {
      message.error('请输入有效的API Key');
      return;
    }

    setApiKeyLoading(true);
    try {
      const result = await saveAlibabaBailianApiKey(user.id, values.apiKey);

      if (result.success) {
        message.success('阿里百炼 API Key保存成功');
        setHasApiKey(true);
        apiKeyForm.resetFields();
      } else {
        message.error(`保存失败: ${result.error}`);
      }
    } catch (error) {
      console.error('保存API Key异常:', error);
      message.error('保存失败，请重试');
    } finally {
      setApiKeyLoading(false);
    }
  };

  // 保存科大讯飞配置
  const handleSaveXunfeiConfig = async (values: { appId: string; apiKey: string; apiSecret: string }) => {
    if (!user) return;

    if (!validateApiKey(values.appId) || !validateApiKey(values.apiKey) || !validateApiKey(values.apiSecret)) {
      message.error('请输入有效的配置信息');
      return;
    }

    setXunfeiKeyLoading(true);
    try {
      const config: XunfeiConfig = {
        appId: values.appId.trim(),
        apiKey: values.apiKey.trim(),
        apiSecret: values.apiSecret.trim()
      };

      const result = await saveXunfeiConfig(user.id, config);

      if (result.success) {
        message.success('科大讯飞配置保存成功');
        setHasXunfeiKey(true);
        xunfeiKeyForm.resetFields();
      } else {
        message.error(`保存失败: ${result.error}`);
      }
    } catch (error) {
      console.error('保存科大讯飞配置异常:', error);
      message.error('保存失败，请重试');
    } finally {
      setXunfeiKeyLoading(false);
    }
  };

  // 保存高德地图API Key
  const handleSaveAmapKey = async (values: { apiKey: string }) => {
    if (!user) return;

    if (!validateApiKey(values.apiKey)) {
      message.error('请输入有效的API Key');
      return;
    }

    setAmapKeyLoading(true);
    try {
      const result = await saveAmapApiKey(user.id, values.apiKey);

      if (result.success) {
        message.success('高德地图 Web Key保存成功');
        setHasAmapKey(true);
        amapKeyForm.resetFields();
      } else {
        message.error(`保存失败: ${result.error}`);
      }
    } catch (error) {
      console.error('保存高德地图Web Key异常:', error);
      message.error('保存失败，请重试');
    } finally {
      setAmapKeyLoading(false);
    }
  };

  // 保存高德地图安全密钥
  const handleSaveAmapSecurityKey = async (values: { securityKey: string }) => {
    if (!user) return;

    if (!validateApiKey(values.securityKey)) {
      message.error('请输入有效的安全密钥');
      return;
    }

    setAmapSecurityKeyLoading(true);
    try {
      const result = await saveAmapSecurityKey(user.id, values.securityKey);

      if (result.success) {
        message.success('高德地图安全密钥保存成功');
        setHasAmapSecurityKey(true);
        amapSecurityKeyForm.resetFields();
      } else {
        message.error(`保存失败: ${result.error}`);
      }
    } catch (error) {
      console.error('保存高德地图安全密钥异常:', error);
      message.error('保存失败，请重试');
    } finally {
      setAmapSecurityKeyLoading(false);
    }
  };

  return (
    <div>
      <Typography.Title level={4}>⚙️ 设置</Typography.Title>
      <Typography.Paragraph type="secondary">
        个人信息、旅行偏好、API密钥配置
      </Typography.Paragraph>

      {/* 个人信息 */}
      <Typography.Title level={5}>👤 个人信息</Typography.Title>
      <Card style={{ marginBottom: 24, maxWidth: 600 }} className="proto-panel">
        <Form
          form={form}
          layout="vertical"
          onFinish={handleUpdateProfile}
        >
          <Form.Item
            label="用户名"
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="张三" />
          </Form.Item>
          <Form.Item label="邮箱" name="email">
            <Input type="email" disabled placeholder="zhangsan@example.com" />
          </Form.Item>
          <Form.Item
            label="手机号"
            name="phone"
            rules={[
              { required: true, message: '请输入手机号' },
              { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号' }
            ]}
          >
            <Input placeholder="138****8888" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            保存个人信息
          </Button>
        </Form>
      </Card>

      {/* 旅行偏好设置 */}
      <Typography.Title level={5}>🎨 旅行偏好设置</Typography.Title>
      <Card style={{ marginBottom: 24, maxWidth: 600 }} className="proto-panel">
        <Form
          form={preferencesForm}
          layout="vertical"
          onFinish={handleUpdatePreferences}
        >
          <Form.Item
            label="旅行主题偏好"
            name="travel_themes"
            tooltip="选择您喜欢的旅行主题，可多选"
          >
            <Select
              mode="multiple"
              placeholder="请选择旅行主题"
              options={[
                { label: '美食', value: '美食' },
                { label: '文化', value: '文化' },
                { label: '动漫', value: '动漫' },
                { label: '户外', value: '户外' },
                { label: '购物', value: '购物' }
              ]}
            />
          </Form.Item>
          <Form.Item
            label="旅行节奏偏好"
            name="travel_pace"
            tooltip="选择您喜欢的旅行节奏"
          >
            <Select
              placeholder="请选择旅行节奏"
              options={[
                { label: '悠闲放松', value: 'relaxed' },
                { label: '适中平衡', value: 'moderate' },
                { label: '紧凑充实', value: 'packed' }
              ]}
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={preferencesLoading}>
            保存旅行偏好
          </Button>
        </Form>
      </Card>

      {/* API密钥配置 */}
      <Typography.Title level={5}>🔑 API密钥配置</Typography.Title>

      {/* 阿里百炼 */}
      <Card style={{ marginBottom: 16, maxWidth: 600 }} className="proto-panel">
        <Alert
          message="阿里百炼平台（LLM服务）"
          description={
            <div>
              <p><strong>平台:</strong> {ALIBABA_BAILIAN_CONFIG.PLATFORM_NAME}</p>
              <p><strong>旅行计划 App ID:</strong> {ALIBABA_BAILIAN_CONFIG.APP_ID}</p>
              <p><strong>对话助手 App ID:</strong> {ALIBABA_BAILIAN_CONFIG.CHAT_APP_ID || '未配置'}</p>
              <p style={{ marginBottom: 0 }}><strong>状态:</strong> {hasApiKey ? '✅ 已配置' : '❌ 未配置'}</p>
            </div>
          }
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
        <Form
          form={apiKeyForm}
          layout="vertical"
          onFinish={handleSaveApiKey}
        >
          <Form.Item
            label="🤖 阿里百炼 API Key (App Key)"
            name="apiKey"
            rules={[
              { required: true, message: '请输入API Key' },
              { min: 10, message: 'API Key长度不能少于10个字符' }
            ]}
            tooltip="用于调用大语言模型生成旅行计划和AI对话"
          >
            <Input.Password
              placeholder="请输入阿里百炼 App Key"
              autoComplete="off"
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={apiKeyLoading}
            block
          >
            💾 保存阿里百炼 API Key
          </Button>
        </Form>
      </Card>

      {/* 科大讯飞 */}
      <Card style={{ marginBottom: 16, maxWidth: 600 }} className="proto-panel">
        <Alert
          message="科大讯飞（语音识别服务）"
          description={
            <div>
              <p><strong>用途:</strong> 语音转文字功能</p>
              <p><strong>官网:</strong> <a href="https://www.xfyun.cn/" target="_blank" rel="noopener noreferrer">https://www.xfyun.cn/</a></p>
              <p style={{ marginBottom: 0 }}><strong>状态:</strong> {hasXunfeiKey ? '✅ 已配置' : '❌ 未配置'}</p>
            </div>
          }
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
        <Form
          form={xunfeiKeyForm}
          layout="vertical"
          onFinish={handleSaveXunfeiConfig}
        >
          <Form.Item
            label="� APPID"
            name="appId"
            rules={[
              { required: true, message: '请输入APPID' },
              { min: 8, message: 'APPID长度不能少于8个字符' }
            ]}
            tooltip="科大讯飞应用的唯一标识"
          >
            <Input
              placeholder="请输入科大讯飞 APPID"
              autoComplete="off"
            />
          </Form.Item>
          <Form.Item
            label="🗝️ API Key"
            name="apiKey"
            rules={[
              { required: true, message: '请输入API Key' },
              { min: 10, message: 'API Key长度不能少于10个字符' }
            ]}
            tooltip="用于接口调用的密钥"
          >
            <Input.Password
              placeholder="请输入科大讯飞 API Key"
              autoComplete="off"
            />
          </Form.Item>
          <Form.Item
            label="🔐 API Secret"
            name="apiSecret"
            rules={[
              { required: true, message: '请输入API Secret' },
              { min: 10, message: 'API Secret长度不能少于10个字符' }
            ]}
            tooltip="用于接口鉴权的密钥"
          >
            <Input.Password
              placeholder="请输入科大讯飞 API Secret"
              autoComplete="off"
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={xunfeiKeyLoading}
            block
          >
            💾 保存科大讯飞配置
          </Button>
        </Form>
      </Card>

      {/* 高德地图 */}
      <Card style={{ marginBottom: 24, maxWidth: 600 }} className="proto-panel">
        <Alert
          message="高德地图（地图服务）"
          description={
            <div>
              <p><strong>用途:</strong> 地图展示、路线规划、地点搜索</p>
              <p><strong>重要:</strong> 2021年12月2日后申请的Key需要同时配置Web Key和安全密钥</p>
              <p style={{ marginBottom: 0 }}>
                <strong>Web Key状态:</strong> {hasAmapKey ? '✅ 已配置' : '❌ 未配置'}
                <br />
                <strong>安全密钥状态:</strong> {hasAmapSecurityKey ? '✅ 已配置' : '❌ 未配置'}
              </p>
            </div>
          }
          type={hasAmapKey && hasAmapSecurityKey ? 'success' : 'warning'}
          showIcon
          style={{ marginBottom: 16 }}
        />

        {/* Web Key 表单 */}
        <Form
          form={amapKeyForm}
          layout="vertical"
          onFinish={handleSaveAmapKey}
          style={{ marginBottom: 16 }}
        >
          <Form.Item
            label="🗺️ 高德地图 Web Key (JS API Key)"
            name="apiKey"
            rules={[
              { required: true, message: '请输入Web Key' },
              { min: 10, message: 'Web Key长度不能少于10个字符' }
            ]}
            tooltip="用于加载高德地图JS API SDK"
          >
            <Input.Password
              placeholder="请输入高德地图 Web Key"
              autoComplete="off"
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={amapKeyLoading}
            block
          >
            💾 保存高德地图 Web Key
          </Button>
        </Form>

        {/* 安全密钥表单 */}
        <Form
          form={amapSecurityKeyForm}
          layout="vertical"
          onFinish={handleSaveAmapSecurityKey}
        >
          <Form.Item
            label="🔐 高德地图安全密钥 (securityJsCode)"
            name="securityKey"
            rules={[
              { required: true, message: '请输入安全密钥' },
              { min: 10, message: '安全密钥长度不能少于10个字符' }
            ]}
            tooltip="2021年12月2日后申请的Key必须配置，用于SDK安全验证"
          >
            <Input.Password
              placeholder="请输入高德地图安全密钥"
              autoComplete="off"
            />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={amapSecurityKeyLoading}
            block
          >
            💾 保存高德地图安全密钥
          </Button>
        </Form>

        <Alert
          message="如何获取高德地图密钥？"
          description={
            <div>
              <p>1. 访问 <a href="https://console.amap.com/" target="_blank" rel="noopener noreferrer">高德开放平台控制台</a></p>
              <p>2. 创建应用并添加 Web服务(JS API) 类型的Key</p>
              <p>3. 在应用详情中可以看到 Web Key 和 安全密钥(securityJsCode)</p>
              <p style={{ marginBottom: 0 }}>4. 将两个密钥分别填入上方表单并保存</p>
            </div>
          }
          type="info"
          showIcon
          style={{ marginTop: 16 }}
        />
      </Card>
    </div>
  );
}

export default SettingsPage;


