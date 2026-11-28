import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { isEmailAdmin } from '@/lib/auth'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      const email = data.user.email
      // Tự động gán quyền Admin nếu email thuộc danh sách ADMIN_EMAILS
      if (isEmailAdmin(email)) {
        try {
          const adminClient = await createAdminClient()
          await adminClient
            .from('profiles')
            // @ts-expect-error role update
            .update({ role: 'admin' })
            .eq('id', data.user.id)
        } catch (err) {
          console.error('Lỗi khi nâng quyền admin:', err)
        }
      }

      // Chuyển hướng tới trang đích an toàn (tránh open redirect)
      const isRelativeUrl = next.startsWith('/') && !next.startsWith('//')
      const redirectUrl = isRelativeUrl ? `${origin}${next}` : `${origin}/`
      return NextResponse.redirect(redirectUrl)
    }
  }

  // Nếu gặp lỗi xác thực, chuyển về trang đăng nhập kèm thông báo
  return NextResponse.redirect(`${origin}/auth/login?error=auth_failed`)
}
