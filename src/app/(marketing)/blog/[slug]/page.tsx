import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  fetchPostBySlugFromDb,
  fetchRelatedPostsFromDb,
} from '@/lib/blog-server'
import { formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  ChevronRight,
  Clock,
  Calendar,
  ArrowLeft,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await fetchPostBySlugFromDb(slug)

  if (!post) {
    return { title: 'Không tìm thấy bài viết' }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dtshop.vn'

  return {
    title: `${post.title} | DT SHOP Blog`,
    description: post.excerpt,
    keywords: post.tags,
    authors: [{ name: 'Đỗ Đức Trí' }],
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.published_at || post.created_at,
      authors: ['Đỗ Đức Trí'],
      url: `${appUrl}/blog/${post.slug}`,
      siteName: 'DT SHOP',
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
    },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = await fetchPostBySlugFromDb(slug)

  if (!post) {
    notFound()
  }

  const relatedPosts = await fetchRelatedPostsFromDb(slug, 2)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dtshop.vn'

  // JSON-LD Article Schema
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    author: {
      '@type': 'Person',
      name: 'Đỗ Đức Trí',
      url: `${appUrl}/about`,
    },
    publisher: {
      '@type': 'Organization',
      name: 'DT SHOP',
      logo: {
        '@type': 'ImageObject',
        url: `${appUrl}/images/logo-icon.png`,
      },
    },
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at || post.created_at,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${appUrl}/blog/${post.slug}`,
    },
  }

  return (
    <>
      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="bg-surface/30 dark:bg-dark min-h-screen py-10">
        <article className="container mx-auto px-4 md:px-6 max-w-4xl space-y-8">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground transition-colors">
              Trang chủ
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/blog" className="hover:text-foreground transition-colors">
              Blog
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground font-medium truncate max-w-[200px] sm:max-w-none">
              {post.title}
            </span>
          </nav>

          {/* Article Header */}
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {post.category}
              </Badge>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {post.read_time} phút đọc
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(post.published_at || post.created_at)}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-foreground tracking-tight leading-tight">
              {post.title}
            </h1>

            <p className="text-base md:text-lg text-muted-foreground leading-relaxed border-l-4 border-primary pl-4 py-1 italic">
              {post.excerpt}
            </p>

            {/* Author info */}
            <div className="flex items-center gap-3 pt-2 border-b border-border pb-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white font-black text-base shadow-sm">
                DT
              </div>
              <div>
                <span className="text-sm font-bold text-foreground block">
                  Đỗ Đức Trí
                </span>
                <span className="text-xs text-muted-foreground">
                  Founder DT SHOP • Kỹ sư phần mềm &amp; AI
                </span>
              </div>
            </div>
          </header>

          {/* Article Body */}
          <div className="bg-white dark:bg-surface p-6 md:p-10 rounded-3xl border border-border shadow-sm">
            <div className="prose dark:prose-invert max-w-none text-foreground/90 text-sm md:text-base leading-relaxed whitespace-pre-line space-y-4">
              {post.content}
            </div>

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="pt-8 border-t border-border mt-8 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">Tags:</span>
                {post.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Author Bio Box */}
          <Card className="border-border bg-white dark:bg-surface">
            <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-5">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white font-black text-2xl shrink-0 shadow-md">
                DT
              </div>
              <div className="space-y-1 text-center sm:text-left flex-1">
                <h3 className="font-bold text-base text-foreground">Về tác giả: Đỗ Đức Trí</h3>
                <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
                  Lập trình viên chuyên sâu về Full-stack web, hệ thống MMO tự động hóa và tích hợp AI. Tác giả của các phần mềm Sub Studio, Auto Edit Shorts và cổng phân phối số DT SHOP.
                </p>
              </div>
              <Button size="sm" variant="outline" asChild className="shrink-0">
                <Link href="/about">Xem hồ sơ</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Related Articles */}
          {relatedPosts.length > 0 && (
            <div className="space-y-4 pt-4">
              <h3 className="text-lg font-bold text-foreground">Bài viết liên quan</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {relatedPosts.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/blog/${rel.slug}`}
                    className="p-4 rounded-2xl border border-border bg-white dark:bg-surface hover:border-primary/40 transition-all group block space-y-2"
                  >
                    <Badge variant="secondary" className="text-[10px]">
                      {rel.category}
                    </Badge>
                    <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {rel.title}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {rel.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Back to Blog */}
          <div className="text-center pt-4">
            <Button variant="ghost" asChild className="gap-2">
              <Link href="/blog">
                <ArrowLeft className="h-4 w-4" />
                Quay lại danh sách bài viết
              </Link>
            </Button>
          </div>
        </article>
      </div>
    </>
  )
}
