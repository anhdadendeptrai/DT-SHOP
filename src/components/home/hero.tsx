import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, ShoppingBag, Wrench } from 'lucide-react'

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-dark text-white">
      {/* Dot pattern background */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle, #ffffff 1px, transparent 1px)`,
          backgroundSize: '32px 32px',
        }}
      />
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-dark/50 via-transparent to-dark" />

      <div className="relative container mx-auto px-4 md:px-6 py-24 md:py-36 text-center">
        {/* Badge */}
        <Badge variant="primary-soft" className="mb-6 text-sm px-4 py-1.5 inline-flex">
          ✦ By Đỗ Đức Trí
        </Badge>

        {/* Heading */}
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-tight mb-6 motion-reduce:transition-none">
          Công cụ Thông minh —
          <br />
          <span className="text-primary">Dịch vụ Chuyên nghiệp</span>
        </h1>

        {/* Description */}
        <p className="max-w-2xl mx-auto text-base md:text-lg text-white/70 leading-relaxed mb-10">
          DT SHOP cung cấp tool MMO, source code và dịch vụ lập trình web/app/AI chất lượng cao
          cho thị trường Việt Nam.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button size="lg" asChild>
            <Link href="/store">
              <ShoppingBag className="h-5 w-5" />
              Khám phá cửa hàng
            </Link>
          </Button>
          <Button size="lg" variant="outline-white" asChild>
            <Link href="/services">
              <Wrench className="h-5 w-5" />
              Dịch vụ &amp; Bảng giá
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
