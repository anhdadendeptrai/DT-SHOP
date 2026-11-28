'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  MessageSquare,
  Search,
  ExternalLink,
  CheckCircle2,
  PhoneCall,
  Save,
  RefreshCw,
} from 'lucide-react'

export default function AdminQuotesPage() {
  const [quotes, setQuotes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null)
  const [tempNotes, setTempNotes] = useState('')

  const loadQuotes = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/quotes')
      const data = await res.json()
      if (data.quotes) {
        setQuotes(data.quotes)
      }
    } catch {} finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadQuotes()
  }, [])

  const handleStatusChange = async (quoteId: string, newStatus: string) => {
    try {
      const res = await fetch('/api/admin/quotes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quote_id: quoteId, status: newStatus }),
      })
      if (res.ok) {
        loadQuotes()
      }
    } catch {}
  }

  const handleSaveNotes = async (quoteId: string) => {
    try {
      const res = await fetch('/api/admin/quotes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quote_id: quoteId, admin_notes: tempNotes }),
      })
      if (res.ok) {
        setEditingNotesId(null)
        loadQuotes()
      }
    } catch {}
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">Yêu cầu Báo giá Dịch vụ</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Quản lý các lead khách hàng gửi từ form báo giá lập trình web, app và AI.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadQuotes} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Làm mới
        </Button>
      </div>

      <div className="space-y-4">
        {quotes.length > 0 ? (
          quotes.map((q) => (
            <Card key={q.id} className="border-border bg-white dark:bg-surface shadow-sm">
              <CardContent className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold">
                      {q.full_name?.[0] || 'K'}
                    </div>
                    <div>
                      <strong className="text-base text-foreground block">{q.full_name}</strong>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(q.created_at)} • Dịch vụ: <strong>{q.service_slug}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-semibold">Trạng thái:</span>
                    <select
                      value={q.status}
                      onChange={(e) => handleStatusChange(q.id, e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-border bg-surface dark:bg-dark text-xs font-bold text-foreground"
                    >
                      <option value="new">Mới nhận</option>
                      <option value="contacted">Đã liên hệ</option>
                      <option value="closed">Đã chốt hợp đồng</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground block font-semibold">Liên hệ (Zalo / Email):</span>
                    <strong className="text-foreground text-sm block mt-0.5">{q.contact}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block font-semibold">Ngân sách dự kiến:</span>
                    <strong className="text-primary text-sm block mt-0.5">{q.budget}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block font-semibold">Thời hạn mong muốn:</span>
                    <strong className="text-foreground text-sm block mt-0.5">{q.deadline || 'Thỏa thuận'}</strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-surface dark:bg-dark border border-border text-xs space-y-1">
                  <span className="font-bold text-foreground uppercase tracking-wider text-[10px] block">
                    Mô tả yêu cầu dự án:
                  </span>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                    {q.description}
                  </p>
                </div>

                {/* Ghi chú của Admin */}
                <div className="pt-2">
                  {editingNotesId === q.id ? (
                    <div className="space-y-2">
                      <Textarea
                        value={tempNotes}
                        onChange={(e) => setTempNotes(e.target.value)}
                        placeholder="Nhập ghi chú trao đổi với khách, thỏa thuận giá..."
                        className="text-xs min-h-[70px]"
                      />
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingNotesId(null)}>
                          Hủy
                        </Button>
                        <Button size="sm" onClick={() => handleSaveNotes(q.id)} className="gap-1">
                          <Save className="h-3.5 w-3.5" />
                          Lưu ghi chú
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs p-2.5 rounded-lg border border-dashed border-border">
                      <span className="text-muted-foreground">
                        Ghi chú nội bộ: <strong className="text-foreground">{q.admin_notes || 'Chưa có ghi chú.'}</strong>
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        onClick={() => {
                          setEditingNotesId(q.id)
                          setTempNotes(q.admin_notes || '')
                        }}
                      >
                        Sửa ghi chú
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="p-12 text-center text-sm text-muted-foreground bg-white dark:bg-surface rounded-3xl border border-dashed border-border">
            Chưa có yêu cầu báo giá nào từ khách hàng.
          </div>
        )}
      </div>
    </div>
  )
}
