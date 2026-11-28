import type { MetadataRoute } from 'next'
import { fetchProductsFromDb } from '@/lib/products-server'
import { fetchPostsFromDb } from '@/lib/blog-server'
import { getServicesContent } from '@/lib/site-content-server'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dtshop.vn'
  const currentDate = new Date()

  // 1. Các trang tĩnh cố định
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: currentDate, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/store`, lastModified: currentDate, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/services`, lastModified: currentDate, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/blog`, lastModified: currentDate, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/about`, lastModified: currentDate, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/community`, lastModified: currentDate, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/legal/terms`, lastModified: currentDate, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/legal/privacy`, lastModified: currentDate, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/legal/refund`, lastModified: currentDate, changeFrequency: 'yearly', priority: 0.3 },
  ]

  // 2. Các trang dịch vụ
  const servicesContent = await getServicesContent()
  const serviceRoutes: MetadataRoute.Sitemap = servicesContent.items
    .filter((s) => s.is_active !== false)
    .map((service) => ({
      url: `${baseUrl}/services/${service.slug}`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    }))

  // 3. Các trang sản phẩm
  const products = await fetchProductsFromDb()
  const productRoutes: MetadataRoute.Sitemap = products.map((prod) => ({
    url: `${baseUrl}/store/${prod.slug}`,
    lastModified: new Date(prod.updated_at),
    changeFrequency: 'weekly',
    priority: 0.85,
  }))

  // 4. Các trang bài viết Blog
  const posts = await fetchPostsFromDb()
  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.updated_at),
    changeFrequency: 'monthly',
    priority: 0.75,
  }))

  return [...staticRoutes, ...serviceRoutes, ...productRoutes, ...postRoutes]
}
