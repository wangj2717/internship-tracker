import { BUILTIN_STATUS, type StatusKey, type StatusMeta, type StatusTone } from '../types'

/** tone → Tailwind badge 类 (light / dark) */
export const BADGE_TONE_CLASSES: Record<
  StatusTone,
  { light: string; dark: string }
> = {
  sky:     { light: 'bg-sky-50 text-sky-700 border-sky-200',           dark: 'dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800' },
  amber:   { light: 'bg-amber-50 text-amber-700 border-amber-200',     dark: 'dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800' },
  violet:  { light: 'bg-violet-50 text-violet-700 border-violet-200',  dark: 'dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800' },
  emerald: { light: 'bg-emerald-50 text-emerald-700 border-emerald-200', dark: 'dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' },
  rose:    { light: 'bg-rose-50 text-rose-700 border-rose-200',        dark: 'dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800' },
  brand:   { light: 'bg-brand-50 text-brand-700 border-brand-200',      dark: 'dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-700' },
  slate:   { light: 'bg-slate-100 text-slate-700 border-slate-200',     dark: 'dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700' },
}

/** 所有 tone → 小圆点 hex（用于列头、CardHeader 上的 marker） */
export const TONE_DOT_COLORS: Record<StatusTone, string> = {
  sky: '#0ea5e9',
  amber: '#f59e0b',
  violet: '#8b5cf6',
  emerald: '#10b981',
  rose: '#f43f5e',
  brand: '#6366f1',
  slate: '#64748b',
}

/**
 * 合成最终生效的 status 元数据：
 * 内置的 + 用户自定义的，按 store.statusOrder 排序。
 * 任何引用此函数的地方，传入 customStatuses + statusOrder。
 */
export function getEffectiveStatuses(
  customStatuses: StatusMeta[],
  statusOrder: StatusKey[],
): StatusMeta[] {
  const builtin = Object.values(BUILTIN_STATUS).map((b) => ({ ...b, order: 0 }))
  const all: StatusMeta[] = [...builtin, ...customStatuses]

  // 如果没有任何显式 order（用户没碰过配置），用默认顺序
  const defaultOrder: StatusKey[] = Object.keys(BUILTIN_STATUS)
  const order = statusOrder && statusOrder.length > 0 ? statusOrder : defaultOrder

  // 去重，用 order 里的顺序；order 里没有的追加到末尾
  const sorted: StatusMeta[] = []
  const used = new Set<string>()
  for (const k of order) {
    const meta = all.find((m) => m.key === k)
    if (meta) {
      sorted.push(meta)
      used.add(k)
    }
  }
  for (const meta of all) {
    if (!used.has(meta.key)) sorted.push(meta)
  }
  return sorted.map((m, i) => ({ ...m, order: i }))
}

export function getStatusMeta(
  key: StatusKey,
  customStatuses: StatusMeta[],
  statusOrder: StatusKey[],
): StatusMeta {
  const all = getEffectiveStatuses(customStatuses, statusOrder)
  return all.find((m) => m.key === key) ?? {
    key,
    label: key,
    dot: TONE_DOT_COLORS.brand,
    tone: 'brand',
    icon: 'Circle',
    order: 999,
  }
}

/** 状态的"下一站"——用于 nextStatus 按钮 */
export function nextStatusKey(
  current: StatusKey,
  customStatuses: StatusMeta[],
  statusOrder: StatusKey[],
): StatusKey | null {
  const all = getEffectiveStatuses(customStatuses, statusOrder)
  const idx = all.findIndex((s) => s.key === current)
  if (idx < 0 || idx === all.length - 1) return null
  return all[idx + 1].key
}

/** 某些统计口径里"进行中"的状态集合 */
export function isInProgress(s: StatusKey): boolean {
  return s === 'applied' || s === 'online-test' || s === 'interview'
}
