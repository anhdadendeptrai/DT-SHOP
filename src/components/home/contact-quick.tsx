'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { MessageCircle, Mail, CheckCircle2 } from 'lucide-react'

interface ContactForm {
  name: string
  contact: string
  message: string
}

interface ContactQuickProps {
  zaloPhone?: string
  zaloUrl?: string
}

export function ContactQuick({ zaloPhone, zaloUrl }: ContactQuickProps) {
  const [form, setForm] = useState<ContactForm>({ name: '', contact: '', message: '' })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeZaloPhone = zaloPhone || process.env.NEXT_PUBLIC_ZALO_PHONE || '0981375108'
  const activeZaloUrl = zaloUrl || process.env.NEXT_PUBLIC_ZALO_URL || `https://zalo.me/${activeZaloPhone}`

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.contact.trim() || form.message.trim().length < 5) {
      setError('Vui lòng nhập đầy đủ họ tên, Zalo/Email và nội dung (ít nhất 5 ký tự).')
      return
    }
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.name.trim(),
          contact: form.contact.trim(),
          description: form.message.trim(),
          budget: 'negotiable',
          service_slug: 'lien-he-nhanh',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Không thể gửi tin nhắn. Vui lòng thử lại.')
        return
      }
      setSuccess(true)
      setForm({ name: '', contact: '', message: '' })
    } catch {
      setError('Có lỗi xảy ra. Vui lòng thử lại hoặc liên hệ trực tiếp qua Zalo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="py-16 md:py-24 bg-dark text-white">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left */}
          <div>
            <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-3">
              Liên hệ
            </p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Có câu hỏi?
              <br />
              <span className="text-primary">Hãy nhắn tin!</span>
            </h2>
            <p className="text-white/70 leading-relaxed mb-8">
              Chúng tôi phản hồi trong vòng 1 giờ trong giờ làm việc. Hoặc liên hệ trực tiếp:
            </p>
            <div className="space-y-4">
              <a
                href={activeZaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-white/80 hover:text-primary transition-colors"
              >
                <MessageCircle className="h-5 w-5 text-primary" />
                Zalo: {activeZaloPhone}
              </a>
              <a
                href="mailto:doductri735@gmail.com"
                className="flex items-center gap-3 text-white/80 hover:text-primary transition-colors"
              >
                <Mail className="h-5 w-5 text-primary" />
                doductri735@gmail.com
              </a>
            </div>
          </div>

          {/* Right – Form */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 md:p-8">
            {success ? (
              <div className="text-center py-8">
                <CheckCircle2 className="h-16 w-16 text-green-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">Đã gửi thành công!</h3>
                <p className="text-white/60 mb-6">
                  Chúng tôi sẽ liên hệ lại trong thời gian sớm nhất.
                </p>
                <Button variant="outline-white" onClick={() => setSuccess(false)}>
                  Gửi tin nhắn khác
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <Label className="text-white/80">Họ và tên</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Nguyễn Văn A"
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40 focus:border-primary"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-white/80">Zalo / Email</Label>
                  <Input
                    value={form.contact}
                    onChange={(e) => setForm({ ...form, contact: e.target.value })}
                    placeholder="0xxx xxx xxx hoặc email@example.com"
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40 focus:border-primary"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-white/80">Nội dung</Label>
                  <Textarea
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Bạn cần hỗ trợ gì?"
                    className="bg-white/10 border-white/20 text-white placeholder:text-white/40 focus:border-primary min-h-[120px]"
                    minLength={5}
                    required
                  />
                </div>
                {error && <p className="text-red-400 text-sm">{error}</p>}
                <Button type="submit" size="lg" className="w-full" loading={loading}>
                  Gửi tin nhắn
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
