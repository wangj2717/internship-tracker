import { useJobStore } from '../../store/useJobStore'

export function Header({ onAdd }: { onAdd: () => void }) {
  const filters = useJobStore((s) => s.filters)
  const setFilters = useJobStore((s) => s.setFilters)

  function onSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFilters({ search: e.target.value })
  }

  // 全局快捷键
  if (typeof window !== 'undefined') {
    // 只挂载一次
    if (!(window as any).__headerKbdBound) {
      ;(window as any).__headerKbdBound = true
      window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault()
          const el = document.getElementById('global-search-input') as HTMLInputElement | null
          el?.focus()
          el?.select()
        }
        if (e.key === 'Escape') {
          const el = document.getElementById('global-search-input') as HTMLInputElement | null
          if (document.activeElement === el) {
            setFilters({ search: '' })
            el?.blur()
          }
        }
      })
    }
  }

  return (
    <header className="sticky top-0 z-20 bg-white/80 dark:bg-slate-900/70 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      <div className="h-14 px-3 sm:px-5 flex items-center gap-2 sm:gap-3">
        <div className="relative flex-1 max-w-xl">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            id="global-search-input"
            value={filters.search}
            onChange={onSearchChange}
            placeholder="搜索公司 / 岗位 / 地点 / 备注 (Ctrl+K)"
            className="w-full h-10 pl-9 pr-16 rounded-lg border bg-slate-50 dark:bg-slate-800 border-transparent dark:border-slate-700 hover:border-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
          />
          <kbd className="hidden sm:inline-block absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded">
            Ctrl K
          </kbd>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1 h-10 px-3 sm:px-4 rounded-lg bg-brand-600 hover:bg-brand-700 active:bg-brand-700 text-white text-sm font-medium transition-colors shadow-sm shrink-0"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5v14"/></svg>
          <span className="hidden sm:inline">新增</span>
        </button>
      </div>
    </header>
  )
}
