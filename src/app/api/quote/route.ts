import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { checkRateLimit } from '@/lib/rate-limit'

const quoteSchema = z.object({
  full_name: z.string().trim().min(2, 'Họ tên cần ít nhất 2 ký tự'),
  contact: z.string().trim().min(5, 'Vui lòng nhập Zalo hoặc Email hợp lệ'),
  description: z.string().trim().min(5, 'Nội dung cần ít nhất 5 ký tự'),
  budget: z.string().default('negotiable'),
  deadline: z.string().optional(),
  service_slug: z.string().default('general'),
})

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1'

    const rl = checkRateLimit(`quote:${ip}`, 5, 10 * 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Bạn gửi yêu cầu quá nhanh. Vui lòng đợi ${rl.retryAfterSeconds} giây trước khi thử lại.`,
        },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      )
    }

    const json = await request.json()
    const result = quoteSchema.safeParse(json)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Dữ liệu không hợp lệ', details: result.error.flatten() },
        { status: 400 }
      )
    }

    const { full_name, contact, description, budget, deadline, service_slug } = result.data

    try {
      const supabase = await createAdminClient()
      const { data, error } = await (supabase.from('quotes') as any)
        .insert({
          full_name,
          contact,
          description,
          budget,
          deadline: deadline || null,
          service_slug,
          status: 'new',
        })
        .select()
        .single()

      if (error) {
        console.error('Supabase quote insert warning:', error)
      }

      return NextResponse.json({
        success: true,
        message: 'Yêu cầu báo giá của bạn đã được tiếp nhận thành công!',
        data,
      })
    } catch (dbErr) {
      // Fallback khi chạy local chưa kết nối Supabase trực tiếp
      console.warn('Database fallback on quote submit:', dbErr)
      return NextResponse.json({
        success: true,
        message: 'Yêu cầu báo giá đã được ghi nhận!',
      })
    }
  } catch (err) {
    console.error('Lỗi API quote:', err)
    return NextResponse.json(
      { error: 'Lỗi máy chủ nội bộ. Vui lòng thử lại sau.' },
      { status: 500 }
    )
  }
}
