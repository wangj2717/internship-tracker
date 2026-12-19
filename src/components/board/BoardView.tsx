import { useEffect, useMemo, useState } from 'react'
import { useJobStore } from '../../store/useJobStore'
import { groupByStatus, filterRecords } from '../../lib/calculations'
import { getEffectiveStatuses } from '../../data/statusConfig'
import { cn } from '../../lib/utils'
import { JobCard } from './JobCard'
import { EmptyState } from '../common/EmptyState'
import {
  DndContext, PointerSensor, useSensor, useSensors, closestCorners,
  DragOverlay, useDraggable, useDroppable,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core'
import type { JobRecord, StatusMeta } from '../../types'

interface Props {
  onEdit: (r: JobRecord) => void
  onDelete: (r: JobRecord) => void
}

const MOBILE_BREAKPOINT = 768

/** 面试倒计时信息：仅 48 小时内(今天/明天)高亮，避免远期面试也带光圈 */
function getInterviewInfo(r: JobRecord, nowTs: number) {
  if (r.status !== 'interview') return undefined
  if (!r.interviewAt) return { highlight: false, hours: null as number | null, overdue: false }
  const ts = new Date(r.interviewAt).getTime()
  const diff = (ts - nowTs) / 3600000
  const overdue = diff < 0
  const highlight = !overdue && diff <= 48
  const hours = overdue ? null : diff
  return { highlight, hours, overdue }
}

interface CardWrapProps {
  record: JobRecord
  onEdit: () => void
  onDelete: () => void
  onChangeStatus: (s: string) => void
  highlightInterview?: boolean
  hoursUntilInterview?: number | null
  overdueInterview?: boolean
}

/** 可拖拽卡片包装：整卡可拖，5px 位移后激活，不影响点击 */
function DraggableCard(props: CardWrapProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: props.record.id })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn('touch-none', isDragging && 'opacity-30')}
    >
      <JobCard
        record={props.record}
        onEdit={props.onEdit}
        onDelete={props.onDelete}
        onChangeStatus={props.onChangeStatus}
        draggable
        highlightInterview={props.highlightInterview}
        hoursUntilInterview={props.hoursUntilInterview}
        overdueInterview={props.overdueInterview}
      />
    </div>
  )
}

interface ColumnProps {
  meta: StatusMeta
  list: JobRecord[]
  nowTs: number
  onEdit: (r: JobRecord) => void
  onDelete: (r: JobRecord) => void
  onChangeStatus: (id: string, s: string) => void
}

/** 看板列：作为 drop 目标；不再裁切 overflow，保证卡片菜单完整可见可点 */
function BoardColumn({ meta, list, nowTs, onEdit, onDelete, onChangeStatus }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${meta.key}` })
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'min-w-0 flex flex-col rounded-2xl border transition-colors',
        'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800',
        isOver && 'bg-brand-50 dark:bg-brand-500/10 border-brand-300 dark:border-brand-600',
      )}
    >
      <div className="px-3 pt-3 pb-2 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full" style={{ background: meta.dot }} />
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{meta.label}</span>
        <span className="text-xs text-slate-400 font-medium">{list.length}</span>
        {list.length === 0 && (
          <span className="ml-auto text-[11px] text-slate-300 dark:text-slate-600">拖入卡片</span>
        )}
      </div>
      <div className="px-2 pb-2 min-h-[80px] flex-1 space-y-2">
        {list.map((r) => {
          const info = getInterviewInfo(r, nowTs)
          return (
            <DraggableCard
              key={r.id}
              record={r}
              onEdit={() => onEdit(r)}
              onDelete={() => onDelete(r)}
              onChangeStatus={(sk) => onChangeStatus(r.id, sk)}
              highlightInterview={info?.highlight}
              hoursUntilInterview={info?.hours ?? null}
              overdueInterview={info?.overdue}
            />
          )
        })}
        {list.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 h-16 flex items-center justify-center text-xs text-slate-400">
            暂无投递
          </div>
        )}
      </div>
    </div>
  )
}

export function BoardView({ onEdit, onDelete }: Props) {
  const records = useJobStore((s) => s.records)
  const filters = useJobStore((s) => s.filters)
  const customStatuses = useJobStore((s) => s.customStatuses)
  const statusOrder = useJobStore((s) => s.statusOrder)
  const updateStatus = useJobStore((s) => s.updateStatus)

  // 所有 hooks 无条件调用（修复条件 return 导致的 hooks 违规白屏隐患）
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [overlayWidth, setOverlayWidth] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT,
  )
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${MOBILE_BREAKPOINT}px)`)
    const onChange = () => setIsMobile(!mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const filtered = useMemo(() => filterRecords(records, filters), [records, filters])
  const effective = useMemo(
    () => getEffectiveStatuses(customStatuses, statusOrder),
    [customStatuses, statusOrder],
  )
  const grouped = useMemo(
    () => groupByStatus(filtered, statusOrder, customStatuses),
    [filtered, statusOrder, customStatuses],
  )

  // 按状态顺序渲染，面试列内部按 interviewAt 升序
  const sortedRecords = useMemo(() => {
    const out: Record<string, JobRecord[]> = {}
    for (const s of effective) {
      const list = [...(grouped[s.key] ?? [])]
      if (s.key === 'interview') {
        list.sort((a, b) => {
          const ta = a.interviewAt ? new Date(a.interviewAt).getTime() : Infinity
          const tb = b.interviewAt ? new Date(b.interviewAt).getTime() : Infinity
          return ta - tb
        })
      }
      out[s.key] = list
    }
    return out
  }, [grouped, effective])

  if (records.length === 0) return <EmptyState variant="fresh" />
  if (filtered.length === 0) return <EmptyState variant="no-results" />

  const nowTs = Date.now()

  function handleDragStart(e: DragStartEvent) {
    setDraggingId(String(e.active.id))
    const rect = e.active.rect.current.translated ?? e.active.rect.current.initial
    setOverlayWidth(rect?.width ?? null)
  }

  function handleDragEnd(e: DragEndEvent) {
    setDraggingId(null)
    setOverlayWidth(null)
    const { active, over } = e
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    if (overId.startsWith('col-')) {
      const newStatus = overId.slice(4)
      if (newStatus && newStatus !== activeId) updateStatus(activeId, newStatus)
      return
    }
    const overRecord = records.find((r) => r.id === overId)
    if (overRecord && overRecord.id !== activeId) updateStatus(activeId, overRecord.status)
  }

  // 移动端：纵向堆叠，不挂拖拽
  if (isMobile) {
    return (
      <div className="px-3 pb-20 md:pb-4 space-y-3 animate-fade-in">
        {effective.map((s) => {
          const list = sortedRecords[s.key] ?? []
          if (list.length === 0) return null
          return (
            <div key={s.key}>
              <div className="flex items-center gap-2 mb-2 px-1">
                <span className="w-2 h-2 rounded-full" style={{ background: s.dot }} />
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{s.label}</span>
                <span className="text-xs text-slate-400">{list.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {list.map((r) => {
                  const info = getInterviewInfo(r, nowTs)
                  return (
                    <JobCard
                      key={r.id}
                      record={r}
                      onEdit={() => onEdit(r)}
                      onDelete={() => onDelete(r)}
                      onChangeStatus={(sk) => updateStatus(r.id, sk)}
                      highlightInterview={info?.highlight}
                      hoursUntilInterview={info?.hours ?? null}
                      overdueInterview={info?.overdue}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const draggingRecord = draggingId ? records.find((r) => r.id === draggingId) : null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => { setDraggingId(null); setOverlayWidth(null) }}
    >
      <div
        className="px-3 sm:px-5 pb-6 grid gap-3 md:gap-4"
        style={{ gridTemplateColumns: `repeat(${effective.length}, minmax(0, 1fr))` }}
      >
        {effective.map((s) => (
          <BoardColumn
            key={s.key}
            meta={s}
            list={sortedRecords[s.key] ?? []}
            nowTs={nowTs}
            onEdit={onEdit}
            onDelete={onDelete}
            onChangeStatus={(id, sk) => updateStatus(id, sk)}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {draggingRecord ? (
          <div
            style={overlayWidth ? { width: overlayWidth } : undefined}
            className="rotate-2 scale-[1.02] opacity-95 pointer-events-none"
          >
            <JobCard record={draggingRecord} onEdit={() => {}} onDelete={() => {}} draggable />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
