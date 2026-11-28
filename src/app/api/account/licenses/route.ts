import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { decryptText } from '@/lib/encryption'

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const adminSupabase = await createAdminClient()

    const { data: licenses, error } = await (adminSupabase.from('licenses') as any)
      .select('*, products(id, name, slug, version, download_url), plans(name, duration_days), activations(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ licenses: [] })
    }

    // Chỉ giải mã key_encrypted cho chính chủ tài khoản sở hữu key
    const safeLicenses = (licenses || []).map((lic: any) => ({
      id: lic.id,
      key_prefix: lic.key_prefix,
      full_key: lic.key_encrypted ? decryptText(lic.key_encrypted) : null,
      status: lic.status,
      duration_days: lic.duration_days,
      activated_at: lic.activated_at,
      expires_at: lic.expires_at,
      max_devices: lic.max_devices,
      created_at: lic.created_at,
      product: lic.products,
      plan: lic.plans,
      activations: lic.activations || [],
    }))

    return NextResponse.json({ licenses: safeLicenses })
  } catch (err) {
    console.error('Lỗi tải danh sách license của khách:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
