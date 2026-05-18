'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { QuestionBuilder } from '@/components/admin/QuestionBuilder'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import type { FeedbackQuestion, QuestionType } from '@/types'

type DraftQuestion = {
  tempId: string
  id?: string
  question_text: string
  question_type: QuestionType
  options: string[] | null
  required: boolean
  order_index: number
}

export default function EditFormPage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [allowAnonymous, setAllowAnonymous] = useState(false)
  const [questions, setQuestions] = useState<DraftQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [{ data: form }, { data: qs }] = await Promise.all([
      supabase.from('feedback_forms').select('*').eq('id', id).single(),
      supabase.from('feedback_questions').select('*').eq('form_id', id).order('order_index'),
    ])
    if (!form) { toast.error('Form not found'); router.push('/admin/forms'); return }
    setTitle(form.title)
    setDescription(form.description ?? '')
    setIsActive(form.is_active)
    setAllowAnonymous(form.allow_anonymous ?? false)
    setQuestions(
      (qs as FeedbackQuestion[] ?? []).map(q => ({
        tempId: q.id,
        id: q.id,
        question_text: q.question_text,
        question_type: q.question_type,
        options: q.options,
        required: q.required,
        order_index: q.order_index,
      }))
    )
    setLoading(false)
  }, [id, router])

  useEffect(() => { load() }, [load])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) { toast.error('Title is required'); return }
    setSaving(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('feedback_forms')
      .update({ title, description, is_active: isActive, allow_anonymous: allowAnonymous })
      .eq('id', id)

    if (error) { toast.error('Failed to update form'); setSaving(false); return }

    // Remove all old questions, re-insert
    await supabase.from('feedback_questions').delete().eq('form_id', id)
    if (questions.length > 0) {
      await supabase.from('feedback_questions').insert(
        questions.map((q, i) => ({
          form_id: id,
          question_text: q.question_text,
          question_type: q.question_type,
          options: q.question_type === 'multiple_choice' ? q.options : null,
          required: q.required,
          order_index: i,
        }))
      )
    }

    toast.success('Form updated!')
    router.push('/admin/forms')
  }

  if (loading) return <PageLoader />

  return (
    <div>
      <Header title="Edit Form" subtitle={title} />
      <div className="p-6 max-w-2xl">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Form Details</h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition resize-none"
              />
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} className="rounded accent-indigo-600" />
                Active
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={allowAnonymous} onChange={e => setAllowAnonymous(e.target.checked)} className="rounded accent-indigo-600" />
                Allow anonymous
              </label>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-4">Questions</h2>
            <QuestionBuilder questions={questions} onChange={setQuestions} />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors shadow-sm"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/admin/forms')}
              className="px-6 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
