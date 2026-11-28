'use client'

import { createContext, useContext, useState } from 'react'
import { AdminSidebar } from './sidebar'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { Menu, Shield } from 'lucide-react'

const AdminPathContext = createContext<string>('')

export function useAdminBasePath() {
  return useContext(AdminPathContext)
}

interface AdminLayoutClientProps {
  children: React.ReactNode
  userEmail: string
  adminBasePath: string
  require2fa?: boolean
}

export function AdminLayoutClient({
  children,
  userEmail,
  adminBasePath,
  require2fa = false,
}: AdminLayoutClientProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  return (
    <AdminPathContext.Provider value={adminBasePath}>
      <div className="flex h-screen overflow-hidden bg-surface/50 dark:bg-dark">
        {/* Desktop Sidebar */}
        <div className="hidden md:block shrink-0">
          <AdminSidebar userEmail={userEmail} adminBasePath={adminBasePath} require2fa={require2fa} />
        </div>

        {/* Mobile Sidebar Overlay */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="relative z-50 w-64 bg-white dark:bg-surface">
              <AdminSidebar
                userEmail={userEmail}
                adminBasePath={adminBasePath}
                require2fa={require2fa}
                onCloseMobile={() => setMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Top Navbar */}
          <header className="h-16 px-4 md:px-8 border-b border-border bg-white/90 dark:bg-surface/90 backdrop-blur-sm flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="md:hidden p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface"
                aria-label="Mở menu quản trị"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider hidden sm:inline-block">
                  Khu vực Quản trị Bảo mật DT SHOP
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ThemeToggle />
              <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-border text-xs text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <span>Hệ thống trực tuyến</span>
              </div>
            </div>
          </header>

          {/* Scrollable Page Content */}
          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AdminPathContext.Provider>
  )
}
