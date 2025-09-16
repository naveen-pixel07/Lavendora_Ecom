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
      users: {
        Row: {
          id: string
          email: string
          first_name: string
          last_name: string
          created_at: string
          last_login: string | null
          role: 'customer' | 'admin'
          status: 'active' | 'inactive' | 'banned'
        }
        Insert: {
          id?: string
          email: string
          first_name: string
          last_name: string
          created_at?: string
          last_login?: string | null
          role?: 'customer' | 'admin'
          status?: 'active' | 'inactive' | 'banned'
        }
        Update: {
          id?: string
          email?: string
          first_name?: string
          last_name?: string
          created_at?: string
          last_login?: string | null
          role?: 'customer' | 'admin'
          status?: 'active' | 'inactive' | 'banned'
        }
      }
      products: {
        Row: {
          id: string
          name: string
          description: string | null
          base_price: number
          current_price: number
          category: string
          demand_level: 'low' | 'normal' | 'high'
          stock_quantity: number
          image_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          base_price: number
          current_price: number
          category: string
          demand_level?: 'low' | 'normal' | 'high'
          stock_quantity: number
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          base_price?: number
          current_price?: number
          category?: string
          demand_level?: 'low' | 'normal' | 'high'
          stock_quantity?: number
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      orders: {
        Row: {
          id: string
          user_id: string
          total_amount: number
          status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          total_amount: number
          status?: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          total_amount?: number
          status?: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string
          quantity: number
          price_at_time: number
        }
        Insert: {
          id?: string
          order_id: string
          product_id: string
          quantity: number
          price_at_time: number
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          price_at_time?: number
        }
      }
      reviews: {
        Row: {
          id: string
          product_id: string
          user_id: string
          rating: number
          comment: string | null
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          user_id: string
          rating: number
          comment?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          user_id?: string
          rating?: number
          comment?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      product_analytics: {
        Row: {
          id: string
          name: string
          category: string
          total_orders: number
          total_units_sold: number
          avg_rating: number
          review_count: number
          highest_sold_price: number
          lowest_sold_price: number
        }
      }
      user_order_summary: {
        Row: {
          user_id: string
          email: string
          total_orders: number
          total_spent: number
          last_order_date: string
          total_reviews: number
        }
      }
    }
  }
}