// 轻量占位，后续可用 Supabase 类型生成器替换
export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      travel_plans: {
        Row: { id: string; title: string; destination: string; start_date: string; end_date: string; user_id: string; plan_data: Json; created_at: string };
        Insert: Partial<Database['public']['Tables']['travel_plans']['Row']>;
        Update: Partial<Database['public']['Tables']['travel_plans']['Row']>;
      };
      profiles: {
        Row: { id: string; username: string | null; api_keys_encrypted: string | null };
        Insert: Partial<Database['public']['Tables']['profiles']['Row']>;
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
      };
      expenses: {
        Row: { id: string; plan_id: string; user_id: string; amount: number; category: string; description: string | null; created_at: string };
        Insert: Partial<Database['public']['Tables']['expenses']['Row']>;
        Update: Partial<Database['public']['Tables']['expenses']['Row']>;
      };
    };
    Views: never;
    Functions: never;
    Enums: never;
  }
}


