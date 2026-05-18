'use client'

import { useEffect, useState, useCallback } from 'react'
import { Header } from '@/components/layout/Header'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { Modal } from '@/components/ui/Modal'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime, exportToCSV } from '@/lib/utils'
import toast from 'react-hot-toast'
import { FileText, Download, Search, ChevronUp, ChevronDown, Star } from 'lucide-react'
import type { FeedbackResponse, FeedbackForm, FeedbackQuestion, ResponseAnswer } from '@/types'

const PAGE_SIZE = 20

interface FullResponse extends Omit<FeedbackResponse, 'submitter' | 'form'> {
  form: FeedbackForm
  submitter: { full_name: string; email: string } | null
  answers: (ResponseAnswer & { question: FeedbackQuestion })[]
}

export default function SubmissionsPage() {
  const [responses, setResponses] = useState<FullResponse[]>([])
  const [forms, setForms] = useState<FeedbackForm[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [formFilter, setFormFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sortField, setSortField] = useState<'submitted_at' | 'form'>('submitted_at')
  const [sortAsc, setSortAsc] = useState(false)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<FullResponse | null>(null)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [{ data: resp }, { data: formList }] = await Promise.all([
      supabase
        .from('feedback_responses')
        .select('*, form:feedback_forms(*), submitter:profiles(full_name, email), answers:response_answers(*, question:feedback_questions(*))')
        .order('submitted_at', { ascending: false }),
      supabase.from('feedback_forms').select('id, title').order('title'),
    ])
    setResponses((resp as FullResponse[]) ?? [])
    setForms((formList as FeedbackForm[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = responses.filter(r => {
    const search_ = search.toLowerCase()
    const matchSearch = !search ||
      r.form?.title?.toLowerCase().includes(search_) ||
      r.submitter?.full_name?.toLowerCase().includes(search_) ||
      r.submitter?.email?.toLowerCase().includes(search_)
    const matchForm = !formFilter || r.form_id === formFilter
    const matchDateFrom = !dateFrom || r.submitted_at >= dateFrom
    const matchDateTo = !dateTo || r.submitted_at <= dateTo + 'T23:59:59'
    return matchSearch && matchForm && matchDateFrom && matchDateTo
  }).sort((a, b) => {
    let av = sortField === 'submitted_at' ? a.submitted_at : (a.form?.title ?? '')
    let bv = sortField === 'submitted_at' ? b.submitted_at : (b.form?.title ?? '')
    return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av)
  })

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)

  function toggleSort(field: typeof sortField) {
    if (sortField === field) setSortAsc(!sortAsc)
    else { setSortField(field); setSortAsc(true) }
  }

  function SortIcon({ field }: { field: typeof sortField }) {
    if (sortField !== field) return <ChevronUp className="w-3 h-3 text-slate-300" />
    return sortAsc ? <ChevronUp className="w-3 h-3 text-indigo-600" /> : <ChevronDown className="w-3 h-3 text-indigo-600" />
  }

  function handleExport() {
    const rows = filtered.map(r => ({
      Form: r.form?.title ?? '',
      Submitter: r.is_anonymous ? 'Anonymous' : (r.submitter?.full_name ?? ''),
      Email: r.is_anonymous ? '' : (r.submitter?.email ?? ''),
      Date: formatDateTime(r.submitted_at),
      Anonymous: r.is_anonymous ? 'Yes' : 'No',
    }))
    exportToCSV(rows, 'submissions')
    toast.success('CSV exported')
  }

  if (loading) return <PageLoader />

  return (
    <div>
      <Header
        title="Submissions"
        subtitle={`${filtered.length} total`}
        actions={
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-slate-200 rounded-xl hover:bg-slate-50 transition text-slate-700"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        }
      />
      <div className="p-6 space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(0) }}
              className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition w-48"
            />
          </div>
          <select
            value={formFilter}
            onChange={e => { setFormFilter(e.target.value); setPage(0) }}
            className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
          >
            <option value="">All forms</option>
            {forms.map(f => <option key={f.id} value={f.id}>{f.title}</option>)}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={e => { setDateFrom(e.target.value); setPage(0) }}
            className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
          />
          <input
            type="date"
            value={dateTo}
            onChange={e => { setDateTo(e.target.value); setPage(0) }}
            className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
          />
        </div>

        {paginated.length === 0 ? (
          <EmptyState icon={FileText} title="No submissions" description="Submissions matching your filters will appear here." />
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th
                      className="text-left px-5 py-3 font-medium text-slate-500 cursor-pointer hover:text-slate-700 transition"
                      onClick={() => toggleSort('form')}
                    >
                      <div className="flex items-center gap-1">Form <SortIcon field="form" /></div>
                    </th>
                    <th className="text-left px-5 py-3 font-medium text-slate-500">Submitted by</th>
                    <th className="text-left px-5 py-3 font-medium text-slate-500">Type</th>
                    <th
                      className="text-left px-5 py-3 font-medium text-slate-500 cursor-pointer hover:text-slate-700 transition"
                      onClick={() => toggleSort('submitted_at')}
                    >
                      <div className="flex items-center gap-1">Date <SortIcon field="submitted_at" /></div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {paginated.map(r => (
                    <tr
                      key={r.id}
                      onClick={() => setSelected(r)}
                      className="hover:bg-slate-50 cursor-pointer transition"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-900">{r.form?.title ?? '–'}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {r.is_anonymous ? 'Anonymous' : (r.submitter?.full_name ?? '–')}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={r.is_anonymous ? 'default' : 'info'}>
                          {r.is_anonymous ? 'Anonymous' : 'Named'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-slate-400 text-xs">{formatDateTime(r.submitted_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between text-sm text-slate-500">
                <span>
                  {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(p => p - 1)}
                    disabled={page === 0}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    Prev
                  </button>
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= totalPages - 1}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Submission Detail" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <p className="font-semibold text-slate-900">{selected.form?.title}</p>
              <p className="text-xs text-slate-400 mt-0.5">{formatDateTime(selected.submitted_at)}</p>
            </div>
            {(selected.answers ?? []).sort((a, b) => (a.question?.order_index ?? 0) - (b.question?.order_index ?? 0)).map(ans => (
              <div key={ans.id} className="space-y-1">
                <p className="text-sm font-medium text-slate-700">{ans.question?.question_text ?? 'Unknown question'}</p>
                {ans.question?.question_type === 'rating' ? (
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star key={s} className={`w-5 h-5 ${s <= (ans.rating_value ?? 0) ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
                    {ans.answer_text ?? <span className="text-slate-400 italic">No answer</span>}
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
