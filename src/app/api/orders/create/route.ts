import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { generateZaloOrderCode } from '@/lib/license'
import { SEED_PRODUCTS } from '@/lib/products-data'
import { checkRateLimit } from '@/lib/rate-limit'
import { getSiteSettings, formatZaloMessage } from '@/lib/settings'
import { getAdminBasePath } from '@/lib/admin-config'
import { getAdminEmails } from '@/lib/auth'
import { notifyNewZaloOrder } from '@/lib/telegram'
import { sendNewOrderAdminEmail } from '@/lib/email'
import { formatCurrency } from '@/lib/utils'

const createOrderSchema = z.object({
  product_id: z.string().min(1),
  plan_id: z.string().min(1).optional().nullable(),
})

const MAX_PENDING_ORDERS_PER_USER = 5
const DOUBLE_CLICK_WINDOW_MS = 10_000

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Vui lòng đăng nhập Google trước khi đặt đơn hàng', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }

    // 1. Rate limit tạo đơn: tối đa 5 đơn / 10 phút mỗi tài khoản
    const rl = checkRateLimit(`order_create:${user.id}`, 5, 10 * 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Bạn đặt đơn quá nhanh. Vui lòng đợi ${rl.retryAfterSeconds} giây trước khi tạo đơn mới.`,
        },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      )
    }

    const body = await request.json().catch(() => ({}))
    const validation = createOrderSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Thông tin sản phẩm hoặc gói không hợp lệ', details: validation.error.flatten() },
        { status: 400 }
      )
    }

    const { product_id, plan_id } = validation.data
    const adminSupabase = await createAdminClient()

    // 2. Lấy sản phẩm & gói từ Database (KHÔNG bao giờ tin giá từ client)
    let productData: { id: string; name: string; slug: string; category: string; is_free: boolean } | null = null
    let planData: { id: string; name: string; price: number; duration_days: number; max_devices: number } | null = null

    if (plan_id) {
      const { data: dbPlan } = await (adminSupabase.from('plans') as any)
        .select('*, products(*)')
        .eq('id', plan_id)
        .eq('product_id', product_id)
        .maybeSingle()

      if (dbPlan && dbPlan.products) {
        planData = {
          id: dbPlan.id,
          name: dbPlan.name,
          price: Number(dbPlan.price),
          duration_days: dbPlan.duration_days,
          max_devices: dbPlan.max_devices,
        }
        productData = {
          id: dbPlan.products.id,
          name: dbPlan.products.name,
          slug: dbPlan.products.slug,
          category: dbPlan.products.category,
          is_free: dbPlan.products.is_free,
        }
      }
    } else {
      const { data: dbProd } = await (adminSupabase.from('products') as any)
        .select('*, plans(*)')
        .eq('id', product_id)
        .maybeSingle()

      if (dbProd) {
        productData = {
          id: dbProd.id,
          name: dbProd.name,
          slug: dbProd.slug,
          category: dbProd.category,
          is_free: dbProd.is_free,
        }
        const firstPlan = dbProd.plans?.[0]
        if (firstPlan) {
          planData = {
            id: firstPlan.id,
            name: firstPlan.name,
            price: Number(firstPlan.price),
            duration_days: firstPlan.duration_days,
            max_devices: firstPlan.max_devices,
          }
        }
      }
    }

    // Fallback SEED_PRODUCTS chỉ dùng khi chưa cấu hình Supabase (môi trường test offline)
    const isPlaceholderDb =
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder')

    if (!productData && isPlaceholderDb) {
      const seedProd = SEED_PRODUCTS.find((p) => p.id === product_id)
      if (seedProd) {
        productData = {
          id: seedProd.id,
          name: seedProd.name,
          slug: seedProd.slug,
          category: seedProd.category,
          is_free: seedProd.is_free,
        }
        if (plan_id) {
          const foundPlan = seedProd.plans.find((pl) => pl.id === plan_id)
          if (foundPlan) {
            planData = {
              id: foundPlan.id,
              name: foundPlan.name,
              price: Number(foundPlan.price),
              duration_days: foundPlan.duration_days,
              max_devices: foundPlan.max_devices,
            }
          }
        } else if (seedProd.plans.length > 0) {
          const first = seedProd.plans[0]
          planData = {
            id: first.id,
            name: first.name,
            price: Number(first.price),
            duration_days: first.duration_days,
            max_devices: first.max_devices,
          }
        }
      }
    }

    if (!productData || !planData || planData.price <= 0) {
      return NextResponse.json(
        { error: 'Không tìm thấy sản phẩm hoặc gói bán hợp lệ' },
        { status: 404 }
      )
    }

    // 3. Chống bấm đúp: Nếu vừa tạo đơn cùng product_id + plan_id ở trạng thái pending_contact trong 10 giây gần nhất -> trả về đơn đó
    const dedupSince = new Date(Date.now() - DOUBLE_CLICK_WINDOW_MS).toISOString()
    let dedupQuery = (adminSupabase.from('orders') as any)
      .select('*')
      .eq('user_id', user.id)
      .eq('product_id', productData.id)
      .eq('status', 'pending_contact')
      .gte('created_at', dedupSince)
      .order('created_at', { ascending: false })
      .limit(1)

    if (planData.id) {
      dedupQuery = dedupQuery.eq('plan_id', planData.id)
    }

    const { data: recentDuplicate } = await dedupQuery.maybeSingle()
    const settings = await getSiteSettings()

    if (recentDuplicate) {
      const productAndPlan = `${productData.name} – ${planData.name}`
      const sampleMessage = formatZaloMessage(settings.message_template, {
        orderCode: recentDuplicate.payment_code,
        productAndPlan,
        priceFormatted: formatCurrency(recentDuplicate.amount),
        email: user.email || '',
      })

      return NextResponse.json({
        success: true,
        deduplicated: true,
        order: {
          ...recentDuplicate,
          product_name: productData.name,
          plan_name: planData.name,
        },
        zalo: {
          phone: settings.zalo_phone,
          url: settings.zalo_url,
          qr_url: settings.zalo_qr_url,
          sample_message: sampleMessage,
        },
      })
    }

    // 4. Giới hạn tối đa 5 đơn "Chờ liên hệ" cùng lúc mỗi khách hàng
    const { count: pendingCount } = await (adminSupabase.from('orders') as any)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'pending_contact')

    if ((pendingCount || 0) >= MAX_PENDING_ORDERS_PER_USER) {
      return NextResponse.json(
        {
          error: `Bạn đang có ${pendingCount} đơn "Chờ liên hệ" chưa hoàn tất. Vui lòng liên hệ Zalo shop để xử lý đơn cũ hoặc đợi hủy tự động trước khi đặt thêm.`,
        },
        { status: 400 }
      )
    }

    // 5. Sinh mã đơn duy nhất dạng DT-XXXXX và lưu đơn
    let insertedOrder: any = null
    for (let attempt = 0; attempt < 5; attempt++) {
      const orderCode = generateZaloOrderCode()
      const { data: row, error: insertError } = await (adminSupabase.from('orders') as any)
        .insert({
          user_id: user.id,
          plan_id: planData.id,
          product_id: productData.id,
          amount: planData.price,
          status: 'pending_contact',
          payment_code: orderCode,
          payment_method: 'zalo',
        })
        .select()
        .single()

      if (!insertError && row) {
        insertedOrder = row
        break
      }
      // Nếu lỗi không phải trùng mã payment_code -> dừng
      if (insertError && !String(insertError.message || '').includes('duplicate')) {
        console.error('Lỗi tạo đơn hàng:', insertError)
        break
      }
    }

    if (!insertedOrder) {
      return NextResponse.json(
        { error: 'Không thể tạo đơn hàng lúc này. Vui lòng thử lại sau.' },
        { status: 500 }
      )
    }

    // Lấy tên khách hàng từ profile
    const { data: profile } = await (adminSupabase.from('profiles') as any)
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle()

    const customerName =
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.email?.split('@')[0] ||
      'Khách hàng'

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '')
    const adminPath = getAdminBasePath()
    const adminDetailUrl = `${appUrl}${adminPath}/orders/${insertedOrder.id}`

    // 6. Thông báo ngay cho Admin qua Telegram & Email
    if (settings.telegram_enabled) {
      notifyNewZaloOrder({
        orderId: insertedOrder.id,
        orderCode: insertedOrder.payment_code,
        customerName,
        customerEmail: user.email || '',
        productName: productData.name,
        planName: planData.name,
        amount: planData.price,
        createdAt: insertedOrder.created_at,
        adminDetailUrl,
      }).catch(() => {})
    }

    const adminEmails = getAdminEmails()
    if (adminEmails.length > 0) {
      sendNewOrderAdminEmail({
        to: adminEmails[0],
        orderCode: insertedOrder.payment_code,
        customerName,
        customerEmail: user.email || '',
        productName: productData.name,
        planName: planData.name,
        amount: planData.price,
        createdAt: insertedOrder.created_at,
        adminDetailUrl,
      }).catch(() => {})
    }

    const productAndPlan = `${productData.name} – ${planData.name}`
    const sampleMessage = formatZaloMessage(settings.message_template, {
      orderCode: insertedOrder.payment_code,
      productAndPlan,
      priceFormatted: formatCurrency(insertedOrder.amount),
      email: user.email || '',
    })

    return NextResponse.json({
      success: true,
      order: {
        ...insertedOrder,
        product_name: productData.name,
        plan_name: planData.name,
      },
      zalo: {
        phone: settings.zalo_phone,
        url: settings.zalo_url,
        qr_url: settings.zalo_qr_url,
        sample_message: sampleMessage,
      },
    })
  } catch (err) {
    console.error('Lỗi khi tạo đơn hàng Zalo:', err)
    return NextResponse.json(
      { error: 'Không thể tạo đơn hàng. Vui lòng thử lại sau.' },
      { status: 500 }
    )
  }
}
