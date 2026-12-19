import { useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useJobStore } from '../../store/useJobStore'
import { cn } from '../../lib/utils'

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useJobStore((s) => s.theme)
  const toggleTheme = useJobStore((s) => s.toggleTheme)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
  }, [theme])

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? '切换到亮色主题' : '切换到暗色主题'}
      className={cn(
        'inline-flex items-center justify-center rounded-lg transition-colors',
        'hover:bg-slate-100 dark:hover:bg-slate-800',
        compact ? 'w-9 h-9' : 'w-full h-10 gap-2 px-3 text-sm text-slate-600 dark:text-slate-300',
      )}
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      {!compact && <span className="hidden md:inline">{isDark ? '亮色' : '暗色'}</span>}
    </button>
  )
}
