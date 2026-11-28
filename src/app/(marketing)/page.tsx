import { Hero } from '@/components/home/hero'
import { KeyChecker } from '@/components/home/key-checker'
import { FeaturedTools } from '@/components/home/featured-tools'
import { ServicesPreview } from '@/components/home/services-preview'
import { LatestPosts } from '@/components/home/latest-posts'
import { ContactQuick } from '@/components/home/contact-quick'
import { getSiteSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const settings = await getSiteSettings()

  return (
    <>
      <Hero />
      <KeyChecker />
      <FeaturedTools />
      <ServicesPreview />
      <LatestPosts />
      <ContactQuick zaloPhone={settings.zalo_phone} zaloUrl={settings.zalo_url} />
    </>
  )
}
