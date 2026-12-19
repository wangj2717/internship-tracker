import { MoreHorizontal, Pencil, Trash2, Check } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useRef, useEffect } from 'react'
import { useJobStore } from '../../store/useJobStore'
import { formatDate, cn, ensureHttp } from '../../lib/utils'
import { StatusBadge } from '../common/StatusBadge'
import { getEffectiveStatuses } from '../../data/statusConfig'
import type { JobRecord } from '../../types'

interface Props {
  record: JobRecord
  onEdit: () => void
  onDelete: () => void
  onChangeStatus?: (s: string) => void
  draggable?: boolean
  /** 倒计时 / 已过标记 */
  highlightInterview?: boolean
  overdueInterview?: boolean
  hoursUntilInterview?: number | null
}

export function JobCard({
  record,
  onEdit,
  onDelete,
  onChangeStatus,
  draggable,
  highlightInterview,
  hoursUntilInterview,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [interviewMenuOpen, setInterviewMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const customStatuses = useJobStore((s) => s.customStatuses)
  const statusOrder = useJobStore((s) => s.statusOrder)

  useEffect(() => {
    if (!menuOpen && !interviewMenuOpen) return
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
        setInterviewMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen, interviewMenuOpen])

  const notePreview = record.notes
    ? record.notes.length > 60 ? record.notes.slice(0, 58) + '…' : record.notes
    : undefined

  const effective = getEffectiveStatuses(customStatuses, statusOrder)
  const interviewPast: boolean =
    !!(record.interviewAt && new Date(record.interviewAt).getTime() < Date.now() && record.status === 'interview')

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'relative rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card p-3 sm:p-4',
        'transition-all hover:shadow-pop hover:border-slate-300 dark:hover:border-slate-700',
        draggable && 'cursor-grab active:cursor-grabbing',
        highlightInterview && 'ring-2 ring-violet-400/40 dark:ring-violet-500/50',
        interviewPast && 'opacity-80',
      )}
    >
      {/* 右上角操作菜单 */}
      <div className="absolute top-2 right-2" ref={menuRef} onPointerDown={(e) => e.stopPropagation()}>
        <button
          onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v) }}
          aria-label="更多操作"
          className="w-7 h-7 rounded-md inline-flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {/* 状态快速切换弹出层 —— 桌面端：点状态徽标或展开菜单 */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -4 }}
              className="absolute right-0 top-8 z-10 w-40 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-pop py-1 text-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="w-full flex items-center gap-2 h-8 px-3 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                onClick={() => { setMenuOpen(false); onEdit() }}
              >
                <Pencil className="w-3.5 h-3.5" /> 编辑
              </button>
              {onChangeStatus && (
                <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px] text-slate-400 mb-1.5">移动到</div>
                  <div className="space-y-0.5 max-h-48 overflow-y-auto">
                    {effective.map((s) => {
                      const current = s.key === record.status
                      return (
                        <button
                          key={s.key}
                          onClick={() => { setMenuOpen(false); onChangeStatus(s.key) }}
                          className={cn(
                            'w-full flex items-center gap-2 h-7 px-1.5 rounded text-xs',
                            current ? 'font-semibold text-slate-800 dark:text-slate-100' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800',
                          )}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dot }} />
                          {s.label}
                          {current && <Check className="w-3 h-3 ml-auto" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
              <button
                className="w-full flex items-center gap-2 h-8 px-3 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                onClick={() => { setMenuOpen(false); onDelete() }}
              >
                <Trash2 className="w-3.5 h-3.5" /> 删除
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 主内容 */}
      <div className="pr-8">
        <div className="flex items-start gap-1">
          <h3 className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
            {record.company}
          </h3>
          {record.jobUrl && (
            <a
              href={ensureHttp(record.jobUrl)}
              target="_blank" rel="noreferrer noopener"
              aria-label="岗位链接"
              className="shrink-0 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 self-center"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>
            </a>
          )}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{record.position}</div>
      </div>

      {/* Meta */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
        {record.location && <span>{record.location}</span>}
        {record.channel && <span>· {record.channel}</span>}
        <span>· 投递于 {formatDate(record.dateApplied)}</span>
        {record.salaryRange && <span className="ml-auto text-brand-600 dark:text-brand-400 font-medium">{record.salaryRange}</span>}
      </div>

      {/* 状态徽标 —— 移动端点这里直接弹移动菜单（一级可达） */}
      <div className="mt-2.5 flex items-center gap-2 flex-wrap">
        <button
          onClick={(e) => { e.stopPropagation(); onEdit() }}
          className="inline-flex items-center"
          aria-label="当前状态（点击可编辑）"
        >
          <StatusBadge
            status={record.status}
            customStatuses={customStatuses}
            statusOrder={statusOrder}
            dimmed={interviewPast}
          />
        </button>

        {/* 面试时间 / 倒计时 / 已过 */}
        {record.interviewAt && (
          <div className="relative group" ref={menuRef} onPointerDown={(e) => e.stopPropagation()}>
            <button
              onClick={(e) => { e.stopPropagation(); setInterviewMenuOpen((v) => !v) }}
              className={cn(
                'inline-flex items-center gap-1 text-[11px] rounded-md px-2 py-0.5 border transition-colors',
                interviewPast
                  ? 'text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 line-through'
                  : highlightInterview || hoursUntilInterview !== null
                    ? 'text-violet-700 dark:text-violet-200 bg-violet-50 dark:bg-violet-950/40 border-violet-200 dark:border-violet-800 font-medium'
                    : 'text-violet-600 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40 border-violet-200 dark:border-violet-800',
              )}
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
              {interviewPast ? '已过' : formatDate(record.interviewAt)}
              {!interviewPast && hoursUntilInterview !== null && (() => {
                const h = hoursUntilInterview!
                return (
                  <span className="ml-1 tabular-nums">
                    · {h < 24 ? `${Math.round(h)}h后` : `${Math.round(h / 24)}天后`}
                  </span>
                )
              })()}
            </button>
            {/* 面试时间操作菜单 */}
            <AnimatePresence>
              {interviewMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  className="absolute left-0 top-8 z-20 w-40 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-pop py-1 text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    className="w-full flex items-center gap-2 h-8 px-3 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    onClick={() => {
                      setInterviewMenuOpen(false)
                      if (onChangeStatus) onChangeStatus('interview') // 保证状态是 interview
                      onEdit()
                    }}
                  >
                    编辑（改期）
                  </button>
                  <button
                    className="w-full flex items-center gap-2 h-8 px-3 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    onClick={() => {
                      setInterviewMenuOpen(false)
                      // 直接调用 store action 清除 interviewAt
                      useJobStore.getState().updateRecord(record.id, { interviewAt: undefined })
                    }}
                  >
                    清除面试时间
                  </button>
                  {hoursUntilInterview !== null && !interviewPast && (
                    <button
                      className="w-full flex items-center gap-2 h-8 px-3 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      onClick={() => {
                        setInterviewMenuOpen(false)
                        // 导出 .ics（简单实现：在子组件里）
                        exportInterviewIcs(record)
                      }}
                    >
                      导出 .ics 日历
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* 待跟进徽标 —— 右上角浮起来 */}
        {(() => {
          const needFollow = (() => {
            if (record.status === 'offer' || record.status === 'rejected') return false
            const last = record.timeline && record.timeline.length > 0
              ? record.timeline[record.timeline.length - 1].at
              : record.updatedAt
            const threshold = record.autoFollowUpDays ?? 7
            const days = Math.floor((Date.now() - new Date(last).getTime()) / 86400000)
            return days >= threshold
          })()
          if (!needFollow) return null
          return (
            <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-md px-2 py-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              待跟进
            </span>
          )
        })()}
      </div>

      {notePreview && (
        <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{notePreview}</div>
      )}
    </motion.div>
  )
}

function exportInterviewIcs(r: JobRecord) {
  if (!r.interviewAt) return
  const d = new Date(r.interviewAt)
  const end = new Date(d.getTime() + 3600 * 1000) // +1h
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (dt: Date) =>
    `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}00Z`

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//InternTracker//CN',
    'BEGIN:VEVENT',
    `UID:${r.id}@intern-tracker.local`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(d)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:面试 - ${r.company} ${r.position}`,
    `DESCRIPTION:${r.notes ?? ''}`,
    r.location ? `LOCATION:${r.location}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean)
  const text = lines.join('\r\n')
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `interview-${r.company}-${r.dateApplied}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
