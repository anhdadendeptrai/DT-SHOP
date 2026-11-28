import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { requireAdmin, logAdminAudit } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { SEED_POSTS } from '@/lib/blog-data'
import { toSlug } from '@/lib/utils'

function handleAdminError(err: any) {
  if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 })
  }
  return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
}

function revalidateBlogPaths(slug?: string) {
  revalidateTag('posts', 'max')
  revalidatePath('/')
  revalidatePath('/blog')
  revalidatePath('/sitemap.xml')
  if (slug) {
    revalidatePath(`/blog/${slug}`)
  }
}

export async function GET() {
  try {
    await requireAdmin()
    const supabase = await createAdminClient()
    const { data: posts, error } = await (supabase.from('posts') as any)
      .select('*')
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Lỗi tải danh sách bài viết:', error)
      return NextResponse.json(
        { error: `Không thể tải danh sách bài viết: ${error.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({ posts: posts || [] })
  } catch (err: any) {
    return handleAdminError(err)
  }
}

const postSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3, 'Tiêu đề cần ít nhất 3 ký tự'),
  slug: z.string().trim().min(2, 'Slug đường dẫn cần ít nhất 2 ký tự'),
  category: z.string().trim().default('Kiến thức'),
  excerpt: z.string().trim().min(5, 'Tóm tắt cần ít nhất 5 ký tự'),
  content: z.string().trim().min(10, 'Nội dung cần ít nhất 10 ký tự'),
  tags: z.array(z.string().trim()).optional().default([]),
  cover_image: z.string().trim().optional().nullable(),
  published: z.boolean().default(true),
})

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin()
    const body = await request.json().catch(() => ({}))
    const supabase = await createAdminClient()

    if (body?.action === 'seed_defaults') {
      const rows = SEED_POSTS.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        content: p.content,
        excerpt: p.excerpt,
        category: p.category,
        tags: p.tags,
        cover_image: p.cover_image || null,
        published: p.published,
        published_at: p.published_at || p.created_at,
        author_id: admin.user.id,
      }))

      const { error: seedError } = await (supabase.from('posts') as any)
        .upsert(rows, { onConflict: 'slug', ignoreDuplicates: true })

      if (seedError) {
        return NextResponse.json(
          { error: `Không thể nạp bài viết mẫu: ${seedError.message}` },
          { status: 400 }
        )
      }

      revalidateBlogPaths()
      await logAdminAudit({
        adminId: admin.user.id,
        action: 'admin_seed_blog_posts',
        entityType: 'post',
        metadata: { count: rows.length },
      })

      return NextResponse.json({
        success: true,
        message: 'Đã nạp 3 bài viết mẫu vào cơ sở dữ liệu!',
      })
    }

    const validation = postSchema.safeParse(body)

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

    const {
      id,
      title,
      slug: rawSlug,
      category,
      excerpt,
      content,
      tags,
      cover_image,
      published,
    } = validation.data

    const slug = toSlug(rawSlug)
    if (slug.length < 2) {
      return NextResponse.json(
        { error: 'Slug đường dẫn chỉ được chứa chữ thường, số và dấu gạch ngang (-)' },
        { status: 400 }
      )
    }

    const cleanTags = tags.map((t) => t.trim()).filter(Boolean)
    const cleanCover = cover_image ? cover_image.trim() : null
    const nowIso = new Date().toISOString()

    if (id) {
      const { error: updateError } = await (supabase.from('posts') as any)
        .update({
          title,
          slug,
          category: category || 'Kiến thức',
          excerpt,
          content,
          tags: cleanTags,
          cover_image: cleanCover,
          published,
          published_at: published ? nowIso : null,
        })
        .eq('id', id)

      if (updateError) {
        return NextResponse.json(
          { error: `Không thể cập nhật bài viết: ${updateError.message}` },
          { status: 400 }
        )
      }
    } else {
      const { error: insertError } = await (supabase.from('posts') as any)
        .insert({
          title,
          slug,
          category: category || 'Kiến thức',
          excerpt,
          content,
          tags: cleanTags,
          cover_image: cleanCover,
          published,
          published_at: published ? nowIso : null,
          author_id: admin.user.id,
        })

      if (insertError) {
        return NextResponse.json(
          { error: `Không thể tạo bài viết (Slug có thể đã tồn tại): ${insertError.message}` },
          { status: 400 }
        )
      }
    }

    revalidateBlogPaths(slug)
    await logAdminAudit({
      adminId: admin.user.id,
      action: id ? 'admin_update_post' : 'admin_create_post',
      entityType: 'post',
      entityId: id || slug,
      metadata: { title, slug, published },
    })

    return NextResponse.json({ success: true, message: 'Đã lưu bài viết thành công!' })
  } catch (err: any) {
    return handleAdminError(err)
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Thiếu id bài viết' }, { status: 400 })

    const supabase = await createAdminClient()
    const { error } = await (supabase.from('posts') as any).delete().eq('id', id)
    if (error) {
      return NextResponse.json(
        { error: `Không thể xóa bài viết: ${error.message}` },
        { status: 400 }
      )
    }

    revalidateBlogPaths()
    await logAdminAudit({
      adminId: admin.user.id,
      action: 'admin_delete_post',
      entityType: 'post',
      entityId: id,
    })

    return NextResponse.json({ success: true, message: 'Đã xóa bài viết' })
  } catch (err: any) {
    return handleAdminError(err)
  }
}
