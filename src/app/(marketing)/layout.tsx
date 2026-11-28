import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { getServicesContent } from '@/lib/site-content-server'
import { getSiteSettings } from '@/lib/settings'

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [servicesContent, settings] = await Promise.all([
    getServicesContent(),
    getSiteSettings(),
  ])

  const footerServices = servicesContent.items
    .filter((s) => s.is_active !== false)
    .map((s) => ({
      label: s.name,
      href: `/services/${s.slug}`,
    }))

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer
        services={footerServices}
        zaloPhone={settings.zalo_phone}
        zaloUrl={settings.zalo_url}
      />
    </div>
  )
}
