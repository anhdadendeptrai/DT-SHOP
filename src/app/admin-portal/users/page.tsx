'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Users, Search, Key, ShoppingBag, Shield, RefreshCw } from 'lucide-react'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const loadUsers = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(search)}`)
      const data = await res.json()
      if (data.users) {
        setUsers(data.users)
      }
    } catch {} finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-foreground">Quản lý Khách hàng &amp; Tài khoản</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Danh sách người dùng đăng nhập qua Google OAuth và số lượng tool/license họ sở hữu.
        </p>
      </div>

      <Card className="border-border bg-white dark:bg-surface">
        <CardContent className="p-4 flex gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              loadUsers()
            }}
            className="flex-1 relative"
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Tìm theo email hoặc họ tên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 text-xs"
            />
          </form>
          <Button variant="outline" size="sm" onClick={loadUsers} className="h-10 px-3">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border bg-white dark:bg-surface shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface dark:bg-dark border-b border-border font-bold uppercase text-muted-foreground">
              <tr>
                <th className="p-3.5">Người dùng</th>
                <th className="p-3.5">Vai trò</th>
                <th className="p-3.5">Key sở hữu</th>
                <th className="p-3.5">Số đơn hàng</th>
                <th className="p-3.5">Ngày tham gia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.length > 0 ? (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface/50 transition-colors">
                    <td className="p-3.5">
                      <strong className="text-foreground text-sm block">{u.full_name || 'Khách hàng'}</strong>
                      <span className="text-[11px] text-muted-foreground">{u.email}</span>
                    </td>
                    <td className="p-3.5">
                      {u.role === 'admin' ? (
                        <Badge variant="primary-soft" className="text-[10px]">
                          Admin
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          Khách hàng
                        </Badge>
                      )}
                    </td>
                    <td className="p-3.5 font-bold text-foreground">
                      <span className="flex items-center gap-1.5">
                        <Key className="h-3.5 w-3.5 text-primary" />
                        {u.licenses?.length || 0} keys
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className="flex items-center gap-1.5">
                        <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground" />
                        {u.orders?.length || 0} đơn
                      </span>
                    </td>
                    <td className="p-3.5 text-muted-foreground">
                      {formatDate(u.created_at)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
                    Không tìm thấy người dùng nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
