/**
 * 用户资料缓存工具
 * 用于在 localStorage 中缓存用户基本信息和偏好设置
 */

interface UserProfile {
    id: string;
    username: string | null;
    phone: string | null;
    travel_themes: string[] | null;
    travel_pace: string | null;
}

const PROFILE_CACHE_KEY = 'user_profile_cache';
const PROFILE_TIMESTAMP_KEY = 'user_profile_timestamp';

/**
 * 从 localStorage 获取缓存的用户资料
 */
export const getCachedProfile = (): UserProfile | null => {
    try {
        const cached = localStorage.getItem(PROFILE_CACHE_KEY);
        if (cached) {
            return JSON.parse(cached);
        }
    } catch (error) {
        console.error('读取用户资料缓存失败:', error);
    }
    return null;
};

/**
 * 保存用户资料到 localStorage
 */
export const saveCachedProfile = (profileData: UserProfile): void => {
    try {
        localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profileData));
        localStorage.setItem(PROFILE_TIMESTAMP_KEY, Date.now().toString());
        console.log('用户资料已保存到缓存');
    } catch (error) {
        console.error('保存用户资料缓存失败:', error);
    }
};

/**
 * 清除缓存的用户资料
 */
export const clearCachedProfile = (): void => {
    try {
        localStorage.removeItem(PROFILE_CACHE_KEY);
        localStorage.removeItem(PROFILE_TIMESTAMP_KEY);
        console.log('用户资料缓存已清除');
    } catch (error) {
        console.error('清除用户资料缓存失败:', error);
    }
};

/**
 * 获取缓存时间戳
 */
export const getCacheTimestamp = (): number | null => {
    try {
        const timestamp = localStorage.getItem(PROFILE_TIMESTAMP_KEY);
        return timestamp ? parseInt(timestamp, 10) : null;
    } catch (error) {
        console.error('读取缓存时间戳失败:', error);
        return null;
    }
};

/**
 * 检查缓存是否有效
 * @param userId - 当前用户ID
 * @returns 缓存是否有效
 */
export const isCacheValid = (userId: string): boolean => {
    const cachedProfile = getCachedProfile();
    const timestamp = getCacheTimestamp();

    // 缓存不存在
    if (!cachedProfile || !timestamp) {
        return false;
    }

    // 用户ID不匹配
    if (cachedProfile.id !== userId) {
        clearCachedProfile();
        return false;
    }

    return true;
};

/**
 * 标记需要刷新缓存（删除时间戳，保留数据）
 * 用于登录时，强制从数据库重新加载
 */
export const markCacheForRefresh = (): void => {
    try {
        localStorage.removeItem(PROFILE_TIMESTAMP_KEY);
        console.log('已标记缓存需要刷新');
    } catch (error) {
        console.error('标记缓存刷新失败:', error);
    }
};
