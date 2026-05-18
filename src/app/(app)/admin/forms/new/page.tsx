'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { QuestionBuilder } from '@/components/admin/QuestionBuilder'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

type DraftQuestion = {
  tempId: string
  question_text: string
  question_type: 'rating' | 'multiple_choice' | 'text' | 'yes_no'
  options: string[] | null
  required: boolean
  order_index: number
}

export default function NewFormPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [allowAnonymous, setAllowAnonymous] = useState(false)
  const [questions, setQuestions] = useState<DraftQuestion[]>([])
  const [saving, setSaving] = useState(false)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) { toast.error('Form title is required'); return }
    if (questions.length === 0) { toast.error('Add at least one question'); return }
    const invalid = questions.find(q => !q.question_text.trim())
    if (invalid) { toast.error('All questions must have text'); return }

    setSaving(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: form, error } = await supabase
      .from('feedback_forms')
      .insert({ title, description, is_active: isActive, allow_anonymous: allowAnonymous, created_by: user?.id })
      .select()
      .single()

    if (error || !form) { toast.error('Failed to create form'); setSaving(false); return }

    const questionsToInsert = questions.map(q => ({
      form_id: form.id,
      question_text: q.question_text,
      question_type: q.question_type,
      options: q.question_type === 'multiple_choice' ? q.options : null,
      required: q.required,
      order_index: q.order_index,
    }))

    const { error: qError } = await supabase.from('feedback_questions').insert(questionsToInsert)
    if (qError) { toast.error('Form created but failed to save questions'); setSaving(false); return }

    toast.success('Form created!')
    router.push('/admin/forms')
  }

  return (
    <div>
      <Header title="New Form" subtitle="Build a new feedback form" />
      <div className="p-6 max-w-2xl">
        <form onSubmit={handleSave} className="space-y-6">
          {/* Form details */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Form Details</h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Course Feedback – Semester 1"
                className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Brief description shown to respondents…"
                className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition resize-none"
              />
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                Active (visible to students)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowAnonymous}
                  onChange={e => setAllowAnonymous(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                Allow anonymous submission
              </label>
            </div>
          </div>

          {/* Questions */}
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
              {saving ? 'Saving…' : 'Create Form'}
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
