import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence, useDragControls } from 'framer-motion'
import { X } from 'lucide-react'
import { Button } from '../common/Button'
import { Label } from '../common/Input'
import { Select } from '../common/Select'
import { getEffectiveStatuses } from '../../data/statusConfig'
import { CHANNEL_SUGGESTIONS, REJECT_REASONS, type StatusKey } from '../../types'
import { cn, ensureHttp } from '../../lib/utils'
import { useJobStore } from '../../store/useJobStore'

interface Props {
  open: boolean
  onClose: () => void
  initial?: any
  onSave: (data: any) => void
  /** 连续添加模式 */
  continuous?: boolean
  setContinuous?: (v: boolean) => void
}

type FormState = {
  company: string
  position: string
  channel: string
  location: string
  salaryRange: string
  jobUrl: string
  notes: string
  status: StatusKey
  dateApplied: string
  interviewAt: string
  rejectReason: string
}

function getInitial(r?: any): FormState {
  const today = new Date().toISOString().slice(0, 10)
  return {
    company: r?.company ?? '',
    position: r?.position ?? '',
    channel: r?.channel ?? '',
    location: r?.location ?? '',
    salaryRange: r?.salaryRange ?? '',
    jobUrl: r?.jobUrl ?? '',
    notes: r?.notes ?? '',
    status: r?.status ?? 'applied',
    dateApplied: r?.dateApplied ?? today,
    interviewAt: r?.interviewAt ? formatLocal(r.interviewAt) : '',
    rejectReason: r?.rejectReason ?? '',
  }
}

function formatLocal(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${dd}T${hh}:${mm}`
}

export function JobFormModal({ open, onClose, initial, onSave, continuous = false, setContinuous }: Props) {
  const [form, setForm] = useState<FormState>(() => getInitial(initial))
  const [moreOpen, setMoreOpen] = useState(false)
  const [touched, setTouched] = useState(false)
  const [confirmedClose, setConfirmedClose] = useState(false)
  const dragControls = useDragControls()
  const companyRef = useRef<HTMLInputElement>(null)

  const customStatuses = useJobStore((s) => s.customStatuses)
  const statusOrder = useJobStore((s) => s.statusOrder)
  const existing = useJobStore((s) => s.records)
  const effective = getEffectiveStatuses(customStatuses, statusOrder)

  // 渠道 datalist：内置常用 + 已有记录的去重值
  const channelDatalist = Array.from(new Set([
    ...CHANNEL_SUGGESTIONS,
    ...existing.map((r) => r.channel).filter(Boolean) as string[],
  ])).sort()
  const locationDatalist = Array.from(new Set(existing.map((r) => r.location).filter(Boolean) as string[])).sort()

  useEffect(() => {
    if (open) {
      setForm(getInitial(initial))
      setMoreOpen(false)
      setTouched(false)
      setConfirmedClose(false)
      // 自动聚焦公司输入框（新增模式下）
      if (!initial) {
        setTimeout(() => companyRef.current?.focus(), 80)
      }
    }
  }, [open, initial])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleSubmit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, form])

  const statusIsRejected = form.status === 'rejected'
  const valid = !!form.company.trim() && !!form.position.trim() && !!form.dateApplied.trim()

  function handleClose() {
    if (confirmedClose) return
    const changed = !initial
      ? (form.company || form.position || form.jobUrl)
      : Object.entries(form).some(([k, v]) => v !== (getInitial(initial) as any)[k])
    if (changed) {
      const ok = window.confirm('有未保存的修改，确定要关闭吗？')
      if (!ok) return
    }
    onClose()
  }

  function handleSubmit() {
    setTouched(true)
    if (!valid) return
    onSave({
      company: form.company.trim(),
      position: form.position.trim(),
      channel: form.channel.trim() || undefined,
      location: form.location.trim() || undefined,
      salaryRange: form.salaryRange.trim() || undefined,
      jobUrl: ensureHttp(form.jobUrl.trim()),
      notes: form.notes.trim() || undefined,
      status: form.status,
      dateApplied: form.dateApplied,
      interviewAt: form.interviewAt ? new Date(form.interviewAt).toISOString() : undefined,
      rejectReason: statusIsRejected && form.rejectReason ? form.rejectReason : undefined,
    })
    if (continuous && !initial) {
      // 连续添加：只清空公司/岗位/链接，光标回公司
      setForm((f) => ({
        ...f,
        company: '',
        position: '',
        jobUrl: '',
        notes: '',
      }))
      setTimeout(() => companyRef.current?.focus(), 50)
    } else {
      onClose()
    }
  }

  const field = (k: keyof FormState, v: any) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="bd"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm"
            onClick={handleClose}
          />
          <motion.div
            key="d"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          >
          <motion.div
            role="dialog" aria-modal="true"
            aria-label={initial ? '编辑投递记录' : '新增投递记录'}
            drag
            dragListener={false}
            dragControls={dragControls}
            dragMomentum={false}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto w-[min(560px,100%)] max-h-[calc(100vh-2rem)] overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-pop flex flex-col"
          >
            <div
              className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 cursor-grab active:cursor-grabbing select-none touch-none"
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return
                dragControls.start(e)
              }}
              title="拖动此区域可移动窗口"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {initial ? '编辑投递记录' : '新增投递记录'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Ctrl / ⌘ + Enter 保存</div>
              </div>
              <button onClick={handleClose} aria-label="关闭"
                className="w-8 h-8 rounded-md inline-flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* 精简区 */}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label htmlFor="jf-company" required>公司名</Label>
                  <input
                    ref={companyRef} id="jf-company" value={form.company}
                    onChange={(e) => field('company', e.target.value)}
                    placeholder="如：字节跳动"
                    className={cn(
                      'w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-colors',
                      'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
                      touched && !form.company.trim() && 'border-rose-400',
                    )}
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="jf-position" required>岗位</Label>
                  <input
                    id="jf-position" value={form.position}
                    onChange={(e) => field('position', e.target.value)}
                    placeholder="如：前端开发实习生"
                    className={cn(
                      'w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-colors',
                      'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
                      touched && !form.position.trim() && 'border-rose-400',
                    )}
                  />
                </div>

                <div>
                  <Label htmlFor="jf-status" required>状态</Label>
                  <Select id="jf-status" value={form.status} onChange={(e) => field('status', e.target.value)}>
                    {effective.map((s) => (
                      <option key={s.key} value={s.key}>{s.label}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="jf-date" required>投递日期</Label>
                  <input
                    id="jf-date" type="date" value={form.dateApplied}
                    onChange={(e) => field('dateApplied', e.target.value)}
                    className={cn(
                      'w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900 text-sm',
                      'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
                      touched && !form.dateApplied.trim() && 'border-rose-400',
                    )}
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="jf-url">岗位链接</Label>
                  <input
                    id="jf-url" value={form.jobUrl}
                    onChange={(e) => field('jobUrl', e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              {/* 更多字段折叠 */}
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className="w-full text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400 flex items-center justify-center gap-1 py-1"
              >
                {moreOpen ? '收起更多字段' : '展开更多字段（渠道、地点、薪资、面试、备注）'}
                <svg className={cn('w-3.5 h-3.5 transition-transform', moreOpen && 'rotate-180')} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </button>

              {moreOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="space-y-4 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="jf-channel">渠道</Label>
                      <input
                        id="jf-channel" list="channel-suggestions" value={form.channel}
                        onChange={(e) => field('channel', e.target.value)}
                        placeholder="如：牛客网 / BOSS 直聘"
                        className="w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                      <datalist id="channel-suggestions">
                        {channelDatalist.map((c) => <option key={c} value={c} />)}
                      </datalist>
                    </div>
                    <div>
                      <Label htmlFor="jf-location">地点</Label>
                      <input
                        id="jf-location" list="location-suggestions" value={form.location}
                        onChange={(e) => field('location', e.target.value)}
                        placeholder="如：上海 / 北京"
                        className="w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                      <datalist id="location-suggestions">
                        {locationDatalist.map((c) => <option key={c} value={c} />)}
                      </datalist>
                    </div>
                    <div>
                      <Label htmlFor="jf-salary">薪资范围</Label>
                      <input
                        id="jf-salary" value={form.salaryRange}
                        onChange={(e) => field('salaryRange', e.target.value)}
                        placeholder="如：200-250/天"
                        className="w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                    <div>
                      <Label htmlFor="jf-interview">面试时间</Label>
                      <input
                        id="jf-interview" type="datetime-local" value={form.interviewAt}
                        onChange={(e) => field('interviewAt', e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border bg-white dark:bg-slate-900 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                  </div>

                  {statusIsRejected && (
                    <div>
                      <Label>被拒原因（可选）</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {REJECT_REASONS.map((r) => (
                          <button
                            key={r} type="button"
                            onClick={() => field('rejectReason', form.rejectReason === r ? '' : r)}
                            className={cn(
                              'h-7 px-2.5 rounded-md text-xs border transition-colors',
                              form.rejectReason === r
                                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:text-rose-600',
                            )}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="jf-notes">备注</Label>
                    <textarea
                      id="jf-notes" value={form.notes} rows={4}
                      onChange={(e) => field('notes', e.target.value)}
                      placeholder="过程记录、亮点、踩坑、复盘..."
                      className="w-full px-3 py-2 rounded-lg border bg-white dark:bg-slate-900 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 resize-y"
                    />
                  </div>

                  {/* Timeline 预览（编辑模式下） */}
                  {initial?.timeline && initial.timeline.length > 0 && (
                    <div>
                      <Label>历史状态变更</Label>
                      <div className="space-y-1.5 text-xs">
                        {initial.timeline.map((t: any, i: number) => {
                          const smeta = getEffectiveStatuses(customStatuses, statusOrder).find((s) => s.key === t.status)
                          return (
                            <div key={i} className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: smeta?.dot ?? '#94a3b8' }} />
                              <span className="font-medium text-slate-700 dark:text-slate-200">{smeta?.label ?? t.status}</span>
                              <span className="tabular-nums">{new Date(t.at).toLocaleString()}</span>
                              {t.note && <span className="truncate opacity-70">· {t.note}</span>}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            <div className="h-14 px-5 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              {!initial && setContinuous && (
                <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mr-auto cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={continuous}
                    onChange={(e) => setContinuous(e.target.checked)}
                    className="w-3.5 h-3.5 accent-brand-600 rounded"
                  />
                  连续添加（海投模式）
                </label>
              )}
              <Button variant="outline" onClick={handleClose}>取消</Button>
              <Button onClick={handleSubmit} disabled={!valid}>
                {initial ? '保存修改' : continuous ? '添加并继续' : '添加投递'}
              </Button>
            </div>
          </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
