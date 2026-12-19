import { cn } from '../../lib/utils'
import { getStatusMeta, BADGE_TONE_CLASSES, TONE_DOT_COLORS } from '../../data/statusConfig'
import type { StatusKey, StatusMeta, StatusTone } from '../../types'

export interface StatusBadgeProps {
  status: StatusKey
  count?: number
  size?: 'sm' | 'md'
  customStatuses?: StatusMeta[]
  statusOrder?: StatusKey[]
  overrideTone?: StatusTone
  overrideDot?: string
  dimmed?: boolean
}

export function StatusBadge({
  status,
  count,
  size = 'sm',
  customStatuses = [],
  statusOrder = [],
  overrideTone,
  overrideDot,
  dimmed,
}: StatusBadgeProps) {
  const meta = getStatusMeta(status, customStatuses ?? [], statusOrder ?? [])
  const tone = overrideTone ?? meta.tone
  const dotColor = overrideDot ?? meta.dot ?? TONE_DOT_COLORS[tone]
  const toneClass = BADGE_TONE_CLASSES[tone]

  const cs = customStatuses ?? []
  const so = statusOrder ?? []
  void cs; void so

  return (
    <span
      className={cn(
        'chip-base transition-colors',
        toneClass.light,
        toneClass.dark,
        dimmed && 'opacity-60 grayscale',
        size === 'sm' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1',
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: dotColor }} />
      {meta.label}
      {typeof count === 'number' && (
        <span className="ml-0.5 text-[10px] opacity-75">· {count}</span>
      )}
    </span>
  )
}

/** 只有颜色的小 dot marker */
export function StatusDot({ status, customStatuses = [], statusOrder = [] }: Omit<StatusBadgeProps, 'count' | 'size'>) {
  const meta = getStatusMeta(status, customStatuses ?? [], statusOrder ?? [])
  return <span className="w-2 h-2 rounded-full" style={{ background: meta.dot }} />
}
