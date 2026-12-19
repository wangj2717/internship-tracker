import { Briefcase, LayoutGrid, List, BarChart3, Calendar } from 'lucide-react'
import { useJobStore } from '../../store/useJobStore'
import { cn } from '../../lib/utils'

const NAV_ITEMS = [
  { key: 'today', label: '今日', icon: Calendar },
  { key: 'board', label: '看板', icon: LayoutGrid },
  { key: 'list', label: '列表', icon: List },
  { key: 'stats', label: '统计', icon: BarChart3 },
] as const

export function Sidebar() {
  const view = useJobStore((s) => s.view)
  const setView = useJobStore((s) => s.setView)

  return (
    <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
      <div className="h-14 px-4 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center">
          <Briefcase className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">投递追踪</div>
          <div className="text-[11px] text-slate-400">Intern Tracker V2</div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = view === item.key
          return (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'w-full flex items-center gap-3 h-10 px-3 rounded-lg text-sm transition-colors',
                active
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300 font-medium'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <ThemeToggle />
      </div>
    </aside>
  )
}

export function BottomNav() {
  const view = useJobStore((s) => s.view)
  const setView = useJobStore((s) => s.setView)

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-4 h-14">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = view === item.key
          return (
            <button
              key={item.key}
              onClick={() => setView(item.key)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors',
                active ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500 dark:text-slate-400',
              )}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

function ThemeToggle() {
  const theme = useJobStore((s) => s.theme)
  const setTheme = useJobStore((s) => s.setTheme)

  return (
    <div
      className="w-full h-10 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 flex items-center gap-1"
      role="radiogroup"
      aria-label="主题模式"
    >
      <button
        type="button"
        role="radio"
        aria-checked={theme === 'light'}
        onClick={() => setTheme('light')}
        className={cn(
          'flex-1 h-8 rounded-md text-xs flex items-center justify-center gap-1.5 transition-colors',
          theme === 'light'
            ? 'bg-white text-slate-900 shadow-sm font-medium'
            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
        )}
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
        亮色
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={theme === 'dark'}
        onClick={() => setTheme('dark')}
        className={cn(
          'flex-1 h-8 rounded-md text-xs flex items-center justify-center gap-1.5 transition-colors',
          theme === 'dark'
            ? 'bg-slate-700 text-slate-100 shadow-sm font-medium'
            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
        )}
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        暗色
      </button>
    </div>
  )
}
