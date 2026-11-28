import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import {
  DEFAULT_SERVICES_CONTENT,
  DEFAULT_ABOUT_CONTENT,
} from '@/lib/site-content-data'
import type { AboutContent, ServicesContent, ServiceItem } from '@/types'

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  return Boolean(url && !url.includes('placeholder'))
}

export function isMissingSiteContentTableError(error: any): boolean {
  const code = String(error?.code || '')
  const msg = String(error?.message || '').toLowerCase()
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    (msg.includes('site_content') && (msg.includes('does not exist') || msg.includes('schema cache')))
  )
}

function normalizeServicesContent(raw: any): ServicesContent {
  if (!raw || typeof raw !== 'object') return DEFAULT_SERVICES_CONTENT

  const items: ServiceItem[] = Array.isArray(raw.items)
    ? raw.items
        .filter((item: any) => item && typeof item.slug === 'string' && typeof item.name === 'string')
        .map((item: any) => ({
          slug: String(item.slug).trim(),
          name: String(item.name).trim(),
          short_description: String(item.short_description || item.description || '').trim(),
          description: String(item.description || item.short_description || '').trim(),
          price_from:
            item.price_from === null || item.price_from === undefined || item.price_from === ''
              ? null
              : Number(item.price_from),
          price_label: item.price_label ? String(item.price_label).trim() : null,
          icon: item.icon || 'globe',
          color_theme: item.color_theme || 'primary',
          is_active: item.is_active !== false,
          features: Array.isArray(item.features)
            ? item.features.map((f: any) => String(f).trim()).filter(Boolean)
            : [],
          process: Array.isArray(item.process)
            ? item.process.map((step: any, idx: number) => ({
                step: Number(step?.step || idx + 1),
                title: String(step?.title || '').trim(),
                desc: String(step?.desc || '').trim(),
              }))
            : [],
        }))
    : DEFAULT_SERVICES_CONTENT.items

  return {
    home_eyebrow: String(raw.home_eyebrow || DEFAULT_SERVICES_CONTENT.home_eyebrow),
    home_title: String(raw.home_title || DEFAULT_SERVICES_CONTENT.home_title),
    page_eyebrow: String(raw.page_eyebrow || DEFAULT_SERVICES_CONTENT.page_eyebrow),
    page_title: String(raw.page_title || DEFAULT_SERVICES_CONTENT.page_title),
    page_subtitle: String(raw.page_subtitle || DEFAULT_SERVICES_CONTENT.page_subtitle),
    items,
  }
}

function normalizeAboutContent(raw: any): AboutContent {
  if (!raw || typeof raw !== 'object') return DEFAULT_ABOUT_CONTENT

  return {
    badge: String(raw.badge || DEFAULT_ABOUT_CONTENT.badge),
    hero_title: String(raw.hero_title || DEFAULT_ABOUT_CONTENT.hero_title),
    hero_highlight: String(raw.hero_highlight || DEFAULT_ABOUT_CONTENT.hero_highlight),
    hero_subtitle: String(raw.hero_subtitle || DEFAULT_ABOUT_CONTENT.hero_subtitle),
    story_title: String(raw.story_title || DEFAULT_ABOUT_CONTENT.story_title),
    story_paragraphs: Array.isArray(raw.story_paragraphs)
      ? raw.story_paragraphs.map((p: any) => String(p).trim()).filter(Boolean)
      : DEFAULT_ABOUT_CONTENT.story_paragraphs,
    values_title: String(raw.values_title || DEFAULT_ABOUT_CONTENT.values_title),
    values: Array.isArray(raw.values)
      ? raw.values.map((v: any) => ({
          icon: v?.icon || 'target',
          title: String(v?.title || '').trim(),
          desc: String(v?.desc || '').trim(),
        }))
      : DEFAULT_ABOUT_CONTENT.values,
    cta_title: String(raw.cta_title || DEFAULT_ABOUT_CONTENT.cta_title),
    cta_subtitle: String(raw.cta_subtitle || DEFAULT_ABOUT_CONTENT.cta_subtitle),
    cta_primary_text: String(raw.cta_primary_text || DEFAULT_ABOUT_CONTENT.cta_primary_text),
    cta_secondary_text: String(raw.cta_secondary_text || DEFAULT_ABOUT_CONTENT.cta_secondary_text),
  }
}

export async function getServicesContentWithMeta(): Promise<{
  content: ServicesContent
  migrationRequired: boolean
}> {
  if (!isSupabaseConfigured()) {
    return { content: DEFAULT_SERVICES_CONTENT, migrationRequired: false }
  }

  try {
    const supabase = await createAdminClient()
    const { data, error } = await (supabase.from('site_content') as any)
      .select('data')
      .eq('key', 'services')
      .maybeSingle()

    if (error) {
      return {
        content: DEFAULT_SERVICES_CONTENT,
        migrationRequired: isMissingSiteContentTableError(error),
      }
    }

    if (!data?.data) {
      return { content: DEFAULT_SERVICES_CONTENT, migrationRequired: false }
    }

    return {
      content: normalizeServicesContent(data.data),
      migrationRequired: false,
    }
  } catch {
    return { content: DEFAULT_SERVICES_CONTENT, migrationRequired: false }
  }
}

export async function getAboutContentWithMeta(): Promise<{
  content: AboutContent
  migrationRequired: boolean
}> {
  if (!isSupabaseConfigured()) {
    return { content: DEFAULT_ABOUT_CONTENT, migrationRequired: false }
  }

  try {
    const supabase = await createAdminClient()
    const { data, error } = await (supabase.from('site_content') as any)
      .select('data')
      .eq('key', 'about')
      .maybeSingle()

    if (error) {
      return {
        content: DEFAULT_ABOUT_CONTENT,
        migrationRequired: isMissingSiteContentTableError(error),
      }
    }

    if (!data?.data) {
      return { content: DEFAULT_ABOUT_CONTENT, migrationRequired: false }
    }

    return {
      content: normalizeAboutContent(data.data),
      migrationRequired: false,
    }
  } catch {
    return { content: DEFAULT_ABOUT_CONTENT, migrationRequired: false }
  }
}

const getCachedServicesContent = unstable_cache(
  async () => {
    const { content } = await getServicesContentWithMeta()
    return content
  },
  ['site-content-services'],
  { tags: ['site-content', 'site-content-services'], revalidate: 300 }
)

const getCachedAboutContent = unstable_cache(
  async () => {
    const { content } = await getAboutContentWithMeta()
    return content
  },
  ['site-content-about'],
  { tags: ['site-content', 'site-content-about'], revalidate: 300 }
)

export const getServicesContent = cache(async (): Promise<ServicesContent> => {
  return getCachedServicesContent()
})

export const getAboutContent = cache(async (): Promise<AboutContent> => {
  return getCachedAboutContent()
})
