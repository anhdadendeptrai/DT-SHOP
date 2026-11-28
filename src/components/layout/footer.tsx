import Link from 'next/link'
import { MessageCircle, Mail, MapPin } from 'lucide-react'
import { FacebookIcon, YoutubeIcon } from '@/components/icons'

const DEFAULT_ZALO_PHONE = process.env.NEXT_PUBLIC_ZALO_PHONE || '0981375108'
const DEFAULT_ZALO_URL = process.env.NEXT_PUBLIC_ZALO_URL || `https://zalo.me/${DEFAULT_ZALO_PHONE}`
const FACEBOOK_URL = process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() || ''
const YOUTUBE_URL = process.env.NEXT_PUBLIC_YOUTUBE_URL?.trim() || ''

const footerLinks = {
  shop: [
    { label: 'Tất cả sản phẩm', href: '/store' },
    { label: 'Tool MMO', href: '/store?category=mmo-tool' },
    { label: 'Source Code', href: '/store?category=source-code' },
  ],
  services: [
    { label: 'Thiết kế Website', href: '/services/website' },
    { label: 'Phát triển App', href: '/services/mobile-app' },
    { label: 'AI cho Doanh nghiệp', href: '/services/ai-business' },
    { label: 'AI cho Cuộc thi', href: '/services/ai-competition' },
  ],
  legal: [
    { label: 'Điều khoản sử dụng', href: '/legal/terms' },
    { label: 'Chính sách bảo mật', href: '/legal/privacy' },
    { label: 'Chính sách hoàn tiền', href: '/legal/refund' },
  ],
}

interface FooterProps {
  services?: Array<{ label: string; href: string }>
  zaloPhone?: string
  zaloUrl?: string
}

export function Footer({ services, zaloPhone, zaloUrl }: FooterProps = {}) {
  const serviceLinks = services && services.length > 0 ? services : footerLinks.services
  const activeZaloPhone = zaloPhone || DEFAULT_ZALO_PHONE
  const activeZaloUrl = zaloUrl || DEFAULT_ZALO_URL
  return (
    <footer className="border-t border-border bg-white dark:bg-dark">
      <div className="container mx-auto px-4 md:px-6 py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <img
                src="/images/logo-icon.png"
                alt="DT SHOP Logo"
                className="h-9 w-9 rounded-lg object-contain shadow-sm"
              />
              <span className="text-lg font-bold tracking-tight">SHOP</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Tool MMO, Source Code và Dịch vụ Lập trình Chuyên nghiệp cho thị trường Việt Nam.
            </p>
            <div className="flex gap-3">
              {FACEBOOK_URL && (
                <a
                  href={FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  <FacebookIcon className="h-5 w-5" />
                </a>
              )}
              {YOUTUBE_URL && (
                <a
                  href={YOUTUBE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  <YoutubeIcon className="h-5 w-5" />
                </a>
              )}
              <a
                href={activeZaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Zalo"
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                <MessageCircle className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Cửa hàng */}
          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4">
              Cửa hàng
            </h3>
            <ul className="space-y-2">
              {footerLinks.shop.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-foreground hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Dịch vụ */}
          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4">
              Dịch vụ
            </h3>
            <ul className="space-y-2">
              {serviceLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-foreground hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Liên hệ */}
          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4">
              Liên hệ
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm text-foreground">
                <Mail className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                <a href="mailto:doductri735@gmail.com" className="hover:text-primary transition-colors">
                  doductri735@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2 text-sm text-foreground">
                <MessageCircle className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                <span>Zalo: {activeZaloPhone}</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-foreground">
                <MapPin className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                <span>Việt Nam</span>
              </li>
            </ul>
            <div className="mt-4">
              <h4 className="font-semibold text-sm text-muted-foreground mb-2">Pháp lý</h4>
              <ul className="space-y-1">
                {footerLinks.legal.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-foreground hover:text-primary transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} DT SHOP. Được phát triển bởi Đỗ Đức Trí.</p>
          <p>Made in Vietnam 🇻🇳</p>
        </div>
      </div>
    </footer>
  )
}
