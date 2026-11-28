import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import { getServicesContent } from '@/lib/site-content-server'
import { getServiceThemeClasses } from '@/lib/site-content-data'
import { getServiceIcon } from '@/lib/service-icons'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Dịch vụ',
  description:
    'DT SHOP cung cấp dịch vụ thiết kế website, phát triển app di động, AI cho doanh nghiệp và sản phẩm AI cuộc thi.',
}

export default async function ServicesPage() {
  const content = await getServicesContent()
  const activeServices = content.items.filter((s) => s.is_active !== false)

  return (
    <div className="py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-6">
        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-3">
            {content.page_eyebrow}
          </p>
          <h1 className="text-4xl md:text-5xl font-black mb-4">{content.page_title}</h1>
          <p className="max-w-2xl mx-auto text-muted-foreground text-lg leading-relaxed">
            {content.page_subtitle}
          </p>
        </div>

        {/* Service Grid */}
        {activeServices.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {activeServices.map((service) => {
              const Icon = getServiceIcon(service.icon)
              const theme = getServiceThemeClasses(service.color_theme)
              return (
                <div
                  key={service.slug}
                  className="rounded-2xl border border-border bg-white dark:bg-surface p-8 flex flex-col"
                >
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-xl ${theme.bgClass} mb-5`}
                  >
                    <Icon className={`h-7 w-7 ${theme.textClass}`} />
                  </div>
                  <h2 className="text-xl font-bold mb-2">{service.name}</h2>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    {service.description}
                  </p>

                  <ul className="space-y-2 mb-8 flex-1">
                    {service.features.map((f, idx) => (
                      <li key={`${service.slug}-feat-${idx}`} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between pt-6 border-t border-border">
                    <div>
                      <div className="text-xs text-muted-foreground mb-0.5">Giá từ</div>
                      <div className="text-2xl font-black text-primary">
                        {service.price_label
                          ? service.price_label
                          : service.price_from !== null
                          ? formatCurrency(service.price_from)
                          : 'Liên hệ'}
                      </div>
                    </div>
                    <Button asChild>
                      <Link href={`/services/${service.slug}`}>
                        Nhận báo giá <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-muted-foreground">
            Hiện chưa có dịch vụ nào đang mở nhận báo giá.
          </div>
        )}
      </div>
    </div>
  )
}
