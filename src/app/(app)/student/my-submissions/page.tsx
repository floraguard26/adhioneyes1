'use client'

import { useEffect, useState, useCallback } from 'react'
import { Header } from '@/components/layout/Header'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { Modal } from '@/components/ui/Modal'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime } from '@/lib/utils'
import { FileText, Star } from 'lucide-react'
import type { FeedbackResponse, FeedbackQuestion, ResponseAnswer } from '@/types'

interface FullResponse extends Omit<FeedbackResponse, 'form'> {
  form: { title: string; description: string | null }
  answers: (ResponseAnswer & { question: FeedbackQuestion })[]
}

export default function MySubmissionsPage() {
  const [responses, setResponses] = useState<FullResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<FullResponse | null>(null)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data } = await supabase
      .from('feedback_responses')
      .select('*, form:feedback_forms(title, description), answers:response_answers(*, question:feedback_questions(*))')
      .eq('submitted_by', user!.id)
      .order('submitted_at', { ascending: false })

    setResponses((data as FullResponse[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <PageLoader />

  return (
    <div>
      <Header title="My Submissions" subtitle={`${responses.length} submitted`} />
      <div className="p-6">
        {responses.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No submissions yet"
            description="Your submitted feedback forms will appear here."
          />
        ) : (
          <div className="space-y-3">
            {responses.map(r => (
              <div
                key={r.id}
                onClick={() => setSelected(r)}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between cursor-pointer hover:border-indigo-200 hover:shadow-md transition"
              >
                <div>
                  <p className="font-semibold text-slate-900 text-sm">{r.form?.title}</p>
                  {r.form?.description && (
                    <p className="text-xs text-slate-500 truncate mt-0.5 max-w-xs">{r.form.description}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">{formatDateTime(r.submitted_at)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={r.is_anonymous ? 'default' : 'info'}>
                    {r.is_anonymous ? 'Anonymous' : 'Named'}
                  </Badge>
                  <span className="text-xs text-slate-400">{r.answers?.length ?? 0} answers →</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="My Submission" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <p className="font-semibold text-slate-900">{selected.form?.title}</p>
              <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(selected.submitted_at)}</p>
            </div>
            {(selected.answers ?? [])
              .sort((a, b) => (a.question?.order_index ?? 0) - (b.question?.order_index ?? 0))
              .map(ans => (
                <div key={ans.id} className="space-y-1">
                  <p className="text-sm font-medium text-slate-700">{ans.question?.question_text}</p>
                  {ans.question?.question_type === 'rating' ? (
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map(s => (
                        <Star key={s} className={`w-5 h-5 ${s <= (ans.rating_value ?? 0) ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
                      {ans.answer_text || <span className="text-slate-400 italic">No answer</span>}
                    </p>
                  )}
                </div>
              ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
