import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized cron request' }, { status: 401 })
  }

  const supabase = await createAdminClient()

  try {
    const { data: result, error } = await (supabase.rpc as any)('cron_auto_cancel_stale_orders')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      result,
    })
  } catch (err: any) {
    console.error('Lỗi khi chạy Cron Job tự hủy đơn quá hạn:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
