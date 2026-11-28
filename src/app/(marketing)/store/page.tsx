import type { Metadata } from 'next'
import { ProductFilters } from '@/components/store/product-filters'
import { fetchProductsFromDb } from '@/lib/products-server'
import { ShoppingBag, Sparkles, ShieldCheck, Zap } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Cửa hàng Tool MMO & Source Code',
  description:
    'Kho tool MMO, source code Next.js/AI và template chất lượng cao bản quyền từ Đỗ Đức Trí. Đặt hàng nhanh và kích hoạt license key.',
}

export default async function StorePage() {
  const products = await fetchProductsFromDb()

  return (
    <div className="bg-surface/50 dark:bg-dark min-h-screen py-12">
      <div className="container mx-auto px-4 md:px-6">
        {/* Store Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-dark text-white p-8 md:p-12 mb-10 border border-border">
          {/* Subtle grid pattern */}
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage: `radial-gradient(circle, #D91E2A 1px, transparent 1px)`,
              backgroundSize: '24px 24px',
            }}
          />

          <div className="relative max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary-light text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Cửa hàng sản phẩm số chính hãng DT SHOP
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
              Tool MMO, Source Code &amp; <span className="text-primary">Tài nguyên số</span>
            </h1>
            <p className="text-white/70 text-sm md:text-base leading-relaxed">
              Tất cả sản phẩm đều được kiểm thử kỹ lưỡng, đặt hàng nhanh chóng qua Zalo chính thức, cập nhật tính năng liên tục và hỗ trợ kỹ thuật trực tiếp.
            </p>

            {/* Quick Guarantees */}
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-white/80">
              <div className="flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-primary" />
                <span>Kích hoạt key trong 3 giây</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span>Hỗ trợ gỡ đổi máy tính</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShoppingBag className="h-4 w-4 text-primary" />
                <span>Bảo hành theo thời hạn gói</span>
              </div>
            </div>
          </div>
        </div>

        {/* Products Filter & Grid */}
        <ProductFilters initialProducts={products} />
      </div>
    </div>
  )
}
