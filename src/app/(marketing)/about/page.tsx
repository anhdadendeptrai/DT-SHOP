import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getAboutContent } from '@/lib/site-content-server'
import { getAboutIcon } from '@/lib/service-icons'
import { ArrowRight } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Giới thiệu',
  description:
    'Tìm hiểu về DT SHOP – được tạo ra bởi Đỗ Đức Trí với sứ mệnh cung cấp công nghệ chất lượng cao cho thị trường Việt Nam.',
}

export default async function AboutPage() {
  const about = await getAboutContent()

  return (
    <div>
      {/* Hero */}
      <section className="bg-dark text-white py-20 md:py-32">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <Badge variant="primary-soft" className="mb-6 text-sm px-4 py-1.5">
            {about.badge}
          </Badge>
          <h1 className="text-4xl md:text-5xl font-black mb-6">
            {about.hero_title}{' '}
            <span className="text-primary">{about.hero_highlight}</span>
          </h1>
          <p className="max-w-2xl mx-auto text-white/70 text-lg leading-relaxed">
            {about.hero_subtitle}
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="py-16 md:py-24 bg-white dark:bg-dark">
        <div className="container mx-auto px-4 md:px-6 max-w-3xl">
          <h2 className="text-3xl font-bold mb-6 text-center">{about.story_title}</h2>
          <div className="space-y-5 text-muted-foreground leading-relaxed">
            {about.story_paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 md:py-24 bg-surface dark:bg-dark/50">
        <div className="container mx-auto px-4 md:px-6">
          <h2 className="text-3xl font-bold text-center mb-12">{about.values_title}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {about.values.map((v, idx) => {
              const Icon = getAboutIcon(v.icon)
              return (
                <div
                  key={`${v.title}-${idx}`}
                  className="bg-white dark:bg-surface rounded-xl p-6 border border-border"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 mb-4">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-bold text-lg mb-2">{v.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 md:py-24 bg-white dark:bg-dark text-center">
        <div className="container mx-auto px-4 md:px-6 max-w-2xl">
          <h2 className="text-3xl font-bold mb-4">{about.cta_title}</h2>
          <p className="text-muted-foreground mb-8">{about.cta_subtitle}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild>
              <Link href="/store">{about.cta_primary_text}</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/services">
                {about.cta_secondary_text} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
