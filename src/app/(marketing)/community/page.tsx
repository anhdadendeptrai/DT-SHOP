import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { getSiteSettings } from '@/lib/settings'
import { Users, MessageCircle, BookOpen, ArrowRight } from 'lucide-react'
import { FacebookIcon, YoutubeIcon } from '@/components/icons'

export const metadata: Metadata = {
  title: 'Cộng đồng',
  description: 'Tham gia cộng đồng DT SHOP – nơi chia sẻ kiến thức về MMO, lập trình và công nghệ AI.',
}

export default async function CommunityPage() {
  const settings = await getSiteSettings()
  const facebookUrl = process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() || ''
  const youtubeUrl = process.env.NEXT_PUBLIC_YOUTUBE_URL?.trim() || ''

  const channels = [
    ...(facebookUrl
      ? [
          {
            icon: FacebookIcon,
            name: 'Facebook Group',
            desc: 'Thảo luận, hỏi đáp và chia sẻ kinh nghiệm MMO & lập trình.',
            cta: 'Tham gia nhóm',
            href: facebookUrl,
            color: 'text-blue-500',
            bg: 'bg-blue-50 dark:bg-blue-900/20',
            tag: 'Nhóm thảo luận',
          },
        ]
      : []),
    {
      icon: MessageCircle,
      name: 'Zalo Community',
      desc: 'Chat trực tiếp, nhận thông báo cập nhật sản phẩm và deal độc quyền.',
      cta: 'Liên hệ Zalo',
      href: settings.zalo_url,
      color: 'text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      tag: 'Hỗ trợ trực tiếp',
    },
    ...(youtubeUrl
      ? [
          {
            icon: YoutubeIcon,
            name: 'YouTube Channel',
            desc: 'Tutorial hướng dẫn sử dụng tool, lập trình và review sản phẩm.',
            cta: 'Subscribe ngay',
            href: youtubeUrl,
            color: 'text-red-500',
            bg: 'bg-red-50 dark:bg-red-900/20',
            tag: 'Video hướng dẫn',
          },
        ]
      : []),
    {
      icon: BookOpen,
      name: 'Blog kiến thức',
      desc: 'Bài viết chuyên sâu về MMO, lập trình web và ứng dụng AI thực tiễn.',
      cta: 'Đọc blog',
      href: '/blog',
      color: 'text-primary',
      bg: 'bg-primary/10',
      tag: 'Chuyên mục chia sẻ',
    },
  ]

  return (
    <div>
      {/* Hero */}
      <section className="bg-dark text-white py-20 md:py-28">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <div className="flex justify-center mb-5">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/20">
              <Users className="h-8 w-8 text-primary" />
            </span>
          </div>
          <Badge variant="primary-soft" className="mb-5 text-sm px-4 py-1.5">
            Cộng đồng
          </Badge>
          <h1 className="text-4xl md:text-5xl font-black mb-5">
            Tham gia cộng đồng
            <br />
            <span className="text-primary">DT SHOP</span>
          </h1>
          <p className="max-w-xl mx-auto text-white/70 text-lg leading-relaxed">
            Hơn 700 thành viên đang chia sẻ kiến thức về MMO, lập trình và ứng dụng AI mỗi ngày.
          </p>
        </div>
      </section>

      {/* Channels */}
      <section className="py-16 md:py-24 bg-white dark:bg-dark">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {channels.map((ch) => {
              const Icon = ch.icon
              const isExternal = ch.href.startsWith('http')
              return (
                <div
                  key={ch.name}
                  className="rounded-2xl border border-border bg-white dark:bg-surface p-6 flex flex-col"
                >
                  <div className="flex items-start gap-4 mb-4">
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${ch.bg}`}>
                      <Icon className={`h-6 w-6 ${ch.color}`} />
                    </div>
                    <div>
                      <h2 className="font-bold text-lg">{ch.name}</h2>
                      <span className="text-xs text-muted-foreground">{ch.tag}</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-5 flex-1">
                    {ch.desc}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                  >
                    {isExternal ? (
                      <a href={ch.href} target="_blank" rel="noopener noreferrer">
                        {ch.cta} <ArrowRight className="h-4 w-4" />
                      </a>
                    ) : (
                      <Link href={ch.href}>
                        {ch.cta} <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                  </Button>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-surface dark:bg-dark/50 text-center">
        <div className="container mx-auto px-4 md:px-6 max-w-xl">
          <h2 className="text-2xl font-bold mb-3">Chưa có tài khoản?</h2>
          <p className="text-muted-foreground mb-6">
            Đăng ký miễn phí để truy cập tài liệu, theo dõi đơn hàng và nhận ưu đãi thành viên.
          </p>
          <Button size="lg" asChild>
            <Link href="/auth/login">Đăng nhập Google ngay</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
