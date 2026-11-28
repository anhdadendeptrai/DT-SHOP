export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          role: 'user' | 'admin'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          role?: 'user' | 'admin'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          role?: 'user' | 'admin'
          updated_at?: string
        }
      }
      products: {
        Row: {
          id: string
          name: string
          slug: string
          description: string
          short_desc: string
          category: 'mmo-tool' | 'source-code' | 'template'
          images: string[]
          is_active: boolean
          is_free: boolean
          download_url: string | null
          version: string
          downloads_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description: string
          short_desc: string
          category: 'mmo-tool' | 'source-code' | 'template'
          images?: string[]
          is_active?: boolean
          is_free?: boolean
          download_url?: string | null
          version?: string
          downloads_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string
          short_desc?: string
          category?: 'mmo-tool' | 'source-code' | 'template'
          images?: string[]
          is_active?: boolean
          is_free?: boolean
          download_url?: string | null
          version?: string
          downloads_count?: number
          updated_at?: string
        }
      }
      plans: {
        Row: {
          id: string
          product_id: string
          name: string
          price: number
          duration_days: number
          max_devices: number
          is_active: boolean
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          name: string
          price?: number
          duration_days?: number
          max_devices?: number
          is_active?: boolean
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          name?: string
          price?: number
          duration_days?: number
          max_devices?: number
          is_active?: boolean
          sort_order?: number
        }
      }
      orders: {
        Row: {
          id: string
          user_id: string
          plan_id: string | null
          product_id: string
          amount: number
          status: 'pending_contact' | 'processing' | 'delivered' | 'completed' | 'cancelled'
          payment_code: string
          payment_method: string
          admin_note: string | null
          delivered_content: string | null
          assigned_license_id: string | null
          delivered_at: string | null
          completed_at: string | null
          cancelled_at: string | null
          paid_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          plan_id?: string | null
          product_id: string
          amount: number
          status?: 'pending_contact' | 'processing' | 'delivered' | 'completed' | 'cancelled'
          payment_code: string
          payment_method?: string
          admin_note?: string | null
          delivered_content?: string | null
          assigned_license_id?: string | null
          delivered_at?: string | null
          completed_at?: string | null
          cancelled_at?: string | null
          paid_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          plan_id?: string | null
          product_id?: string
          amount?: number
          status?: 'pending_contact' | 'processing' | 'delivered' | 'completed' | 'cancelled'
          payment_code?: string
          payment_method?: string
          admin_note?: string | null
          delivered_content?: string | null
          assigned_license_id?: string | null
          delivered_at?: string | null
          completed_at?: string | null
          cancelled_at?: string | null
          paid_at?: string | null
          updated_at?: string
        }
      }
      licenses: {
        Row: {
          id: string
          key_hash: string
          key_prefix: string
          key_encrypted: string | null
          plan_id: string | null
          product_id: string
          user_id: string | null
          order_id: string | null
          duration_days: number
          activated_at: string | null
          expires_at: string | null
          status: 'active' | 'locked' | 'expired'
          max_devices: number
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          key_hash: string
          key_prefix: string
          key_encrypted?: string | null
          plan_id?: string | null
          product_id: string
          user_id?: string | null
          order_id?: string | null
          duration_days?: number
          activated_at?: string | null
          expires_at?: string | null
          status?: 'active' | 'locked' | 'expired'
          max_devices?: number
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          key_hash?: string
          key_prefix?: string
          key_encrypted?: string | null
          plan_id?: string | null
          product_id?: string
          user_id?: string | null
          order_id?: string | null
          duration_days?: number
          activated_at?: string | null
          expires_at?: string | null
          status?: 'active' | 'locked' | 'expired'
          max_devices?: number
          notes?: string | null
          updated_at?: string
        }
      }
      activations: {
        Row: {
          id: string
          license_id: string
          hwid: string
          device_name: string
          ip_address: string | null
          last_seen: string
          created_at: string
        }
        Insert: {
          id?: string
          license_id: string
          hwid: string
          device_name?: string
          ip_address?: string | null
          last_seen?: string
          created_at?: string
        }
        Update: {
          id?: string
          license_id?: string
          hwid?: string
          device_name?: string
          ip_address?: string | null
          last_seen?: string
        }
      }
      site_settings: {
        Row: {
          id: number
          zalo_phone: string
          zalo_url: string
          zalo_qr_url: string | null
          message_template: string
          auto_cancel_hours: number
          telegram_enabled: boolean
          updated_at: string
        }
        Insert: {
          id?: number
          zalo_phone?: string
          zalo_url?: string
          zalo_qr_url?: string | null
          message_template?: string
          auto_cancel_hours?: number
          telegram_enabled?: boolean
          updated_at?: string
        }
        Update: {
          id?: number
          zalo_phone?: string
          zalo_url?: string
          zalo_qr_url?: string | null
          message_template?: string
          auto_cancel_hours?: number
          telegram_enabled?: boolean
          updated_at?: string
        }
      }
      site_content: {
        Row: {
          key: string
          data: Json
          updated_at: string
        }
        Insert: {
          key: string
          data?: Json
          updated_at?: string
        }
        Update: {
          key?: string
          data?: Json
          updated_at?: string
        }
      }
      admin_2fa: {
        Row: {
          user_id: string
          secret: string
          is_enabled: boolean
          backup_codes: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          secret: string
          is_enabled?: boolean
          backup_codes?: string[]
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          secret?: string
          is_enabled?: boolean
          backup_codes?: string[]
          updated_at?: string
        }
      }
      product_versions: {
        Row: {
          id: string
          product_id: string
          version: string
          file_url: string
          file_size: number | null
          notes: string | null
          is_required_update: boolean
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          version: string
          file_url: string
          file_size?: number | null
          notes?: string | null
          is_required_update?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          version?: string
          file_url?: string
          file_size?: number | null
          notes?: string | null
          is_required_update?: boolean
        }
      }
      quotes: {
        Row: {
          id: string
          service_slug: string
          full_name: string
          contact: string
          description: string
          budget: string
          deadline: string | null
          status: 'new' | 'contacted' | 'closed'
          admin_notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          service_slug: string
          full_name: string
          contact: string
          description: string
          budget?: string
          deadline?: string | null
          status?: 'new' | 'contacted' | 'closed'
          admin_notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          service_slug?: string
          full_name?: string
          contact?: string
          description?: string
          budget?: string
          deadline?: string | null
          status?: 'new' | 'contacted' | 'closed'
          admin_notes?: string | null
          updated_at?: string
        }
      }
      posts: {
        Row: {
          id: string
          title: string
          slug: string
          content: string
          excerpt: string
          category: string
          tags: string[]
          cover_image: string | null
          published: boolean
          published_at: string | null
          author_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          slug: string
          content: string
          excerpt: string
          category?: string
          tags?: string[]
          cover_image?: string | null
          published?: boolean
          published_at?: string | null
          author_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          slug?: string
          content?: string
          excerpt?: string
          category?: string
          tags?: string[]
          cover_image?: string | null
          published?: boolean
          published_at?: string | null
          author_id?: string | null
          updated_at?: string
        }
      }
      audit_logs: {
        Row: {
          id: string
          user_id: string | null
          action: string
          entity_type: string
          entity_id: string | null
          metadata: Json | null
          ip_address: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          action: string
          entity_type: string
          entity_id?: string | null
          metadata?: Json | null
          ip_address?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          action?: string
          entity_type?: string
          entity_id?: string | null
          metadata?: Json | null
          ip_address?: string | null
        }
      }
    }
  }
}
