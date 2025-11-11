// 轻量占位，后续可用 Supabase 类型生成器替换
export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      travel_plans: {
        Row: {
          id: string;
          title: string;
          destination: string;
          start_date: string;
          end_date: string;
          user_id: string;
          total_budget: number | null;
          travelers_count: number | null;
          plan_data: Json | null;
          status: string | null;
          is_public: boolean | null;
          created_at: string;
          updated_at: string
        };
        Insert: {
          id?: string;
          title: string;
          destination: string;
          start_date: string;
          end_date: string;
          user_id: string;
          total_budget?: number | null;
          travelers_count?: number | null;
          plan_data?: Json | null;
          status?: string | null;
          is_public?: boolean | null;
          created_at?: string;
          updated_at?: string
        };
        Update: {
          id?: string;
          title?: string;
          destination?: string;
          start_date?: string;
          end_date?: string;
          user_id?: string;
          total_budget?: number | null;
          travelers_count?: number | null;
          plan_data?: Json | null;
          status?: string | null;
          is_public?: boolean | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          username: string | null;
          phone: string | null;
          travel_themes: string[] | null;
          travel_pace: string | null;
          api_keys_encrypted: string | null;
          alibaba_bailian_api_key: string | null;
          xunfei_api_key: string | null;
          amap_api_key: string | null
        };
        Insert: {
          id: string;
          username?: string | null;
          phone?: string | null;
          travel_themes?: string[] | null;
          travel_pace?: string | null;
          api_keys_encrypted?: string | null;
          alibaba_bailian_api_key?: string | null;
          xunfei_api_key?: string | null;
          amap_api_key?: string | null
        };
        Update: {
          id?: string;
          username?: string | null;
          phone?: string | null;
          travel_themes?: string[] | null;
          travel_pace?: string | null;
          api_keys_encrypted?: string | null;
          alibaba_bailian_api_key?: string | null;
          xunfei_api_key?: string | null;
          amap_api_key?: string | null
        };
      };
      expenses: {
        Row: {
          id: string;
          plan_id: string;
          user_id: string;
          amount: number;
          category: string;
          description: string | null;
          expense_date: string | null;
          location: string | null;
          receipt_url: string | null;
          created_at: string;
          updated_at: string
        };
        Insert: {
          id?: string;
          plan_id: string;
          user_id: string;
          amount: number;
          category: string;
          description?: string | null;
          expense_date?: string | null;
          location?: string | null;
          receipt_url?: string | null;
          created_at?: string;
          updated_at?: string
        };
        Update: {
          id?: string;
          plan_id?: string;
          user_id?: string;
          amount?: number;
          category?: string;
          description?: string | null;
          expense_date?: string | null;
          location?: string | null;
          receipt_url?: string | null;
          created_at?: string;
          updated_at?: string
        };
      };
    };
    Views: never;
    Functions: never;
    Enums: never;
  }
}


