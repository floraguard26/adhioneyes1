'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Badge } from '@/components/ui/Badge'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { RatingChart } from '@/components/charts/RatingChart'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime } from '@/lib/utils'
import { MessageSquare, Star } from 'lucide-react'
import type { FeedbackForm, FeedbackQuestion, FeedbackResponse, ResponseAnswer } from '@/types'

interface FullResponse extends Omit<FeedbackResponse, 'submitter'> {
  answers: (ResponseAnswer & { question: FeedbackQuestion })[]
  submitter: { full_name: string; email: string } | null
}

export default function FormResponsesPage() {
  const { id } = useParams<{ id: string }>()
  const [form, setForm] = useState<FeedbackForm | null>(null)
  const [questions, setQuestions] = useState<FeedbackQuestion[]>([])
  const [responses, setResponses] = useState<FullResponse[]>([])
  const [selected, setSelected] = useState<FullResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [{ data: formData }, { data: qs }, { data: resp }] = await Promise.all([
      supabase.from('feedback_forms').select('*').eq('id', id).single(),
      supabase.from('feedback_questions').select('*').eq('form_id', id).order('order_index'),
      supabase
        .from('feedback_responses')
        .select('*, submitter:profiles(full_name, email), answers:response_answers(*, question:feedback_questions(*))')
        .eq('form_id', id)
        .order('submitted_at', { ascending: false }),
    ])
    setForm(formData)
    setQuestions(qs ?? [])
    setResponses((resp as FullResponse[]) ?? [])
    setLoading(false)
  }, [id])

  useEffect(() => { load() }, [load])

  // Build rating distribution for rating questions
  const ratingQuestions = questions.filter(q => q.question_type === 'rating')
  const ratingData = ratingQuestions.map(q => {
    const dist: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 }
    responses.forEach(r => {
      const ans = r.answers?.find(a => a.question_id === q.id)
      if (ans?.rating_value) dist[String(ans.rating_value)] = (dist[String(ans.rating_value)] || 0) + 1
    })
    return {
      question: q.question_text,
      data: Object.entries(dist).map(([label, count]) => ({ label: `${label}★`, count })),
    }
  })

  if (loading) return <PageLoader />

  return (
    <div>
      <Header title={form?.title ?? 'Form Responses'} subtitle={`${responses.length} responses`} />
      <div className="p-6 space-y-6">
        {/* Rating analysis */}
        {ratingData.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ratingData.map(rd => (
              <div key={rd.question} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <p className="text-sm font-semibold text-slate-900 mb-3 line-clamp-2">{rd.question}</p>
                <RatingChart data={rd.data} />
              </div>
            ))}
          </div>
        )}

        {/* Response list */}
        {responses.length === 0 ? (
          <EmptyState icon={MessageSquare} title="No responses yet" description="Responses will appear here once students submit the form." />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">All Responses</h2>
            </div>
            <div className="divide-y divide-slate-50">
              {responses.map(r => (
                <div
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className="px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {r.is_anonymous ? 'Anonymous' : r.submitter?.full_name ?? 'Unknown'}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(r.submitted_at)}</p>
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
          </div>
        )}
      </div>

      {/* Response detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Response Detail" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {selected.is_anonymous ? 'Anonymous' : selected.submitter?.full_name}
                </p>
                <p className="text-xs text-slate-400">{formatDateTime(selected.submitted_at)}</p>
              </div>
            </div>
            {questions.map(q => {
              const ans = selected.answers?.find(a => a.question_id === q.id)
              return (
                <div key={q.id} className="space-y-1">
                  <p className="text-sm font-medium text-slate-700">{q.question_text}</p>
                  {q.question_type === 'rating' ? (
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map(s => (
                        <Star
                          key={s}
                          className={`w-5 h-5 ${s <= (ans?.rating_value ?? 0) ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
                      {ans?.answer_text ?? <span className="text-slate-400 italic">No answer</span>}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Modal>
    </div>
  )
}
