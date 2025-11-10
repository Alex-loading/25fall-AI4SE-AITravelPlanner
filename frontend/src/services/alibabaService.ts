/**
 * 阿里百炼 LLM API 调用服务
 * 使用百炼应用 API 调用大模型服务
 * 参考：https://help.aliyun.com/zh/model-studio/developer-reference/use-qwen-by-calling-api
 */

import { getAlibabaBailianApiKey, ALIBABA_BAILIAN_CONFIG } from './apiKeyService';
import type { TripPlanResponse, CreatePlanFormData } from '../types/travelPlan.types';

// 应用 API 请求接口（官方格式）
export interface AlibabaBailianAppRequest {
  input: {
    prompt: string;
  };
  parameters?: {
    [key: string]: any;
  };
  debug?: {
    [key: string]: any;
  };
}

// 应用 API 响应接口（官方格式）
export interface AlibabaBailianAppResponse {
  output: {
    text: string;
    finish_reason?: string;
  };
  usage?: {
    models?: Array<{
      input_tokens: number;
      output_tokens: number;
      model_name: string;
    }>;
  };
  request_id: string;
}

export interface CallAlibabaAppOptions {
  appId?: string;
  parameters?: AlibabaBailianAppRequest['parameters'];
  debug?: AlibabaBailianAppRequest['debug'];
}

/**
 * 调用阿里百炼聊天应用（前端可直接使用）
 * 通过百炼应用封装模型能力以规避浏览器 CORS 限制
 * @param userId 用户ID
 * @param prompt 用户输入的提示词
 * @param systemPrompt 系统提示词（可选）
 * @returns 返回 API 响应结果
 */
export const callAlibabaBailianModelAPI = async (
  userId: string,
  prompt: string,
  systemPrompt?: string
): Promise<{ success: boolean; data?: string; error?: string }> => {
  try {
    const chatAppId = ALIBABA_BAILIAN_CONFIG.CHAT_APP_ID || ALIBABA_BAILIAN_CONFIG.APP_ID;

    if (!chatAppId) {
      return {
        success: false,
        error: '未配置聊天应用ID，请在 ALIBABA_BAILIAN_CONFIG.CHAT_APP_ID 中填写新的阿里百炼应用ID'
      };
    }

    const promptSegments: string[] = [];
    if (systemPrompt) {
      promptSegments.push(`【系统指令】\n${systemPrompt}`);
    }
    promptSegments.push(`【用户提问】\n${prompt}`);

    const composedPrompt = promptSegments.join('\n\n');

    const result = await callAlibabaBailianAppAPI(userId, composedPrompt, {
      appId: chatAppId,
      parameters: {
        result_format: 'text'
      }
    });

    if (!result.success && !result.error) {
      return {
        success: false,
        error: '调用聊天应用失败'
      };
    }

    return result;
  } catch (error) {
    console.error('调用阿里百炼模型API异常:', error);
    return {
      success: false,
      error: `调用失败: ${error instanceof Error ? error.message : String(error)}`
    };
  }
};

/**
 * 调用阿里百炼应用 API（使用已配置的应用）
 * 适合复杂的业务场景，如生成完整旅行计划
 * @param userId 用户ID
 * @param prompt 用户输入的提示词
 * @returns 返回 API 响应结果
 */
export async function callAlibabaBailianAppAPI(
  userId: string,
  prompt: string,
  options: CallAlibabaAppOptions = {}
): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    // 获取用户的API Key
    const { apiKey, error: keyError } = await getAlibabaBailianApiKey(userId);

    if (keyError || !apiKey) {
      return {
        success: false,
        error: '未配置API Key，请先在设置页面配置阿里百炼API Key'
      };
    }

    const targetAppId = options.appId || ALIBABA_BAILIAN_CONFIG.APP_ID;

    if (!targetAppId) {
      return {
        success: false,
        error: '未配置应用ID，请联系管理员'
      };
    }

    const url = `${ALIBABA_BAILIAN_CONFIG.APP_API_BASE}/${targetAppId}/completion`;

    // 构建请求体（按照官方格式）
    const requestBody: AlibabaBailianAppRequest = {
      input: {
        prompt: prompt
      },
      parameters: options.parameters ?? {},
      debug: options.debug ?? {}
    };

    // 发送请求到阿里百炼应用 API
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('阿里百炼应用API调用失败:', response.status, errorText);
      return {
        success: false,
        error: `应用API调用失败 (${response.status}): ${errorText}`
      };
    }

    const result: AlibabaBailianAppResponse = await response.json();

    // 提取响应内容
    const content = (result.output?.text || '').trim();

    if (!content) {
      return {
        success: false,
        error: '未能从应用API响应中提取内容'
      };
    }

    console.log('✓ 百炼应用 API 调用成功, request_id:', result.request_id, 'app_id:', targetAppId);
    if (result.usage?.models) {
      console.log('Token 使用:', result.usage.models);
    }

    return {
      success: true,
      data: content
    };
  } catch (error) {
    console.error('调用阿里百炼应用API异常:', error);
    return {
      success: false,
      error: `调用失败: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}

/**
 * 兼容旧版本的调用方法，默认使用应用 API
 * @deprecated 请使用 callAlibabaBailianAppAPI 或 callAlibabaBailianModelAPI
 */
export const callAlibabaBailianAPI = callAlibabaBailianAppAPI;

/**
 * 生成旅行计划（示例应用）- 使用应用API
 */
export const generateTravelPlan = async (
  userId: string,
  destination: string,
  days: number,
  preferences?: string[]
): Promise<{ success: boolean; data?: string; error?: string }> => {
  let prompt = `请帮我制定一份${destination}的${days}天旅行计划。`;

  if (preferences && preferences.length > 0) {
    prompt += `\n我的旅行偏好包括：${preferences.join('、')}。`;
  }

  prompt += `\n\n请生成详细的旅行计划，包括：
1. 每日行程安排
2. 推荐景点和活动
3. 美食推荐
4. 交通建议
5. 预算估算

请用清晰、友好的语言回复，使用Markdown格式组织内容。`;

  return await callAlibabaBailianAppAPI(userId, prompt);
};

/**
 * 智能问答（通用对话）- 使用模型API
 */
export const chatWithAssistant = async (
  userId: string,
  question: string,
  context?: string
): Promise<{ success: boolean; data?: string; error?: string }> => {
  return await callAlibabaBailianModelAPI(userId, question, context);
};

/**
 * 生成结构化旅行方案
 * 基于用户输入生成完整的JSON格式旅行计划
 * 使用应用API（已配置旅行规划应用）
 */
export const generateStructuredTravelPlan = async (
  userId: string,
  formData: CreatePlanFormData
): Promise<{ success: boolean; data?: TripPlanResponse; error?: string }> => {

  // 构建完整的 prompt（包含 system 指令和 user 输入）
  const fullPrompt = `出发地：${formData.origin}，目的地：${formData.destination}，出发日期：${formData.departure_date}，出行天数：${formData.total_days}天，预算：${formData.budget}元，同行人数：${formData.travelers_count}人${formData.preferences ? `，偏好和备注：${formData.preferences}` : '，'}请直接输出JSON格式的旅行计划，不要包含任何其他文字说明。`;

  try {
    const result = await callAlibabaBailianAppAPI(userId, fullPrompt);

    if (!result.success || !result.data) {
      return {
        success: false,
        error: result.error || '生成旅行计划失败'
      };
    }

    // 清理可能的markdown代码块标记
    let jsonText = result.data.trim();

    // 移除可能的markdown代码块
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    // 解析JSON
    try {
      const planData: TripPlanResponse = JSON.parse(jsonText);

      // 验证数据结构
      if (!planData.trip_plan || !planData.trip_plan.meta_info || !planData.trip_plan.daily_itinerary) {
        return {
          success: false,
          error: '生成的旅行计划格式不正确'
        };
      }

      return {
        success: true,
        data: planData
      };
    } catch (parseError) {
      console.error('解析JSON失败:', parseError);
      console.error('原始响应:', result.data);
      return {
        success: false,
        error: `解析旅行计划失败: ${parseError instanceof Error ? parseError.message : '未知错误'}`
      };
    }
  } catch (error) {
    console.error('生成旅行计划异常:', error);
    return {
      success: false,
      error: `生成失败: ${error instanceof Error ? error.message : String(error)}`
    };
  }
};
