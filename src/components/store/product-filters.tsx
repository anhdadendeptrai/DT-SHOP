'use client'

import { useState, useMemo } from 'react'
import { ProductCard } from './product-card'
import type { ProductWithPlans } from '@/lib/products-data'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, Sparkles, Code2, LayoutTemplate, RotateCcw } from 'lucide-react'

interface ProductFiltersProps {
  initialProducts: ProductWithPlans[]
}

type CategoryFilter = 'all' | 'mmo-tool' | 'source-code' | 'template'
type PriceFilter = 'all' | 'free' | 'paid'
type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'newest'

export function ProductFilters({ initialProducts }: ProductFiltersProps) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [priceType, setPriceType] = useState<PriceFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('popular')

  const filteredProducts = useMemo(() => {
    return initialProducts
      .filter((p) => {
        // Search term
        const matchesSearch =
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.short_desc.toLowerCase().includes(search.toLowerCase())

        // Category
        const matchesCategory = category === 'all' || p.category === category

        // Price type
        const matchesPrice =
          priceType === 'all' ||
          (priceType === 'free' && p.is_free) ||
          (priceType === 'paid' && !p.is_free)

        return matchesSearch && matchesCategory && matchesPrice
      })
      .sort((a, b) => {
        if (sortBy === 'popular') return b.downloads_count - a.downloads_count
        if (sortBy === 'newest')
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()

        const aPrice = a.plans.length > 0 ? Math.min(...a.plans.map((p) => p.price)) : 0
        const bPrice = b.plans.length > 0 ? Math.min(...b.plans.map((p) => p.price)) : 0

        if (sortBy === 'price-asc') return aPrice - bPrice
        if (sortBy === 'price-desc') return bPrice - aPrice
        return 0
      })
  }, [initialProducts, search, category, priceType, sortBy])

  const handleReset = () => {
    setSearch('')
    setCategory('all')
    setPriceType('all')
    setSortBy('popular')
  }

  const categoryButtons: { id: CategoryFilter; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'Tất cả sản phẩm', icon: null },
    { id: 'mmo-tool', label: 'Tool MMO', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'source-code', label: 'Source Code', icon: <Code2 className="h-4 w-4" /> },
    { id: 'template', label: 'Template', icon: <LayoutTemplate className="h-4 w-4" /> },
  ]

  return (
    <div className="space-y-8">
      {/* Search and Filters Bar */}
      <div className="space-y-4 bg-white dark:bg-surface p-4 md:p-6 rounded-2xl border border-border shadow-sm">
        {/* Top: Search and Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Tìm kiếm tool MMO, source code, template..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-11 bg-surface dark:bg-dark border-border"
            />
          </div>

          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-surface dark:bg-dark text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="popular">Lượt tải nhiều nhất</option>
              <option value="newest">Mới cập nhật</option>
              <option value="price-asc">Giá: Thấp đến Cao</option>
              <option value="price-desc">Giá: Cao đến Thấp</option>
            </select>
          </div>
        </div>

        {/* Bottom: Category tabs & Price switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
          {/* Category tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {categoryButtons.map((btn) => (
              <Button
                key={btn.id}
                variant={category === btn.id ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setCategory(btn.id)}
                className="h-8 gap-1.5 text-xs font-semibold"
              >
                {btn.icon}
                {btn.label}
              </Button>
            ))}
          </div>

          {/* Free/Paid filter */}
          <div className="flex items-center gap-1 bg-surface dark:bg-dark p-1 rounded-lg border border-border">
            <button
              onClick={() => setPriceType('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                priceType === 'all'
                  ? 'bg-white dark:bg-surface text-foreground shadow-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Tất cả
            </button>
            <button
              onClick={() => setPriceType('free')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                priceType === 'free'
                  ? 'bg-green-600 text-white shadow-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Miễn phí
            </button>
            <button
              onClick={() => setPriceType('paid')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                priceType === 'paid'
                  ? 'bg-primary text-white shadow-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Có phí
            </button>
          </div>
        </div>
      </div>

      {/* Results Count & Summary */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Tìm thấy <strong className="text-foreground">{filteredProducts.length}</strong> sản phẩm phù hợp
        </span>
        {(search || category !== 'all' || priceType !== 'all') && (
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Xóa bộ lọc
          </button>
        )}
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="text-center py-16 bg-white dark:bg-surface rounded-2xl border border-dashed border-border p-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto mb-4">
            <Search className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1">
            Không tìm thấy sản phẩm nào
          </h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
            Không có kết quả nào phù hợp với bộ lọc hiện tại. Hãy thử từ khóa khác hoặc xóa bộ lọc.
          </p>
          <Button variant="outline" size="sm" onClick={handleReset}>
            Đặt lại bộ lọc
          </Button>
        </div>
      )}
    </div>
  )
}
