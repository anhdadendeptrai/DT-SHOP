import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchPostsFromDb } from '@/lib/blog-server'
import { formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Clock, BookOpen, ArrowRight } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Blog Kiến thức MMO, Lập trình & AI',
  description:
    'Tổng hợp các bài viết chia sẻ kinh nghiệm kiếm tiền MMO, kiến thức lập trình Next.js, kiến trúc bảo mật sản phẩm số và giải pháp AI thực chiến từ Đỗ Đức Trí.',
  openGraph: {
    title: 'Blog DT SHOP – Kiến thức MMO & Công nghệ',
    description:
      'Tổng hợp các bài viết chuyên sâu về tự động hóa MMO, lập trình web/app và ứng dụng AI thực tế.',
    type: 'website',
  },
}

export default async function BlogPage() {
  const posts = await fetchPostsFromDb()

  return (
    <div className="bg-surface/30 dark:bg-dark min-h-screen py-12">
      <div className="container mx-auto px-4 md:px-6">
        {/* Blog Header */}
        <div className="max-w-2xl mx-auto text-center space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <BookOpen className="h-3.5 w-3.5" />
            Kiến thức &amp; Kinh nghiệm thực chiến
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-foreground tracking-tight leading-tight">
            Blog <span className="text-primary">DT SHOP</span>
          </h1>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            Chia sẻ các thủ thuật MMO, chiến lược phát triển kênh video tự động và kiến thức lập trình từ đội ngũ Đỗ Đức Trí.
          </p>
        </div>

        {posts.length === 0 ? (
          <div className="max-w-xl mx-auto rounded-3xl border border-dashed border-border bg-white dark:bg-surface p-12 text-center space-y-3">
            <BookOpen className="h-10 w-10 text-primary mx-auto" />
            <h2 className="text-lg font-bold text-foreground">Chưa có bài viết nào được xuất bản</h2>
            <p className="text-sm text-muted-foreground">
              Các bài viết mới sẽ tự động hiển thị tại đây ngay khi được đăng từ trang quản trị.
            </p>
          </div>
        ) : (
          <>
            {/* Featured Post (First one) */}
            <div className="mb-12">
              <Link
                href={`/blog/${posts[0].slug}`}
                className="group block rounded-3xl border border-border bg-white dark:bg-surface overflow-hidden hover:border-primary/40 hover:shadow-xl transition-all"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-5 h-64 lg:h-full bg-gradient-to-br from-primary/20 via-surface to-border flex items-center justify-center p-8 overflow-hidden">
                    {posts[0].cover_image ? (
                      <img
                        src={posts[0].cover_image}
                        alt={posts[0].title}
                        className="w-full h-full object-cover rounded-2xl group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="text-center space-y-2">
                        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white font-black text-2xl mx-auto shadow-md group-hover:scale-110 transition-transform">
                          DT
                        </span>
                        <span className="text-xs uppercase tracking-wider font-bold text-muted-foreground block">
                          Bài viết tiêu biểu
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-7 p-6 md:p-8 space-y-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary">{posts[0].category}</Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {posts[0].read_time} phút đọc
                      </span>
                      <span className="text-xs text-muted-foreground">
                        • {formatDate(posts[0].published_at || posts[0].created_at)}
                      </span>
                    </div>

                    <h2 className="text-xl md:text-2xl font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug">
                      {posts[0].title}
                    </h2>

                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                      {posts[0].excerpt}
                    </p>

                    <div className="flex items-center gap-2 text-xs font-bold text-primary group-hover:underline pt-2">
                      Đọc tiếp bài viết <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              </Link>
            </div>

            {/* Posts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.slice(1).map((post) => (
                <article key={post.id}>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="group flex flex-col h-full rounded-2xl border border-border bg-white dark:bg-surface overflow-hidden hover:border-primary/40 hover:shadow-lg transition-all"
                  >
                    <div className="h-44 bg-surface dark:bg-dark border-b border-border flex items-center justify-center overflow-hidden">
                      {post.cover_image ? (
                        <img
                          src={post.cover_image}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold group-hover:scale-110 transition-transform">
                          <BookOpen className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-[10px]">
                            {post.category}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {post.read_time} phút đọc
                          </span>
                        </div>

                        <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                          {post.title}
                        </h3>

                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {post.excerpt}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                        <span>{formatDate(post.published_at || post.created_at)}</span>
                        <span className="font-semibold text-primary group-hover:underline flex items-center gap-1">
                          Đọc bài <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
