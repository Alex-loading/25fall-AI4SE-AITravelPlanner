/**
 * 阿里百炼 LLM API 调用服务
 * 用于调用阿里百炼平台的大模型服务
 */

import { getAlibabaBailianApiKey, ALIBABA_BAILIAN_CONFIG } from './apiKeyService';

export interface AlibabaBailianRequest {
  model: string;
  input: {
    messages: Array<{
      role: 'system' | 'user' | 'assistant';
      content: string;
    }>;
  };
  parameters?: {
    result_format?: 'text' | 'message';
    max_tokens?: number;
    temperature?: number;
    top_p?: number;
  };
}

export interface AlibabaBailianResponse {
  output: {
    text?: string;
    finish_reason?: string;
    choices?: Array<{
      message: {
        role: string;
        content: string;
      };
      finish_reason: string;
    }>;
  };
  usage: {
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
  };
  request_id: string;
}

/**
 * 调用阿里百炼 LLM API
 */
export const callAlibabaBailianAPI = async (
  userId: string,
  prompt: string,
  systemPrompt?: string,
  model: string = 'qwen-turbo'
): Promise<{ success: boolean; data?: string; error?: string }> => {
  try {
    // 获取用户的API Key
    const { apiKey, error: keyError } = await getAlibabaBailianApiKey(userId);

    if (keyError || !apiKey) {
      return {
        success: false,
        error: '未配置API Key，请先在设置页面配置阿里百炼API Key'
      };
    }

    // 构建请求消息
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];

    if (systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt
      });
    }

    messages.push({
      role: 'user',
      content: prompt
    });

    // 构建请求体
    const requestBody: AlibabaBailianRequest = {
      model: model,
      input: {
        messages: messages
      },
      parameters: {
        result_format: 'message',
        max_tokens: 2000,
        temperature: 0.7,
        top_p: 0.9
      }
    };

    // 发送请求到阿里百炼API
    const response = await fetch(ALIBABA_BAILIAN_CONFIG.API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-DashScope-App-Id': ALIBABA_BAILIAN_CONFIG.APP_ID
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('阿里百炼API调用失败:', response.status, errorText);
      return {
        success: false,
        error: `API调用失败 (${response.status}): ${errorText}`
      };
    }

    const result: AlibabaBailianResponse = await response.json();

    // 提取响应内容
    let content = '';
    if (result.output.choices && result.output.choices.length > 0) {
      content = result.output.choices[0].message.content;
    } else if (result.output.text) {
      content = result.output.text;
    }

    if (!content) {
      return {
        success: false,
        error: '未能从API响应中提取内容'
      };
    }

    return {
      success: true,
      data: content
    };

  } catch (error) {
    console.error('调用阿里百炼API异常:', error);
    return {
      success: false,
      error: `调用失败: ${error instanceof Error ? error.message : String(error)}`
    };
  }
};

/**
 * 生成旅行计划（示例应用）
 */
export const generateTravelPlan = async (
  userId: string,
  destination: string,
  days: number,
  preferences?: string[]
): Promise<{ success: boolean; data?: string; error?: string }> => {
  const systemPrompt = `你是一个专业的旅行规划助手，擅长根据用户需求制定详细的旅行计划。
请根据用户提供的目的地、天数和偏好，生成一份详细的旅行计划，包括：
1. 每日行程安排
2. 推荐景点和活动
3. 美食推荐
4. 交通建议
5. 预算估算

请用清晰、友好的语言回复，使用Markdown格式组织内容。`;

  let userPrompt = `请帮我制定一份${destination}的${days}天旅行计划。`;

  if (preferences && preferences.length > 0) {
    userPrompt += `\n我的旅行偏好包括：${preferences.join('、')}。`;
  }

  return await callAlibabaBailianAPI(userId, userPrompt, systemPrompt, 'qwen-turbo');
};

/**
 * 智能问答（通用对话）
 */
export const chatWithAssistant = async (
  userId: string,
  question: string,
  context?: string
): Promise<{ success: boolean; data?: string; error?: string }> => {
  const systemPrompt = context || '你是一个友好、专业的AI助手，专门帮助用户解答旅行相关的问题。';

  return await callAlibabaBailianAPI(userId, question, systemPrompt, 'qwen-turbo');
};
