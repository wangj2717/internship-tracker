import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useJobStore } from '../../store/useJobStore'
import {
  filterRecords, funnelStats, aggregateByWeek, statusDistribution, channelStats, needsFollowUp,
} from '../../lib/calculations'
import { getEffectiveStatuses } from '../../data/statusConfig'
import { cn } from '../../lib/utils'
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts'

export function StatsView() {
  const records = useJobStore((s) => s.records)
  const filters = useJobStore((s) => s.filters)
  const customStatuses = useJobStore((s) => s.customStatuses)
  const statusOrder = useJobStore((s) => s.statusOrder)
  const pendingFollowUpDays = useJobStore((s) => s.pendingFollowUpDays)

  const filtered = useMemo(() => filterRecords(records, filters), [records, filters])
  const effective = useMemo(() => getEffectiveStatuses(customStatuses, statusOrder), [customStatuses, statusOrder])

  if (filtered.length === 0) {
    return (
      <div className="px-5 py-20 text-center text-slate-500 dark:text-slate-400 animate-fade-in">
        当前筛选条件下没有数据。
      </div>
    )
  }

  // 漏斗
  const funnel = funnelStats(filtered)
  const maxFunnelCount = Math.max(...funnel.map((f) => f.count), 1)

  // 饼图
  const dist = statusDistribution(filtered, statusOrder).filter((d) => d.value > 0)

  // 柱图：每周趋势
  const weekly = aggregateByWeek(filtered, 8)

  // 渠道效率
  const channels = channelStats(filtered)

  // 被拒原因分布
  const rejected = filtered.filter((r) => r.status === 'rejected')
  const rejectReasonCounts = rejected.reduce<Record<string, number>>((acc, r) => {
    const k = r.rejectReason ?? '未标注'
    acc[k] = (acc[k] ?? 0) + 1
    return acc
  }, {})
  const rejectData = Object.entries(rejectReasonCounts).map(([name, value]) => ({ name, value }))

  // 待跟进
  const followUpCount = records.filter((r) => needsFollowUp(r, pendingFollowUpDays)).length

  return (
    <div className="px-3 sm:px-5 pb-20 md:pb-6 animate-fade-in space-y-4">
      {/* 顶部提示 */}
      {followUpCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 flex items-center gap-3 text-sm"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
          <span className="text-amber-800 dark:text-amber-200">
            当前有 <strong>{followUpCount}</strong> 条记录需要跟进（{pendingFollowUpDays} 天无任何状态变化）
          </span>
        </motion.div>
      )}

      {/* 漏斗五级 */}
      <motion.div
        initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card p-4 sm:p-5"
      >
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">转化漏斗</h3>
        <div className="space-y-3">
          {funnel.map((f, i) => {
            const pct = Math.round((f.count / maxFunnelCount) * 100)
            const rate = i > 0 ? `上一级留存 ${f.retention}%` : null
            return (
              <div key={f.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{f.label}</span>
                  <span className="tabular-nums text-slate-500 dark:text-slate-400">
                    {f.count} 条
                    {rate && <span className="ml-2 text-brand-600 dark:text-brand-400">{rate}</span>}
                    {f.avgDays > 0 && <span className="ml-2 text-slate-400">· 平均停留 {f.avgDays} 天</span>}
                  </span>
                </div>
                <div className="h-7 rounded-md bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.6, delay: i * 0.06 }}
                    className={cn(
                      'h-full rounded-md',
                      i === 0 ? 'bg-slate-400' :
                      i === 1 ? 'bg-sky-500' :
                      i === 2 ? 'bg-violet-500' :
                      'bg-emerald-500',
                    )}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </motion.div>

      {/* 图表 2 列 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 饼图 */}
        <motion.div
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card p-4 sm:p-5"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">状态分布</h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dist}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  stroke="none"
                >
                  {dist.map((entry) => {
                    const meta = effective.find((m) => m.key === entry.key)
                    return <Cell key={entry.key} fill={meta?.dot ?? '#64748b'} />
                  })}
                </Pie>
                <Tooltip
                  contentStyle={{ border: '1px solid rgb(226 232 240)', borderRadius: 8, fontSize: 12 }}
                  formatter={(v: unknown, name: unknown) => [`${v} 条`, name as string]}
                />
                <Legend
                  verticalAlign="bottom" iconType="circle" iconSize={8}
                  formatter={(value: string) => <span className="text-xs text-slate-600 dark:text-slate-300">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* 柱图 */}
        <motion.div
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card p-4 sm:p-5"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">每周投递趋势（近 8 周）</h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(226 232 240 / 0.5)" />
                <XAxis dataKey="weekLabel" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} width={30} />
                <Tooltip
                  contentStyle={{ border: '1px solid rgb(226 232 240)', borderRadius: 8, fontSize: 12 }}
                  formatter={(v: unknown) => [`${v} 条`, '投递数']}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* 渠道效率表 + 被拒原因 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card p-4 sm:p-5 overflow-x-auto"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">渠道效率</h3>
          {channels.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center">当前筛选无渠道数据</div>
          ) : (
            <table className="w-full text-xs">
              <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="text-left py-2 font-medium">渠道</th>
                  <th className="text-right py-2 font-medium">投递</th>
                  <th className="text-right py-2 font-medium">面试数</th>
                  <th className="text-right py-2 font-medium">面试率</th>
                  <th className="text-right py-2 font-medium">Offer 数</th>
                  <th className="text-right py-2 font-medium">Offer 率</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {channels.map((c) => (
                  <tr key={c.channel} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-2 text-slate-800 dark:text-slate-200 font-medium">{c.channel}</td>
                    <td className="py-2 text-right tabular-nums">{c.total}</td>
                    <td className="py-2 text-right tabular-nums">{c.interview}</td>
                    <td className="py-2 text-right tabular-nums text-violet-600 dark:text-violet-400">{c.interviewRate}%</td>
                    <td className="py-2 text-right tabular-nums">{c.offer}</td>
                    <td className="py-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400">{c.offerRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>

        {/* 被拒原因 */}
        <motion.div
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-card p-4 sm:p-5"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            被拒原因分布 {rejected.length > 0 && <span className="text-xs text-slate-400 font-normal">（{rejected.length} 条拒绝）</span>}
          </h3>
          {rejectData.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center">暂无拒绝记录</div>
          ) : (
            <div className="space-y-2">
              {rejectData.map((d) => {
                const pct = Math.round((d.value / rejected.length) * 100)
                return (
                  <div key={d.name} className="flex items-center gap-2">
                    <div className="w-16 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{d.name}</div>
                    <div className="flex-1 h-5 bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.5 }}
                        className="h-full bg-rose-400 dark:bg-rose-500 rounded"
                      />
                    </div>
                    <div className="w-12 text-right text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{d.value} · {pct}%</div>
                  </div>
                )
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
