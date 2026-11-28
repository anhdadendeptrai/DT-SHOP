// ============================================================
// DT SHOP – Core Type Definitions (Khớp Schema SQL Zalo Sales)
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// ----- User Profile -----
export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  role: 'user' | 'admin'
  created_at: string
  updated_at: string
}

// ----- Product Category -----
export type ProductCategory = 'mmo-tool' | 'source-code' | 'template'

// ----- Product -----
export interface Product {
  id: string
  name: string
  slug: string
  description: string
  short_desc: string
  category: ProductCategory
  images: string[]
  is_active: boolean
  is_free: boolean
  download_url?: string | null
  version: string
  downloads_count: number
  created_at: string
  updated_at: string
  plans?: Plan[]
  features?: string[]
}

// ----- Plan (Gói bản quyền) -----
export interface Plan {
  id: string
  product_id: string
  name: string
  price: number
  duration_days: number // 1, 7, 30, 90, 365, 0 (0 = vĩnh viễn)
  max_devices: number
  is_active: boolean
  sort_order: number
  created_at: string
}

// ----- Order (5 trạng thái luồng bán qua Zalo) -----
export type OrderStatus =
  | 'pending_contact'
  | 'processing'
  | 'delivered'
  | 'completed'
  | 'cancelled'

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_contact: 'Chờ liên hệ',
  processing: 'Đang xử lý',
  delivered: 'Đã giao',
  completed: 'Hoàn tất',
  cancelled: 'Đã hủy',
}

export interface Order {
  id: string
  user_id: string
  plan_id?: string | null
  product_id: string
  amount: number
  status: OrderStatus
  payment_code: string // DT-XXXXX
  payment_method: string // 'zalo'
  admin_note?: string | null
  delivered_content?: string | null
  assigned_license_id?: string | null
  delivered_at?: string | null
  completed_at?: string | null
  cancelled_at?: string | null
  paid_at?: string | null
  created_at: string
  updated_at: string
  product?: Product
  plan?: Plan
  profile?: Profile
}

// ----- License Key -----
export type LicenseStatus = 'active' | 'locked' | 'expired'

export interface License {
  id: string
  key_hash: string
  key_prefix: string // VD: "DTA1-B2C3..."
  key_encrypted?: string | null
  full_key?: string // Chỉ trả về sau khi giải mã cho Admin / Chủ sở hữu
  plan_id?: string | null
  product_id: string
  user_id?: string | null
  order_id?: string | null
  duration_days: number // 0 = vĩnh viễn; tính từ lúc activated_at
  activated_at?: string | null
  expires_at?: string | null
  status: LicenseStatus
  max_devices: number
  notes?: string | null
  created_at: string
  updated_at: string
  product?: Product
  plan?: Plan
  profile?: Profile
  activations?: Activation[]
}

// ----- Activation (Gắn máy / HWID) -----
export interface Activation {
  id: string
  license_id: string
  hwid: string
  device_name: string
  ip_address?: string | null
  last_seen: string
  created_at: string
}

// ----- Product Version -----
export interface ProductVersion {
  id: string
  product_id: string
  version: string
  file_url: string
  file_size?: number | null
  notes?: string | null
  is_required_update: boolean
  created_at: string
}

// ----- Site Settings (Cài đặt Zalo, tin nhắn mẫu, tự hủy đơn, Telegram) -----
export interface SiteSettings {
  id: number
  zalo_phone: string
  zalo_url: string
  zalo_qr_url: string | null
  message_template: string
  auto_cancel_hours: number
  telegram_enabled: boolean
  updated_at: string
}

// ----- Admin 2FA (Bảo mật TOTP) -----
export interface Admin2FA {
  user_id: string
  secret: string
  is_enabled: boolean
  backup_codes: string[]
  created_at: string
  updated_at: string
}

// ----- Quote Request -----
export type QuoteStatus = 'new' | 'contacted' | 'closed'
export type BudgetRange = 'under_1m' | '1m_5m' | '5m_20m' | 'over_20m' | 'negotiable'

export const BUDGET_LABELS: Record<BudgetRange, string> = {
  under_1m: 'Dưới 1 triệu',
  '1m_5m': '1 – 5 triệu',
  '5m_20m': '5 – 20 triệu',
  over_20m: 'Trên 20 triệu',
  negotiable: 'Thỏa thuận linh hoạt',
}

export interface Quote {
  id: string
  service_slug: string
  full_name: string
  contact: string
  description: string
  budget: string
  deadline?: string | null
  status: QuoteStatus
  admin_notes?: string | null
  created_at: string
  updated_at: string
}

// ----- Blog Post -----
export interface Post {
  id: string
  title: string
  slug: string
  content: string
  excerpt: string
  category: string
  tags: string[]
  cover_image?: string | null
  published: boolean
  published_at?: string | null
  author_id?: string | null
  created_at: string
  updated_at: string
}

// ----- Audit Log -----
export interface AuditLog {
  id: string
  user_id?: string | null
  action: string
  entity_type: string
  entity_id?: string | null
  metadata?: Record<string, unknown> | null
  ip_address?: string | null
  created_at: string
  profile?: Profile
}

// ----- CMS: Dịch vụ & Trang Giới thiệu -----
export type ServiceIconKey =
  | 'globe'
  | 'smartphone'
  | 'brain'
  | 'trophy'
  | 'code'
  | 'sparkles'
  | 'shield'
  | 'zap'

export type ServiceColorTheme = 'blue' | 'purple' | 'primary' | 'yellow' | 'green'

export interface ServiceProcessStep {
  step: number
  title: string
  desc: string
}

export interface ServiceItem {
  slug: string
  name: string
  short_description: string
  description: string
  price_from: number | null
  price_label: string | null
  icon: ServiceIconKey
  color_theme: ServiceColorTheme
  is_active: boolean
  features: string[]
  process: ServiceProcessStep[]
}

export interface ServicesContent {
  home_eyebrow: string
  home_title: string
  page_eyebrow: string
  page_title: string
  page_subtitle: string
  items: ServiceItem[]
}

export type AboutIconKey =
  | 'target'
  | 'eye'
  | 'heart'
  | 'award'
  | 'shield'
  | 'sparkles'
  | 'zap'
  | 'code'

export interface AboutValueItem {
  icon: AboutIconKey
  title: string
  desc: string
}

export interface AboutContent {
  badge: string
  hero_title: string
  hero_highlight: string
  hero_subtitle: string
  story_title: string
  story_paragraphs: string[]
  values_title: string
  values: AboutValueItem[]
  cta_title: string
  cta_subtitle: string
  cta_primary_text: string
  cta_secondary_text: string
}
