import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getSiteSettings, formatZaloMessage } from '@/lib/settings'
import { formatCurrency } from '@/lib/utils'

export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const orderId = searchParams.get('id')
    const adminSupabase = await createAdminClient()
    const settings = await getSiteSettings()

    if (orderId) {
      const { data: order, error } = await (adminSupabase.from('orders') as any)
        .select('*, products(id, name, slug, version, download_url, category), plans(id, name, duration_days, max_devices)')
        .eq('id', orderId)
        .eq('user_id', user.id)
        .maybeSingle()

      if (error || !order) {
        return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 })
      }

      const productAndPlan = `${order.products?.name || 'Sản phẩm'}${order.plans?.name ? ` – ${order.plans.name}` : ''}`
      const sampleMessage = formatZaloMessage(settings.message_template, {
        orderCode: order.payment_code,
        productAndPlan,
        priceFormatted: formatCurrency(order.amount),
        email: user.email || '',
      })

      // Chỉ trả về các trường an toàn cho khách (KHÔNG trả về admin_note)
      return NextResponse.json({
        order: {
          id: order.id,
          payment_code: order.payment_code,
          amount: order.amount,
          status: order.status,
          payment_method: order.payment_method,
          delivered_content: order.delivered_content,
          assigned_license_id: order.assigned_license_id,
          delivered_at: order.delivered_at,
          completed_at: order.completed_at,
          cancelled_at: order.cancelled_at,
          created_at: order.created_at,
          products: order.products,
          plans: order.plans,
        },
        zalo: {
          phone: settings.zalo_phone,
          url: settings.zalo_url,
          qr_url: settings.zalo_qr_url,
          sample_message: sampleMessage,
          auto_cancel_hours: settings.auto_cancel_hours,
        },
      })
    }

    const { data: orders, error } = await (adminSupabase.from('orders') as any)
      .select('id, payment_code, amount, status, payment_method, delivered_content, assigned_license_id, delivered_at, completed_at, cancelled_at, created_at, products(id, name, slug, version, download_url, category), plans(id, name, duration_days, max_devices)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Lỗi lấy danh sách đơn của user:', error)
      return NextResponse.json({ orders: [] })
    }

    return NextResponse.json({
      orders: orders || [],
      zalo: {
        phone: settings.zalo_phone,
        url: settings.zalo_url,
        qr_url: settings.zalo_qr_url,
        auto_cancel_hours: settings.auto_cancel_hours,
      },
    })
  } catch (err: any) {
    console.error('Lỗi server đơn hàng khách:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
