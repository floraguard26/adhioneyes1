'use client'

import { useEffect, useState, useCallback } from 'react'
import { Header } from '@/components/layout/Header'
import { TrendChart } from '@/components/charts/TrendChart'
import { RatingChart } from '@/components/charts/RatingChart'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { createClient } from '@/lib/supabase/client'
import type { TrendDataPoint, FeedbackForm } from '@/types'
import { BarChart3 } from 'lucide-react'

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true)
  const [trend30, setTrend30] = useState<TrendDataPoint[]>([])
  const [forms, setForms] = useState<FeedbackForm[]>([])
  const [selectedForm, setSelectedForm] = useState<string>('')
  const [ratingData, setRatingData] = useState<{ label: string; count: number }[]>([])
  const [totalByForm, setTotalByForm] = useState<Record<string, number>>({})
  const [avgRatings, setAvgRatings] = useState<Record<string, number>>({})

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data: formList } = await supabase.from('feedback_forms').select('*').order('title')
    setForms((formList as FeedbackForm[]) ?? [])

    // 30-day trend
    const points: TrendDataPoint[] = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      const { count } = await supabase
        .from('feedback_responses')
        .select('*', { count: 'exact', head: true })
        .gte('submitted_at', `${dateStr}T00:00:00`)
        .lt('submitted_at', `${dateStr}T23:59:59`)
      points.push({ date: dateStr.slice(5), count: count ?? 0 })
    }
    setTrend30(points)

    // Per-form counts + avg rating
    if (formList) {
      const counts: Record<string, number> = {}
      const ratings: Record<string, number> = {}
      await Promise.all(formList.map(async (f: FeedbackForm) => {
        const { count } = await supabase
          .from('feedback_responses')
          .select('*', { count: 'exact', head: true })
          .eq('form_id', f.id)
        counts[f.id] = count ?? 0

        const { data: ratingAnswers } = await supabase
          .from('response_answers')
          .select('rating_value, response:feedback_responses!inner(form_id)')
          .eq('response.form_id', f.id)
          .not('rating_value', 'is', null)
        if (ratingAnswers && ratingAnswers.length > 0) {
          const sum = ratingAnswers.reduce((acc, a) => acc + (a.rating_value ?? 0), 0)
          ratings[f.id] = Math.round((sum / ratingAnswers.length) * 10) / 10
        }
      }))
      setTotalByForm(counts)
      setAvgRatings(ratings)
    }

    setLoading(false)
  }, [])

  async function loadFormRatings(formId: string) {
    if (!formId) { setRatingData([]); return }
    const supabase = createClient()
    const dist: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 }
    const { data } = await supabase
      .from('response_answers')
      .select('rating_value, response:feedback_responses!inner(form_id)')
      .eq('response.form_id', formId)
      .not('rating_value', 'is', null)
    data?.forEach(a => {
      if (a.rating_value) dist[String(a.rating_value)] = (dist[String(a.rating_value)] || 0) + 1
    })
    setRatingData(Object.entries(dist).map(([label, count]) => ({ label: `${label}★`, count })))
  }

  useEffect(() => { load() }, [load])
  useEffect(() => { loadFormRatings(selectedForm) }, [selectedForm])

  if (loading) return <PageLoader />

  const totalResponses = Object.values(totalByForm).reduce((a, b) => a + b, 0)
  const overallAvg = Object.values(avgRatings).length
    ? (Object.values(avgRatings).reduce((a, b) => a + b, 0) / Object.values(avgRatings).length).toFixed(1)
    : 'N/A'

  return (
    <div>
      <Header title="Analytics" subtitle="Response trends and insights" />
      <div className="p-6 space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Responses', value: totalResponses },
            { label: 'Total Forms', value: forms.length },
            { label: 'Avg. Rating', value: overallAvg },
          ].map(card => (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <p className="text-2xl font-bold text-slate-900">{card.value}</p>
              <p className="text-sm text-slate-500 mt-0.5">{card.label}</p>
            </div>
          ))}
        </div>

        {/* 30-day trend */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            <span className="flex items-center gap-2"><BarChart3 className="w-4 h-4 text-slate-400" /> Submission Trend (30 days)</span>
          </h2>
          <TrendChart data={trend30} />
        </div>

        {/* Per-form table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">Form Performance</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left px-5 py-3 font-medium text-slate-500">Form</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Responses</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Avg. Rating</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {forms.map(f => (
                <tr key={f.id} className="hover:bg-slate-50 transition">
                  <td className="px-5 py-3.5 font-medium text-slate-900">{f.title}</td>
                  <td className="px-5 py-3.5 text-slate-600">{totalByForm[f.id] ?? 0}</td>
                  <td className="px-5 py-3.5 text-slate-600">{avgRatings[f.id] ? `${avgRatings[f.id]}★` : '–'}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${f.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {f.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rating drill-down */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Rating Distribution</h2>
            <select
              value={selectedForm}
              onChange={e => setSelectedForm(e.target.value)}
              className="text-sm border border-slate-200 rounded-xl px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select a form…</option>
              {forms.map(f => <option key={f.id} value={f.id}>{f.title}</option>)}
            </select>
          </div>
          <RatingChart data={ratingData} />
        </div>
      </div>
    </div>
  )
}
