import { Briefcase, Clock, MessageCircle, Award, XCircle, TrendingUp, AlertCircle } from 'lucide-react'
import { motion } from 'framer-motion'
import { useJobStore } from '../../store/useJobStore'
import { cn } from '../../lib/utils'
import { type Stats } from '../../types'

interface StatCardProps {
  label: string
  value: number | string
  Icon: typeof Briefcase
  tone: 'neutral' | 'sky' | 'violet' | 'emerald' | 'rose' | 'brand' | 'amber'
  clickAction?: () => void
}

const TONE_BG: Record<StatCardProps['tone'], string> = {
  neutral: 'bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300',
  brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300',
}

function StatCard({ label, value, Icon, tone, clickAction }: StatCardProps) {
  const interactive = !!clickAction
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.15 }}
      onClick={clickAction}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : -1}
      onKeyDown={clickAction ? (e) => { if (e.key === 'Enter' || e.key === ' ') clickAction() } : undefined}
      className={cn(
        'relative overflow-hidden rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card p-4 sm:p-5',
        interactive && 'cursor-pointer hover:border-brand-300 dark:hover:border-brand-700',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
        <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center', TONE_BG[tone])}>
          <Icon className="w-4 h-4" />
        </span>
      </div>
      <div className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
        {value}
      </div>
    </motion.div>
  )
}

interface Props {
  stats: Stats
}

export function StatsRow({ stats }: Props) {
  const setView = useJobStore((s) => s.setView)
  const setFilters = useJobStore((s) => s.setFilters)

  function openWithStatusFilter(statuses: string[] | null) {
    setView('board')
    setFilters({ statuses })
  }
  function openFollowUp() {
    setView('board')
    setFilters({ followUpOnly: true })
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4 px-3 sm:px-5">
      <StatCard label="总投递" value={stats.total} Icon={Briefcase} tone="brand" />
      <StatCard
        label="进行中" value={stats.inProgress} Icon={Clock} tone="sky"
        clickAction={() => openWithStatusFilter(['applied', 'online-test', 'interview'])}
      />
      <StatCard
        label="面试中" value={stats.interviewing} Icon={MessageCircle} tone="violet"
        clickAction={() => openWithStatusFilter(['interview'])}
      />
      <StatCard
        label="Offer" value={stats.offer} Icon={Award} tone="emerald"
        clickAction={() => openWithStatusFilter(['offer'])}
      />
      <StatCard
        label="拒绝" value={stats.rejected} Icon={XCircle} tone="rose"
        clickAction={() => openWithStatusFilter(['rejected'])}
      />
      <StatCard label="Offer 转化率" value={`${stats.conversion}%`} Icon={TrendingUp} tone="neutral" />
      <StatCard
        label="待跟进" value={stats.followUp} Icon={AlertCircle} tone="amber"
        clickAction={stats.followUp > 0 ? openFollowUp : undefined}
      />
    </div>
  )
}
