export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      receipts: {
        Row: {
          id: string
          created_at: string
          user_id: string
          image_url: string
          merchant_name: string | null
          purchase_date: string | null
          total_amount: number | null
          currency: string | null
          return_deadline: string | null
          warranty_expiry: string | null
          return_window_days: number | null
          suggested_return_url: string | null
          status: string | null
          lifecycle_status: string | null
          ai_analysis_raw: Json | null
        }
        Insert: {
          id?: string
          created_at?: string
          user_id: string
          image_url: string
          merchant_name?: string | null
          purchase_date?: string | null
          total_amount?: number | null
          currency?: string | null
          return_deadline?: string | null
          warranty_expiry?: string | null
          return_window_days?: number | null
          suggested_return_url?: string | null
          status?: string | null
          lifecycle_status?: string | null
          ai_analysis_raw?: Json | null
        }
        Update: {
          id?: string
          created_at?: string
          user_id?: string
          image_url?: string
          merchant_name?: string | null
          purchase_date?: string | null
          total_amount?: number | null
          currency?: string | null
          return_deadline?: string | null
          warranty_expiry?: string | null
          return_window_days?: number | null
          suggested_return_url?: string | null
          status?: string | null
          lifecycle_status?: string | null
          ai_analysis_raw?: Json | null
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
