import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database.types'
import { getAdminBasePath, isSubdomainAdmin, isAdmin2faRequired } from '@/lib/admin-config'
import { isEmailAdmin, isIpAllowedForAdmin } from '@/lib/auth'
import { verifyAdminSessionToken, createAdminSessionToken } from '@/lib/admin-session'

function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'))
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // API routes tự kiểm tra auth/admin bên trong route handler, không chạy lại getUser() ở middleware
  if (pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  let supabaseResponse = NextResponse.next({ request })
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  const host = request.headers.get('host') || ''
  const isSubdomain = isSubdomainAdmin(host)
  const adminBasePath = getAdminBasePath()

  const clientIp =
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1'

  // Chặn hoàn toàn truy cập trực tiếp vào internal route /admin-portal hoặc /admin cũ
  if (
    pathname === '/admin-portal' ||
    pathname.startsWith('/admin-portal/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/')
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/not-found'
    return NextResponse.rewrite(url, { status: 404 })
  }

  const isAccessingAdmin =
    isSubdomain ||
    pathname === adminBasePath ||
    pathname.startsWith(`${adminBasePath}/`)

  const isProtectedUser = pathname === '/account' || pathname.startsWith('/account/')

  // Trang công khai (/, /store, /services, /blog, /about...): không gọi Supabase Auth ở middleware
  // để tránh tốn thêm 200-400ms mỗi lần chuyển trang; Header tự kiểm tra session trên client.
  if (!isAccessingAdmin && !isProtectedUser) {
    return supabaseResponse
  }

  // Nếu không có cookie phiên Supabase -> chặn/redirect ngay, không cần gọi Supabase Auth API
  if (!hasSupabaseAuthCookie(request)) {
    if (isAccessingAdmin) {
      const url = request.nextUrl.clone()
      url.pathname = '/not-found'
      return NextResponse.rewrite(url, { status: 404 })
    }
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    url.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(url)
  }

  let user: any = null
  if (supabaseUrl && supabaseKey && !supabaseUrl.includes('placeholder')) {
    try {
      const supabase = createServerClient<Database>(supabaseUrl, supabaseKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            )
            supabaseResponse = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            )
          },
        },
      })

      const { data } = await supabase.auth.getUser()
      user = data.user
    } catch {
      // Bỏ qua lỗi kết nối tạm thời
    }
  }

  if (isAccessingAdmin) {
    if (!isIpAllowedForAdmin(clientIp)) {
      const url = request.nextUrl.clone()
      url.pathname = '/not-found'
      return NextResponse.rewrite(url, { status: 404 })
    }

    if (!user || !isEmailAdmin(user.email)) {
      const url = request.nextUrl.clone()
      url.pathname = '/not-found'
      return NextResponse.rewrite(url, { status: 404 })
    }

    let adminSubpath = ''
    if (isSubdomain) {
      adminSubpath = pathname === '/' ? '' : pathname
    } else {
      adminSubpath = pathname.slice(adminBasePath.length)
      if (adminSubpath.startsWith('/')) adminSubpath = adminSubpath.slice(1)
    }

    const require2fa = isAdmin2faRequired()
    const sessionCookie = request.cookies.get('dt_admin_session')?.value
    const sessionData = require2fa ? await verifyAdminSessionToken(sessionCookie) : null

    const is2FaRoute = adminSubpath === '2fa' || adminSubpath.startsWith('2fa/')

    if (require2fa && (!sessionData || !sessionData.totpVerified)) {
      if (!is2FaRoute) {
        const url = request.nextUrl.clone()
        url.pathname = '/admin-portal/2fa'
        const res2fa = NextResponse.rewrite(url)
        res2fa.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
        return res2fa
      }
    }

    const targetInternalPath = adminSubpath ? `/admin-portal/${adminSubpath}` : '/admin-portal'
    const rewriteUrl = request.nextUrl.clone()
    rewriteUrl.pathname = targetInternalPath

    const response = NextResponse.rewrite(rewriteUrl)
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')

    if (require2fa && sessionData && sessionData.totpVerified) {
      const updatedToken = await createAdminSessionToken({
        userId: user.id,
        email: user.email || '',
        totpVerified: true,
        lastActive: Date.now(),
      })

      response.cookies.set('dt_admin_session', updatedToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 60,
        path: '/',
      })
    }

    return response
  }

  if (isProtectedUser && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    url.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
