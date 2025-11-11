import { Button, Card, Typography, Tag, Divider, Descriptions, Spin, Alert, message, Empty, Tabs, Row, Col, Progress, Statistic } from 'antd';
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase, type Updates } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';
import type { Database } from '../types/database.types';
import type { TripPlanResponse, DailyItinerary, ItineraryNode } from '../types/travelPlan.types';
import { EnvironmentOutlined, TrophyOutlined, CheckCircleOutlined, DollarOutlined } from '@ant-design/icons';
import { getAmapApiKey, getAmapSecurityKey } from '../services/apiKeyService';

const { Title, Text } = Typography;

type TravelPlanRow = Database['public']['Tables']['travel_plans']['Row'];
type ExpenseRow = Database['public']['Tables']['expenses']['Row'];

declare global {
  interface Window {
    AMap?: any;
    _AMapSecurityConfig?: {
      securityJsCode?: string;
      serviceHost?: string;
    };
  }
}

let amapScriptPromise: Promise<any> | null = null;

/**
 * 加载高德地图SDK
 * @param key Web Key (JS API Key)
 * @param securityKey 安全密钥 (securityJsCode)
 */
const loadAmapScript = (key: string, securityKey?: string) => {
  if (typeof window !== 'undefined' && window.AMap) {
    return Promise.resolve(window.AMap);
  }

  if (amapScriptPromise) {
    return amapScriptPromise;
  }

  amapScriptPromise = new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Document 不可用'));
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>('script[data-amap-sdk="true"]');
    if (existingScript && window.AMap) {
      resolve(window.AMap);
      return;
    }

    // ✅ 关键修复：在加载SDK之前设置安全密钥
    if (securityKey) {
      window._AMapSecurityConfig = {
        securityJsCode: securityKey
      };
      console.log('[PlanDetail] ✓ 已设置高德地图安全密钥');
    } else {
      console.warn('[PlanDetail] ⚠️ 未提供安全密钥，地图可能无法加载（2021年12月2日后申请的Key必须配置安全密钥）');
    }

    console.log('[PlanDetail] 开始加载高德地图 SDK...');

    // 创建全局回调函数用于异步加载，并加入超时 / 更详尽的日志以便排查
    const callbackName = `amapInitCallback_${Date.now()}`;
    let timeoutId: number | null = null;

    (window as any)[callbackName] = () => {
      console.log('[PlanDetail] ✓ 高德地图 SDK 加载成功（回调触发）');
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      delete (window as any)[callbackName]; // 清理回调函数
      if (window.AMap) {
        resolve(window.AMap);
      } else {
        amapScriptPromise = null;
        reject(new Error('AMap 对象未在全局找到'));
      }
    };

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.charset = 'utf-8';
    script.setAttribute('data-amap-sdk', 'true');
    // ✅ 关键修复：异步加载必须使用callback参数
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${key}&callback=${callbackName}`;

    script.onload = () => {
      // 注意：onload 并不意味着 SDK 初始化完成（需等 callback），但可以作为联网成功的初步信号
      console.log('[PlanDetail] script onload 已触发，等待 AMap 回调...');
    };

    script.onerror = (ev) => {
      console.error('[PlanDetail] 高德地图脚本加载发生错误:', ev);
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      amapScriptPromise = null;
      delete (window as any)[callbackName]; // 清理回调函数
      reject(new Error('高德地图脚本加载失败（网络或被拦截）'));
    };

    // 15 秒超时，超时后清理并拒绝，以便上报原因
    timeoutId = window.setTimeout(() => {
      console.error('[PlanDetail] 高德地图 SDK 加载超时（15s），回调未被触发');
      // 清理全局回调和 script（如果存在）
      try {
        delete (window as any)[callbackName];
      } catch (e) {
        // ignore
      }
      // 从 DOM 中移除可能半路加载的 script
      const existing = document.querySelector<HTMLScriptElement>(`script[data-amap-sdk="true"][src*="${key}"]`);
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
      amapScriptPromise = null;
      reject(new Error('加载高德地图超时，可能被网络/CSP/Referer 限制或回调被阻止'));
    }, 15000);

    console.log('[PlanDetail] 即将插入高德地图脚本到 document.head，等待回调:', callbackName, script.src);
    try {
      if (!document.head) {
        console.error('[PlanDetail] document.head 不存在，无法插入脚本');
        amapScriptPromise = null;
        delete (window as any)[callbackName];
        reject(new Error('Document.head 不可用，无法加载高德地图脚本'));
        return;
      }

      // 可能被浏览器扩展或 CSP 阻止插入，使用 try/catch 捕获同步异常
      document.head.appendChild(script);
      console.log('[PlanDetail] 已向 document.head 添加 script（appendChild 成功）');
    } catch (err) {
      console.error('[PlanDetail] 将高德地图脚本插入 document.head 时抛出异常:', err);
      if ((window as any)[callbackName]) {
        try { delete (window as any)[callbackName]; } catch (e) { /* ignore */ }
      }
      amapScriptPromise = null;
      reject(err instanceof Error ? err : new Error('向 document.head 插入脚本时出错'));
    }
  });

  return amapScriptPromise;
};

function PlanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(true);
  const [planData, setPlanData] = useState<TripPlanResponse | null>(null);
  const [planInfo, setPlanInfo] = useState<TravelPlanRow | null>(null);
  const [error, setError] = useState('');
  const [activeDayKey, setActiveDayKey] = useState('');
  const [amapKey, setAmapKey] = useState<string | null>(null);
  const [amapSecurityKey, setAmapSecurityKey] = useState<string | null>(null);
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState('');
  const [mapKeyMissing, setMapKeyMissing] = useState(false);
  const [mapMarkerCount, setMapMarkerCount] = useState(0);
  const [mapReady, setMapReady] = useState(false);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const amapLibRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylineRef = useRef<any>(null);

  useEffect(() => {
    if (!user) {
      message.error('请先登录');
      navigate('/login');
      return;
    }

    if (!id) {
      setError('无效的行程ID');
      setLoading(false);
      return;
    }

    loadPlanData();
    loadExpenses();
  }, [id, user]);

  useEffect(() => {
    if (planData) {
      console.log('[PlanDetail] 当前行程数据:', planData);
    }
  }, [planData]);

  const loadPlanData = async () => {
    if (!id) {
      setError('无效的行程ID');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const { data, error: fetchError } = await supabase
        .from('travel_plans')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchError) {
        throw fetchError;
      }

      if (!data) {
        setError('未找到该行程');
        return;
      }

      setPlanInfo(data as TravelPlanRow);
      setPlanData((data as TravelPlanRow).plan_data as unknown as TripPlanResponse);

    } catch (err) {
      console.error('加载行程失败:', err);
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  const loadExpenses = async () => {
    if (!id || !user) return;

    try {
      // @ts-ignore - Supabase type issue
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('plan_id', id)
        .eq('user_id', user.id)
        .order('expense_date', { ascending: false });

      if (error) {
        console.error('加载费用记录失败:', error);
        return;
      }

      setExpenses(data || []);
    } catch (err) {
      console.error('加载费用记录异常:', err);
    }
  };

  // 处理状态变更
  const handleStatusChange = async (newStatus: string) => {
    if (!id || !user) {
      message.error('无法更新状态');
      return;
    }

    try {
      // @ts-ignore - Supabase type issue
      const { error: updateError } = await supabase
        .from('travel_plans')
        // @ts-ignore - Supabase type issue
        .update({
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .eq('user_id', user.id);

      if (updateError) {
        throw updateError;
      }

      message.success('状态更新成功');

      // 重新加载数据以更新UI
      await loadPlanData();
    } catch (err) {
      console.error('更新状态失败:', err);
      message.error(err instanceof Error ? err.message : '更新状态失败');
    }
  };

  useEffect(() => {
    if (planData?.trip_plan?.daily_itinerary?.length) {
      setActiveDayKey(String(planData.trip_plan.daily_itinerary[0].day));
    }
  }, [planData]);

  useEffect(() => {
    const fetchAmapKey = async () => {
      if (!user) {
        setAmapKey(null);
        setAmapSecurityKey(null);
        return;
      }

      console.log('[PlanDetail] 开始获取高德地图 Key（fetchAmapKey）', { userId: user.id });

      try {
        setMapLoading(true);
        setMapError('');
        setMapKeyMissing(false);

        // 同时获取 Web Key 和安全密钥
        const [webKeyResult, securityKeyResult] = await Promise.all([
          getAmapApiKey(user.id),
          getAmapSecurityKey(user.id)
        ]);

        const { apiKey, error: webKeyError } = webKeyResult;
        const { securityKey, error: securityKeyError } = securityKeyResult;

        console.log('[PlanDetail] 获取到的密钥结果', {
          apiKey: apiKey ? '***REDACTED***' : null,
          hasApiKey: Boolean(apiKey),
          securityKey: securityKey ? '***REDACTED***' : null,
          hasSecurityKey: Boolean(securityKey),
          webKeyError,
          securityKeyError
        });

        // 设置错误信息
        if (webKeyError || securityKeyError) {
          const errors = [webKeyError, securityKeyError].filter(Boolean);
          setMapError(errors.join('; '));
        }

        setAmapKey(apiKey);
        setAmapSecurityKey(securityKey);

        // 检查是否都已配置
        const hasWebKey = Boolean(apiKey);
        const hasSecurityKey = Boolean(securityKey);

        // 如果缺少任意一个密钥，则认为配置不完整
        const missingKeys = !hasWebKey || !hasSecurityKey;
        setMapKeyMissing(missingKeys);

        console.log('[PlanDetail] 密钥完整性检测', { hasWebKey, hasSecurityKey, missingKeys });

        if (missingKeys) {
          console.warn('[PlanDetail] ⚠️ 高德地图密钥配置不完整:', {
            hasWebKey,
            hasSecurityKey
          });
          setMapLoading(false);
        }
      } catch (err) {
        console.error('获取高德地图配置失败:', err);
        setMapError(err instanceof Error ? err.message : '获取高德地图配置失败');
        setMapLoading(false);
      }
    };

    fetchAmapKey();
  }, [user]);

  useEffect(() => {
    if (!amapKey) {
      console.log('[PlanDetail] 跳过 initMap：缺少 amapKey');
      return;
    }

    // 如果容器尚未挂载，短时轮询等待容器出现（最多等待2秒）
    if (!mapContainerRef.current) {
      console.log('[PlanDetail] mapContainerRef 为空，开始轮询等待 DOM 挂载（最多2s）');
      let waited = 0;
      const interval = window.setInterval(() => {
        waited += 200;
        if (mapContainerRef.current) {
          console.log('[PlanDetail] mapContainer 已挂载，开始初始化地图');
          clearInterval(interval);
          // 触发 initMap
          (async () => {
            try {
              setMapLoading(true);
              setMapReady(false);

              const AMap = await loadAmapScript(amapKey, amapSecurityKey || undefined);
              amapLibRef.current = AMap;

              if (mapInstanceRef.current?.destroy) {
                mapInstanceRef.current.destroy();
              }

              mapInstanceRef.current = new AMap.Map(mapContainerRef.current as HTMLDivElement, {
                viewMode: '2D',
                zoom: 12,
                mapStyle: 'amap://styles/whitesmoke',
              });

              console.log('[PlanDetail] ✓ 高德地图初始化成功（轮询路径）');
              setMapError('');
              setMapReady(true);

              if (planData?.trip_plan?.daily_itinerary?.length) {
                const fallbackKey = activeDayKey || String(planData.trip_plan.daily_itinerary[0].day);
                const defaultDaily = planData.trip_plan.daily_itinerary.find((daily) => String(daily.day) === fallbackKey);
                if (defaultDaily) {
                  updateMapMarkers(defaultDaily);
                }
              }
            } catch (err) {
              console.error('轮询初始化高德地图失败:', err);
              setMapError(err instanceof Error ? err.message : '初始化高德地图失败');
            } finally {
              setMapLoading(false);
            }
          })();
        } else if (waited >= 2000) {
          clearInterval(interval);
          console.warn('[PlanDetail] 等待 mapContainer 超时（2s），放弃本次初始化');
        }
      }, 200);

      return () => {
        try { clearInterval(interval); } catch (e) { /* ignore */ }
      };
    }

    // ✅ 关键修复：检查是否同时具备 Web Key 和安全密钥
    if (!amapSecurityKey) {
      console.warn('[PlanDetail] ⚠️ 缺少安全密钥，跳过地图初始化');
      setMapError('缺少高德地图安全密钥，请前往设置页面配置');
      setMapKeyMissing(true);
      setMapLoading(false);
      return;
    }

    console.log('[PlanDetail] 调用 initMap（将尝试加载 AMap SDK）', { amapKeyPresent: !!amapKey, amapSecurityKeyPresent: !!amapSecurityKey });

    let cancelled = false;

    const initMap = async () => {
      try {
        setMapLoading(true);
        setMapReady(false);

        // ✅ 传入安全密钥
        const AMap = await loadAmapScript(amapKey, amapSecurityKey);
        if (cancelled) {
          return;
        }

        amapLibRef.current = AMap;

        if (mapInstanceRef.current?.destroy) {
          mapInstanceRef.current.destroy();
        }

        mapInstanceRef.current = new AMap.Map(mapContainerRef.current, {
          viewMode: '2D',
          zoom: 12,
          mapStyle: 'amap://styles/whitesmoke',
        });

        console.log('[PlanDetail] ✓ 高德地图初始化成功');
        setMapError('');
        setMapReady(true);

        if (planData?.trip_plan?.daily_itinerary?.length) {
          const fallbackKey = activeDayKey || String(planData.trip_plan.daily_itinerary[0].day);
          const defaultDaily = planData.trip_plan.daily_itinerary.find((daily) => String(daily.day) === fallbackKey);
          if (defaultDaily) {
            updateMapMarkers(defaultDaily);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('初始化高德地图失败:', err);
          setMapError(err instanceof Error ? err.message : '初始化高德地图失败');
        }
      } finally {
        if (!cancelled) {
          setMapLoading(false);
        }
      }
    };

    initMap();

    return () => {
      cancelled = true;
    };
  }, [amapKey, amapSecurityKey]);

  useEffect(() => {
    return () => {
      if (markersRef.current.length) {
        markersRef.current.forEach((marker) => marker?.setMap?.(null));
        markersRef.current = [];
      }

      if (polylineRef.current?.setMap) {
        polylineRef.current.setMap(null);
        polylineRef.current = null;
      }

      if (mapInstanceRef.current?.destroy) {
        mapInstanceRef.current.destroy();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !planData?.trip_plan?.daily_itinerary?.length) {
      return;
    }

    const fallbackKey = activeDayKey || String(planData.trip_plan.daily_itinerary[0].day);
    const daily = planData.trip_plan.daily_itinerary.find((item) => String(item.day) === fallbackKey);

    if (daily) {
      updateMapMarkers(daily);
    } else {
      setMapMarkerCount(0);
    }
  }, [mapReady, activeDayKey, planData]);

  // 获取节点类型标签颜色
  const getNodeTagColor = (type: string) => {
    switch (type) {
      case 'transportation':
        return 'blue';
      case 'food':
        return 'green';
      case 'accommodation':
        return 'orange';
      case 'attraction':
        return 'magenta';
      default:
        return 'default';
    }
  };

  // 获取节点类型中文名
  const getNodeTypeName = (type: string) => {
    switch (type) {
      case 'transportation':
        return '交通';
      case 'food':
        return '美食';
      case 'accommodation':
        return '住宿';
      case 'attraction':
        return '景点';
      default:
        return '其他';
    }
  };

  const getNodeEmoji = (type: string) => {
    switch (type) {
      case 'transportation':
        return '🚗';
      case 'food':
        return '🍽️';
      case 'accommodation':
        return '🛏️';
      case 'attraction':
        return '🗺️';
      default:
        return '🕓';
    }
  };

  const getMarkerColor = (type: string) => {
    switch (type) {
      case 'transportation':
        return '#4a90e2';
      case 'food':
        return '#52c41a';
      case 'accommodation':
        return '#fa8c16';
      case 'attraction':
        return '#eb2f96';
      default:
        return '#8c8c8c';
    }
  };

  const escapeHtml = (value: string | null | undefined) =>
    (value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const sanitizeCoordinate = (coordinate?: { longitude?: number | string | null; latitude?: number | string | null } | null) => {
    if (!coordinate) {
      return null;
    }
    const toNumber = (value: number | string | null | undefined) => {
      if (typeof value === 'number') {
        return Number.isFinite(value) ? value : null;
      }
      if (typeof value === 'string') {
        const parsed = parseFloat(value);
        return Number.isFinite(parsed) ? parsed : null;
      }
      return null;
    };

    const longitude = toNumber(coordinate.longitude);
    const latitude = toNumber(coordinate.latitude);

    if (longitude === null || latitude === null) {
      return null;
    }

    return { longitude, latitude };
  };

  const parseAmapCoordinate = (link?: string | null, keys: Array<'position' | 'from' | 'to'> = ['position', 'to', 'from']) => {
    if (!link) {
      return null;
    }

    try {
      const url = new URL(link);
      for (const key of keys) {
        const value = url.searchParams.get(key);
        if (value) {
          const [lngStr, latStr] = value.split(',');
          const longitude = parseFloat(lngStr);
          const latitude = parseFloat(latStr);
          if (Number.isFinite(longitude) && Number.isFinite(latitude)) {
            return { longitude, latitude };
          }
        }
      }
    } catch (err) {
      console.warn('解析高德坐标失败:', err);
    }
    return null;
  };

  const collectMarkerData = (daily: DailyItinerary) => {
    const nodes: Array<{
      lng: number;
      lat: number;
      label: string;
      type: string;
      emoji: string;
      color: string;
    }> = [];

    daily.nodes.forEach((node) => {
      if (node.type === 'transportation' && node.transportation_detail) {
        const detail = node.transportation_detail;
        const departureCoord =
          sanitizeCoordinate(detail.departure.coordinates) ||
          parseAmapCoordinate(detail.amap_link, ['from', 'position']);
        if (departureCoord) {
          nodes.push({
            lng: departureCoord.longitude,
            lat: departureCoord.latitude,
            label: `${node.time} 出发 · ${detail.departure.location}`,
            type: node.type,
            emoji: getNodeEmoji(node.type),
            color: getMarkerColor(node.type),
          });
        }
        const arrivalCoord =
          sanitizeCoordinate(detail.arrival.coordinates) ||
          parseAmapCoordinate(detail.amap_link, ['to', 'position']);
        if (arrivalCoord) {
          nodes.push({
            lng: arrivalCoord.longitude,
            lat: arrivalCoord.latitude,
            label: `${node.time} 抵达 · ${detail.arrival.location}`,
            type: node.type,
            emoji: getNodeEmoji(node.type),
            color: getMarkerColor(node.type),
          });
        }
        return;
      }

      if (node.type === 'food' && node.food_detail) {
        const coord =
          sanitizeCoordinate(node.food_detail.coordinates) ||
          parseAmapCoordinate(node.food_detail.amap_link);
        if (coord) {
          nodes.push({
            lng: coord.longitude,
            lat: coord.latitude,
            label: `${node.time} · ${node.title}`,
            type: node.type,
            emoji: getNodeEmoji(node.type),
            color: getMarkerColor(node.type),
          });
        }
        return;
      }

      if (node.type === 'accommodation' && node.accommodation_detail) {
        const coord =
          sanitizeCoordinate(node.accommodation_detail.coordinates) ||
          parseAmapCoordinate(node.accommodation_detail.amap_link);
        if (coord) {
          nodes.push({
            lng: coord.longitude,
            lat: coord.latitude,
            label: `${node.time} · ${node.title}`,
            type: node.type,
            emoji: getNodeEmoji(node.type),
            color: getMarkerColor(node.type),
          });
        }
        return;
      }

      if (node.type === 'attraction' && node.attraction_detail) {
        const coord =
          sanitizeCoordinate(node.attraction_detail.coordinates) ||
          parseAmapCoordinate(node.attraction_detail.amap_link);
        if (coord) {
          nodes.push({
            lng: coord.longitude,
            lat: coord.latitude,
            label: `${node.time} · ${node.title}`,
            type: node.type,
            emoji: getNodeEmoji(node.type),
            color: getMarkerColor(node.type),
          });
        }
        return;
      }
    });

    return nodes;
  };

  const updateMapMarkers = (daily: DailyItinerary) => {
    const map = mapInstanceRef.current;
    const AMap = amapLibRef.current || (typeof window !== 'undefined' ? window.AMap : null);

    if (!map || !AMap) {
      return;
    }

    if (markersRef.current.length > 0) {
      markersRef.current.forEach((marker) => {
        if (marker?.setMap) {
          marker.setMap(null);
        }
      });
      markersRef.current = [];
    }

    if (polylineRef.current) {
      if (polylineRef.current.setMap) {
        polylineRef.current.setMap(null);
      }
      polylineRef.current = null;
    }

    const points = collectMarkerData(daily);
    setMapMarkerCount(points.length);

    if (!points.length) {
      return;
    }

    const createdMarkers = points.map((item) => {
      const marker = new AMap.Marker({
        position: [item.lng, item.lat],
        anchor: 'bottom-center',
        content: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-4px);">
            <div style="width:32px;height:32px;border-radius:16px;background:${item.color};display:flex;align-items:center;justify-content:center;font-size:18px;color:#fff;box-shadow:0 2px 6px rgba(0,0,0,0.2);">
              ${item.emoji}
            </div>
            <div style="margin-top:4px;padding:4px 8px;border-radius:8px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,0.15);white-space:nowrap;color:#5a4e3c;font-size:12px;">
              ${escapeHtml(item.label)}
            </div>
          </div>
        `,
      });
      marker.setMap(map);
      return marker;
    });

    markersRef.current = createdMarkers;

    const path = points.map((item) => [item.lng, item.lat]);

    if (path.length >= 2) {
      const polyline = new AMap.Polyline({
        path,
        strokeColor: '#f9a602',
        strokeWeight: 4,
        strokeOpacity: 0.85,
        lineJoin: 'round',
        lineCap: 'round',
        showDir: true,
        isOutline: true,
        outlineColor: '#ffffff',
      });
      polyline.setMap(map);
      polylineRef.current = polyline;
    }

    map.setFitView(createdMarkers, true, [60, 60, 60, 200]);
  };

  // 渲染节点详情，匹配原型的分段文案
  const renderNodeDetail = (node: ItineraryNode) => {
    const { type } = node;

    if (type === 'transportation' && node.transportation_detail) {
      const detail = node.transportation_detail;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Text style={{ color: '#6b5b4c' }}>{detail.description || `${detail.departure.location} → ${detail.arrival.location}`}</Text>
          <Text style={{ color: '#8c7c6d' }}>交通：{detail.mode}</Text>
          <Text style={{ color: '#8c7c6d' }}>
            出发：{detail.departure.location}（{detail.departure.time}） | 抵达：{detail.arrival.location}（{detail.arrival.time}）
            {detail.amap_link && (
              <>
                {' '}|{' '}
                <a
                  href={detail.amap_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#3ac169' }}
                >
                  在高德地图中打开
                </a>
              </>
            )}
          </Text>
          <Text strong style={{ color: '#3f8d2f', marginTop: 4 }}>费用：¥{detail.estimated_cost}</Text>
        </div>
      );
    }

    if (type === 'food' && node.food_detail) {
      const detail = node.food_detail;
      const rating = detail.rating ? detail.rating.toFixed(1) : '暂无评分';
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Text style={{ color: '#6b5b4c' }}>{detail.restaurant_name} · {detail.cuisine_type}</Text>
          <Text style={{ color: '#8c7c6d' }}>
            地址：{detail.address}
            {detail.amap_link && (
              <>
                {' '}|{' '}
                <a
                  href={detail.amap_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#3ac169' }}
                >
                  在高德地图中打开
                </a>
              </>
            )}
          </Text>
          {detail.recommended_dishes && detail.recommended_dishes.length > 0 && (
            <Text style={{ color: '#8c7c6d' }}>推荐菜品：{detail.recommended_dishes.join('、')}</Text>
          )}
          <Text style={{ color: '#8c7c6d' }}>营业时间：{detail.opening_hours}</Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
            <Text strong style={{ color: '#3f8d2f' }}>人均消费：{detail.price_range}</Text>
            <Text style={{ color: '#f5a623' }}>⭐ {rating}</Text>
          </div>
          {detail.notes && <Text type="secondary">{detail.notes}</Text>}
        </div>
      );
    }

    if (type === 'accommodation' && node.accommodation_detail) {
      const detail = node.accommodation_detail;
      const rating = detail.rating ? detail.rating.toFixed(1) : '暂无评分';
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Text style={{ color: '#6b5b4c' }}>{detail.hotel_name} · {detail.type}</Text>
          <Text style={{ color: '#8c7c6d' }}>
            地址：{detail.address}
            {detail.amap_link && (
              <>
                {' '}|{' '}
                <a
                  href={detail.amap_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#3ac169' }}
                >
                  在高德地图中打开
                </a>
              </>
            )}
          </Text>
          <Text style={{ color: '#8c7c6d' }}>房型：{detail.room_type} · 入住 {detail.check_in_date} - {detail.check_out_date}</Text>
          {detail.amenities && detail.amenities.length > 0 && (
            <Text style={{ color: '#8c7c6d' }}>设施：{detail.amenities.join('、')}</Text>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4, flexWrap: 'wrap' }}>
            <Text strong style={{ color: '#3f8d2f' }}>价格：¥{detail.price_per_night}/晚 × {detail.nights}晚 = ¥{detail.total_cost}</Text>
            <Text style={{ color: '#f5a623' }}>⭐ {rating}</Text>
          </div>
          {detail.notes && <Text type="secondary">{detail.notes}</Text>}
        </div>
      );
    }

    if (type === 'attraction' && node.attraction_detail) {
      const detail = node.attraction_detail;
      const rating = detail.rating ? detail.rating.toFixed(1) : '暂无评分';
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Text style={{ color: '#6b5b4c' }}>{detail.name} · {detail.category}</Text>
          <Text style={{ color: '#8c7c6d' }}>
            地址：{detail.address}
            {detail.amap_link && (
              <>
                {' '}|{' '}
                <a
                  href={detail.amap_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#3ac169' }}
                >
                  在高德地图中打开
                </a>
              </>
            )}
          </Text>
          {detail.highlights && detail.highlights.length > 0 && (
            <Text style={{ color: '#8c7c6d' }}>亮点：{detail.highlights.join('、')}</Text>
          )}
          <Text style={{ color: '#8c7c6d' }}>建议游玩：{detail.recommended_duration}分钟 · 门票：¥{detail.ticket_price}</Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4, flexWrap: 'wrap' }}>
            <Text strong style={{ color: '#3f8d2f' }}>预估花费：¥{detail.estimated_cost}</Text>
            <Text style={{ color: '#f5a623' }}>⭐ {rating}</Text>
          </div>
          {detail.tips && detail.tips.length > 0 && (
            <Text type="secondary">小贴士：{detail.tips.join('；')}</Text>
          )}
        </div>
      );
    }

    return null;
  };

  // 渲染每日行程
  const renderDailyItinerary = (daily: DailyItinerary) => {
    return (
      <Card
        style={{ marginBottom: 16, borderRadius: 12, border: '1px solid #eedfd2', background: '#fff9f2' }}
        bodyStyle={{ padding: 24 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <Text strong style={{ fontSize: 18, color: '#4a4a4a' }}>Day {daily.day} - {daily.date}</Text>
            <span style={{ color: '#b38b59', marginLeft: 12 }}>| {daily.theme}</span>
          </div>
          <Tag color="#ffd591" style={{ color: '#b55d0d', borderRadius: 12, padding: '2px 12px' }}>行程安排</Tag>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {daily.nodes.map((node) => (
            <div
              key={node.node_id}
              style={{
                background: '#fdf7f0',
                borderRadius: 12,
                padding: 18,
                border: '1px solid #f0e3d5',
                boxShadow: '0 4px 12px rgba(240, 214, 189, 0.15)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                <div
                  style={{
                    minWidth: 48,
                    height: 48,
                    borderRadius: 12,
                    background: '#fff1de',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24
                  }}
                >
                  {getNodeEmoji(node.type)}
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Text strong style={{ fontSize: 16, color: '#4a4a4a' }}>{node.time}</Text>
                    <Text strong style={{ fontSize: 16, color: '#4a4a4a' }}>{node.title}</Text>
                    <Tag color={getNodeTagColor(node.type)}>{getNodeTypeName(node.type)}</Tag>
                  </div>
                  {renderNodeDetail(node)}
                </div>
              </div>
            </div>
          ))}
        </div>

        <Divider dashed style={{ margin: '24px 0 16px 0', borderColor: '#f0d6bd' }} />

        {daily.daily_summary ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', color: '#806f5c' }}>
              {typeof daily.daily_summary.accommodation_cost === 'number' && (
                <span>住宿：¥{daily.daily_summary.accommodation_cost}</span>
              )}
              {typeof daily.daily_summary.food_cost === 'number' && (
                <span>餐饮：¥{daily.daily_summary.food_cost}</span>
              )}
              {typeof daily.daily_summary.transportation_cost === 'number' && (
                <span>交通：¥{daily.daily_summary.transportation_cost}</span>
              )}
              {typeof daily.daily_summary.attraction_cost === 'number' && (
                <span>门票：¥{daily.daily_summary.attraction_cost}</span>
              )}
              {typeof daily.daily_summary.walking_distance === 'number' && (
                <span>步行：约{daily.daily_summary.walking_distance}米</span>
              )}
            </div>
            {typeof daily.daily_summary.total_cost === 'number' && (
              <Text strong style={{ color: '#4a5ed8', fontSize: 16 }}>当日费用：¥{daily.daily_summary.total_cost}</Text>
            )}
            {daily.daily_summary.notes && (
              <Text type="secondary">{daily.daily_summary.notes}</Text>
            )}
          </div>
        ) : (
          <Alert
            type="info"
            message="暂无当日总结"
            description="本日行程缺少费用与里程信息。"
            showIcon
            style={{ marginTop: 12 }}
          />
        )}
      </Card>
    );
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 50 }}>
        <Spin size="large" tip="加载行程中..." />
      </div>
    );
  }

  if (error || !planData) {
    return (
      <div>
        <Alert
          message="加载失败"
          description={error || '未找到行程数据'}
          type="error"
          showIcon
        />
        <Button
          onClick={() => navigate('/dashboard')}
          style={{ marginTop: 16 }}
        >
          返回首页
        </Button>
      </div>
    );
  }

  const tripPlan = planData.trip_plan;

  if (!tripPlan) {
    return (
      <div>
        <Alert
          message="行程数据缺失"
          description="当前行程记录缺少旅行计划信息，请重新生成或联系管理员。"
          type="warning"
          showIcon
        />
        <Button onClick={() => navigate('/dashboard')} style={{ marginTop: 16 }}>
          返回首页
        </Button>
      </div>
    );
  }

  const { meta_info, daily_itinerary = [], summary } = tripPlan;

  if (!summary) {
    return (
      <div>
        <Alert
          message="行程数据不完整"
          description="当前行程缺少汇总信息，暂无法展示详情，请重新生成行程。"
          type="warning"
          showIcon
        />
        <Button onClick={() => navigate('/dashboard')} style={{ marginTop: 16 }}>
          返回首页
        </Button>
      </div>
    );
  }

  const fallbackDayKey = activeDayKey || (daily_itinerary.length ? String(daily_itinerary[0].day) : '');
  const selectedDaily = daily_itinerary.find((daily) => String(daily.day) === fallbackDayKey) || null;

  return (
    <div>
      <Title level={3}>
        <EnvironmentOutlined /> {planInfo?.title || `${meta_info.destination}之旅`}
      </Title>

      {/* 行程概览 */}
      <Card style={{ marginBottom: 16 }}>
        <Descriptions title="行程概览" bordered column={2}>
          <Descriptions.Item label="🎯 目的地">{meta_info.destination}</Descriptions.Item>
          <Descriptions.Item label="📅 出发日期">{meta_info.departure_date}</Descriptions.Item>
          <Descriptions.Item label="⏰ 行程天数">{meta_info.total_days}天</Descriptions.Item>
          <Descriptions.Item label="👥 同行人数">{meta_info.travelers.count}人</Descriptions.Item>
          <Descriptions.Item label="💰 总预算">¥{meta_info.budget.total}</Descriptions.Item>
          {typeof summary.total_cost_actual === 'number' && (
            <Descriptions.Item label="💵 实际花费">
              <Text strong style={{ color: '#52c41a' }}>¥{summary.total_cost_actual}</Text>
            </Descriptions.Item>
          )}
          <Descriptions.Item label="📝 旅行偏好" span={2}>
            {meta_info.travelers.preferences.map((pref, idx) => (
              <Tag key={idx} color="blue">{pref}</Tag>
            ))}
          </Descriptions.Item>
        </Descriptions>

        <Divider>预算分配</Divider>

        <Descriptions size="small" column={3}>
          <Descriptions.Item label="🏨 住宿">¥{meta_info.budget.breakdown.accommodation}</Descriptions.Item>
          <Descriptions.Item label="🚗 交通">¥{meta_info.budget.breakdown.transportation}</Descriptions.Item>
          <Descriptions.Item label="🍽️ 餐饮">¥{meta_info.budget.breakdown.food}</Descriptions.Item>
          <Descriptions.Item label="🎫 景点">¥{meta_info.budget.breakdown.attractions}</Descriptions.Item>
          <Descriptions.Item label="🛍️ 购物">¥{meta_info.budget.breakdown.shopping}</Descriptions.Item>
          {typeof summary.budget_remaining === 'number' && (
            <Descriptions.Item label="💰 剩余预算">
              <Text strong style={{ color: '#1890ff' }}>¥{summary.budget_remaining}</Text>
            </Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      {/* 高德地图预览 */}
      <Card
        style={{ marginBottom: 24, borderRadius: 12, border: '1px solid #eedfd2', background: '#fff' }}
        title={<span style={{ color: '#4a4a4a', fontWeight: 600 }}>🗺️ 当日行程地图预览</span>}
        extra={selectedDaily ? <Text type="secondary">Day {selectedDaily.day} · {selectedDaily.date}</Text> : null}
      >
        <div style={{ position: 'relative' }}>
          {/* 地图容器始终渲染，便于在 keys 获取后立刻初始化地图 */}
          <div
            ref={mapContainerRef}
            style={{ width: '100%', height: 360, borderRadius: 12, overflow: 'hidden', border: '1px solid #f0e3d5' }}
          />

          {/* 加载中覆盖层（优先级高） */}
          {mapLoading && !mapReady && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.85)' }}>
              <Spin size="large" tip="地图加载中..." />
            </div>
          )}

          {/* 错误覆盖层 */}
          {mapError && (
            <div style={{ position: 'absolute', inset: 0, padding: 16 }}>
              <Alert type="error" message="地图加载失败" description={mapError} showIcon />
            </div>
          )}

          {/* 未配置密钥覆盖层 */}
          {mapKeyMissing && (
            <div style={{ position: 'absolute', inset: 0, padding: 16 }}>
              <Alert
                type="warning"
                message="尚未配置高德地图密钥"
                description={
                  <div>
                    <p>请前往设置页面填写高德地图密钥，以启用地图预览功能。</p>
                    <p style={{ marginTop: 8, marginBottom: 0 }}>
                      <strong>需要配置：</strong>
                      <br />
                      1. 高德地图 Web Key（JS API Key）- 用于加载地图SDK
                      <br />
                      2. 高德地图安全密钥（securityJsCode）- 2021年12月2日后申请的Key必需
                    </p>
                  </div>
                }
                showIcon
              />
            </div>
          )}

          {/* 行程节点缺坐标时的提示 */}
          {mapReady && selectedDaily && mapMarkerCount === 0 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255, 255, 255, 0.85)',
                color: '#8c7c6d',
                fontSize: 16,
                textAlign: 'center',
                padding: '0 24px',
              }}
            >
              当前行程节点缺少坐标信息，暂无法在地图上展示。
              <br />
              可以在生成行程时携带经纬度，或通过高德链接解析坐标。
            </div>
          )}
        </div>

        {!mapError && !mapKeyMissing && (
          <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap', color: '#8c7c6d', fontSize: 13 }}>
            <div>🚗 交通</div>
            <div>🍽️ 美食</div>
            <div>🛏️ 住宿</div>
            <div>🗺️ 景点</div>
            <div style={{ marginLeft: 'auto' }}>
              {mapLoading && !mapReady ? (
                '地图初始化中...'
              ) : mapReady && mapMarkerCount > 0 ? (
                `已绘制 ${mapMarkerCount} 个行程节点`
              ) : mapReady && mapMarkerCount === 0 ? (
                '等待行程节点坐标...'
              ) : (
                '准备就绪'
              )}
            </div>
          </div>
        )}
      </Card>

      {/* 每日行程 */}
      <Title level={4}>📅 详细行程安排</Title>
      {daily_itinerary.length > 0 ? (
        <Tabs
          tabPosition="left"
          activeKey={activeDayKey || String(daily_itinerary[0].day)}
          onChange={setActiveDayKey}
          items={daily_itinerary.map((daily) => ({
            key: String(daily.day),
            label: (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <span style={{ fontWeight: 600, color: '#4a4a4a' }}>Day {daily.day}</span>
                <span style={{ fontSize: 12, color: '#8c8c8c' }}>{daily.date}</span>
              </div>
            ),
            children: renderDailyItinerary(daily),
          }))}
        />
      ) : (
        <Empty description="暂无行程安排" />
      )}

      {/* 行程总结 */}
      <Card title="📊 行程总结" style={{ marginBottom: 16 }}>
        <Descriptions column={2}>
          {typeof summary.total_cost_actual === 'number' && (
            <Descriptions.Item label="总花费">¥{summary.total_cost_actual}</Descriptions.Item>
          )}
          {typeof summary.budget_remaining === 'number' && (
            <Descriptions.Item label="剩余预算">¥{summary.budget_remaining}</Descriptions.Item>
          )}
          {typeof summary.total_attractions === 'number' && (
            <Descriptions.Item label="景点数量">{summary.total_attractions}个</Descriptions.Item>
          )}
          {typeof summary.total_distance_km === 'number' && (
            <Descriptions.Item label="总里程">约{summary.total_distance_km}公里</Descriptions.Item>
          )}
          {typeof summary.accommodation_nights === 'number' && (
            <Descriptions.Item label="住宿天数">{summary.accommodation_nights}晚</Descriptions.Item>
          )}
        </Descriptions>

        {Array.isArray(summary.special_notes) && summary.special_notes.length > 0 && (
          <>
            <Divider>温馨提示</Divider>
            <ul style={{ paddingLeft: 20 }}>
              {summary.special_notes.map((note, idx) => (
                <li key={idx}><Text>{note}</Text></li>
              ))}
            </ul>
          </>
        )}
      </Card>

      {/* 行程完成报告 - 仅在状态为已完成时显示 */}
      {planInfo?.status === 'completed' && (
        <Card
          title={
            <span>
              <TrophyOutlined style={{ marginRight: 8, color: '#faad14' }} />
              行程完成报告
            </span>
          }
          style={{ marginBottom: 16, background: 'linear-gradient(135deg, #fff9e6 0%, #fff 100%)' }}
        >
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col span={8}>
              <Card>
                <Statistic
                  title="行程天数"
                  value={meta_info.total_days}
                  suffix="天"
                  prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card>
                <Statistic
                  title="完成景点"
                  value={summary.total_attractions || 0}
                  suffix="个"
                  prefix={<EnvironmentOutlined style={{ color: '#1890ff' }} />}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card>
                <Statistic
                  title="消费记录"
                  value={expenses.length}
                  suffix="条"
                  prefix={<DollarOutlined style={{ color: '#fa8c16' }} />}
                  valueStyle={{ color: '#fa8c16' }}
                />
              </Card>
            </Col>
          </Row>

          {/* 实际费用对比 */}
          <Card title="💰 费用对比分析" size="small" style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col span={12}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text>预算总额</Text>
                    <Text strong>¥{meta_info.budget.total}</Text>
                  </div>
                  {(() => {
                    const totalExpense = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
                    const remaining = meta_info.budget.total - totalExpense;
                    const usagePercent = meta_info.budget.total > 0
                      ? ((totalExpense / meta_info.budget.total) * 100)
                      : 0;

                    return (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text>实际花费</Text>
                          <Text strong style={{ color: '#f5222d' }}>¥{totalExpense.toFixed(2)}</Text>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Text>剩余预算</Text>
                          <Text strong style={{ color: remaining >= 0 ? '#52c41a' : '#f5222d' }}>
                            ¥{remaining.toFixed(2)}
                          </Text>
                        </div>
                        <Progress
                          percent={Number(usagePercent.toFixed(1))}
                          strokeColor={
                            usagePercent > 100 ? '#f5222d' :
                              usagePercent > 80 ? '#faad14' : '#52c41a'
                          }
                          status={usagePercent > 100 ? 'exception' : 'success'}
                        />
                      </>
                    );
                  })()}
                </div>
              </Col>
              <Col span={12}>
                <Text strong style={{ display: 'block', marginBottom: 12 }}>分类支出统计</Text>
                {(() => {
                  const categoryMap: { [key: string]: { label: string; total: number } } = {
                    transportation: { label: '交通', total: 0 },
                    accommodation: { label: '住宿', total: 0 },
                    dining: { label: '餐饮', total: 0 },
                    tickets: { label: '门票', total: 0 },
                    shopping: { label: '购物', total: 0 },
                    other: { label: '其他', total: 0 }
                  };

                  expenses.forEach(exp => {
                    if (categoryMap[exp.category]) {
                      categoryMap[exp.category].total += Number(exp.amount);
                    }
                  });

                  return Object.entries(categoryMap)
                    .filter(([_, data]) => data.total > 0)
                    .map(([key, data]) => (
                      <div key={key} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text type="secondary">{data.label}</Text>
                        <Text>¥{data.total.toFixed(2)}</Text>
                      </div>
                    ));
                })()}
              </Col>
            </Row>
          </Card>

          {/* 旅行回顾 */}
          <Alert
            message="🎉 恭喜完成此次旅行！"
            description={
              <div style={{ marginTop: 8 }}>
                <p>在这 {meta_info.total_days} 天的旅程中，你游览了 {summary.total_attractions || 0} 个精彩景点，
                  记录了 {expenses.length} 笔消费明细，留下了美好的回忆。</p>
                <p style={{ marginBottom: 0 }}>
                  希望这次旅行带给你愉快的体验，期待下一次的精彩旅程！✈️
                </p>
              </div>
            }
            type="success"
            showIcon
          />
        </Card>
      )}

      {/* 状态流转按钮 */}
      <Card title="📋 行程状态管理" style={{ marginBottom: 16 }}>
        <div style={{ marginBottom: 16 }}>
          <Text strong>当前状态：</Text>
          <Tag
            color={
              planInfo?.status === 'planning' ? 'blue' :
                planInfo?.status === 'confirmed' ? 'green' :
                  planInfo?.status === 'ongoing' ? 'orange' :
                    planInfo?.status === 'completed' ? 'purple' :
                      planInfo?.status === 'cancelled' ? 'red' : 'default'
            }
            style={{ marginLeft: 8, fontSize: 14, padding: '4px 12px' }}
          >
            {
              planInfo?.status === 'planning' ? '规划中' :
                planInfo?.status === 'confirmed' ? '已确认' :
                  planInfo?.status === 'ongoing' ? '进行中' :
                    planInfo?.status === 'completed' ? '已完成' :
                      planInfo?.status === 'cancelled' ? '已取消' : '未知'
            }
          </Tag>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {planInfo?.status === 'planning' && (
            <>
              <Button type="primary" onClick={() => handleStatusChange('confirmed')}>
                ✓ 确认行程
              </Button>
              <Button danger onClick={() => handleStatusChange('cancelled')}>
                ✕ 取消行程
              </Button>
            </>
          )}
          {planInfo?.status === 'confirmed' && (
            <>
              <Button type="primary" onClick={() => handleStatusChange('ongoing')}>
                🚀 开始旅行
              </Button>
              <Button onClick={() => handleStatusChange('planning')}>
                ← 返回规划中
              </Button>
              <Button danger onClick={() => handleStatusChange('cancelled')}>
                ✕ 取消行程
              </Button>
            </>
          )}
          {planInfo?.status === 'ongoing' && (
            <>
              <Button type="primary" onClick={() => handleStatusChange('completed')}>
                ✓ 完成旅行
              </Button>
              <Button onClick={() => handleStatusChange('confirmed')}>
                ← 返回已确认
              </Button>
            </>
          )}
          {planInfo?.status === 'completed' && (
            <Button onClick={() => handleStatusChange('ongoing')}>
              ← 返回进行中
            </Button>
          )}
          {planInfo?.status === 'cancelled' && (
            <Button type="primary" onClick={() => handleStatusChange('planning')}>
              � 重新激活
            </Button>
          )}
          <Button onClick={() => navigate('/dashboard')}>
            返回首页
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default PlanDetailPage;


