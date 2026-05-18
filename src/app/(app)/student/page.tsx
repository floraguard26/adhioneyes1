'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { createClient } from '@/lib/supabase/client'
import { formatDate } from '@/lib/utils'
import { ClipboardList, ArrowRight } from 'lucide-react'
import type { FeedbackForm } from '@/types'

export default function StudentDashboard() {
  const [forms, setForms] = useState<FeedbackForm[]>([])
  const [submitted, setSubmitted] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [userName, setUserName] = useState('')

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const [{ data: profile }, { data: activeForms }, { data: myResponses }] = await Promise.all([
      supabase.from('profiles').select('full_name').eq('id', user!.id).single(),
      supabase.from('feedback_forms').select('*').eq('is_active', true).order('created_at', { ascending: false }),
      supabase.from('feedback_responses').select('form_id').eq('submitted_by', user!.id),
    ])

    setUserName(profile?.full_name ?? '')
    setForms((activeForms as FeedbackForm[]) ?? [])
    setSubmitted(new Set(myResponses?.map(r => r.form_id) ?? []))
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <PageLoader />

  const pending = forms.filter(f => !submitted.has(f.id))
  const done = forms.filter(f => submitted.has(f.id))

  return (
    <div>
      <Header
        title={`Welcome${userName ? `, ${userName.split(' ')[0]}` : ''}`}
        subtitle="Complete your pending feedback forms"
      />
      <div className="p-6 space-y-6">
        {/* Summary strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <p className="text-2xl font-bold text-slate-900">{forms.length}</p>
            <p className="text-sm text-slate-500 mt-0.5">Active Forms</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <p className="text-2xl font-bold text-amber-500">{pending.length}</p>
            <p className="text-sm text-slate-500 mt-0.5">Pending</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <p className="text-2xl font-bold text-emerald-500">{done.length}</p>
            <p className="text-sm text-slate-500 mt-0.5">Completed</p>
          </div>
        </div>

        {/* Pending forms */}
        {pending.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Pending Feedback</h2>
            <div className="space-y-3">
              {pending.map(f => (
                <div key={f.id} className="bg-white rounded-2xl border border-amber-200 shadow-sm p-5 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                    <ClipboardList className="w-5 h-5 text-amber-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 text-sm">{f.title}</h3>
                    {f.description && <p className="text-xs text-slate-500 mt-0.5 truncate">{f.description}</p>}
                    <p className="text-xs text-slate-400 mt-1">Posted {formatDate(f.created_at)}</p>
                  </div>
                  <Link
                    href={`/student/forms/${f.id}`}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors shadow-sm flex-shrink-0"
                  >
                    Start <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Completed forms */}
        {done.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Completed</h2>
            <div className="space-y-2">
              {done.map(f => (
                <div key={f.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 opacity-75">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">{f.title}</p>
                  </div>
                  <Badge variant="success">Submitted</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {forms.length === 0 && (
          <EmptyState
            icon={ClipboardList}
            title="No active forms"
            description="There are no feedback forms available right now. Check back later."
          />
        )}
      </div>
    </div>
  )
}
