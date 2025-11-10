/**
 * API Key 管理服务
 * 用于处理API Key的加密存储和读取
 */

import { supabase } from './supabase';

// 简单的Base64编码（实际生产环境应使用更安全的加密方式）
const encodeApiKey = (apiKey: string): string => {
  return btoa(apiKey);
};

const decodeApiKey = (encoded: string): string => {
  try {
    return atob(encoded);
  } catch (error) {
    console.error('解码API Key失败:', error);
    return '';
  }
};

/**
 * 保存阿里百炼API Key
 */
export const saveAlibabaBailianApiKey = async (
  userId: string,
  apiKey: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    // 对API Key进行简单编码
    const encodedKey = encodeApiKey(apiKey);

    const { error } = await supabase
      .from('profiles')
      // @ts-ignore - Supabase type issue
      .update({ alibaba_bailian_api_key: encodedKey })
      .eq('id', userId);

    if (error) {
      console.error('保存阿里百炼API Key失败:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('保存阿里百炼API Key异常:', error);
    return { success: false, error: String(error) };
  }
};

/**
 * 获取阿里百炼API Key
 */
export const getAlibabaBailianApiKey = async (
  userId: string
): Promise<{ apiKey: string | null; error?: string }> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('alibaba_bailian_api_key')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('获取阿里百炼API Key失败:', error);
      return { apiKey: null, error: error.message };
    }

    // @ts-ignore - Supabase type issue
    if (data && data.alibaba_bailian_api_key) {
      // @ts-ignore - Supabase type issue
      const decodedKey = decodeApiKey(data.alibaba_bailian_api_key);
      return { apiKey: decodedKey };
    }

    return { apiKey: null };
  } catch (error) {
    console.error('获取阿里百炼API Key异常:', error);
    return { apiKey: null, error: String(error) };
  }
};

/**
 * 验证API Key格式
 */
export const validateApiKey = (apiKey: string): boolean => {
  // 简单的格式验证，可以根据实际API Key格式调整
  return apiKey.trim().length > 0;
};

/**
 * 阿里百炼平台配置
 */
export const ALIBABA_BAILIAN_CONFIG = {
  APP_ID: 'ec0316aff795410fa658573aee909eaa',
  CHAT_APP_ID: 'a071caa820f940f0858fe2b54fec4121',
  PLATFORM_NAME: '阿里百炼',
  API_ENDPOINT: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
  APP_API_BASE: 'https://dashscope.aliyuncs.com/api/v1/apps'
};

/**
 * 科大讯飞配置接口
 */
export interface XunfeiConfig {
  appId: string;
  apiKey: string;
  apiSecret: string;
}

/**
 * 保存科大讯飞配置
 */
export const saveXunfeiConfig = async (
  userId: string,
  config: XunfeiConfig
): Promise<{ success: boolean; error?: string }> => {
  try {
    // 对配置进行编码
    const encodedConfig = encodeApiKey(JSON.stringify(config));

    const { error } = await supabase
      .from('profiles')
      // @ts-ignore - Supabase type issue
      .update({ xunfei_config: encodedConfig })
      .eq('id', userId);

    if (error) {
      console.error('保存科大讯飞配置失败:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('保存科大讯飞配置异常:', error);
    return { success: false, error: String(error) };
  }
};

/**
 * 获取科大讯飞配置
 */
export const getXunfeiConfig = async (
  userId: string
): Promise<{ config: XunfeiConfig | null; error?: string }> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('xunfei_config')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('获取科大讯飞配置失败:', error);
      return { config: null, error: error.message };
    }

    // @ts-ignore - Supabase type issue
    if (data && data.xunfei_config) {
      try {
        // @ts-ignore - Supabase type issue
        const decodedConfig = decodeApiKey(data.xunfei_config);
        const config = JSON.parse(decodedConfig) as XunfeiConfig;
        return { config };
      } catch (e) {
        console.error('解析科大讯飞配置失败:', e);
        return { config: null, error: '配置解析失败' };
      }
    }

    return { config: null };
  } catch (error) {
    console.error('获取科大讯飞配置异常:', error);
    return { config: null, error: String(error) };
  }
};

/**
 * @deprecated 使用 saveXunfeiConfig 代替
 * 保存科大讯飞 API Key (兼容旧版本)
 */
export const saveXunfeiApiKey = async (
  userId: string,
  apiKey: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const encodedKey = encodeApiKey(apiKey);

    const { error } = await supabase
      .from('profiles')
      // @ts-ignore - Supabase type issue
      .update({ xunfei_api_key: encodedKey })
      .eq('id', userId);

    if (error) {
      console.error('保存科大讯飞API Key失败:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('保存科大讯飞API Key异常:', error);
    return { success: false, error: String(error) };
  }
};

/**
 * @deprecated 使用 getXunfeiConfig 代替
 * 获取科大讯飞 API Key (兼容旧版本)
 */
export const getXunfeiApiKey = async (
  userId: string
): Promise<{ apiKey: string | null; error?: string }> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('xunfei_api_key')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('获取科大讯飞API Key失败:', error);
      return { apiKey: null, error: error.message };
    }

    // @ts-ignore - Supabase type issue
    if (data && data.xunfei_api_key) {
      // @ts-ignore - Supabase type issue
      const decodedKey = decodeApiKey(data.xunfei_api_key);
      return { apiKey: decodedKey };
    }

    return { apiKey: null };
  } catch (error) {
    console.error('获取科大讯飞API Key异常:', error);
    return { apiKey: null, error: String(error) };
  }
};

/**
 * 保存高德地图 API Key
 */
export const saveAmapApiKey = async (
  userId: string,
  apiKey: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const encodedKey = encodeApiKey(apiKey);

    const { error } = await supabase
      .from('profiles')
      // @ts-ignore - Supabase type issue
      .update({ amap_api_key: encodedKey })
      .eq('id', userId);

    if (error) {
      console.error('保存高德地图API Key失败:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('保存高德地图API Key异常:', error);
    return { success: false, error: String(error) };
  }
};

/**
 * 获取高德地图 API Key
 */
export const getAmapApiKey = async (
  userId: string
): Promise<{ apiKey: string | null; error?: string }> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('amap_api_key')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('获取高德地图API Key失败:', error);
      return { apiKey: null, error: error.message };
    }

    // @ts-ignore - Supabase type issue
    if (data && data.amap_api_key) {
      // @ts-ignore - Supabase type issue
      const decodedKey = decodeApiKey(data.amap_api_key);
      return { apiKey: decodedKey };
    }

    return { apiKey: null };
  } catch (error) {
    console.error('获取高德地图API Key异常:', error);
    return { apiKey: null, error: String(error) };
  }
};

/**
 * 保存高德地图安全密钥 (securityJsCode)
 */
export const saveAmapSecurityKey = async (
  userId: string,
  securityKey: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    const encodedKey = encodeApiKey(securityKey);

    const { error } = await supabase
      .from('profiles')
      // @ts-ignore - Supabase type issue
      .update({ amap_security_key: encodedKey })
      .eq('id', userId);

    if (error) {
      console.error('保存高德地图安全密钥失败:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('保存高德地图安全密钥异常:', error);
    return { success: false, error: String(error) };
  }
};

/**
 * 获取高德地图安全密钥 (securityJsCode)
 */
export const getAmapSecurityKey = async (
  userId: string
): Promise<{ securityKey: string | null; error?: string }> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('amap_security_key')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('获取高德地图安全密钥失败:', error);
      return { securityKey: null, error: error.message };
    }

    // @ts-ignore - Supabase type issue
    if (data && data.amap_security_key) {
      // @ts-ignore - Supabase type issue
      const decodedKey = decodeApiKey(data.amap_security_key);
      return { securityKey: decodedKey };
    }

    return { securityKey: null };
  } catch (error) {
    console.error('获取高德地图安全密钥异常:', error);
    return { securityKey: null, error: String(error) };
  }
};
