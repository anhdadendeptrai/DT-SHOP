'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { History, RefreshCw, ShieldAlert, CheckCircle2 } from 'lucide-react'

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const loadLogs = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/logs')
      const data = await res.json()
      if (data.logs) {
        setLogs(data.logs)
      }
    } catch {} finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLogs()
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">Nhật ký Hoạt động (Audit Logs)</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ghi vết toàn bộ hành động bảo mật: kích hoạt key, thất bại, khóa, gia hạn, thanh toán.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadLogs} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Làm mới
        </Button>
      </div>

      <Card className="border-border bg-white dark:bg-surface shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface dark:bg-dark border-b border-border font-bold uppercase text-muted-foreground">
              <tr>
                <th className="p-3.5">Hành động (Action)</th>
                <th className="p-3.5">Thực thể</th>
                <th className="p-3.5">Người thực hiện</th>
                <th className="p-3.5">IP</th>
                <th className="p-3.5">Chi tiết (Metadata)</th>
                <th className="p-3.5">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.length > 0 ? (
                logs.map((log) => {
                  const isFail = log.action.includes('fail')
                  return (
                    <tr key={log.id} className="hover:bg-surface/50 transition-colors">
                      <td className="p-3.5">
                        <span className="font-mono font-bold text-foreground block">
                          {log.action}
                        </span>
                        {isFail ? (
                          <span className="text-[10px] text-red-500 font-bold">Thất bại</span>
                        ) : (
                          <span className="text-[10px] text-green-600 font-bold">Thành công</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <Badge variant="secondary" className="capitalize text-[10px]">
                          {log.entity_type}
                        </Badge>
                      </td>
                      <td className="p-3.5">
                        <span className="text-foreground block">{log.profiles?.full_name || 'System / Guest'}</span>
                        <span className="text-[11px] text-muted-foreground">{log.profiles?.email}</span>
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-muted-foreground">
                        {log.ip_address || '127.0.0.1'}
                      </td>
                      <td className="p-3.5 max-w-xs truncate font-mono text-[10px] text-muted-foreground">
                        {JSON.stringify(log.metadata || {})}
                      </td>
                      <td className="p-3.5 text-muted-foreground">
                        {formatDate(log.created_at)}
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    Chưa có nhật ký hoạt động nào được ghi lại.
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
