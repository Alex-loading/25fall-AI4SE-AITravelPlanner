/**
 * 阿里百炼 API 使用示例
 * 
 * 本文件展示如何在项目中使用阿里百炼服务
 */

import { generateTravelPlan, chatWithAssistant } from '../services/alibabaService';
import { useAuthStore } from '../stores/authStore';

/**
 * 示例1: 生成旅行计划
 */
export const exampleGenerateTravelPlan = async () => {
  // 获取当前登录用户
  const user = useAuthStore.getState().user;
  if (!user) {
    console.error('用户未登录');
    return;
  }

  // 调用生成旅行计划API
  const result = await generateTravelPlan(
    user.id,
    '东京', // 目的地
    5,      // 天数
    ['美食', '文化', '动漫'] // 偏好
  );

  if (result.success) {
    console.log('生成的旅行计划:');
    console.log(result.data);
    return result.data;
  } else {
    console.error('生成失败:', result.error);
    return null;
  }
};

/**
 * 示例2: AI 对话助手
 */
export const exampleChatWithAssistant = async () => {
  const user = useAuthStore.getState().user;
  if (!user) {
    console.error('用户未登录');
    return;
  }

  const result = await chatWithAssistant(
    user.id,
    '去日本旅游需要准备什么？'
  );

  if (result.success) {
    console.log('AI 回答:');
    console.log(result.data);
    return result.data;
  } else {
    console.error('对话失败:', result.error);
    return null;
  }
};

/**
 * 示例3: 在 React 组件中使用
 */
/*
import { useState } from 'react';
import { Button, message, Spin } from 'antd';
import { generateTravelPlan } from '../services/alibabaService';
import { useAuthStore } from '../stores/authStore';

function TravelPlanGenerator() {
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!user) {
      message.error('请先登录');
      return;
    }

    setLoading(true);
    try {
      const result = await generateTravelPlan(
        user.id,
        '京都',
        3,
        ['文化', '美食']
      );

      if (result.success) {
        setPlan(result.data || '');
        message.success('旅行计划生成成功！');
      } else {
        message.error(result.error || '生成失败');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Button onClick={handleGenerate} loading={loading} type="primary">
        生成旅行计划
      </Button>
      {loading && <Spin tip="AI正在生成计划..." />}
      {plan && (
        <div style={{ marginTop: 16, whiteSpace: 'pre-wrap' }}>
          {plan}
        </div>
      )}
    </div>
  );
}
*/

/**
 * 示例4: 错误处理
 */
export const exampleErrorHandling = async () => {
  const user = useAuthStore.getState().user;
  if (!user) {
    return {
      success: false,
      error: '用户未登录'
    };
  }

  const result = await generateTravelPlan(user.id, '巴黎', 7);

  if (!result.success) {
    // 根据不同的错误进行处理
    if (result.error?.includes('未配置API Key')) {
      console.error('需要先配置 API Key');
      // 可以引导用户去设置页面
      window.location.href = '/#/settings';
    } else if (result.error?.includes('401')) {
      console.error('API Key 无效或已过期');
    } else {
      console.error('发生未知错误:', result.error);
    }
  }

  return result;
};
