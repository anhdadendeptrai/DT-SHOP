import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { getAllProducts } from '@/lib/products-data'

function revalidateProductsCache(slug?: string) {
  revalidateTag('products', 'max')
  revalidatePath('/')
  revalidatePath('/store')
  revalidatePath('/sitemap.xml')
  if (slug) revalidatePath(`/store/${slug}`)
}

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  return Boolean(url && !url.includes('placeholder'))
}

export async function GET() {
  try {
    await requireAdmin()

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ products: getAllProducts() })
    }

    const supabase = await createAdminClient()
    const { data: products, error } = await (supabase.from('products') as any)
      .select('*, plans(*)')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json(
        { error: `Không thể tải sản phẩm: ${error.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({ products: products || [] })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}

function sanitizeSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// POST: Tạo hoặc cập nhật sản phẩm
const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, 'Tên sản phẩm phải có ít nhất 2 ký tự'),
  slug: z.string().trim().min(2, 'Slug đường dẫn phải có ít nhất 2 ký tự'),
  short_desc: z.string().trim().min(1, 'Vui lòng nhập mô tả ngắn'),
  description: z.string().trim().min(1, 'Vui lòng nhập mô tả chi tiết'),
  category: z.enum(['mmo-tool', 'source-code', 'template']),
  version: z.string().trim().default('1.0.0'),
  download_url: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
  is_free: z.boolean().default(false),
  plans: z.array(
    z.object({
      name: z.string().trim().min(1, 'Tên gói không được để trống'),
      price: z.number().min(0, 'Giá không được âm'),
      duration_days: z.number().min(0, 'Số ngày không hợp lệ'),
      max_devices: z.number().min(1, 'Số máy tối thiểu là 1'),
    })
  ).optional(),
})

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()
    const validation = productSchema.safeParse(body)

    if (!validation.success) {
      const firstIssue = validation.error.issues[0]
      return NextResponse.json(
        {
          error: firstIssue?.message || 'Dữ liệu không hợp lệ',
          details: validation.error.flatten(),
        },
        { status: 400 }
      )
    }

    const { id, name, slug: rawSlug, short_desc, description, category, version, download_url, is_active, is_free, plans } = validation.data
    const slug = sanitizeSlug(rawSlug)
    if (slug.length < 2) {
      return NextResponse.json(
        { error: 'Slug đường dẫn chỉ được chứa chữ thường, số và dấu gạch ngang (-)' },
        { status: 400 }
      )
    }
    const supabase = await createAdminClient()

    let productId = id

    if (id) {
      // Cập nhật sản phẩm hiện có
      const { error: updateError } = await (supabase.from('products') as any)
        .update({
          name,
          slug,
          short_desc,
          description,
          category,
          version,
          download_url: download_url || null,
          is_active,
          is_free,
        })
        .eq('id', id)

      if (updateError) {
        return NextResponse.json(
          { error: `Không thể cập nhật sản phẩm: ${updateError.message}` },
          { status: 400 }
        )
      }
    } else {
      // Thêm sản phẩm mới
      const { data: newProd, error: insertError } = await (supabase.from('products') as any)
        .insert({
          name,
          slug,
          short_desc,
          description,
          category,
          version,
          download_url: download_url || null,
          is_active,
          is_free,
        })
        .select()
        .single()

      if (insertError) {
        return NextResponse.json({ error: 'Không thể tạo sản phẩm (Slug có thể đã tồn tại)' }, { status: 400 })
      }
      productId = newProd.id
    }

    // Cập nhật hoặc thêm plans nếu có
    if (plans && plans.length > 0 && productId) {
      // Xóa plans cũ nếu update
      if (id) {
        const { error: deletePlansError } = await (supabase.from('plans') as any)
          .delete()
          .eq('product_id', productId)
        if (deletePlansError) {
          return NextResponse.json(
            { error: `Không thể cập nhật gói cũ: ${deletePlansError.message}` },
            { status: 400 }
          )
        }
      }

      const planInserts = plans.map((p, idx) => ({
        product_id: productId,
        name: p.name,
        price: p.price,
        duration_days: p.duration_days,
        max_devices: p.max_devices,
        sort_order: idx + 1,
      }))

      const { error: plansError } = await (supabase.from('plans') as any).insert(planInserts)
      if (plansError) {
        return NextResponse.json(
          { error: `Không thể lưu gói bán: ${plansError.message}` },
          { status: 400 }
        )
      }
    }

    // Ghi audit log
    try {
      await (supabase.from('audit_logs') as any).insert({
        user_id: admin.user.id,
        action: id ? 'admin_update_product' : 'admin_create_product',
        entity_type: 'product',
        entity_id: productId,
        metadata: { name, slug },
      })
    } catch {}

    revalidateProductsCache(slug)
    return NextResponse.json({ success: true, message: 'Đã lưu thông tin sản phẩm thành công!' })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}

// DELETE: Xóa 1 sản phẩm hoặc dọn sạch sản phẩm mẫu
export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const mode = searchParams.get('mode')

    if (!id && mode !== 'clear_seed' && mode !== 'clear_all') {
      return NextResponse.json({ error: 'Thiếu id sản phẩm' }, { status: 400 })
    }

    const supabase = await createAdminClient()

    if (mode === 'clear_seed') {
      const seedIds = [
        '00000000-0000-0000-0000-000000000001',
        '00000000-0000-0000-0000-000000000002',
        '00000000-0000-0000-0000-000000000003',
        '00000000-0000-0000-0000-000000000004',
        '00000000-0000-0000-0000-000000000005',
        '00000000-0000-0000-0000-000000000006',
      ]
      const { error } = await (supabase.from('products') as any).delete().in('id', seedIds)
      if (error) {
        return NextResponse.json(
          { error: `Không thể xóa sản phẩm mẫu: ${error.message}` },
          { status: 400 }
        )
      }

      try {
        await (supabase.from('audit_logs') as any).insert({
          user_id: admin.user.id,
          action: 'admin_clear_seed_products',
          entity_type: 'product',
          metadata: { seedIds },
        })
      } catch {}

      revalidateProductsCache()
      return NextResponse.json({ success: true, message: 'Đã xóa toàn bộ sản phẩm mẫu!' })
    }

    const { error } = await (supabase.from('products') as any).delete().eq('id', id)
    if (error) {
      return NextResponse.json(
        { error: `Không thể xóa sản phẩm: ${error.message}` },
        { status: 400 }
      )
    }

    try {
      await (supabase.from('audit_logs') as any).insert({
        user_id: admin.user.id,
        action: 'admin_delete_product',
        entity_type: 'product',
        entity_id: id,
      })
    } catch {}

    revalidateProductsCache()
    return NextResponse.json({ success: true, message: 'Đã xóa sản phẩm' })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}
