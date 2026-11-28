import type { Metadata, Viewport } from 'next'
import { Be_Vietnam_Pro } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import './globals.css'

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-be-vietnam-pro',
})

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0E0E10' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://dtshop.vn'),
  title: {
    default: 'DT SHOP – Tool MMO, Source Code & Dịch vụ Lập trình | Đỗ Đức Trí',
    template: '%s | DT SHOP',
  },
  description:
    'DT SHOP cung cấp tool MMO, source code và dịch vụ lập trình web/app/AI chất lượng cao cho thị trường Việt Nam. Giao dịch trực tiếp qua Zalo & kích hoạt license key.',
  keywords: [
    'tool mmo',
    'source code',
    'dịch vụ lập trình',
    'AI',
    'web app',
    'DT SHOP',
    'Đỗ Đức Trí',
    'sub studio',
    'auto edit shorts',
    'review phim auto',
  ],
  authors: [{ name: 'Đỗ Đức Trí', url: 'https://dtshop.vn/about' }],
  creator: 'Đỗ Đức Trí',
  publisher: 'DT SHOP',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: process.env.NEXT_PUBLIC_APP_URL ?? 'https://dtshop.vn',
    siteName: 'DT SHOP',
    title: 'DT SHOP – Tool MMO, Source Code & Dịch vụ Lập trình',
    description:
      'DT SHOP cung cấp tool MMO, source code và dịch vụ lập trình web/app/AI chất lượng cao. Bản quyền bảo mật, đặt hàng trực tiếp qua Zalo.',
    images: [
      {
        url: '/images/logo-icon.png',
        width: 256,
        height: 256,
        alt: 'DT SHOP – Đỗ Đức Trí',
      },
    ],
  },
  icons: {
    icon: '/images/logo-icon.png',
    shortcut: '/images/logo-icon.png',
    apple: '/images/logo-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable} suppressHydrationWarning>
      <body className="font-sans antialiased min-h-screen flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
