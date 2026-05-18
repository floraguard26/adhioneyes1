'use client'

import { Menu } from 'lucide-react'
import { useMobileMenu } from './MobileMenuContext'

interface HeaderProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const openMenu = useMobileMenu()
  return (
    <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={() => openMenu?.()}
          className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 transition text-slate-600"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-semibold text-slate-900 leading-tight">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 leading-tight mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}
