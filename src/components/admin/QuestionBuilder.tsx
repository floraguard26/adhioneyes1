'use client'

import { useState } from 'react'
import { Plus, Trash2, GripVertical, X } from 'lucide-react'
import type { FeedbackQuestion, QuestionType } from '@/types'

type DraftQuestion = Omit<FeedbackQuestion, 'id' | 'form_id'> & { tempId: string }

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'rating', label: 'Star Rating (1–5)' },
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'text', label: 'Text / Comment' },
  { value: 'yes_no', label: 'Yes / No' },
]

export function QuestionBuilder({
  questions,
  onChange,
}: {
  questions: DraftQuestion[]
  onChange: (questions: DraftQuestion[]) => void
}) {
  function addQuestion() {
    onChange([
      ...questions,
      {
        tempId: crypto.randomUUID(),
        question_text: '',
        question_type: 'rating',
        options: null,
        required: true,
        order_index: questions.length,
      },
    ])
  }

  function update(tempId: string, patch: Partial<DraftQuestion>) {
    onChange(questions.map(q => q.tempId === tempId ? { ...q, ...patch } : q))
  }

  function remove(tempId: string) {
    onChange(questions.filter(q => q.tempId !== tempId).map((q, i) => ({ ...q, order_index: i })))
  }

  function addOption(tempId: string) {
    const q = questions.find(q => q.tempId === tempId)
    if (!q) return
    update(tempId, { options: [...(q.options ?? []), ''] })
  }

  function updateOption(tempId: string, idx: number, val: string) {
    const q = questions.find(q => q.tempId === tempId)
    if (!q || !q.options) return
    const opts = [...q.options]
    opts[idx] = val
    update(tempId, { options: opts })
  }

  function removeOption(tempId: string, idx: number) {
    const q = questions.find(q => q.tempId === tempId)
    if (!q || !q.options) return
    update(tempId, { options: q.options.filter((_, i) => i !== idx) })
  }

  return (
    <div className="space-y-3">
      {questions.map((q, idx) => (
        <div key={q.tempId} className="bg-slate-50 rounded-xl border border-slate-200 p-4">
          <div className="flex items-start gap-3">
            <div className="mt-2 text-slate-300 cursor-grab">
              <GripVertical className="w-4 h-4" />
            </div>
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 w-5">Q{idx + 1}</span>
                <input
                  type="text"
                  value={q.question_text}
                  onChange={e => update(q.tempId, { question_text: e.target.value })}
                  placeholder="Enter question…"
                  className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
              <div className="flex items-center gap-3 ml-7">
                <select
                  value={q.question_type}
                  onChange={e => update(q.tempId, {
                    question_type: e.target.value as QuestionType,
                    options: e.target.value === 'multiple_choice' ? [''] : null,
                  })}
                  className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                >
                  {QUESTION_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5 text-sm text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={q.required}
                    onChange={e => update(q.tempId, { required: e.target.checked })}
                    className="rounded"
                  />
                  Required
                </label>
              </div>

              {q.question_type === 'multiple_choice' && (
                <div className="ml-7 space-y-2">
                  <p className="text-xs font-medium text-slate-500">Options</p>
                  {(q.options ?? []).map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt}
                        onChange={e => updateOption(q.tempId, oi, e.target.value)}
                        placeholder={`Option ${oi + 1}`}
                        className="flex-1 px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                      />
                      <button
                        type="button"
                        onClick={() => removeOption(q.tempId, oi)}
                        className="p-1 rounded text-slate-400 hover:text-red-500 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addOption(q.tempId)}
                    className="text-xs text-indigo-600 hover:text-indigo-500 font-medium flex items-center gap-1 transition"
                  >
                    <Plus className="w-3 h-3" /> Add option
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => remove(q.tempId)}
              className="mt-0.5 p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addQuestion}
        className="w-full py-3 border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-xl text-sm text-slate-400 hover:text-indigo-600 font-medium flex items-center justify-center gap-2 transition-colors"
      >
        <Plus className="w-4 h-4" />
        Add Question
      </button>
    </div>
  )
}
