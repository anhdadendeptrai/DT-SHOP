'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MigrationNotice } from '@/components/admin/migration-notice'
import {
  DEFAULT_ABOUT_CONTENT,
  ABOUT_ICON_OPTIONS,
} from '@/lib/site-content-data'
import type { AboutContent } from '@/types'
import {
  Info,
  Save,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  Trash2,
  RotateCcw,
} from 'lucide-react'

export default function AdminAboutPage() {
  const [about, setAbout] = useState<AboutContent>(DEFAULT_ABOUT_CONTENT)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [migrationRequired, setMigrationRequired] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setErrorMsg(null)
      try {
        const res = await fetch('/api/admin/content?key=about')
        const json = await res.json()
        if (!res.ok) {
          setErrorMsg(json.error || 'Không thể tải nội dung trang Giới thiệu')
          return
        }
        if (json.data) setAbout(json.data)
        setMigrationRequired(Boolean(json.migrationRequired))
      } catch {
        setErrorMsg('Lỗi kết nối máy chủ')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrorMsg(null)
    setToast(null)

    const cleanedAbout: AboutContent = {
      ...about,
      story_paragraphs: about.story_paragraphs.map((p) => p.trim()).filter(Boolean),
      values: about.values.filter((v) => v.title.trim() && v.desc.trim()),
    }

    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'about', data: cleanedAbout }),
      })
      const json = await res.json()
      if (!res.ok) {
        if (json.migrationRequired) setMigrationRequired(true)
        setErrorMsg(json.error || 'Không thể lưu nội dung trang Giới thiệu')
        return
      }
      if (json.data) setAbout(json.data)
      setMigrationRequired(false)
      setToast(json.message || 'Đã lưu nội dung trang Giới thiệu!')
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefaults = async () => {
    if (!confirm('Khôi phục toàn bộ nội dung trang Giới thiệu về mặc định ban đầu?')) return
    setSaving(true)
    setErrorMsg(null)
    setToast(null)
    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_defaults', key: 'about' }),
      })
      const json = await res.json()
      if (!res.ok) {
        if (json.migrationRequired) setMigrationRequired(true)
        setErrorMsg(json.error || 'Không thể khôi phục mặc định')
        return
      }
      if (json.data) setAbout(json.data)
      setMigrationRequired(false)
      setToast(json.message || 'Đã khôi phục mặc định!')
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground text-xs">
        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
        Đang tải nội dung trang Giới thiệu...
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2.5">
            <Info className="h-6 w-6 text-primary" />
            Quản lý Trang Giới thiệu
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Chỉnh sửa toàn bộ nội dung phần mở đầu, câu chuyện thương hiệu, giá trị cốt lõi và lời kêu gọi tại trang /about.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <a href="/about" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5" />
              Xem trang Giới thiệu
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            disabled={saving}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Khôi phục mặc định
          </Button>
        </div>
      </div>

      <MigrationNotice visible={migrationRequired} />

      {toast && (
        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Hero Section */}
        <Card className="border-border bg-white dark:bg-surface">
          <CardHeader className="p-5 pb-3 border-b border-border">
            <CardTitle className="text-sm font-bold">1. Phần mở đầu (Hero)</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Nhãn (Badge):</label>
                <Input
                  value={about.badge}
                  onChange={(e) => setAbout({ ...about, badge: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Tiêu đề chính:</label>
                <Input
                  value={about.hero_title}
                  onChange={(e) => setAbout({ ...about, hero_title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Từ nhấn mạnh (màu đỏ):</label>
                <Input
                  value={about.hero_highlight}
                  onChange={(e) => setAbout({ ...about, hero_highlight: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Mô tả ngắn dưới tiêu đề:</label>
              <Textarea
                rows={3}
                value={about.hero_subtitle}
                onChange={(e) => setAbout({ ...about, hero_subtitle: e.target.value })}
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* Story Section */}
        <Card className="border-border bg-white dark:bg-surface">
          <CardHeader className="p-5 pb-3 border-b border-border flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold">2. Câu chuyện thương hiệu</CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setAbout({ ...about, story_paragraphs: [...about.story_paragraphs, ''] })
              }
              className="h-7 text-xs gap-1"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Thêm đoạn
            </Button>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Tiêu đề phần câu chuyện:</label>
              <Input
                value={about.story_title}
                onChange={(e) => setAbout({ ...about, story_title: e.target.value })}
                required
              />
            </div>

            <div className="space-y-3">
              {about.story_paragraphs.map((paragraph, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <Textarea
                    rows={3}
                    value={paragraph}
                    onChange={(e) => {
                      const next = [...about.story_paragraphs]
                      next[idx] = e.target.value
                      setAbout({ ...about, story_paragraphs: next })
                    }}
                    placeholder={`Đoạn văn ${idx + 1}...`}
                    required
                  />
                  {about.story_paragraphs.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-9 w-9 p-0 text-red-500 shrink-0"
                      onClick={() => {
                        const next = about.story_paragraphs.filter((_, i) => i !== idx)
                        setAbout({ ...about, story_paragraphs: next })
                      }}
                      title="Xóa đoạn này"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Core Values Section */}
        <Card className="border-border bg-white dark:bg-surface">
          <CardHeader className="p-5 pb-3 border-b border-border flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold">3. Giá trị cốt lõi</CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setAbout({
                  ...about,
                  values: [...about.values, { icon: 'sparkles', title: '', desc: '' }],
                })
              }
              className="h-7 text-xs gap-1"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Thêm thẻ giá trị
            </Button>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Tiêu đề mục Giá trị:</label>
              <Input
                value={about.values_title}
                onChange={(e) => setAbout({ ...about, values_title: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {about.values.map((val, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-surface dark:bg-dark border border-border space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={val.icon}
                      onChange={(e) => {
                        const next = [...about.values]
                        next[idx] = { ...next[idx], icon: e.target.value as any }
                        setAbout({ ...about, values: next })
                      }}
                      className="h-9 px-2.5 rounded-lg border border-border bg-white dark:bg-surface text-xs text-foreground flex-1"
                    >
                      {ABOUT_ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {about.values.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-red-500"
                        onClick={() => {
                          const next = about.values.filter((_, i) => i !== idx)
                          setAbout({ ...about, values: next })
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="Tiêu đề (VD: Sứ mệnh)"
                    value={val.title}
                    onChange={(e) => {
                      const next = [...about.values]
                      next[idx] = { ...next[idx], title: e.target.value }
                      setAbout({ ...about, values: next })
                    }}
                    required
                  />
                  <Textarea
                    rows={2}
                    placeholder="Mô tả..."
                    value={val.desc}
                    onChange={(e) => {
                      const next = [...about.values]
                      next[idx] = { ...next[idx], desc: e.target.value }
                      setAbout({ ...about, values: next })
                    }}
                    required
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* CTA Section */}
        <Card className="border-border bg-white dark:bg-surface">
          <CardHeader className="p-5 pb-3 border-b border-border">
            <CardTitle className="text-sm font-bold">4. Phần Kêu gọi hành động (CTA cuối trang)</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Tiêu đề CTA:</label>
                <Input
                  value={about.cta_title}
                  onChange={(e) => setAbout({ ...about, cta_title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Mô tả CTA:</label>
                <Input
                  value={about.cta_subtitle}
                  onChange={(e) => setAbout({ ...about, cta_subtitle: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Nút chính (trỏ về /store):</label>
                <Input
                  value={about.cta_primary_text}
                  onChange={(e) => setAbout({ ...about, cta_primary_text: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Nút phụ (trỏ về /services):</label>
                <Input
                  value={about.cta_secondary_text}
                  onChange={(e) => setAbout({ ...about, cta_secondary_text: e.target.value })}
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={saving} className="gap-2 px-6">
          <Save className="h-4 w-4" />
          {saving ? 'Đang lưu nội dung...' : 'Lưu trang Giới thiệu'}
        </Button>
      </form>
    </div>
  )
}
