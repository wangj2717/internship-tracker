import { X } from 'lucide-react'
import { useJobStore } from '../../store/useJobStore'
import { getEffectiveStatuses } from '../../data/statusConfig'
import { cn } from '../../lib/utils'

export function FilterBar() {
  const filters = useJobStore((s) => s.filters)
  const setFilters = useJobStore((s) => s.setFilters)
  const clearFilters = useJobStore((s) => s.clearFilters)
  const records = useJobStore((s) => s.records)
  const customStatuses = useJobStore((s) => s.customStatuses)
  const statusOrder = useJobStore((s) => s.statusOrder)
  const savedFilters = useJobStore((s) => s.savedFilters)
  const applySavedFilter = useJobStore((s) => s.applySavedFilter)

  const effective = getEffectiveStatuses(customStatuses, statusOrder)
  const allChannels = Array.from(new Set(records.map((r) => r.channel).filter(Boolean))).sort() as string[]
  const allLocations = Array.from(new Set(records.map((r) => r.location).filter(Boolean))).sort() as string[]

  // 如果 filters.statuses 为 null → 代表"全部选中"；否则是白名单
  const activeCount =
    (filters.search ? 1 : 0) +
    (filters.statuses === null || filters.statuses.length === effective.length ? 0 : 1) +
    (filters.channels?.length ?? 0 > 0 ? 1 : 0) +
    (filters.locations?.length ?? 0 > 0 ? 1 : 0) +
    (filters.dateRange?.from || filters.dateRange?.to ? 1 : 0) +
    (filters.followUpOnly ? 1 : 0)

  // —— handlers ——
  function toggleStatus(key: string) {
    const cur = filters.statuses
    if (cur === null) {
      // 当前全部选中 → 先排除这个
      const next = effective.map((e) => e.key).filter((k) => k !== key)
      setFilters({ statuses: next.length === 0 ? null : next })
    } else {
      const next = cur.includes(key) ? cur.filter((x) => x !== key) : [...cur, key]
      setFilters({ statuses: next.length === 0 || next.length === effective.length ? null : next })
    }
  }

  function toggleInArray<T>(cur: T[] | null, v: T, setter: (arr: T[] | null) => void) {
    const list = cur ?? []
    const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
    setter(next.length === 0 ? null : next)
  }

  const channelsSelected = filters.channels ?? []
  const locationsSelected = filters.locations ?? []

  return (
    <div className="px-3 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
      {/* 状态 chips */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-xs text-slate-500 dark:text-slate-400 mr-0.5">状态：</span>
        {effective.map((s) => {
          const allSelected = filters.statuses === null
          const active = allSelected ? true : filters.statuses!.includes(s.key)
          return (
            <button
              key={s.key}
              onClick={() => toggleStatus(s.key)}
              aria-pressed={active}
              className={cn(
                'inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-xs border transition-colors',
                active
                  ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 shadow-sm'
                  : 'border-slate-200 text-slate-400 hover:text-slate-600 dark:border-slate-700 dark:hover:text-slate-300 bg-transparent',
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: active ? s.dot : '#cbd5e1' }} />
              {s.label}
            </button>
          )
        })}
        <button
          onClick={() => setFilters({ followUpOnly: !filters.followUpOnly })}
          aria-pressed={filters.followUpOnly}
          className={cn(
            'inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-xs border transition-colors',
            filters.followUpOnly
              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
              : 'border-slate-200 text-slate-400 dark:border-slate-700 hover:text-slate-500',
          )}
          title="只看需要跟进的记录"
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: filters.followUpOnly ? '#f59e0b' : '#cbd5e1' }} />
          待跟进
        </button>
      </div>

      {/* 渠道 / 地点 chips（去重） */}
      {(allChannels.length > 0 || allLocations.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {allChannels.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">渠道</span>
              <div className="flex flex-wrap gap-1">
                {allChannels.map((c) => {
                  const selected = channelsSelected.includes(c)
                  return (
                    <button
                      key={c}
                      onClick={() => toggleInArray(channelsSelected, c, (v) => setFilters({ channels: v }))}
                      aria-pressed={selected}
                      className={cn(
                        'h-6 px-2 rounded text-xs border transition-colors',
                        selected
                          ? 'bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300',
                      )}
                    >
                      {c}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {allLocations.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">地点</span>
              <div className="flex flex-wrap gap-1">
                {allLocations.map((loc) => {
                  const selected = locationsSelected.includes(loc)
                  return (
                    <button
                      key={loc}
                      onClick={() => toggleInArray(locationsSelected, loc, (v) => setFilters({ locations: v }))}
                      aria-pressed={selected}
                      className={cn(
                        'h-6 px-2 rounded text-xs border transition-colors',
                        selected
                          ? 'bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300',
                      )}
                    >
                      {loc}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 日期范围 + 已保存方案 */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500">投递日期</span>
          <input
            type="date"
            value={filters.dateRange?.from ?? ''}
            onChange={(e) =>
              setFilters({ dateRange: { ...(filters.dateRange ?? {}), from: e.target.value || undefined } })
            }
            className="h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300"
          />
          <span className="text-slate-400">至</span>
          <input
            type="date"
            value={filters.dateRange?.to ?? ''}
            onChange={(e) =>
              setFilters({ dateRange: { ...(filters.dateRange ?? {}), to: e.target.value || undefined } })
            }
            className="h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300"
          />
        </div>

        {savedFilters.length > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">方案</span>
            <div className="flex flex-wrap gap-1">
              {savedFilters.map((sf) => (
                <button
                  key={sf.id}
                  onClick={() => applySavedFilter(sf.id)}
                  className="h-6 px-2 rounded text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-brand-300 hover:text-brand-600"
                >
                  {sf.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {activeCount > 0 && (
        <div className="flex items-center gap-2 pt-1">
          <span className="text-xs text-slate-400">已激活 {activeCount} 个筛选条件</span>
          <button
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            <X className="w-3 h-3" />
            清除全部
          </button>
        </div>
      )}
    </div>
  )
}
