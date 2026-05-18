'use client'

import { useState } from 'react'
import { Sidebar } from './Sidebar'
import { MobileMenuContext } from './MobileMenuContext'
import type { Profile } from '@/types'

export function DashboardShell({
  profile,
  children,
}: {
  profile: Profile
  children: React.ReactNode
}) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <MobileMenuContext.Provider value={() => setMobileOpen(true)}>
      <div className="flex h-screen bg-slate-50 overflow-hidden">
        <Sidebar
          role={profile.role}
          userName={profile.full_name}
          userEmail={profile.email}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            {children}
          </div>
        </main>
      </div>
    </MobileMenuContext.Provider>
  )
}
