'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Key,
  PlusCircle,
  Search,
  Lock,
  Unlock,
  RotateCcw,
  CalendarPlus,
  Copy,
  Check,
  Eye,
  EyeOff,
  Download,
  RefreshCw,
} from 'lucide-react'

const DURATION_PRESETS = [
  { label: '1 ngày', days: 1 },
  { label: '7 ngày', days: 7 },
  { label: '30 ngày (1 tháng)', days: 30 },
  { label: '90 ngày', days: 90 },
  { label: '365 ngày (1 năm)', days: 365 },
  { label: 'Vĩnh viễn', days: 0 },
]

export default function AdminKeysPage() {
  const [licenses, setLicenses] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Reveal & Copy State per row
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Generate Modal State
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [selectedProductId, setSelectedProductId] = useState('')
  const [durationDays, setDurationDays] = useState<number>(30)
  const [maxDevices, setMaxDevices] = useState<number>(1)
  const [quantity, setQuantity] = useState<number>(1)
  const [notes, setNotes] = useState<string>('')
  const [generating, setGenerating] = useState(false)
  const [generatedResult, setGeneratedResult] = useState<any[] | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)

  // Extend Modal State
  const [extendTarget, setExtendTarget] = useState<any | null>(null)
  const [extendDays, setExtendDays] = useState<number>(30)

  const loadKeys = async () => {
    setLoading(true)
    try {
      const res = await fetch(
        `/api/admin/keys?search=${encodeURIComponent(search)}&status=${statusFilter}`
      )
      const data = await res.json()
      if (data.licenses) {
        setLicenses(data.licenses)
      }
    } catch (err) {
      console.error('Lỗi tải keys:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadProductsForModal = async () => {
    if (products.length > 0) return
    try {
      const res = await fetch('/api/admin/products')
      const data = await res.json()
      if (data.products) {
        setProducts(data.products)
        if (data.products.length > 0) {
          setSelectedProductId(data.products[0].id)
        }
      }
    } catch {}
  }

  useEffect(() => {
    loadKeys()
  }, [statusFilter])

  const handleToggleStatus = async (licenseId: string) => {
    try {
      const res = await fetch('/api/admin/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ license_id: licenseId, action: 'toggle_status' }),
      })
      if (res.ok) loadKeys()
    } catch {}
  }

  const handleExtendSubmit = async () => {
    if (!extendTarget || extendDays <= 0) return
    try {
      const res = await fetch('/api/admin/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          license_id: extendTarget.id,
          action: 'extend',
          extend_days: Number(extendDays),
        }),
      })
      if (res.ok) {
        setExtendTarget(null)
        loadKeys()
      }
    } catch {}
  }

  const handleResetDevices = async (licenseId: string) => {
    if (!confirm('Xóa toàn bộ máy tính đã kích hoạt của key này để khách đăng nhập máy mới?')) return
    try {
      const res = await fetch('/api/admin/keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ license_id: licenseId, action: 'reset_devices' }),
      })
      if (res.ok) loadKeys()
    } catch {}
  }

  const handleGenerateKeys = async () => {
    if (!selectedProductId) return
    setGenerating(true)
    try {
      const res = await fetch('/api/admin/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: selectedProductId,
          duration_days: Number(durationDays),
          max_devices: Number(maxDevices),
          quantity: Number(quantity),
          notes: notes.trim() || null,
        }),
      })
      const data = await res.json()
      if (data.success && data.keys) {
        setGeneratedResult(data.keys)
        loadKeys()
      } else {
        alert(data.error || 'Lỗi khi sinh key')
      }
    } catch {
      alert('Lỗi kết nối máy chủ')
    } finally {
      setGenerating(false)
    }
  }

  const copySingle = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCopyAllGenerated = () => {
    if (!generatedResult) return
    navigator.clipboard.writeText(generatedResult.map((k) => k.full_key).join('\n'))
    setCopiedAll(true)
    setTimeout(() => setCopiedAll(false), 2000)
  }

  const handleExportCSV = () => {
    if (!generatedResult || generatedResult.length === 0) return
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Index,License Key,Prefix\n' +
      generatedResult.map((k, i) => `${i + 1},${k.full_key},${k.key_prefix}`).join('\n')
    const link = document.createElement('a')
    link.setAttribute('href', encodeURI(csvContent))
    link.setAttribute('download', `dt-shop-keys-${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">Quản lý & Tạo License Keys</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Key lưu mã hóa an toàn trong database; hạn dùng tự động tính từ lúc khách nhập key lần đầu vào tool.
          </p>
        </div>

        <Button
          onClick={() => {
            setGeneratedResult(null)
            setShowGenerateModal(true)
            loadProductsForModal()
          }}
          className="gap-2 shadow-sm"
        >
          <PlusCircle className="h-4 w-4" />
          Tạo key mới
        </Button>
      </div>

      {/* Filter & Search */}
      <Card className="border-border bg-white dark:bg-surface">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              loadKeys()
            }}
            className="flex-1 w-full flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo mã key, tên tool, tên khách hoặc ghi chú..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10 text-xs"
              />
            </div>
            <Button type="submit" size="sm" className="h-10 px-4">
              Tìm
            </Button>
          </form>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-3 rounded-lg border border-border bg-surface dark:bg-dark text-foreground text-xs font-semibold"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="unused">Chưa dùng</option>
              <option value="active">Đang dùng</option>
              <option value="expired">Hết hạn</option>
              <option value="locked">Đã khóa</option>
            </select>

            <Button variant="outline" size="sm" onClick={loadKeys} className="h-10 px-3">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danh sách Key */}
      <Card className="border-border bg-white dark:bg-surface shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface dark:bg-dark border-b border-border font-bold uppercase text-muted-foreground">
              <tr>
                <th className="p-3.5">License Key</th>
                <th className="p-3.5">Tool</th>
                <th className="p-3.5">Thời hạn</th>
                <th className="p-3.5">Trạng thái</th>
                <th className="p-3.5">Khách / Ghi chú</th>
                <th className="p-3.5">Ngày tạo</th>
                <th className="p-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {licenses.length > 0 ? (
                licenses.map((lic) => {
                  const isRevealed = Boolean(revealedKeys[lic.id])
                  const st = lic.display_status || 'active'
                  const isLocked = st === 'locked'
                  const keyDisplay = isRevealed && lic.full_key ? lic.full_key : lic.key_prefix

                  return (
                    <tr key={lic.id} className="hover:bg-surface/50 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-foreground">
                            {keyDisplay}
                          </span>
                          {lic.full_key && (
                            <>
                              <button
                                onClick={() =>
                                  setRevealedKeys((prev) => ({
                                    ...prev,
                                    [lic.id]: !prev[lic.id],
                                  }))
                                }
                                title={isRevealed ? 'Ẩn key' : 'Hiện key'}
                                className="p-1 rounded hover:bg-surface text-muted-foreground hover:text-foreground"
                              >
                                {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </button>
                              <button
                                onClick={() => copySingle(lic.id, lic.full_key)}
                                title="Sao chép key"
                                className="p-1 rounded hover:bg-surface text-muted-foreground hover:text-primary"
                              >
                                {copiedId === lic.id ? (
                                  <Check className="h-3.5 w-3.5 text-green-500" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">
                          Thiết bị: {lic.activations?.length || 0} / {lic.max_devices} máy
                        </div>
                      </td>

                      <td className="p-3.5">
                        <strong className="text-foreground block">{lic.products?.name || 'Tool'}</strong>
                      </td>

                      <td className="p-3.5">
                        {lic.duration_days === 0 ? (
                          <span className="font-bold text-green-600 dark:text-green-400">Vĩnh viễn</span>
                        ) : lic.expires_at ? (
                          <div>
                            <strong className="text-foreground block">{formatDate(lic.expires_at)}</strong>
                            <span className="text-[10px] text-muted-foreground">
                              ({lic.duration_days} ngày)
                            </span>
                          </div>
                        ) : (
                          <div>
                            <strong className="text-foreground block">{lic.duration_days} ngày</strong>
                            <span className="text-[10px] text-muted-foreground">
                              Tính từ lúc nhập tool
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="p-3.5">
                        {st === 'locked' ? (
                          <Badge variant="destructive">Đã khóa</Badge>
                        ) : st === 'expired' ? (
                          <Badge variant="warning">Hết hạn</Badge>
                        ) : st === 'unused' ? (
                          <Badge variant="secondary">Chưa dùng</Badge>
                        ) : (
                          <Badge variant="success">Đang dùng</Badge>
                        )}
                      </td>

                      <td className="p-3.5">
                        {lic.profiles ? (
                          <div>
                            <strong className="text-foreground block">{lic.profiles.full_name || 'Khách'}</strong>
                            <span className="text-[11px] text-muted-foreground">{lic.profiles.email}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic">Chưa gắn tài khoản</span>
                        )}
                        {lic.notes && (
                          <div className="text-[11px] text-primary font-medium mt-0.5">
                            Ghi chú: {lic.notes}
                          </div>
                        )}
                      </td>

                      <td className="p-3.5 text-muted-foreground">
                        {formatDate(lic.created_at)}
                      </td>

                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            title={isLocked ? 'Mở khóa key' : 'Khóa key'}
                            onClick={() => handleToggleStatus(lic.id)}
                          >
                            {isLocked ? (
                              <Unlock className="h-3.5 w-3.5 text-green-600" />
                            ) : (
                              <Lock className="h-3.5 w-3.5 text-red-500" />
                            )}
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-blue-500"
                            title="Gia hạn thêm ngày"
                            onClick={() => {
                              setExtendTarget(lic)
                              setExtendDays(30)
                            }}
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-amber-500"
                            title="Reset máy khi khách đổi máy"
                            onClick={() => handleResetDevices(lic.id)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    Chưa có License Key nào phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Tạo Key */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white dark:bg-surface border border-border w-full max-w-2xl rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">Tạo License Key theo thời hạn</h3>
                <p className="text-xs text-muted-foreground">
                  Hạn dùng được tính kể từ lúc khách NHẬP KEY LẦN ĐẦU vào tool, không tính từ lúc tạo.
                </p>
              </div>
              <button
                onClick={() => {
                  setShowGenerateModal(false)
                  setGeneratedResult(null)
                }}
                className="text-muted-foreground hover:text-foreground font-bold"
              >
                ✕
              </button>
            </div>

            {!generatedResult ? (
              <div className="space-y-5">
                {/* 1. Chọn tool */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Chọn Tool:</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-surface dark:bg-dark text-foreground text-xs font-semibold"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (v{p.version})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Chọn thời hạn + Tự nhập số ngày */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-foreground block">
                    Thời hạn sử dụng (tính từ lúc khách nhập vào tool):
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset.days}
                        type="button"
                        onClick={() => setDurationDays(preset.days)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          durationDays === preset.days
                            ? 'bg-primary text-white border-primary'
                            : 'bg-surface border-border text-foreground hover:border-primary/40'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-muted-foreground">Hoặc tự nhập số ngày:</span>
                    <Input
                      type="number"
                      min={0}
                      max={36500}
                      value={durationDays}
                      onChange={(e) => setDurationDays(Math.max(0, Number(e.target.value)))}
                      className="w-28 h-9 text-xs font-bold"
                    />
                    <span className="text-[11px] text-muted-foreground">
                      (0 = Vĩnh viễn)
                    </span>
                  </div>
                </div>

                {/* 3. Số máy & Số lượng */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Số máy được dùng:</label>
                    <Input
                      type="number"
                      min={1}
                      max={999}
                      value={maxDevices}
                      onChange={(e) => setMaxDevices(Math.max(1, Number(e.target.value)))}
                      className="h-10 text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Số lượng key cần tạo (1 – 100):</label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Math.min(100, Number(e.target.value))))}
                      className="h-10 text-xs font-bold"
                    />
                  </div>
                </div>

                {/* 4. Ghi chú */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">
                    Ghi chú (tên khách, &quot;tặng&quot;, v.v.):
                  </label>
                  <Input
                    placeholder="Ví dụ: Anh Nam Zalo - tặng test 1 ngày"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="h-10 text-xs"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                  <Button variant="outline" onClick={() => setShowGenerateModal(false)}>
                    Hủy bỏ
                  </Button>
                  <Button onClick={handleGenerateKeys} disabled={generating} className="gap-2">
                    <Key className="h-4 w-4" />
                    {generating ? 'Đang tạo...' : `Tạo ${quantity} Key`}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-green-50 border border-green-200 dark:bg-green-950/20 dark:border-green-800 flex items-center justify-between text-xs text-green-700 dark:text-green-400">
                  <span>
                    ✓ Đã tạo <strong>{generatedResult.length}</strong> key ({durationDays === 0 ? 'Vĩnh viễn' : `${durationDays} ngày`}, {maxDevices} máy)!
                  </span>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={handleCopyAllGenerated}>
                      {copiedAll ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedAll ? 'Đã chép' : 'Sao chép tất cả'}
                    </Button>
                    <Button size="sm" className="h-7 text-xs gap-1" onClick={handleExportCSV}>
                      <Download className="h-3 w-3" />
                      CSV
                    </Button>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto rounded-xl border border-border p-3 space-y-1.5 font-mono text-xs bg-surface dark:bg-dark">
                  {generatedResult.map((k, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-white dark:hover:bg-surface"
                    >
                      <div>
                        <span className="text-muted-foreground mr-2">#{idx + 1}</span>
                        <strong className="text-primary font-bold tracking-wider select-all">
                          {k.full_key}
                        </strong>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs gap-1"
                        onClick={() => copySingle(`gen-${idx}`, k.full_key)}
                      >
                        {copiedId === `gen-${idx}` ? (
                          <Check className="h-3.5 w-3.5 text-green-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Sao chép
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    onClick={() => {
                      setGeneratedResult(null)
                      setShowGenerateModal(false)
                    }}
                  >
                    Hoàn tất & Đóng
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Gia hạn */}
      {extendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-surface border border-border w-full max-w-sm rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-base text-foreground">Gia hạn License Key</h3>
            <p className="text-xs text-muted-foreground">
              Key: <span className="font-mono font-bold text-foreground">{extendTarget.key_prefix}</span>
            </p>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Số ngày cộng thêm:</label>
              <Input
                type="number"
                min={1}
                value={extendDays}
                onChange={(e) => setExtendDays(Math.max(1, Number(e.target.value)))}
                className="h-10 text-xs font-bold"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setExtendTarget(null)} className="flex-1">
                Hủy
              </Button>
              <Button onClick={handleExtendSubmit} className="flex-1">
                Xác nhận gia hạn
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
