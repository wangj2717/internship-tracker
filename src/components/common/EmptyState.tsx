import { BriefcaseIcon } from 'lucide-react'
import { Button } from './Button'

export interface EmptyStateProps {
  variant?: 'fresh' | 'no-results'
  onAdd?: () => void
  onLoadSample?: () => void
  onClearFilters?: () => void
}

export function EmptyState({
  variant = 'fresh',
  onAdd,
  onLoadSample,
  onClearFilters,
}: EmptyStateProps) {
  if (variant === 'fresh') {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center animate-fade-in">
        <div className="w-20 h-20 rounded-2xl bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-5">
          <BriefcaseIcon className="w-10 h-10" strokeWidth={1.5} />
        </div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
          还没有投递记录
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-6">
          记录你的每一次投递，追踪每一个机会，让求职过程清晰可控。
        </p>
        <div className="flex items-center gap-2">
          <Button onClick={onAdd}>+ 添加第一条投递</Button>
          {onLoadSample && (
            <Button variant="outline" onClick={onLoadSample}>加载示例数据</Button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-4">
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
        没有符合条件的记录
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
        试试调整搜索词或清除筛选条件
      </p>
      {onClearFilters && (
        <Button variant="outline" size="sm" onClick={onClearFilters}>清除筛选</Button>
      )}
    </div>
  )
}
