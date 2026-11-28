import { NextResponse } from 'next/server'
import { fetchProductsFromDb, fetchProductBySlugFromDb } from '@/lib/products-server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const slug = searchParams.get('slug')

  if (slug) {
    const product = await fetchProductBySlugFromDb(slug)
    if (!product) {
      return NextResponse.json({ error: 'Không tìm thấy sản phẩm' }, { status: 404 })
    }
    return NextResponse.json({ product })
  }

  const products = await fetchProductsFromDb()
  return NextResponse.json({ products })
}
