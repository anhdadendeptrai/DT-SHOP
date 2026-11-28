import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { getServicesContent } from '@/lib/site-content-server'
import { getServiceThemeClasses } from '@/lib/site-content-data'
import { getServiceIcon } from '@/lib/service-icons'
import { QuoteForm } from '@/components/services/quote-form'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const content = await getServicesContent()
  const service = content.items.find((s) => s.slug === slug && s.is_active !== false)
  if (!service) return { title: 'Không tìm thấy dịch vụ' }
  return {
    title: service.name,
    description: service.description,
  }
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params
  const content = await getServicesContent()
  const service = content.items.find((s) => s.slug === slug && s.is_active !== false)
  if (!service) notFound()

  const Icon = getServiceIcon(service.icon)
  const theme = getServiceThemeClasses(service.color_theme)

  return (
    <div className="py-12 md:py-20">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-10">
            {/* Hero */}
            <div>
              <div
                className={`inline-flex h-16 w-16 items-center justify-center rounded-2xl ${theme.bgClass} mb-5`}
              >
                <Icon className={`h-8 w-8 ${theme.textClass}`} />
              </div>
              <h1 className="text-3xl md:text-4xl font-black mb-4">{service.name}</h1>
              <p className="text-lg text-muted-foreground leading-relaxed">{service.description}</p>
            </div>

            {/* Features */}
            {service.features.length > 0 && (
              <div>
                <h2 className="text-xl font-bold mb-5">Bao gồm những gì?</h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {service.features.map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Process */}
            {service.process.length > 0 && (
              <div>
                <h2 className="text-xl font-bold mb-5">Quy trình làm việc</h2>
                <div className="space-y-4">
                  {service.process.map((step, idx) => (
                    <div key={`${step.step}-${idx}`} className="flex gap-4">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white text-sm font-bold">
                        {step.step || idx + 1}
                      </div>
                      <div>
                        <div className="font-semibold">{step.title}</div>
                        <div className="text-sm text-muted-foreground">{step.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quote Form Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-2xl border border-border bg-white dark:bg-surface p-6">
              <div className="mb-5">
                <div className="text-sm text-muted-foreground mb-1">Giá từ</div>
                <div className="text-3xl font-black text-primary">
                  {service.price_label
                    ? service.price_label
                    : service.price_from !== null
                    ? formatCurrency(service.price_from)
                    : 'Liên hệ'}
                </div>
              </div>
              <hr className="border-border mb-5" />
              <h2 className="text-lg font-bold mb-5">Nhận báo giá miễn phí</h2>
              <QuoteForm serviceSlug={service.slug} serviceName={service.name} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
