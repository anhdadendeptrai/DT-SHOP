import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { requireAdmin, logAdminAudit } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import {
  getServicesContentWithMeta,
  getAboutContentWithMeta,
  isMissingSiteContentTableError,
} from '@/lib/site-content-server'
import {
  DEFAULT_SERVICES_CONTENT,
  DEFAULT_ABOUT_CONTENT,
} from '@/lib/site-content-data'
import { toSlug } from '@/lib/utils'

function handleAdminError(err: any) {
  if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 })
  }
  return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
}

const serviceItemSchema = z.object({
  slug: z.string().trim().min(2, 'Slug dịch vụ cần ít nhất 2 ký tự'),
  name: z.string().trim().min(2, 'Tên dịch vụ cần ít nhất 2 ký tự'),
  short_description: z.string().trim().min(5, 'Mô tả ngắn cần ít nhất 5 ký tự'),
  description: z.string().trim().min(5, 'Mô tả chi tiết cần ít nhất 5 ký tự'),
  price_from: z.number().min(0, 'Giá không được âm').nullable(),
  price_label: z.string().trim().nullable(),
  icon: z.enum(['globe', 'smartphone', 'brain', 'trophy', 'code', 'sparkles', 'shield', 'zap']),
  color_theme: z.enum(['blue', 'purple', 'primary', 'yellow', 'green']),
  is_active: z.boolean().default(true),
  features: z.array(z.string().trim().min(1)).default([]),
  process: z
    .array(
      z.object({
        step: z.number().int().min(1),
        title: z.string().trim().min(1, 'Tiêu đề bước không được để trống'),
        desc: z.string().trim().min(1, 'Mô tả bước không được để trống'),
      })
    )
    .default([]),
})

const servicesContentSchema = z.object({
  home_eyebrow: z.string().trim().min(1),
  home_title: z.string().trim().min(2),
  page_eyebrow: z.string().trim().min(1),
  page_title: z.string().trim().min(2),
  page_subtitle: z.string().trim().min(5),
  items: z.array(serviceItemSchema).min(1, 'Cần có ít nhất 1 dịch vụ'),
})

const aboutContentSchema = z.object({
  badge: z.string().trim().min(1),
  hero_title: z.string().trim().min(2),
  hero_highlight: z.string().trim().min(1),
  hero_subtitle: z.string().trim().min(5),
  story_title: z.string().trim().min(2),
  story_paragraphs: z.array(z.string().trim().min(1)).min(1, 'Cần có ít nhất 1 đoạn nội dung'),
  values_title: z.string().trim().min(2),
  values: z
    .array(
      z.object({
        icon: z.enum(['target', 'eye', 'heart', 'award', 'shield', 'sparkles', 'zap', 'code']),
        title: z.string().trim().min(1, 'Tiêu đề giá trị không được để trống'),
        desc: z.string().trim().min(1, 'Mô tả giá trị không được để trống'),
      })
    )
    .min(1, 'Cần có ít nhất 1 thẻ giá trị'),
  cta_title: z.string().trim().min(2),
  cta_subtitle: z.string().trim().min(2),
  cta_primary_text: z.string().trim().min(1),
  cta_secondary_text: z.string().trim().min(1),
})

function revalidateContentPaths(key: 'services' | 'about') {
  revalidateTag('site-content', 'max')
  revalidateTag(`site-content-${key}`, 'max')
  revalidatePath('/', 'layout')
  revalidatePath('/sitemap.xml')
  if (key === 'services') {
    revalidatePath('/services')
  } else {
    revalidatePath('/about')
  }
}

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    if (key !== 'services' && key !== 'about') {
      return NextResponse.json({ error: 'Key không hợp lệ' }, { status: 400 })
    }

    if (key === 'services') {
      const result = await getServicesContentWithMeta()
      return NextResponse.json({
        key,
        data: result.content,
        migrationRequired: result.migrationRequired,
      })
    }

    const result = await getAboutContentWithMeta()
    return NextResponse.json({
      key,
      data: result.content,
      migrationRequired: result.migrationRequired,
    })
  } catch (err: any) {
    return handleAdminError(err)
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin()
    const body = await request.json().catch(() => ({}))
    const key = body?.key

    if (key !== 'services' && key !== 'about') {
      return NextResponse.json({ error: 'Key nội dung không hợp lệ' }, { status: 400 })
    }

    let validatedData: any

    if (key === 'services') {
      const parsed = servicesContentSchema.safeParse(body.data)
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]
        return NextResponse.json(
          {
            error: firstIssue?.message || 'Dữ liệu dịch vụ không hợp lệ',
            details: parsed.error.flatten(),
          },
          { status: 400 }
        )
      }

      const seenSlugs = new Set<string>()
      const normalizedItems = parsed.data.items.map((item) => {
        const cleanSlug = toSlug(item.slug)
        if (cleanSlug.length < 2) {
          throw new Error('INVALID_SERVICE_SLUG')
        }
        if (seenSlugs.has(cleanSlug)) {
          throw new Error(`DUPLICATE_SERVICE_SLUG:${cleanSlug}`)
        }
        seenSlugs.add(cleanSlug)
        return {
          ...item,
          slug: cleanSlug,
          price_label: item.price_label || null,
          process: item.process.map((step, idx) => ({
            ...step,
            step: idx + 1,
          })),
        }
      })

      validatedData = {
        ...parsed.data,
        items: normalizedItems,
      }
    } else {
      const parsed = aboutContentSchema.safeParse(body.data)
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]
        return NextResponse.json(
          {
            error: firstIssue?.message || 'Dữ liệu trang giới thiệu không hợp lệ',
            details: parsed.error.flatten(),
          },
          { status: 400 }
        )
      }
      validatedData = parsed.data
    }

    const supabase = await createAdminClient()
    const { error } = await (supabase.from('site_content') as any).upsert({
      key,
      data: validatedData,
    })

    if (error) {
      if (isMissingSiteContentTableError(error)) {
        return NextResponse.json(
          {
            error:
              'Bảng site_content chưa được tạo trên Supabase. Vui lòng chạy file migration supabase/migrations/20261129000000_cms_services_about_and_blog.sql trong Supabase SQL Editor.',
            migrationRequired: true,
          },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: `Không thể lưu nội dung: ${error.message}` },
        { status: 500 }
      )
    }

    revalidateContentPaths(key)
    await logAdminAudit({
      adminId: admin.user.id,
      action: `admin_update_site_content_${key}`,
      entityType: 'site_content',
      entityId: key,
    })

    return NextResponse.json({
      success: true,
      data: validatedData,
      message:
        key === 'services'
          ? 'Đã lưu thông tin Dịch vụ thành công!'
          : 'Đã lưu nội dung trang Giới thiệu thành công!',
    })
  } catch (err: any) {
    if (err?.message === 'INVALID_SERVICE_SLUG') {
      return NextResponse.json(
        { error: 'Slug dịch vụ chỉ được chứa chữ thường, số và dấu gạch ngang (-)' },
        { status: 400 }
      )
    }
    if (typeof err?.message === 'string' && err.message.startsWith('DUPLICATE_SERVICE_SLUG:')) {
      const dup = err.message.split(':')[1]
      return NextResponse.json(
        { error: `Slug dịch vụ "${dup}" bị trùng lặp. Vui lòng đặt slug khác.` },
        { status: 400 }
      )
    }
    return handleAdminError(err)
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin()
    const body = await request.json().catch(() => ({}))
    const { action, key } = body || {}

    if (action !== 'reset_defaults' || (key !== 'services' && key !== 'about')) {
      return NextResponse.json({ error: 'Yêu cầu không hợp lệ' }, { status: 400 })
    }

    const defaultData =
      key === 'services' ? DEFAULT_SERVICES_CONTENT : DEFAULT_ABOUT_CONTENT

    const supabase = await createAdminClient()
    const { error } = await (supabase.from('site_content') as any).upsert({
      key,
      data: defaultData,
    })

    if (error) {
      if (isMissingSiteContentTableError(error)) {
        return NextResponse.json(
          {
            error:
              'Bảng site_content chưa tồn tại trên Supabase. Vui lòng chạy migration 20261129000000_cms_services_about_and_blog.sql.',
            migrationRequired: true,
          },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: `Không thể khôi phục mặc định: ${error.message}` },
        { status: 500 }
      )
    }

    revalidateContentPaths(key)
    await logAdminAudit({
      adminId: admin.user.id,
      action: `admin_reset_site_content_${key}`,
      entityType: 'site_content',
      entityId: key,
    })

    return NextResponse.json({
      success: true,
      data: defaultData,
      message: 'Đã khôi phục nội dung mặc định!',
    })
  } catch (err: any) {
    return handleAdminError(err)
  }
}
