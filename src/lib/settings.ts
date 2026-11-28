import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import type { SiteSettings } from '@/types'

export const DEFAULT_MESSAGE_TEMPLATE =
  'Chào shop, mình vừa đặt đơn [MÃ ĐƠN] mua [Tên sản phẩm - gói] giá [giá]. Email web của mình: [email].'

export function getEnvFallbackSettings(): SiteSettings {
  const zaloPhone = process.env.NEXT_PUBLIC_ZALO_PHONE || process.env.ZALO_PHONE || '0981375108'
  const cleanPhone = zaloPhone.replace(/\D/g, '')
  const zaloUrl =
    process.env.NEXT_PUBLIC_ZALO_URL ||
    process.env.ZALO_URL ||
    `https://zalo.me/${cleanPhone || '0981375108'}`

  return {
    id: 1,
    zalo_phone: zaloPhone,
    zalo_url: zaloUrl,
    zalo_qr_url: process.env.NEXT_PUBLIC_ZALO_QR_URL || process.env.ZALO_QR_URL || null,
    message_template: DEFAULT_MESSAGE_TEMPLATE,
    auto_cancel_hours: Number(process.env.ORDER_AUTO_CANCEL_HOURS || 24),
    telegram_enabled: true,
    updated_at: new Date().toISOString(),
  }
}

export async function getSiteSettingsFresh(): Promise<SiteSettings> {
  const fallback = getEnvFallbackSettings()
  try {
    const supabase = await createAdminClient()
    const { data, error } = await (supabase.from('site_settings') as any)
      .select('*')
      .eq('id', 1)
      .maybeSingle()

    if (error || !data) {
      return fallback
    }

    return {
      id: 1,
      zalo_phone: data.zalo_phone || fallback.zalo_phone,
      zalo_url: data.zalo_url || fallback.zalo_url,
      zalo_qr_url: data.zalo_qr_url || fallback.zalo_qr_url,
      message_template: data.message_template || fallback.message_template,
      auto_cancel_hours: Number(data.auto_cancel_hours || fallback.auto_cancel_hours || 24),
      telegram_enabled: data.telegram_enabled !== false,
      updated_at: data.updated_at || fallback.updated_at,
    }
  } catch {
    return fallback
  }
}

const getCachedSiteSettings = unstable_cache(
  async () => getSiteSettingsFresh(),
  ['site-settings'],
  { tags: ['site-settings'], revalidate: 300 }
)

/**
 * Đọc cấu hình cửa hàng từ cache/DB (tự động revalidate khi Admin lưu cài đặt)
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  return getCachedSiteSettings()
})

/**
 * Điền các biến mẫu tin nhắn gửi Zalo cho khách hàng
 */
export function formatZaloMessage(
  template: string,
  vars: {
    orderCode: string
    productAndPlan: string
    priceFormatted: string
    email: string
  }
): string {
  return (template || DEFAULT_MESSAGE_TEMPLATE)
    .replaceAll('[MÃ ĐƠN]', vars.orderCode)
    .replaceAll('[Tên sản phẩm - gói]', vars.productAndPlan)
    .replaceAll('[giá]', vars.priceFormatted)
    .replaceAll('[email]', vars.email)
}
