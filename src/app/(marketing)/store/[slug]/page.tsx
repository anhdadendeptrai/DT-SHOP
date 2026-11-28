import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { fetchProductBySlugFromDb } from '@/lib/products-server'
import { PlanSelector } from '@/components/store/plan-selector'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  ChevronRight,
  ShieldCheck,
  Cpu,
  History,
  KeyRound,
  Download,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const product = await fetchProductBySlugFromDb(slug)

  if (!product) {
    return { title: 'Không tìm thấy sản phẩm' }
  }

  return {
    title: `${product.name} | Cửa hàng DT SHOP`,
    description: product.short_desc,
    openGraph: {
      title: `${product.name} - DT SHOP`,
      description: product.short_desc,
      type: 'website',
    },
  }
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params
  const product = await fetchProductBySlugFromDb(slug)

  if (!product) {
    notFound()
  }

  const categoryLabels: Record<string, string> = {
    'mmo-tool': 'Tool MMO',
    'source-code': 'Source Code',
    'template': 'Template',
  }

  return (
    <div className="bg-surface/30 dark:bg-dark min-h-screen py-10">
      <div className="container mx-auto px-4 md:px-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-foreground transition-colors">
            Trang chủ
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/store" className="hover:text-foreground transition-colors">
            Cửa hàng
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-medium truncate max-w-[200px] md:max-w-none">
            {product.name}
          </span>
        </nav>

        {/* Main Grid: Left Details, Right Purchase Box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left Column (8 cols) */}
          <div className="lg:col-span-7 space-y-8">
            {/* Header Box */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="text-xs font-semibold">
                  {categoryLabels[product.category] || product.category}
                </Badge>
                {product.is_free ? (
                  <Badge variant="success" className="text-xs font-semibold">
                    Miễn phí
                  </Badge>
                ) : (
                  <Badge variant="default" className="text-xs font-semibold">
                    Bản quyền theo key
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground font-medium">
                  Phiên bản {product.version}
                </span>
                {product.downloads_count > 0 && (
                  <span className="text-xs text-muted-foreground">
                    • {product.downloads_count} lượt tải
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground tracking-tight leading-tight">
                {product.name}
              </h1>

              <p className="text-base text-muted-foreground leading-relaxed">
                {product.short_desc}
              </p>
            </div>

            {/* Feature Highlights Card */}
            {product.features && product.features.length > 0 && (
              <Card className="border-border bg-white dark:bg-surface">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-2 text-primary font-bold text-base">
                    <Sparkles className="h-5 w-5" />
                    <h3>Tính năng nổi bật</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {product.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-sm">
                        <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span className="text-foreground">{feat}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Detailed Description */}
            <div className="bg-white dark:bg-surface p-6 md:p-8 rounded-2xl border border-border space-y-4">
              <h2 className="text-xl font-bold text-foreground">Giới thiệu chi tiết</h2>
              <div className="prose dark:prose-invert max-w-none text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
                {product.description}
              </div>
            </div>

            {/* System Requirements */}
            {product.requirements && (
              <Card className="border-border bg-white dark:bg-surface">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center gap-2 text-foreground font-bold text-base">
                    <Cpu className="h-5 w-5 text-primary" />
                    <h3>Yêu cầu hệ thống</h3>
                  </div>
                  <ul className="list-disc list-inside space-y-1.5 text-sm text-muted-foreground pt-1">
                    {product.requirements.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Activation Guide */}
            <Card className="border-border bg-white dark:bg-surface">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center gap-2 text-foreground font-bold text-base">
                  <KeyRound className="h-5 w-5 text-primary" />
                  <h3>Quy trình mua và kích hoạt key</h3>
                </div>
                <div className="space-y-3 text-sm text-muted-foreground pt-1">
                  <p>
                    1. <strong>Chọn gói</strong> bản quyền và bấm <em>Mua ngay</em> (đăng nhập Google nếu chưa đăng nhập).
                  </p>
                  <p>
                    2. <strong>Mở Zalo</strong> bằng mã QR hoặc nút mở nhanh, gửi tin nhắn kèm <strong>Mã đơn (DT-XXXXX)</strong>.
                  </p>
                  <p>
                    3. Thanh toán theo hướng dẫn của shop, nhận <strong>License Key</strong> ngay trong mục <em>Kho key của tôi</em> và qua Zalo.
                  </p>
                  <p>
                    4. Tải tool về máy tính, mở phần mềm và nhập key để kích hoạt sử dụng tức thì (thời hạn bắt đầu tính từ lúc kích hoạt).
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Honest Security Disclaimer */}
            <div className="p-4 rounded-xl bg-surface dark:bg-dark border border-border text-xs text-muted-foreground space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-foreground">
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                <span>Lưu ý bảo mật từ DT SHOP:</span>
              </div>
              <p>
                Tool chạy trực tiếp trên máy người dùng (Client-side) không thể chống dịch ngược và crack tuyệt đối 100%. DT SHOP áp dụng cơ chế xác thực online định kỳ và khóa phần cứng (HWID) bảo mật đa lớp nhằm bảo vệ quyền lợi tối đa cho khách hàng chính hãng.
              </p>
            </div>

            {/* Changelog */}
            {product.changelog && (
              <Card className="border-border bg-white dark:bg-surface">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-2 text-foreground font-bold text-base">
                    <History className="h-5 w-5 text-primary" />
                    <h3>Lịch sử phiên bản</h3>
                  </div>
                  <div className="space-y-4 pt-1">
                    {product.changelog.map((log, idx) => (
                      <div key={idx} className="border-l-2 border-primary/40 pl-4 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground text-sm">
                            {log.version}
                          </span>
                          <span className="text-xs text-muted-foreground">({log.date})</span>
                        </div>
                        <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5">
                          {log.changes.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column (5 cols) - Sticky Purchase Box */}
          <div className="lg:col-span-5">
            <PlanSelector
              productId={product.id}
              productName={product.name}
              isFree={product.is_free}
              downloadUrl={product.download_url}
              plans={product.plans}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
