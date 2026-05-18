'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { createClient } from '@/lib/supabase/client'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'
import {
  Plus,
  ClipboardList,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Eye,
} from 'lucide-react'
import type { FeedbackForm } from '@/types'

export default function FormsPage() {
  const [forms, setForms] = useState<FeedbackForm[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const loadForms = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('feedback_forms')
      .select('*, creator:profiles(full_name)')
      .order('created_at', { ascending: false })

    if (data) {
      const withCounts = await Promise.all(
        data.map(async form => {
          const { count } = await supabase
            .from('feedback_responses')
            .select('*', { count: 'exact', head: true })
            .eq('form_id', form.id)
          return { ...form, response_count: count ?? 0 }
        })
      )
      setForms(withCounts as FeedbackForm[])
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadForms() }, [loadForms])

  async function toggleActive(form: FeedbackForm) {
    const supabase = createClient()
    const { error } = await supabase
      .from('feedback_forms')
      .update({ is_active: !form.is_active })
      .eq('id', form.id)
    if (error) { toast.error('Failed to update'); return }
    toast.success(form.is_active ? 'Form deactivated' : 'Form activated')
    loadForms()
  }

  async function deleteForm(id: string) {
    if (!confirm('Delete this form and all its responses? This cannot be undone.')) return
    const supabase = createClient()
    const { error } = await supabase.from('feedback_forms').delete().eq('id', id)
    if (error) { toast.error('Failed to delete'); return }
    toast.success('Form deleted')
    loadForms()
  }

  const filtered = forms.filter(f =>
    f.title.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <PageLoader />

  return (
    <div>
      <Header
        title="Forms"
        subtitle="Manage your feedback forms"
        actions={
          <Link
            href="/admin/forms/new"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Form
          </Link>
        }
      />
      <div className="p-6">
        {/* Search */}
        <div className="mb-4">
          <input
            type="search"
            placeholder="Search forms…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full sm:w-72 px-4 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No forms yet"
            description="Create your first feedback form to start collecting responses."
            action={
              <Link
                href="/admin/forms/new"
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Form
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filtered.map(form => (
              <div
                key={form.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-slate-900 text-sm truncate">{form.title}</h3>
                    <Badge variant={form.is_active ? 'success' : 'default'}>
                      {form.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  {form.description && (
                    <p className="text-xs text-slate-500 truncate mb-2">{form.description}</p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span>{form.response_count} responses</span>
                    <span>Created {formatDate(form.created_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Link
                    href={`/admin/forms/${form.id}/responses`}
                    className="p-2 rounded-lg hover:bg-slate-100 transition text-slate-500 hover:text-slate-700"
                    title="View responses"
                  >
                    <Eye className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/admin/forms/${form.id}/edit`}
                    className="p-2 rounded-lg hover:bg-slate-100 transition text-slate-500 hover:text-slate-700"
                    title="Edit form"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => toggleActive(form)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition text-slate-500 hover:text-slate-700"
                    title={form.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {form.is_active
                      ? <ToggleRight className="w-4 h-4 text-emerald-500" />
                      : <ToggleLeft className="w-4 h-4" />
                    }
                  </button>
                  <button
                    onClick={() => deleteForm(form.id)}
                    className="p-2 rounded-lg hover:bg-red-50 transition text-slate-400 hover:text-red-500"
                    title="Delete form"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
