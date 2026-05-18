'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import { Star, CheckCircle } from 'lucide-react'
import type { FeedbackForm, FeedbackQuestion } from '@/types'

type Answers = Record<string, string | number>

export default function SubmitFormPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [form, setForm] = useState<FeedbackForm | null>(null)
  const [questions, setQuestions] = useState<FeedbackQuestion[]>([])
  const [answers, setAnswers] = useState<Answers>({})
  const [anonymous, setAnonymous] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [alreadySubmitted, setAlreadySubmitted] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const [{ data: formData }, { data: qs }] = await Promise.all([
      supabase.from('feedback_forms').select('*').eq('id', id).single(),
      supabase.from('feedback_questions').select('*').eq('form_id', id).order('order_index'),
    ])

    if (!formData || !formData.is_active) {
      toast.error('This form is not available')
      router.push('/student')
      return
    }

    // Check if already submitted
    const { data: existing } = await supabase
      .from('feedback_responses')
      .select('id')
      .eq('form_id', id)
      .eq('submitted_by', user?.id)
      .maybeSingle()

    if (existing) {
      setAlreadySubmitted(true)
    }

    setForm(formData)
    setQuestions((qs as FeedbackQuestion[]) ?? [])
    setLoading(false)
  }, [id, router])

  useEffect(() => { load() }, [load])

  function setAnswer(questionId: string, value: string | number) {
    setAnswers(prev => ({ ...prev, [questionId]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    // Validate required questions
    const missing = questions.filter(q => q.required && !answers[q.id] && answers[q.id] !== 0)
    if (missing.length > 0) {
      toast.error(`Please answer all required questions (${missing.length} remaining)`)
      return
    }

    setSubmitting(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: response, error } = await supabase
      .from('feedback_responses')
      .insert({
        form_id: id,
        submitted_by: anonymous ? null : user?.id,
        is_anonymous: anonymous,
      })
      .select()
      .single()

    if (error || !response) {
      toast.error('Failed to submit feedback')
      setSubmitting(false)
      return
    }

    const answersToInsert = questions.map(q => ({
      response_id: response.id,
      question_id: q.id,
      answer_text: q.question_type !== 'rating' ? String(answers[q.id] ?? '') : null,
      rating_value: q.question_type === 'rating' ? Number(answers[q.id] ?? 0) : null,
    }))

    const { error: ansError } = await supabase.from('response_answers').insert(answersToInsert)
    if (ansError) {
      toast.error('Feedback submitted but answers failed to save')
    }

    setSubmitted(true)
    setSubmitting(false)
  }

  if (loading) return <PageLoader />

  if (alreadySubmitted) {
    return (
      <div>
        <Header title={form?.title ?? ''} />
        <div className="p-6 flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mb-4">
            <CheckCircle className="w-8 h-8 text-amber-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Already Submitted</h2>
          <p className="text-slate-500 text-sm mb-6">You have already submitted feedback for this form.</p>
          <button
            onClick={() => router.push('/student')}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div>
        <Header title={form?.title ?? ''} />
        <div className="p-6 flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Thank you!</h2>
          <p className="text-slate-500 text-sm mb-6">Your feedback has been submitted successfully.</p>
          <button
            onClick={() => router.push('/student')}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Header title={form?.title ?? ''} subtitle={form?.description ?? undefined} />
      <div className="p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {questions.map((q, idx) => (
            <div key={q.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <div className="flex items-start gap-2 mb-3">
                <span className="text-xs font-bold text-indigo-500 mt-0.5 w-5 flex-shrink-0">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{q.question_text}</p>
                  {q.required && <span className="text-xs text-red-400">Required</span>}
                </div>
              </div>

              {q.question_type === 'rating' && (
                <div className="flex items-center gap-1 ml-7">
                  {[1, 2, 3, 4, 5].map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setAnswer(q.id, s)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 transition-colors ${
                          s <= Number(answers[q.id] ?? 0)
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-200 hover:text-amber-200'
                        }`}
                      />
                    </button>
                  ))}
                  {answers[q.id] && (
                    <span className="ml-2 text-sm text-slate-500">{answers[q.id]}/5</span>
                  )}
                </div>
              )}

              {q.question_type === 'multiple_choice' && (
                <div className="ml-7 space-y-2">
                  {(q.options ?? []).map(opt => (
                    <label key={opt} className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswer(q.id, opt)}
                        className="accent-indigo-600"
                      />
                      <span className="text-sm text-slate-700 group-hover:text-slate-900 transition">{opt}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.question_type === 'text' && (
                <textarea
                  rows={3}
                  value={String(answers[q.id] ?? '')}
                  onChange={e => setAnswer(q.id, e.target.value)}
                  placeholder="Your answer…"
                  className="ml-7 w-[calc(100%-1.75rem)] px-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition resize-none"
                />
              )}

              {q.question_type === 'yes_no' && (
                <div className="ml-7 flex gap-3">
                  {['Yes', 'No'].map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswer(q.id, opt)}
                      className={`px-6 py-2 rounded-xl text-sm font-medium border transition-all ${
                        answers[q.id] === opt
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Anonymous option */}
          {(form as FeedbackForm & { allow_anonymous?: boolean })?.allow_anonymous && (
            <label className="flex items-center gap-3 bg-white rounded-2xl border border-slate-200 p-4 cursor-pointer hover:border-slate-300 transition">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={e => setAnonymous(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">Submit anonymously</p>
                <p className="text-xs text-slate-500">Your name won&apos;t be attached to this response</p>
              </div>
            </label>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors shadow-sm"
            >
              {submitting ? 'Submitting…' : 'Submit Feedback'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/student')}
              className="px-6 py-2.5 text-sm text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
