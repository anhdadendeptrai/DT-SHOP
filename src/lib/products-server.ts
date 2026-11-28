import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { getAllProducts, getProductBySlug, type ProductWithPlans } from '@/lib/products-data'

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  return Boolean(url && !url.includes('placeholder'))
}

function normalizeProduct(row: any): ProductWithPlans {
  const activePlans = Array.isArray(row.plans)
    ? row.plans
        .filter((pl: any) => pl && pl.is_active !== false)
        .sort((a: any, b: any) => {
          const orderDiff = Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
          if (orderDiff !== 0) return orderDiff
          return Number(a.price ?? 0) - Number(b.price ?? 0)
        })
    : []

  return {
    ...row,
    plans: activePlans,
  }
}

async function queryProductsFromDb(includeInactive: boolean): Promise<ProductWithPlans[]> {
  if (!isSupabaseConfigured()) {
    return getAllProducts()
  }

  try {
    const supabase = await createAdminClient()
    let query = (supabase.from('products') as any)
      .select('*, plans(*)')
      .order('created_at', { ascending: false })

    if (!includeInactive) {
      query = query.eq('is_active', true)
    }

    const { data, error } = await query
    if (error) {
      console.error('Lỗi tải danh sách sản phẩm từ DB:', error)
      return []
    }

    return (data || []).map(normalizeProduct)
  } catch (err) {
    console.error('Lỗi kết nối Supabase khi tải sản phẩm:', err)
    return []
  }
}

const getCachedActiveProducts = unstable_cache(
  async () => queryProductsFromDb(false),
  ['products-active'],
  { tags: ['products'], revalidate: 300 }
)

/**
 * Lấy danh sách sản phẩm đang bán từ Supabase (có cache 5 phút, tự xóa cache khi Admin chỉnh sửa).
 */
export const fetchProductsFromDb = cache(
  async (options?: { includeInactive?: boolean }): Promise<ProductWithPlans[]> => {
    if (options?.includeInactive) {
      return queryProductsFromDb(true)
    }
    return getCachedActiveProducts()
  }
)

/**
 * Lấy chi tiết một sản phẩm theo slug từ Supabase (tận dụng danh sách sản phẩm đã cache).
 */
export const fetchProductBySlugFromDb = cache(
  async (slug: string): Promise<ProductWithPlans | null> => {
    if (!isSupabaseConfigured()) {
      return getProductBySlug(slug) ?? null
    }

    const activeProducts = await getCachedActiveProducts()
    return activeProducts.find((p) => p.slug === slug) ?? null
  }
)
