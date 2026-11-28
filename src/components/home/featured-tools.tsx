import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { fetchProductsFromDb } from '@/lib/products-server'
import { ShoppingCart, ArrowRight, Package } from 'lucide-react'

const categoryLabels: Record<string, string> = {
  'mmo-tool': 'Tool MMO',
  'source-code': 'Source Code',
  template: 'Template',
}

export async function FeaturedTools() {
  const allProducts = await fetchProductsFromDb()
  const featured = allProducts.slice(0, 3)

  return (
    <section className="py-16 md:py-24 bg-white dark:bg-dark">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-primary font-semibold text-sm uppercase tracking-wider mb-2">
              Nổi bật
            </p>
            <h2 className="text-3xl font-bold">Sản phẩm nổi bật</h2>
          </div>
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/store">
              Xem tất cả <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {featured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((tool) => {
              const lowestPrice =
                tool.plans && tool.plans.length > 0
                  ? Math.min(...tool.plans.map((p) => Number(p.price)))
                  : 0

              return (
                <Card key={tool.id} className="flex flex-col hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="secondary">
                        {categoryLabels[tool.category] || tool.category}
                      </Badge>
                      <Badge variant="default">v{tool.version}</Badge>
                    </div>
                    <CardTitle className="text-lg leading-snug">{tool.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                      {tool.short_desc}
                    </p>
                  </CardContent>
                  <CardFooter className="flex items-center justify-between pt-4 border-t border-border">
                    <div>
                      {tool.is_free ? (
                        <span className="text-lg font-bold text-green-600">Miễn phí</span>
                      ) : lowestPrice > 0 ? (
                        <span className="text-lg font-bold text-primary">
                          Từ {formatCurrency(lowestPrice)}
                        </span>
                      ) : (
                        <span className="text-sm font-semibold text-muted-foreground">Liên hệ</span>
                      )}
                    </div>
                    <Button size="sm" asChild>
                      <Link href={`/store/${tool.slug}`}>
                        <ShoppingCart className="h-4 w-4" />
                        Mua ngay
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center space-y-3">
            <Package className="h-10 w-10 text-primary mx-auto" />
            <p className="text-base font-semibold text-foreground">
              Cửa hàng đang cập nhật sản phẩm mới
            </p>
            <p className="text-sm text-muted-foreground">
              Các công cụ và gói bản quyền mới sẽ sớm xuất hiện tại đây.
            </p>
            <Button variant="outline" asChild size="sm">
              <Link href="/store">Vào cửa hàng</Link>
            </Button>
          </div>
        )}

        <div className="mt-8 text-center sm:hidden">
          <Button variant="outline" asChild>
            <Link href="/store">
              Xem tất cả sản phẩm <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
