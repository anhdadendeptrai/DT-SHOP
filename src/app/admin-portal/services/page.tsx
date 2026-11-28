'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MigrationNotice } from '@/components/admin/migration-notice'
import {
  DEFAULT_SERVICES_CONTENT,
  SERVICE_COLOR_OPTIONS,
  SERVICE_ICON_OPTIONS,
  getServiceThemeClasses,
} from '@/lib/site-content-data'
import { getServiceIcon } from '@/lib/service-icons'
import { formatCurrency, toSlug } from '@/lib/utils'
import type { ServiceItem, ServicesContent } from '@/types'
import {
  Briefcase,
  PlusCircle,
  Edit,
  Trash2,
  Save,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  RotateCcw,
} from 'lucide-react'

function createEmptyService(): ServiceItem {
  return {
    slug: '',
    name: '',
    short_description: '',
    description: '',
    price_from: 499000,
    price_label: null,
    icon: 'globe',
    color_theme: 'primary',
    is_active: true,
    features: ['Tư vấn giải pháp chi tiết', 'Hỗ trợ kỹ thuật tận tâm'],
    process: [
      { step: 1, title: 'Tư vấn & Lên kế hoạch', desc: 'Tiếp nhận yêu cầu và đề xuất phương án.' },
      { step: 2, title: 'Triển khai & Bàn giao', desc: 'Hoàn thiện sản phẩm và bàn giao đúng hạn.' },
    ],
  }
}

export default function AdminServicesPage() {
  const [content, setContent] = useState<ServicesContent>(DEFAULT_SERVICES_CONTENT)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [migrationRequired, setMigrationRequired] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Modal state for editing/adding a service item
  const [showModal, setShowModal] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [draft, setDraft] = useState<ServiceItem>(createEmptyService())
  const [featuresText, setFeaturesText] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)

  const loadContent = async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/admin/content?key=services')
      const json = await res.json()
      if (!res.ok) {
        setErrorMsg(json.error || 'Không thể tải cấu hình dịch vụ')
        return
      }
      if (json.data) setContent(json.data)
      setMigrationRequired(Boolean(json.migrationRequired))
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadContent()
  }, [])

  const persistContent = async (nextContent: ServicesContent, successMessage?: string) => {
    setSaving(true)
    setErrorMsg(null)
    setToast(null)
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'services', data: nextContent }),
      })
      const json = await res.json()
      if (!res.ok) {
        if (json.migrationRequired) setMigrationRequired(true)
        setErrorMsg(json.error || 'Không thể lưu thông tin dịch vụ')
        return false
      }
      if (json.data) setContent(json.data)
      setMigrationRequired(false)
      setToast(successMessage || json.message || 'Đã lưu thông tin Dịch vụ thành công!')
      return true
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleSavePageHeaders = async (e: React.FormEvent) => {
    e.preventDefault()
    await persistContent(content)
  }

  const handleResetDefaults = async () => {
    if (!confirm('Khôi phục toàn bộ thông tin Dịch vụ về nội dung mặc định ban đầu?')) return
    setSaving(true)
    setErrorMsg(null)
    setToast(null)
    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_defaults', key: 'services' }),
      })
      const json = await res.json()
      if (!res.ok) {
        if (json.migrationRequired) setMigrationRequired(true)
        setErrorMsg(json.error || 'Không thể khôi phục mặc định')
        return
      }
      if (json.data) setContent(json.data)
      setMigrationRequired(false)
      setToast(json.message || 'Đã khôi phục mặc định!')
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  const openAddModal = () => {
    const empty = createEmptyService()
    setEditingIndex(null)
    setDraft(empty)
    setFeaturesText(empty.features.join('\n'))
    setSlugTouched(false)
    setModalError(null)
    setShowModal(true)
  }

  const openEditModal = (idx: number) => {
    const target = content.items[idx]
    setEditingIndex(idx)
    setDraft({
      ...target,
      features: [...(target.features || [])],
      process: (target.process || []).map((s) => ({ ...s })),
    })
    setFeaturesText((target.features || []).join('\n'))
    setSlugTouched(true)
    setModalError(null)
    setShowModal(true)
  }

  const handleSaveServiceModal = async (e: React.FormEvent) => {
    e.preventDefault()
    setModalError(null)

    const cleanSlug = toSlug(draft.slug || draft.name)
    if (cleanSlug.length < 2) {
      setModalError('Slug dịch vụ cần ít nhất 2 ký tự chữ/số.')
      return
    }

    const duplicateIdx = content.items.findIndex(
      (item, i) => item.slug === cleanSlug && i !== editingIndex
    )
    if (duplicateIdx !== -1) {
      setModalError(`Slug "${cleanSlug}" đã được sử dụng bởi dịch vụ khác.`)
      return
    }

    const features = featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const cleanProcess = draft.process
      .filter((s) => s.title.trim() || s.desc.trim())
      .map((s, i) => ({
        step: i + 1,
        title: s.title.trim() || `Bước ${i + 1}`,
        desc: s.desc.trim() || 'Đang cập nhật',
      }))

    const updatedItem: ServiceItem = {
      ...draft,
      slug: cleanSlug,
      name: draft.name.trim(),
      short_description: draft.short_description.trim(),
      description: draft.description.trim(),
      price_label: draft.price_label?.trim() ? draft.price_label.trim() : null,
      price_from: draft.price_label?.trim()
        ? draft.price_from
        : draft.price_from !== null && !Number.isNaN(Number(draft.price_from))
        ? Number(draft.price_from)
        : 0,
      features,
      process: cleanProcess,
    }

    const nextItems = [...content.items]
    if (editingIndex === null) {
      nextItems.push(updatedItem)
    } else {
      nextItems[editingIndex] = updatedItem
    }

    const nextContent = { ...content, items: nextItems }
    const ok = await persistContent(
      nextContent,
      editingIndex === null
        ? 'Đã thêm dịch vụ mới thành công!'
        : 'Đã cập nhật thông tin dịch vụ!'
    )
    if (ok) {
      setShowModal(false)
    } else {
      setModalError('Không thể lưu vào cơ sở dữ liệu. Xem thông báo lỗi phía trên.')
    }
  }

  const handleDeleteService = async (idx: number) => {
    if (content.items.length <= 1) {
      setErrorMsg('Cần giữ lại ít nhất 1 dịch vụ.')
      return
    }
    const target = content.items[idx]
    if (!confirm(`Xóa dịch vụ "${target.name}"?`)) return

    const nextItems = content.items.filter((_, i) => i !== idx)
    await persistContent({ ...content, items: nextItems }, 'Đã xóa dịch vụ!')
  }

  const handleMoveService = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction
    if (targetIdx < 0 || targetIdx >= content.items.length) return
    const nextItems = [...content.items]
    const [moved] = nextItems.splice(idx, 1)
    nextItems.splice(targetIdx, 0, moved)
    await persistContent({ ...content, items: nextItems }, 'Đã cập nhật thứ tự dịch vụ!')
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground text-xs">
        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
        Đang tải thông tin dịch vụ...
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2.5">
            <Briefcase className="h-6 w-6 text-primary" />
            Quản lý Dịch vụ
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Chỉnh sửa tiêu đề, danh sách dịch vụ, giá tham khảo, tính năng và quy trình làm việc hiển thị trên Trang chủ &amp; trang Dịch vụ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <a href="/services" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5" />
              Xem trang Dịch vụ
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            disabled={saving}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Khôi phục mặc định
          </Button>
          <Button size="sm" onClick={openAddModal} className="gap-1.5">
            <PlusCircle className="h-4 w-4" />
            Thêm dịch vụ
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

      {/* Tiêu đề & Mô tả chung */}
      <Card className="border-border bg-white dark:bg-surface">
        <CardHeader className="p-5 pb-3 border-b border-border">
          <CardTitle className="text-sm font-bold">Tiêu đề mục Dịch vụ</CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={handleSavePageHeaders} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Nhãn nhỏ (Trang chủ):</label>
                <Input
                  value={content.home_eyebrow}
                  onChange={(e) => setContent({ ...content, home_eyebrow: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Tiêu đề lớn (Trang chủ):</label>
                <Input
                  value={content.home_title}
                  onChange={(e) => setContent({ ...content, home_title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Nhãn nhỏ (Trang /services):</label>
                <Input
                  value={content.page_eyebrow}
                  onChange={(e) => setContent({ ...content, page_eyebrow: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">Tiêu đề lớn (Trang /services):</label>
                <Input
                  value={content.page_title}
                  onChange={(e) => setContent({ ...content, page_title: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Mô tả đầu trang /services:</label>
              <Textarea
                rows={2}
                value={content.page_subtitle}
                onChange={(e) => setContent({ ...content, page_subtitle: e.target.value })}
                required
              />
            </div>

            <Button type="submit" disabled={saving} size="sm" className="gap-1.5">
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Đang lưu...' : 'Lưu tiêu đề'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Danh sách các gói dịch vụ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {content.items.map((service, idx) => {
          const Icon = getServiceIcon(service.icon)
          const theme = getServiceThemeClasses(service.color_theme)
          return (
            <Card key={service.slug} className="border-border bg-white dark:bg-surface">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${theme.bgClass}`}
                    >
                      <Icon className={`h-5 w-5 ${theme.textClass}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm text-foreground">{service.name}</strong>
                        {service.is_active ? (
                          <Badge variant="success" className="text-[10px]">
                            Hiển thị
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px]">
                            Đang ẩn
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-muted-foreground block">
                        /services/{service.slug}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      disabled={idx === 0 || saving}
                      onClick={() => handleMoveService(idx, -1)}
                      title="Đưa lên"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      disabled={idx === content.items.length - 1 || saving}
                      onClick={() => handleMoveService(idx, 1)}
                      title="Đưa xuống"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      onClick={() => openEditModal(idx)}
                      title="Chỉnh sửa dịch vụ"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-red-500 hover:text-red-600"
                      disabled={saving}
                      onClick={() => handleDeleteService(idx)}
                      title="Xóa dịch vụ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                  {service.short_description}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                  <span className="font-bold text-primary">
                    {service.price_label
                      ? service.price_label
                      : service.price_from !== null
                      ? `Từ ${formatCurrency(service.price_from)}`
                      : 'Liên hệ'}
                  </span>
                  <span className="text-muted-foreground">
                    {service.features.length} tính năng • {service.process.length} bước quy trình
                  </span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Modal thêm/sửa dịch vụ */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-surface border border-border w-full max-w-3xl rounded-3xl p-6 md:p-8 space-y-5 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold text-foreground">
                {editingIndex !== null ? 'Chỉnh sửa dịch vụ' : 'Thêm dịch vụ mới'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSaveServiceModal} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Tên dịch vụ *</label>
                  <Input
                    value={draft.name}
                    onChange={(e) => {
                      const val = e.target.value
                      setDraft((prev) => ({
                        ...prev,
                        name: val,
                        slug: editingIndex === null && !slugTouched ? toSlug(val) : prev.slug,
                      }))
                    }}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Slug đường dẫn *</label>
                  <Input
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setDraft({ ...draft, slug: e.target.value })
                    }}
                    placeholder="website, mobile-app..."
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Giá từ (VNĐ)</label>
                  <Input
                    type="number"
                    min={0}
                    value={draft.price_from ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        price_from: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    placeholder="299000"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Hoặc nhãn giá chữ</label>
                  <Input
                    value={draft.price_label || ''}
                    onChange={(e) =>
                      setDraft({ ...draft, price_label: e.target.value || null })
                    }
                    placeholder="VD: Liên hệ (để trống nếu dùng giá số)"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Biểu tượng</label>
                  <select
                    value={draft.icon}
                    onChange={(e) => setDraft({ ...draft, icon: e.target.value as any })}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-surface dark:bg-dark text-foreground"
                  >
                    {SERVICE_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Màu sắc</label>
                  <select
                    value={draft.color_theme}
                    onChange={(e) => setDraft({ ...draft, color_theme: e.target.value as any })}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-surface dark:bg-dark text-foreground"
                  >
                    {SERVICE_COLOR_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">
                  Mô tả ngắn (hiển thị trên Trang chủ) *
                </label>
                <Input
                  value={draft.short_description}
                  onChange={(e) => setDraft({ ...draft, short_description: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">
                  Mô tả chi tiết (hiển thị trên trang Dịch vụ &amp; trang Chi tiết) *
                </label>
                <Textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">
                  Danh sách tính năng (mỗi dòng 1 mục)
                </label>
                <Textarea
                  rows={5}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  className="font-mono text-xs"
                  placeholder="Thiết kế UI/UX chuyên nghiệp&#10;Responsive mọi thiết bị"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-foreground">Quy trình làm việc</label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        process: [
                          ...prev.process,
                          { step: prev.process.length + 1, title: '', desc: '' },
                        ],
                      }))
                    }
                    className="h-7 text-xs gap-1"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Thêm bước
                  </Button>
                </div>
                <div className="space-y-2">
                  {draft.process.map((step, sIdx) => (
                    <div
                      key={sIdx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-surface dark:bg-dark"
                    >
                      <span className="sm:col-span-1 font-bold text-center text-primary">
                        #{sIdx + 1}
                      </span>
                      <Input
                        className="sm:col-span-4"
                        placeholder="Tiêu đề bước"
                        value={step.title}
                        onChange={(e) => {
                          const next = [...draft.process]
                          next[sIdx] = { ...next[sIdx], title: e.target.value }
                          setDraft({ ...draft, process: next })
                        }}
                      />
                      <Input
                        className="sm:col-span-6"
                        placeholder="Mô tả bước"
                        value={step.desc}
                        onChange={(e) => {
                          const next = [...draft.process]
                          next[sIdx] = { ...next[sIdx], desc: e.target.value }
                          setDraft({ ...draft, process: next })
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="sm:col-span-1 h-8 w-8 p-0 text-red-500"
                        onClick={() => {
                          const next = draft.process.filter((_, i) => i !== sIdx)
                          setDraft({ ...draft, process: next })
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={draft.is_active}
                    onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span>Hiển thị dịch vụ này công khai trên website</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                  Hủy
                </Button>
                <Button type="submit" loading={saving}>
                  Lưu dịch vụ
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
