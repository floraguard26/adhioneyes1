'use client'

import { useEffect, useState, useCallback } from 'react'
import { Header } from '@/components/layout/Header'
import { MetricCard } from '@/components/admin/MetricCard'
import { TrendChart } from '@/components/charts/TrendChart'
import { FormResponseChart } from '@/components/charts/FormResponseChart'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'
import {
  FileText,
  Users,
  MessageSquare,
  TrendingUp,
  Clock,
} from 'lucide-react'
import type { DashboardStats, TrendDataPoint, FeedbackResponse } from '@/types'

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [trend, setTrend] = useState<TrendDataPoint[]>([])
  const [formChartData, setFormChartData] = useState<{ title: string; responses: number }[]>([])
  const [recent, setRecent] = useState<FeedbackResponse[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const supabase = createClient()

    const [
      { count: totalSubmissions },
      { data: forms },
      { count: totalUsers },
      { data: recentData },
    ] = await Promise.all([
      supabase.from('feedback_responses').select('*', { count: 'exact', head: true }),
      supabase.from('feedback_forms').select('id, title, is_active'),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase
        .from('feedback_responses')
        .select('id, submitted_at, is_anonymous, form:feedback_forms(title), submitter:profiles(full_name, email)')
        .order('submitted_at', { ascending: false })
        .limit(5),
    ])

    const activeForms = forms?.filter(f => f.is_active).length ?? 0

    // Weekly submissions
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const { count: weekCount } = await supabase
      .from('feedback_responses')
      .select('*', { count: 'exact', head: true })
      .gte('submitted_at', weekAgo)

    setStats({
      totalSubmissions: totalSubmissions ?? 0,
      activeForms,
      totalUsers: totalUsers ?? 0,
      totalForms: forms?.length ?? 0,
      submissionsThisWeek: weekCount ?? 0,
      avgRating: 0,
    })

    // Trend: last 14 days
    const trendPoints: TrendDataPoint[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      const { count } = await supabase
        .from('feedback_responses')
        .select('*', { count: 'exact', head: true })
        .gte('submitted_at', `${dateStr}T00:00:00`)
        .lt('submitted_at', `${dateStr}T23:59:59`)
      trendPoints.push({ date: dateStr.slice(5), count: count ?? 0 })
    }
    setTrend(trendPoints)

    // Per-form response counts
    if (forms) {
      const chartData = await Promise.all(
        forms.slice(0, 8).map(async f => {
          const { count } = await supabase
            .from('feedback_responses')
            .select('*', { count: 'exact', head: true })
            .eq('form_id', f.id)
          return { title: f.title, responses: count ?? 0 }
        })
      )
      setFormChartData(chartData)
    }

    setRecent((recentData as unknown as FeedbackResponse[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <PageLoader />

  return (
    <div>
      <Header
        title="Dashboard"
        subtitle="Welcome back — here's what's happening"
      />
      <div className="p-6 space-y-6">
        {/* Metric cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <MetricCard
            title="Total Submissions"
            value={stats?.totalSubmissions ?? 0}
            icon={MessageSquare}
            color="indigo"
            trend={{ value: `${stats?.submissionsThisWeek ?? 0} this week`, direction: 'up' }}
          />
          <MetricCard
            title="Active Forms"
            value={stats?.activeForms ?? 0}
            icon={FileText}
            color="emerald"
          />
          <MetricCard
            title="Total Users"
            value={stats?.totalUsers ?? 0}
            icon={Users}
            color="violet"
          />
          <MetricCard
            title="Total Forms"
            value={stats?.totalForms ?? 0}
            icon={TrendingUp}
            color="amber"
          />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">Submission Trend (14 days)</h2>
            <TrendChart data={trend} />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">Responses per Form</h2>
            <FormResponseChart data={formChartData} />
          </div>
        </div>

        {/* Recent submissions */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <h2 className="text-sm font-semibold text-slate-900">Recent Submissions</h2>
          </div>
          {recent.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-400 text-center">No submissions yet</p>
          ) : (
            <div className="divide-y divide-slate-50">
              {recent.map(r => (
                <div key={r.id} className="px-5 py-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {(r.form as { title: string } | undefined)?.title ?? 'Unknown Form'}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {r.is_anonymous
                        ? 'Anonymous'
                        : (r.submitter as { full_name: string } | undefined)?.full_name ?? 'Unknown'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={r.is_anonymous ? 'default' : 'info'}>
                      {r.is_anonymous ? 'Anonymous' : 'Named'}
                    </Badge>
                    <span className="text-xs text-slate-400">{formatDateTime(r.submitted_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
