import { useState } from 'react'
import { ArrowDownUp } from 'lucide-react'
import { motion } from 'framer-motion'
import { useJobStore } from '../../store/useJobStore'
import { filterRecords } from '../../lib/calculations'
import { formatDate, cn } from '../../lib/utils'
import { StatusBadge } from '../common/StatusBadge'
import { EmptyState } from '../common/EmptyState'

interface Props {
  onEdit: (r: any) => void
  onDelete: (r: any) => void
}

type SortKey = 'dateApplied' | 'company' | 'position' | 'updatedAt'

const COLUMNS: { key: SortKey | 'status' | 'channel' | 'location' | 'salary' | 'actions'; label: string; sortable?: boolean }[] = [
  { key: 'company', label: '公司', sortable: true },
  { key: 'position', label: '岗位', sortable: true },
  { key: 'status', label: '状态' },
  { key: 'location', label: '地点' },
  { key: 'channel', label: '渠道' },
  { key: 'salary', label: '薪资' },
  { key: 'dateApplied', label: '投递日期', sortable: true },
  { key: 'updatedAt', label: '最后更新', sortable: true },
  { key: 'actions', label: '' },
]

export function ListView({ onEdit, onDelete }: Props) {
  const records = useJobStore((s) => s.records)
  const filters = useJobStore((s) => s.filters)
  const sortBy = useJobStore((s) => s.sortBy)
  const sortDir = useJobStore((s) => s.sortDir)
  const setSort = useJobStore((s) => s.setSort)
  const customStatuses = useJobStore((s) => s.customStatuses)
  const statusOrder = useJobStore((s) => s.statusOrder)

  let filtered = filterRecords(records, filters)
  filtered = [...filtered].sort((a, b) => {
    const mul = sortDir === 'asc' ? 1 : -1
    const va = (a as any)[sortBy]
    const vb = (b as any)[sortBy]
    if (va < vb) return -1 * mul
    if (va > vb) return 1 * mul
    return 0
  })

  if (records.length === 0) return <EmptyState variant="fresh" />
  if (filtered.length === 0) return <EmptyState variant="no-results" />

  return (
    <div className="px-3 sm:px-5 pb-6 animate-fade-in">
      {/* 快速添加行 */}
      <QuickAddRow />

      {/* 桌面表格 */}
      <div className="hidden md:block rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
              <tr className="text-left text-xs text-slate-500 dark:text-slate-400">
                {COLUMNS.map((c) => (
                  <th key={c.key} className={cn('px-3 py-2.5 font-medium whitespace-nowrap', c.key === 'actions' ? 'w-32' : '')}>
                    {c.sortable ? (
                      <button onClick={() => setSort(c.key as any)} className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200">
                        {c.label}
                        <ArrowDownUp className={cn('w-3 h-3', sortBy === c.key && 'text-brand-600 dark:text-brand-400')} />
                      </button>
                    ) : c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((r) => (
                <motion.tr
                  key={r.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{r.company}</td>
                  <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">{r.position}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <StatusBadge status={r.status} customStatuses={customStatuses} statusOrder={statusOrder} />
                  </td>
                  <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">{r.location || '-'}</td>
                  <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">{r.channel || '-'}</td>
                  <td className="px-3 py-2.5 text-brand-600 dark:text-brand-400 whitespace-nowrap">{r.salaryRange || '-'}</td>
                  <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">{formatDate(r.dateApplied)}</td>
                  <td className="px-3 py-2.5 text-slate-400 dark:text-slate-500 text-xs whitespace-nowrap">{formatDate(r.updatedAt)}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button onClick={() => onEdit(r)} className="h-7 px-2 rounded text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">编辑</button>
                      <button onClick={() => onDelete(r)} className="h-7 px-2 rounded text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30">删除</button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 移动卡片列表 */}
      <div className="md:hidden space-y-2">
        {filtered.map((r) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{r.company} · {r.position}</div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {r.location && <span>{r.location}</span>}
                  {r.channel && <span>· {r.channel}</span>}
                  <span>· {formatDate(r.dateApplied)}</span>
                </div>
              </div>
              <StatusBadge status={r.status} customStatuses={customStatuses} statusOrder={statusOrder} />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button onClick={() => onEdit(r)} className="h-7 px-3 rounded-md text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">编辑</button>
              <button onClick={() => onDelete(r)} className="h-7 px-3 rounded-md text-xs text-rose-600 border border-rose-200 dark:text-rose-400 dark:border-rose-900">删除</button>
              {r.salaryRange && <span className="ml-auto text-xs text-brand-600 dark:text-brand-400">{r.salaryRange}</span>}
            </div>
          </motion.div>
        ))}
      </div>

      {/* 被拒原因分布（可选：在列表底部加个小图） */}
      <RejectReasonBar />
    </div>
  )
}

/** 列表视图顶部的快速添加行（行内录入：公司/岗位 + 回车保存） */
function QuickAddRow() {
  const [company, setCompany] = useState('')
  const [position, setPosition] = useState('')
  const [open, setOpen] = useState(false)
  const addRecord = useJobStore((s) => s.addRecord)
  const now = new Date().toISOString().slice(0, 10)

  function handleSave() {
    if (!company.trim() || !position.trim()) return
    addRecord({
      company: company.trim(),
      position: position.trim(),
      dateApplied: now,
      status: 'applied',
    })
    setCompany('')
    setPosition('')
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full mb-3 h-10 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 hover:border-brand-400 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-300 flex items-center justify-center gap-1 transition-colors"
      >
        <span className="w-4 h-4">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
        </span>
        快速添加一条投递
      </button>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-3 rounded-xl bg-white dark:bg-slate-900 border border-brand-200 dark:border-brand-700 p-3"
    >
      <div className="flex items-center gap-2 flex-wrap">
        <input
          autoFocus
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          placeholder="公司名"
          className="flex-1 min-w-[160px] h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        />
        <input
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          placeholder="岗位"
          className="flex-1 min-w-[160px] h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        />
        <button onClick={handleSave} className="h-9 px-4 rounded-md bg-brand-600 text-white text-sm hover:bg-brand-700">保存</button>
        <button onClick={() => { setOpen(false); setCompany(''); setPosition('') }} className="h-9 px-3 rounded-md text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">取消</button>
      </div>
    </motion.div>
  )
}

function RejectReasonBar() {
  const records = useJobStore((s) => s.records)
  const rejected = records.filter((r) => r.status === 'rejected')
  if (rejected.length === 0) return null
  const counts: Record<string, number> = {}
  let noReason = 0
  for (const r of rejected) {
    if (r.rejectReason) counts[r.rejectReason] = (counts[r.rejectReason] ?? 0) + 1
    else noReason++
  }
  const total = rejected.length
  const max = Math.max(...Object.values(counts), 1)
  return (
    <div className="mt-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3">
      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">被拒原因分布（{total} 条拒绝）</div>
      <div className="space-y-1.5">
        {Object.entries(counts).map(([reason, c]) => (
          <div key={reason} className="flex items-center gap-2">
            <div className="w-16 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{reason}</div>
            <div className="flex-1 h-5 bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(c / max) * 100}%` }}
                transition={{ duration: 0.5 }}
                className="h-full bg-rose-400 dark:bg-rose-500 rounded"
              />
            </div>
            <div className="w-10 text-right text-[11px] text-slate-400 tabular-nums">{Math.round((c / total) * 100)}%</div>
          </div>
        ))}
        {noReason > 0 && (
          <div className="flex items-center gap-2 opacity-60">
            <div className="w-16 text-[11px] text-slate-400 shrink-0">未标注</div>
            <div className="flex-1 h-5 bg-slate-100 dark:bg-slate-800 rounded" />
            <div className="w-10 text-right text-[11px] text-slate-400 tabular-nums">{noReason}</div>
          </div>
        )}
      </div>
    </div>
  )
}

// —— helpers ——
