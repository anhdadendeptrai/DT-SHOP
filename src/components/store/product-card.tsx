import Link from 'next/link'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import type { ProductWithPlans } from '@/lib/products-data'
import { Download, ShoppingBag, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'

interface ProductCardProps {
  product: ProductWithPlans
}

export function ProductCard({ product }: ProductCardProps) {
  const lowestPrice =
    product.plans.length > 0
      ? Math.min(...product.plans.map((p) => p.price))
      : 0

  const categoryLabels: Record<string, string> = {
    'mmo-tool': 'Tool MMO',
    'source-code': 'Source Code',
    'template': 'Template',
  }

  return (
    <Card className="flex flex-col h-full border-border bg-white dark:bg-surface overflow-hidden group hover:border-primary/40 hover:shadow-lg transition-all duration-300">
      {/* Banner / Image Area */}
      <div className="relative h-48 bg-gradient-to-br from-surface to-border/50 dark:from-surface dark:to-border flex items-center justify-center overflow-hidden border-b border-border">
        {/* Subtle geometric lines */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#D91E2A_1px,transparent_1px)] [background-size:16px_16px]" />

        {/* Center Icon & Name */}
        <div className="text-center p-4 z-10">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto mb-2 group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all duration-300 shadow-sm">
            {product.category === 'mmo-tool' ? (
              <Sparkles className="h-7 w-7" />
            ) : product.category === 'source-code' ? (
              <span className="font-mono font-bold text-lg">&lt;/&gt;</span>
            ) : (
              <ShoppingBag className="h-7 w-7" />
            )}
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Phiên bản {product.version}
          </span>
        </div>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <Badge variant="secondary" className="text-[11px] font-medium backdrop-blur-sm">
            {categoryLabels[product.category] || product.category}
          </Badge>
          {product.is_free ? (
            <Badge variant="success" className="text-[11px] font-semibold">
              Miễn phí
            </Badge>
          ) : (
            <Badge variant="default" className="text-[11px] font-semibold">
              Bản quyền
            </Badge>
          )}
        </div>

        {/* Downloads count */}
        <div className="absolute top-3 right-3 flex items-center gap-1 text-[11px] font-medium text-muted-foreground bg-white/80 dark:bg-dark/80 px-2 py-0.5 rounded-full backdrop-blur-sm border border-border">
          <Download className="h-3 w-3" />
          <span>{product.downloads_count}</span>
        </div>
      </div>

      {/* Content */}
      <CardHeader className="p-5 pb-2">
        <h3 className="font-bold text-base leading-snug group-hover:text-primary transition-colors line-clamp-1">
          <Link href={`/store/${product.slug}`}>{product.name}</Link>
        </h3>
      </CardHeader>

      <CardContent className="p-5 pt-0 flex-1">
        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
          {product.short_desc}
        </p>

        {product.features && product.features.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-xs text-muted-foreground">
            {product.features.slice(0, 2).map((feat, idx) => (
              <li key={idx} className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="truncate">{feat}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {/* Footer */}
      <CardFooter className="p-5 pt-3 border-t border-border flex items-center justify-between mt-auto">
        <div>
          {product.is_free ? (
            <div className="text-lg font-bold text-green-600 dark:text-green-400">
              Miễn phí 100%
            </div>
          ) : (
            <div>
              <span className="text-[11px] text-muted-foreground block">Giá từ</span>
              <span className="text-lg font-black text-primary">
                {formatCurrency(lowestPrice)}
              </span>
            </div>
          )}
        </div>

        <Button size="sm" asChild>
          <Link href={`/store/${product.slug}`} className="gap-1.5">
            {product.is_free ? 'Tải ngay' : 'Chi tiết'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
