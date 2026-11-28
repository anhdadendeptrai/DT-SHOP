import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import { fetchPostsFromDb } from '@/lib/blog-server'
import { ArrowRight, BookOpen, Clock } from 'lucide-react'

export async function LatestPosts() {
  const latestPosts = await fetchPostsFromDb({ limit: 3 })

  return (
    <section className="py-16 md:py-24 bg-white dark:bg-dark">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">
              Blog
            </p>
            <h2 className="text-3xl font-bold">Bài viết mới nhất</h2>
          </div>
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/blog">
              Xem tất cả <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {latestPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {latestPosts.map((post) => (
              <article key={post.id}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group block rounded-xl border border-border bg-white dark:bg-surface overflow-hidden hover:shadow-md hover:border-primary/30 transition-all"
                >
                  {/* Cover */}
                  <div className="h-48 bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 flex items-center justify-center relative overflow-hidden border-b border-border">
                    {post.cover_image ? (
                      <img
                        src={post.cover_image}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <>
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(217,30,42,0.18),transparent_65%)]" />
                        <img
                          src="/images/logo.png"
                          alt="DT SHOP"
                          className="h-14 w-auto object-contain opacity-90 group-hover:scale-105 transition-transform relative z-10"
                        />
                      </>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Badge variant="secondary">{post.category}</Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {post.read_time} phút đọc
                      </span>
                    </div>
                    <h3 className="font-semibold text-base leading-snug mb-2 group-hover:text-primary transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 mb-3">
                      {post.excerpt}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(post.published_at || post.created_at)}
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center space-y-3">
            <BookOpen className="h-10 w-10 text-primary mx-auto" />
            <p className="text-base font-semibold text-foreground">
              Blog đang cập nhật bài viết mới
            </p>
            <p className="text-sm text-muted-foreground">
              Các bài viết chia sẻ kinh nghiệm MMO và công nghệ AI sẽ sớm được đăng tại đây.
            </p>
          </div>
        )}

        <div className="mt-8 text-center sm:hidden">
          <Button variant="outline" asChild>
            <Link href="/blog">
              Xem tất cả bài viết <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
