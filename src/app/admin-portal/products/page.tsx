'use client'

import { useState, useEffect } from 'react'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Package,
  PlusCircle,
  Edit,
  Trash2,
  Check,
  Download,
  Sparkles,
  ExternalLink,
  RefreshCw,
} from 'lucide-react'

function toSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<any | null>(null)
  const [slugTouched, setSlugTouched] = useState(false)

  // Form State
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [shortDesc, setShortDesc] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<'mmo-tool' | 'source-code' | 'template'>('mmo-tool')
  const [version, setVersion] = useState('1.0.0')
  const [downloadUrl, setDownloadUrl] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [isFree, setIsFree] = useState(false)
  const [saving, setSaving] = useState(false)

  // Plans form state
  const [plans, setPlans] = useState<
    Array<{ name: string; price: number; duration_days: number; max_devices: number }>
  >([
    { name: 'Gói 7 ngày', price: 99000, duration_days: 7, max_devices: 1 },
    { name: 'Gói 30 ngày', price: 299000, duration_days: 30, max_devices: 1 },
    { name: 'Gói 1 năm', price: 899000, duration_days: 365, max_devices: 2 },
    { name: 'Gói Vĩnh viễn', price: 1799000, duration_days: 0, max_devices: 3 },
  ])

  const loadProducts = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/products')
      const data = await res.json()
      if (data.products) {
        setProducts(data.products)
      }
    } catch {} finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  const handleOpenAdd = () => {
    setEditingProduct(null)
    setSlugTouched(false)
    setName('')
    setSlug('')
    setShortDesc('')
    setDescription('')
    setCategory('mmo-tool')
    setVersion('1.0.0')
    setDownloadUrl('')
    setIsActive(true)
    setIsFree(false)
    setPlans([
      { name: 'Gói 7 ngày', price: 99000, duration_days: 7, max_devices: 1 },
      { name: 'Gói 30 ngày', price: 299000, duration_days: 30, max_devices: 1 },
      { name: 'Gói 1 năm', price: 899000, duration_days: 365, max_devices: 2 },
      { name: 'Gói Vĩnh viễn', price: 1799000, duration_days: 0, max_devices: 3 },
    ])
    setShowModal(true)
  }

  const handleOpenEdit = (p: any) => {
    setEditingProduct(p)
    setName(p.name)
    setSlug(p.slug)
    setShortDesc(p.short_desc || '')
    setDescription(p.description || '')
    setCategory(p.category)
    setVersion(p.version)
    setDownloadUrl(p.download_url || '')
    setIsActive(p.is_active)
    setIsFree(p.is_free)
    if (p.plans && p.plans.length > 0) {
      setPlans(
        p.plans.map((pl: any) => ({
          name: pl.name,
          price: pl.price,
          duration_days: pl.duration_days,
          max_devices: pl.max_devices,
        }))
      )
    }
    setShowModal(true)
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingProduct?.id,
          name,
          slug,
          short_desc: shortDesc,
          description,
          category,
          version,
          download_url: downloadUrl,
          is_active: isActive,
          is_free: isFree,
          plans: isFree ? [] : plans,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        alert(data.message)
        setShowModal(false)
        loadProducts()
      } else {
        alert(data.error || 'Lỗi khi lưu sản phẩm')
      }
    } catch {
      alert('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này cùng toàn bộ gói liên quan?')) return
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        loadProducts()
      } else {
        alert(data.error || 'Không thể xóa sản phẩm. Vui lòng thử lại.')
      }
    } catch {
      alert('Lỗi kết nối khi xóa sản phẩm.')
    }
  }

  const hasSeedProducts = products.some((p) => String(p.id).startsWith('00000000-0000-0000-0000-'))

  const handleClearSeedProducts = async () => {
    if (!confirm('Xóa toàn bộ các sản phẩm mẫu mặc định?')) return
    try {
      const res = await fetch('/api/admin/products?mode=clear_seed', { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        loadProducts()
      } else {
        alert(data.error || 'Không thể xóa sản phẩm mẫu.')
      }
    } catch {
      alert('Lỗi kết nối khi xóa sản phẩm mẫu.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">Quản lý Sản phẩm &amp; Tool</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Thêm mới, sửa thông tin mô tả, điều chỉnh giá các gói bản quyền và upload phiên bản.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasSeedProducts && (
            <Button variant="outline" onClick={handleClearSeedProducts} className="gap-2 text-red-600 border-red-200 hover:bg-red-50">
              <Trash2 className="h-4 w-4" />
              Xóa hết SP mẫu
            </Button>
          )}
          <Button onClick={handleOpenAdd} className="gap-2 shadow-sm">
            <PlusCircle className="h-4 w-4" />
            Thêm sản phẩm mới
          </Button>
        </div>
      </div>

      {/* Table of Products */}
      <Card className="border-border bg-white dark:bg-surface shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface dark:bg-dark border-b border-border font-bold uppercase text-muted-foreground">
              <tr>
                <th className="p-3.5">Tên sản phẩm</th>
                <th className="p-3.5">Danh mục</th>
                <th className="p-3.5">Phiên bản</th>
                <th className="p-3.5">Lượt tải</th>
                <th className="p-3.5">Gói bản quyền</th>
                <th className="p-3.5">Trạng thái</th>
                <th className="p-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {products.length > 0 ? (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-surface/50 transition-colors">
                    <td className="p-3.5">
                      <strong className="text-foreground text-sm block">{p.name}</strong>
                      <span className="text-[11px] font-mono text-muted-foreground">/{p.slug}</span>
                    </td>
                    <td className="p-3.5">
                      <Badge variant="secondary" className="capitalize">
                        {p.category}
                      </Badge>
                    </td>
                    <td className="p-3.5 font-bold text-foreground">
                      v{p.version}
                    </td>
                    <td className="p-3.5">
                      {p.downloads_count || 0} lượt
                    </td>
                    <td className="p-3.5">
                      {p.is_free ? (
                        <span className="text-green-600 font-bold">Miễn phí</span>
                      ) : (
                        <span>{p.plans?.length || 0} gói</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      {p.is_active ? (
                        <Badge variant="success">Đang bán</Badge>
                      ) : (
                        <Badge variant="secondary">Ẩn</Badge>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => handleOpenEdit(p)}
                          title="Sửa sản phẩm"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-600"
                          onClick={() => handleDelete(p.id)}
                          title="Xóa sản phẩm"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    Chưa có sản phẩm nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* MODAL THÊM / SỬA SẢN PHẨM */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in overflow-y-auto">
          <div className="bg-white dark:bg-surface border border-border w-full max-w-2xl rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold text-foreground">
                {editingProduct ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Tên sản phẩm *</label>
                  <Input
                    placeholder="VD: Tool Reup Video TikTok"
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value
                      setName(val)
                      if (!editingProduct && !slugTouched) {
                        setSlug(toSlug(val))
                      }
                    }}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Slug đường dẫn *</label>
                  <Input
                    placeholder="vd: tool-reup-video-tiktok"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setSlug(e.target.value)
                    }}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Danh mục</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-surface dark:bg-dark text-foreground"
                  >
                    <option value="mmo-tool">Tool MMO</option>
                    <option value="source-code">Source Code</option>
                    <option value="template">Template</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Phiên bản</label>
                  <Input value={version} onChange={(e) => setVersion(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Link tải về (File/GitHub)</label>
                  <Input value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">Mô tả ngắn</label>
                <Input value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} required />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">Mô tả chi tiết (Hỗ trợ Markdown)</label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="min-h-[100px]"
                  required
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span>Đang mở bán (Hiển thị trên Store)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={isFree}
                    onChange={(e) => setIsFree(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span>Miễn phí 100% (Không cần key)</span>
                </label>
              </div>

              {/* Bảng giá các gói bản quyền */}
              {!isFree && (
                <div className="pt-3 border-t border-border space-y-2">
                  <span className="font-bold text-foreground block">Các gói bản quyền (Plans):</span>
                  <div className="grid grid-cols-4 gap-2 px-2 text-[11px] font-semibold text-muted-foreground">
                    <span>Tên gói</span>
                    <span>Giá (VNĐ)</span>
                    <span>Số ngày (0 = vĩnh viễn)</span>
                    <span>Số máy tối đa</span>
                  </div>
                  <div className="space-y-2">
                    {plans.map((pl, idx) => (
                      <div key={idx} className="grid grid-cols-4 gap-2 items-center p-2 rounded-lg bg-surface dark:bg-dark">
                        <Input
                          placeholder="Tên gói"
                          value={pl.name}
                          onChange={(e) => {
                            const newPlans = [...plans]
                            newPlans[idx].name = e.target.value
                            setPlans(newPlans)
                          }}
                        />
                        <Input
                          type="number"
                          placeholder="Giá (VNĐ)"
                          value={pl.price}
                          onChange={(e) => {
                            const newPlans = [...plans]
                            newPlans[idx].price = Number(e.target.value)
                            setPlans(newPlans)
                          }}
                        />
                        <Input
                          type="number"
                          placeholder="Số ngày (0=vĩnh viễn)"
                          value={pl.duration_days}
                          onChange={(e) => {
                            const newPlans = [...plans]
                            newPlans[idx].duration_days = Number(e.target.value)
                            setPlans(newPlans)
                          }}
                        />
                        <Input
                          type="number"
                          placeholder="Tối đa máy"
                          value={pl.max_devices}
                          onChange={(e) => {
                            const newPlans = [...plans]
                            newPlans[idx].max_devices = Number(e.target.value)
                            setPlans(newPlans)
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                  Hủy
                </Button>
                <Button type="submit" loading={saving}>
                  Lưu sản phẩm
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
