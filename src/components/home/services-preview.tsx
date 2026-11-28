import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import { getServicesContent } from '@/lib/site-content-server'
import { getServiceThemeClasses } from '@/lib/site-content-data'
import { getServiceIcon } from '@/lib/service-icons'
import { ArrowRight } from 'lucide-react'

export async function ServicesPreview() {
  const content = await getServicesContent()
  const activeServices = content.items.filter((s) => s.is_active !== false)

  if (activeServices.length === 0) return null

  return (
    <section className="py-16 md:py-24 bg-surface dark:bg-dark/50">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">
              {content.home_eyebrow}
            </p>
            <h2 className="text-3xl font-bold">{content.home_title}</h2>
          </div>
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/services">
              Xem chi tiết <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {activeServices.map((service) => {
            const Icon = getServiceIcon(service.icon)
            const theme = getServiceThemeClasses(service.color_theme)
            return (
              <Link
                key={service.slug}
                href={`/services/${service.slug}`}
                className="group block rounded-xl border border-border bg-white dark:bg-surface p-6 hover:shadow-md hover:border-primary/30 transition-all"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${theme.bgClass} mb-4`}
                >
                  <Icon className={`h-6 w-6 ${theme.textClass}`} />
                </div>
                <h3 className="font-semibold text-base mb-2 leading-snug group-hover:text-primary transition-colors">
                  {service.name}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  {service.short_description}
                </p>
                <div className="text-sm font-semibold text-primary">
                  {service.price_label
                    ? service.price_label
                    : service.price_from !== null
                    ? `Từ ${formatCurrency(service.price_from)}`
                    : 'Liên hệ'}
                </div>
              </Link>
            )
          })}
        </div>

        <div className="mt-8 text-center sm:hidden">
          <Button variant="outline" asChild>
            <Link href="/services">
              Xem tất cả dịch vụ <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
