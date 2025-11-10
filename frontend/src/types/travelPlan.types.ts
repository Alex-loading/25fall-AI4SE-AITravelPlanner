/**
 * 旅行计划数据类型定义
 * 基于输出示例.json的结构
 */

// 坐标信息
export interface Coordinates {
  longitude: number;
  latitude: number;
}

// 预算分配
export interface BudgetBreakdown {
  accommodation: number;
  transportation: number;
  food: number;
  attractions: number;
  shopping: number;
}

// 预算信息
export interface Budget {
  total: number;
  currency: string;
  breakdown: BudgetBreakdown;
}

// 旅行者信息
export interface Travelers {
  count: number;
  preferences: string[];
}

// 元信息
export interface MetaInfo {
  destination: string;
  total_days: number;
  departure_date: string;
  budget: Budget;
  travelers: Travelers;
}

// 交通详情
export interface TransportationDetail {
  mode: string;
  departure: {
    location: string;
    time: string;
    coordinates: Coordinates;
  };
  arrival: {
    location: string;
    time: string;
    coordinates: Coordinates;
  };
  description: string;
  estimated_cost: number;
  amap_link: string;
}

// 美食详情
export interface FoodDetail {
  restaurant_name: string;
  cuisine_type: string;
  coordinates: Coordinates;
  address: string;
  recommended_dishes: string[];
  price_range: string;
  estimated_cost: number;
  rating: number;
  opening_hours: string;
  booking_required: boolean;
  amap_link: string;
  notes?: string;
}

// 住宿详情
export interface AccommodationDetail {
  hotel_name: string;
  type: string;
  coordinates: Coordinates;
  address: string;
  check_in_date: string;
  check_out_date: string;
  nights: number;
  room_type: string;
  price_per_night: number;
  total_cost: number;
  rating: number;
  amenities: string[];
  amap_link: string;
  notes?: string;
}

// 景点详情
export interface AttractionDetail {
  name: string;
  coordinates: Coordinates;
  address: string;
  category: string;
  ticket_price: number;
  opening_hours: string;
  recommended_duration: number;
  highlights: string[];
  rating: number;
  amap_link: string;
  tips?: string[];
  estimated_cost: number;
  activity_type: string;
}

// 节点类型
export type NodeType = 'transportation' | 'food' | 'accommodation' | 'attraction';

// 行程节点
export interface ItineraryNode {
  node_id: string;
  type: NodeType;
  time: string;
  title: string;
  transportation_detail?: TransportationDetail;
  food_detail?: FoodDetail;
  accommodation_detail?: AccommodationDetail;
  attraction_detail?: AttractionDetail;
}

// 每日总结
export interface DailySummary {
  total_cost: number;
  accommodation_cost: number;
  food_cost: number;
  transportation_cost: number;
  attraction_cost: number;
  walking_distance: number;
  notes?: string;
}

// 每日行程
export interface DailyItinerary {
  day: number;
  date: string;
  theme: string;
  nodes: ItineraryNode[];
  daily_summary: DailySummary;
}

// 行程总结
export interface TripSummary {
  total_cost_actual: number;
  budget_remaining: number;
  total_attractions: number;
  total_distance_km: number;
  accommodation_nights: number;
  special_notes: string[];
}

// 完整旅行计划
export interface TripPlan {
  meta_info: MetaInfo;
  daily_itinerary: DailyItinerary[];
  summary: TripSummary;
}

// API响应结构
export interface TripPlanResponse {
  trip_plan: TripPlan;
}

// 创建计划的表单数据
export interface CreatePlanFormData {
  origin: string;
  destination: string;
  departure_date: string;
  total_days: number;
  budget: number;
  travelers_count: number;
  preferences?: string;
}
