import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Trend = 'up' | 'down' | 'neutral'

interface MetricCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  trend?: { value: string; direction: Trend }
  color?: 'indigo' | 'emerald' | 'amber' | 'violet' | 'rose'
}

const colorMap = {
  indigo: { bg: 'bg-indigo-50', icon: 'bg-indigo-600', text: 'text-indigo-600' },
  emerald: { bg: 'bg-emerald-50', icon: 'bg-emerald-600', text: 'text-emerald-600' },
  amber: { bg: 'bg-amber-50', icon: 'bg-amber-500', text: 'text-amber-600' },
  violet: { bg: 'bg-violet-50', icon: 'bg-violet-600', text: 'text-violet-600' },
  rose: { bg: 'bg-rose-50', icon: 'bg-rose-600', text: 'text-rose-600' },
}

export function MetricCard({ title, value, icon: Icon, trend, color = 'indigo' }: MetricCardProps) {
  const c = colorMap[color]
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', c.bg)}>
          <Icon className={cn('w-5 h-5', c.text)} />
        </div>
        {trend && (
          <span className={cn(
            'text-xs font-medium px-2 py-0.5 rounded-full',
            trend.direction === 'up' ? 'bg-emerald-50 text-emerald-700' :
            trend.direction === 'down' ? 'bg-red-50 text-red-700' :
            'bg-slate-100 text-slate-600'
          )}>
            {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '–'} {trend.value}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-slate-900 mb-0.5">{value}</p>
      <p className="text-sm text-slate-500">{title}</p>
    </div>
  )
}
