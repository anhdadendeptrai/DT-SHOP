'use client'

import { useState, useEffect } from 'react'
import { formatDate, toSlug } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  PlusCircle,
  Edit,
  Trash2,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [seeding, setSeeding] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingPost, setEditingPost] = useState<any | null>(null)
  const [slugTouched, setSlugTouched] = useState(false)

  const [toast, setToast] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)

  // Form State
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [category, setCategory] = useState('Kiến thức')
  const [tagsInput, setTagsInput] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [published, setPublished] = useState(true)
  const [saving, setSaving] = useState(false)

  const loadPosts = async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/admin/blog')
      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data.error || 'Không thể tải danh sách bài viết')
        setPosts([])
        return
      }
      setPosts(data.posts || [])
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ khi tải bài viết')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPosts()
  }, [])

  const handleOpenAdd = () => {
    setEditingPost(null)
    setSlugTouched(false)
    setModalError(null)
    setTitle('')
    setSlug('')
    setCategory('Kiến thức')
    setTagsInput('')
    setCoverImage('')
    setExcerpt('')
    setContent('')
    setPublished(true)
    setShowModal(true)
  }

  const handleOpenEdit = (p: any) => {
    setEditingPost(p)
    setSlugTouched(true)
    setModalError(null)
    setTitle(p.title || '')
    setSlug(p.slug || '')
    setCategory(p.category || 'Kiến thức')
    setTagsInput(Array.isArray(p.tags) ? p.tags.join(', ') : '')
    setCoverImage(p.cover_image || '')
    setExcerpt(p.excerpt || '')
    setContent(p.content || '')
    setPublished(p.published !== false)
    setShowModal(true)
  }

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setModalError(null)
    setToast(null)
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      const res = await fetch('/api/admin/blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingPost?.id,
          title,
          slug,
          category,
          tags,
          cover_image: coverImage || null,
          excerpt,
          content,
          published,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setToast(data.message || 'Đã lưu bài viết thành công!')
        setShowModal(false)
        loadPosts()
      } else {
        setModalError(data.error || 'Lỗi khi lưu bài viết')
      }
    } catch {
      setModalError('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  const handleSeedDefaults = async () => {
    setSeeding(true)
    setErrorMsg(null)
    setToast(null)
    try {
      const res = await fetch('/api/admin/blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seed_defaults' }),
      })
      const data = await res.json()
      if (res.ok) {
        setToast(data.message || 'Đã nạp bài viết mẫu!')
        loadPosts()
      } else {
        setErrorMsg(data.error || 'Không thể nạp bài viết mẫu')
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setSeeding(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa bài viết này?')) return
    setErrorMsg(null)
    setToast(null)
    try {
      const res = await fetch(`/api/admin/blog?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setToast(data.message || 'Đã xóa bài viết')
        loadPosts()
      } else {
        setErrorMsg(data.error || 'Không thể xóa bài viết')
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">Quản lý Blog &amp; Bài viết</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Soạn thảo, chỉnh sửa và xuất bản các bài viết hiển thị trực tiếp trên trang Blog và Trang chủ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!loading && posts.length === 0 && (
            <Button
              variant="outline"
              onClick={handleSeedDefaults}
              disabled={seeding}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4 text-primary" />
              {seeding ? 'Đang nạp...' : 'Nạp 3 bài viết mẫu'}
            </Button>
          )}
          <Button onClick={handleOpenAdd} className="gap-2 shadow-sm">
            <PlusCircle className="h-4 w-4" />
            Viết bài mới
          </Button>
        </div>
      </div>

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

      <Card className="border-border bg-white dark:bg-surface shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface dark:bg-dark border-b border-border font-bold uppercase text-muted-foreground">
              <tr>
                <th className="p-3.5">Tiêu đề bài viết</th>
                <th className="p-3.5">Chuyên mục</th>
                <th className="p-3.5">Trạng thái</th>
                <th className="p-3.5">Ngày đăng</th>
                <th className="p-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                    Đang tải danh sách bài viết...
                  </td>
                </tr>
              ) : posts.length > 0 ? (
                posts.map((p) => (
                  <tr key={p.id} className="hover:bg-surface/50 transition-colors">
                    <td className="p-3.5">
                      <strong className="text-foreground text-sm block">{p.title}</strong>
                      <span className="text-[11px] font-mono text-muted-foreground">/blog/{p.slug}</span>
                    </td>
                    <td className="p-3.5">
                      <Badge variant="secondary">{p.category}</Badge>
                    </td>
                    <td className="p-3.5">
                      {p.published ? (
                        <Badge variant="success">Công khai</Badge>
                      ) : (
                        <Badge variant="secondary">Bản nháp</Badge>
                      )}
                    </td>
                    <td className="p-3.5 text-muted-foreground">
                      {formatDate(p.published_at || p.created_at)}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {p.published && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            asChild
                            title="Xem bài viết trên web"
                          >
                            <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => handleOpenEdit(p)}
                          title="Sửa bài viết"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-600"
                          onClick={() => handleDelete(p.id)}
                          title="Xóa bài viết"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground space-y-3">
                    <p>
                      Chưa có bài viết nào trong cơ sở dữ liệu. Bấm &quot;Viết bài mới&quot; hoặc nạp 3 bài viết mẫu để bắt đầu.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleSeedDefaults}
                      disabled={seeding}
                      className="gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      {seeding ? 'Đang nạp...' : 'Nạp 3 bài viết mẫu'}
                    </Button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* MODAL SOẠN BÀI VIẾT */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in overflow-y-auto">
          <div className="bg-white dark:bg-surface border border-border w-full max-w-2xl rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold text-foreground">
                {editingPost ? 'Chỉnh sửa bài viết' : 'Viết bài mới'}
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

            <form onSubmit={handleSavePost} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-foreground">Tiêu đề bài viết *</label>
                <Input
                  value={title}
                  onChange={(e) => {
                    const val = e.target.value
                    setTitle(val)
                    if (!editingPost && !slugTouched) {
                      setSlug(toSlug(val))
                    }
                  }}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Slug đường dẫn *</label>
                  <Input
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setSlug(e.target.value)
                    }}
                    placeholder="huong-dan-mmo-2026"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Chuyên mục</label>
                  <Input value={category} onChange={(e) => setCategory(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Tags (phân cách bởi dấu phẩy)</label>
                  <Input
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="mmo, facebook, ai"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Ảnh bìa (URL tùy chọn)</label>
                  <Input
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">Tóm tắt ngắn (Excerpt) *</label>
                <Input value={excerpt} onChange={(e) => setExcerpt(e.target.value)} required />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">Nội dung bài viết (Hỗ trợ Markdown) *</label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-[180px] font-mono text-xs"
                  required
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                  <span>Xuất bản công khai trên website</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                  Hủy
                </Button>
                <Button type="submit" loading={saving}>
                  Lưu bài viết
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
