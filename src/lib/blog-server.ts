import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { SEED_POSTS, type BlogPostWithMeta } from '@/lib/blog-data'
import { estimateReadTime } from '@/lib/utils'

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  return Boolean(url && !url.includes('placeholder'))
}

function normalizePost(row: any): BlogPostWithMeta {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    content: row.content || '',
    excerpt: row.excerpt || '',
    category: row.category || 'Kiến thức',
    tags: Array.isArray(row.tags) ? row.tags : [],
    cover_image: row.cover_image || null,
    published: row.published !== false,
    published_at: row.published_at || row.created_at,
    author_id: row.author_id || null,
    created_at: row.created_at,
    updated_at: row.updated_at || row.created_at,
    read_time: typeof row.read_time === 'number' ? row.read_time : estimateReadTime(row.content),
  }
}

async function queryPublishedPosts(): Promise<BlogPostWithMeta[]> {
  if (!isSupabaseConfigured()) {
    return SEED_POSTS.filter((p) => p.published)
  }

  try {
    const supabase = await createAdminClient()
    const { data, error } = await (supabase.from('posts') as any)
      .select('*')
      .eq('published', true)
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Lỗi tải danh sách bài viết từ DB:', error)
      return []
    }

    return (data || []).map(normalizePost)
  } catch (err) {
    console.error('Lỗi kết nối Supabase khi tải bài viết:', err)
    return []
  }
}

const getCachedPublishedPosts = unstable_cache(
  async () => queryPublishedPosts(),
  ['blog-posts-published'],
  { tags: ['posts'], revalidate: 300 }
)

/**
 * Lấy danh sách bài viết đã xuất bản từ Supabase (có cache 5 phút, tự xóa cache khi Admin chỉnh sửa).
 */
export const fetchPostsFromDb = cache(
  async (options?: { limit?: number }): Promise<BlogPostWithMeta[]> => {
    const posts = await getCachedPublishedPosts()
    return options?.limit ? posts.slice(0, options.limit) : posts
  }
)

export const fetchPostBySlugFromDb = cache(
  async (slug: string): Promise<BlogPostWithMeta | null> => {
    const posts = await getCachedPublishedPosts()
    return posts.find((p) => p.slug === slug) ?? null
  }
)

export async function fetchRelatedPostsFromDb(
  currentSlug: string,
  limit: number = 2
): Promise<BlogPostWithMeta[]> {
  const posts = await getCachedPublishedPosts()
  return posts.filter((p) => p.slug !== currentSlug).slice(0, limit)
}
