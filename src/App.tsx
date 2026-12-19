import { useState, useEffect, Children, type ReactNode } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Sidebar, BottomNav } from './components/layout/Nav'
import { Header } from './components/layout/Header'
import { FilterBar } from './components/filter/FilterBar'
import { StatsRow } from './components/stats/StatsRow'
import { BoardView } from './components/board/BoardView'
import { ListView } from './components/list/ListView'
import { StatsView } from './components/stats/StatsView'
import { JobFormModal } from './components/modals/JobFormModal'
import { ConfirmDialog } from './components/modals/ConfirmDialog'
import { ToastContainer, toast } from './components/feedback/Toast'
import { ImportExportBar } from './components/layout/ImportExportBar'
import { useJobStore } from './store/useJobStore'
import { filterRecords, calculateStats, needsFollowUp } from './lib/calculations'
import { formatDate, cn } from './lib/utils'
import type { JobRecord } from './types'

function App() {
  const view = useJobStore((s) => s.view)
  const records = useJobStore((s) => s.records)
  const filters = useJobStore((s) => s.filters)
  const addRecord = useJobStore((s) => s.addRecord)
  const updateRecord = useJobStore((s) => s.updateRecord)
  const deleteRecord = useJobStore((s) => s.deleteRecord)
  const pendingFollowUpDays = useJobStore((s) => s.pendingFollowUpDays)

  const filtered = filterRecords(records, filters)
  const stats = calculateStats(filtered, pendingFollowUpDays)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<JobRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<JobRecord | null>(null)
  const [continuous, setContinuous] = useState(false)

  const theme = useJobStore((s) => s.theme)

  // 订阅主题变化：同步切换 <html> 的 dark class（旧实现只在挂载时读一次，导致切换无反应）
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const count = useJobStore.getState().records?.length ?? 0
    if (count === 0) useJobStore.getState().resetAll()
  }, [])

  function handleAdd() { setEditing(null); setFormOpen(true) }
  function handleEdit(r: JobRecord) { setEditing(r); setFormOpen(true) }
  function handleSave(data: any) {
    if (editing) {
      updateRecord(editing.id, data)
      toast('已保存修改', 'success')
    } else {
      addRecord(data)
      toast('已添加投递', 'success')
    }
    if (!continuous) {
      setFormOpen(false)
      setEditing(null)
    }
  }
  function handleDeleteConfirm() {
    if (!deleteTarget) return
    deleteRecord(deleteTarget.id)
    toast(`已删除「${deleteTarget.company} · ${deleteTarget.position}」`, 'success')
    setDeleteTarget(null)
  }

  return (
    <div className="flex h-full">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 pb-14 md:pb-0">
        <Header onAdd={handleAdd} />
        {view !== 'today' && <FilterBar />}

        <main className="flex-1 overflow-y-auto">
          <div className={cn('py-4', view === 'today' ? 'px-3 sm:px-5 pb-20 md:pb-6' : 'space-y-4')}>
            {view !== 'today' && <StatsRow stats={stats} />}

            <AnimatePresence mode="wait">
              {view === 'today' && (
                <TodayView onEdit={handleEdit} onDelete={(r) => setDeleteTarget(r)} onAdd={handleAdd} />
              )}
              {view === 'board' && (
                <BoardView onEdit={handleEdit} onDelete={(r) => setDeleteTarget(r)} key="board" />
              )}
              {view === 'list' && (
                <ListView onEdit={handleEdit} onDelete={(r) => setDeleteTarget(r)} key="list" />
              )}
              {view === 'stats' && <StatsView key="stats" />}
            </AnimatePresence>
          </div>
        </main>
        <ImportExportBar />
      </div>
      <BottomNav />

      <JobFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null) }}
        initial={editing}
        onSave={handleSave}
        continuous={continuous}
        setContinuous={setContinuous}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        title="删除这条投递记录？"
        description={deleteTarget ? `将删除「${deleteTarget.company} · ${deleteTarget.position}」，此操作无法撤销。` : ''}
        confirmLabel="确认删除"
        danger
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
      <ToastContainer />
    </div>
  )
}

function TodayView({
  onEdit, onAdd,
}: {
  onEdit: (r: JobRecord) => void
  onDelete: (r: JobRecord) => void
  onAdd: () => void
}) {
  const records = useJobStore((s) => s.records)
  const pendingFollowUpDays = useJobStore((s) => s.pendingFollowUpDays)

  const now = Date.now()

  const upcoming = records
    .filter((r) => r.interviewAt && r.status === 'interview')
    .map((r) => ({ r, ts: new Date(r.interviewAt!).getTime() }))
    .filter(({ ts }) => ts - now < 7 * 24 * 3600 * 1000 && ts - now > -24 * 3600 * 1000)
    .sort((a, b) => a.ts - b.ts)

  const followUp = records.filter((r) => needsFollowUp(r, pendingFollowUpDays))

  const threeDaysAgo = new Date()
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)
  threeDaysAgo.setHours(0, 0, 0, 0)
  const recent = records
    .filter((r) => new Date(r.dateApplied + 'T00:00:00').getTime() >= threeDaysAgo.getTime())
    .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied))

  const lastWeekAgo = new Date()
  lastWeekAgo.setDate(lastWeekAgo.getDate() - 7)
  const activity: { time: number; text: string; company: string }[] = []
  for (const r of records) {
    for (const t of (r.timeline ?? [])) {
      const ts = new Date(t.at).getTime()
      if (ts >= lastWeekAgo.getTime()) {
        activity.push({ time: ts, text: `→ ${t.status}`, company: r.company })
      }
    }
  }
  activity.sort((a, b) => b.time - a.time)

  return (
    <div className="space-y-4 animate-fade-in max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            你好，今天是 {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {upcoming.length > 0 ? `有 ${upcoming.length} 场面试临近` : '今日无面试安排'}
            {followUp.length > 0 && ` · ${followUp.length} 条需要跟进`}
          </p>
        </div>
        <button onClick={onAdd}
          className="h-9 px-3 rounded-lg bg-brand-600 text-white text-sm hover:bg-brand-700 flex items-center gap-1.5 shadow-sm">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
          新增投递
        </button>
      </div>

      <TodaySection title="面试倒计时" subtitle={upcoming.length > 0 ? `${upcoming.length} 场面试在 7 天内` : '暂时没有面试安排'} emptyMsg="最近 7 天没有面试，继续加油投 ！">
        {upcoming.map(({ r, ts }) => {
          const diffHours = (ts - now) / 3600000
          const dayLabel = diffHours < 0 ? '已过' : diffHours < 24 ? '今天' : diffHours < 48 ? '明天' : `${Math.ceil(diffHours / 24)} 天后`
          const overdue = diffHours < 0
          return <InterviewCard key={r.id} record={r} dayLabel={dayLabel} overdue={overdue} onEdit={() => onEdit(r)} />
        })}
      </TodaySection>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TodaySection title={`待跟进 (${followUp.length})`} subtitle={`${pendingFollowUpDays} 天无任何状态变化`} emptyMsg="所有记录都在跟进中">
          {followUp.slice(0, 8).map((r) => {
            const lastAt = r.timeline && r.timeline.length > 0 ? r.timeline[r.timeline.length - 1].at : r.updatedAt
            const days = Math.floor((Date.now() - new Date(lastAt).getTime()) / 86400000)
            return (
              <div key={r.id} onClick={() => onEdit(r)} className="rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 p-3 cursor-pointer hover:border-amber-400">
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{r.company} · {r.position}</div>
                <div className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">已 {days} 天无状态变化 · 最后活动 {formatDate(lastAt)}</div>
              </div>
            )
          })}
        </TodaySection>

        <TodaySection title={`近 3 天新投递 (${recent.length})`} subtitle="保持节奏，海投不停" emptyMsg="最近 3 天没有新投递">
          {recent.map((r) => (
            <div key={r.id} onClick={() => onEdit(r)} className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 hover:border-brand-300 dark:hover:border-brand-700 cursor-pointer transition-colors">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{r.company} · {r.position}</div>
                <div className="text-[11px] text-slate-400 tabular-nums">{formatDate(r.dateApplied)}</div>
              </div>
            </div>
          ))}
        </TodaySection>
      </div>

      <TodaySection title="最近状态变更" subtitle="近 7 天内的活动时间线" emptyMsg="近 7 天没有状态变更" compact>
        {activity.slice(0, 12).map((a, i) => (
          <div key={i} className="flex items-center gap-3 py-1.5 text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0" />
            <span className="text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">{new Date(a.time).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })}</span>
            <span className="text-slate-700 dark:text-slate-200 truncate">{a.company} {a.text}</span>
          </div>
        ))}
      </TodaySection>
    </div>
  )
}

function TodaySection({ title, subtitle, children, emptyMsg, compact }: {
  title: string; subtitle?: string; children: ReactNode; emptyMsg?: string; compact?: boolean
}) {
  const arr = Children.toArray(children)
  return (
    <section className={cn('rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card', compact ? 'p-3' : 'p-4 sm:p-5')}>
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {arr.length > 0 ? (
        <div className={cn(compact ? '' : 'space-y-2')}>{children}</div>
      ) : (
        <div className="text-xs text-slate-400 py-6 text-center">{emptyMsg}</div>
      )}
    </section>
  )
}

function InterviewCard({ record, dayLabel, overdue, onEdit }: {
  record: JobRecord; dayLabel: string; overdue: boolean; onEdit: () => void
}) {
  return (
    <button onClick={onEdit} className={cn(
      'w-full text-left rounded-xl p-3 border transition-all',
      overdue
        ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-80'
        : 'bg-gradient-to-br from-violet-50 to-sky-50 dark:from-violet-950/30 dark:to-sky-950/30 border-violet-200 dark:border-violet-800 hover:shadow-sm',
    )}>
      <div className="flex items-start gap-3">
        <div className={cn('shrink-0 w-10 h-10 rounded-lg flex items-center justify-center',
          overdue ? 'bg-slate-200 dark:bg-slate-700 text-slate-500' : 'bg-violet-500/10 text-violet-600 dark:text-violet-300')}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn('text-[11px] font-medium px-1.5 py-0.5 rounded',
              overdue ? 'bg-slate-200 text-slate-500 dark:bg-slate-700' : 'bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300')}>{dayLabel}</span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{record.company} · {record.position}</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {formatDate(record.interviewAt)} · {record.location ?? '地点未标注'}
          </div>
        </div>
      </div>
    </button>
  )
}

export default App
