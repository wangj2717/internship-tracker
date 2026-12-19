import type {
  Filters,
  JobRecord,
  StageStat,
  StatusEvent,
  StatusKey,
  WeekData,
  ChannelStat,
  Stats,
} from '../types'
import { isInProgress } from '../data/statusConfig'

// ---------- 筛选 ----------
export function filterRecords(records: JobRecord[], f: Filters): JobRecord[] {
  const search = f.search.trim().toLowerCase()

  return records.filter((r) => {
    if (f.statuses && f.statuses.length > 0 && !f.statuses.includes(r.status)) return false
    if (f.channels && f.channels.length > 0 && !r.channel) return false
    if (f.channels && f.channels.length > 0 && !f.channels.includes(r.channel!)) return false
    if (f.locations && f.locations.length > 0 && !r.location) return false
    if (f.locations && f.locations.length > 0 && !f.locations.includes(r.location!)) return false

    if (f.dateRange?.from && r.dateApplied < f.dateRange.from) return false
    if (f.dateRange?.to && r.dateApplied > f.dateRange.to) return false

    if (f.followUpOnly && !needsFollowUp(r, 7)) return false

    if (search) {
      const hay = [
        r.company, r.position, r.location, r.notes, r.channel,
      ].filter(Boolean).join(' ').toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })
}

// ---------- 分组 ----------
export function groupByStatus(
  records: JobRecord[],
  order: StatusKey[],
  customStatuses: { key: StatusKey }[],
): Record<StatusKey, JobRecord[]> {
  const allKeys = Array.from(new Set([...order, ...customStatuses.map((c) => c.key), ...records.map((r) => r.status)]))
  const out: Record<StatusKey, JobRecord[]> = {}
  for (const k of allKeys) out[k] = []
  for (const r of records) {
    if (!out[r.status]) out[r.status] = []
    out[r.status].push(r)
  }
  return out
}

// ---------- 跟进判断 ----------
/**
 * 距离"最后活动时间"（timeline 最后一条，fallback updatedAt）超过 N 天
 * 且状态不是 offer / rejected → 需要跟进
 */
export function needsFollowUp(r: JobRecord, defaultDays: number): boolean {
  if (r.status === 'offer' || r.status === 'rejected') return false
  const threshold = r.autoFollowUpDays ?? defaultDays
  const last = lastActivityAt(r)
  if (!last) return false
  const diffDays = Math.floor((Date.now() - new Date(last).getTime()) / 86400000)
  return diffDays >= threshold
}

export function lastActivityAt(r: JobRecord): string {
  if (Array.isArray(r.timeline) && r.timeline.length > 0) {
    return r.timeline[r.timeline.length - 1].at
  }
  return r.updatedAt
}

// ---------- Stats ----------
export function calculateStats(
  records: JobRecord[],
  pendingFollowUpDays = 7,
): Stats {
  const total = records.length
  const interviewing = records.filter((r) => r.status === 'interview').length
  const offer = records.filter((r) => r.status === 'offer').length
  const rejected = records.filter((r) => r.status === 'rejected').length
  const inProgress = records.filter((r) => isInProgress(r.status)).length
  const followUp = records.filter((r) => needsFollowUp(r, pendingFollowUpDays)).length
  const conversion = total > 0 ? Math.round((offer / total) * 1000) / 10 : 0
  return { total, inProgress, interviewing, offer, rejected, conversion, followUp }
}

// ---------- 每周趋势 ----------
export function aggregateByWeek(records: JobRecord[], weeks = 8): WeekData[] {
  const now = new Date()
  const dow = (now.getDay() + 6) % 7
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow)
  monday.setHours(0, 0, 0, 0)

  const weekStarts: Date[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(monday)
    d.setDate(monday.getDate() - i * 7)
    weekStarts.push(d)
  }

  const buckets: WeekData[] = weekStarts.map((start) => {
    const m = String(start.getMonth() + 1).padStart(2, '0')
    const dd = String(start.getDate()).padStart(2, '0')
    return { weekLabel: `${m}/${dd}`, count: 0 }
  })

  const firstStartMs = weekStarts[0].getTime()
  const lastEndMs = weekStarts[weekStarts.length - 1].getTime() + 7 * 24 * 3600 * 1000

  for (const r of records) {
    const ts = new Date(
      r.dateApplied.length === 10 ? r.dateApplied + 'T00:00:00' : r.dateApplied,
    ).getTime()
    if (isNaN(ts) || ts < firstStartMs || ts >= lastEndMs) continue
    for (let i = 0; i < weekStarts.length; i++) {
      const s = weekStarts[i].getTime()
      const e = s + 7 * 24 * 3600 * 1000
      if (ts >= s && ts < e) {
        buckets[i].count++
        break
      }
    }
  }
  return buckets
}

// ---------- 状态分布（给饼图用） ----------
export function statusDistribution(
  records: JobRecord[],
  order: StatusKey[],
): { name: string; value: number; key: StatusKey }[] {
  const counts: Record<string, number> = {}
  for (const r of records) counts[r.status] = (counts[r.status] ?? 0) + 1
  // 用 order 排；不在 order 里的放末尾
  const out: { name: string; value: number; key: StatusKey }[] = []
  const seen = new Set<string>()
  for (const k of order) {
    if ((counts[k] ?? 0) > 0) {
      out.push({ name: k, value: counts[k]!, key: k })
      seen.add(k)
    }
  }
  for (const [k, v] of Object.entries(counts)) {
    if (!seen.has(k)) out.push({ name: k, value: v, key: k })
  }
  return out
}

// ---------- 渠道效率 ----------
export function channelStats(records: JobRecord[]): ChannelStat[] {
  const byChannel = new Map<string, JobRecord[]>()
  for (const r of records) {
    const c = r.channel?.trim() || '未标注'
    if (!byChannel.has(c)) byChannel.set(c, [])
    byChannel.get(c)!.push(r)
  }
  const arr: ChannelStat[] = []
  for (const [channel, list] of byChannel) {
    const total = list.length
    const interview = list.filter((r) =>
      ['interview', 'offer'].includes(r.status),
    ).length
    const offer = list.filter((r) => r.status === 'offer').length
    arr.push({
      channel,
      total,
      interview,
      interviewRate: total > 0 ? Math.round((interview / total) * 1000) / 10 : 0,
      offer,
      offerRate: total > 0 ? Math.round((offer / total) * 1000) / 10 : 0,
    })
  }
  return arr.sort((a, b) => b.total - a.total)
}

// ---------- 漏斗五级 ----------
const FUNNEL_STAGES: { key: StatusKey | 'any'; label: string; filter: (r: JobRecord) => boolean }[] = [
  { key: 'any', label: '已投递',   filter: () => true },
  { key: 'online-test', label: '笔试', filter: (r) => ['online-test', 'interview', 'offer'].includes(r.status) },
  { key: 'interview',   label: '面试', filter: (r) => ['interview', 'offer'].includes(r.status) },
  { key: 'offer',       label: 'Offer', filter: (r) => r.status === 'offer' },
]

export function funnelStats(records: JobRecord[]): StageStat[] {
  const out: StageStat[] = FUNNEL_STAGES.map((s, i) => {
    const subset = records.filter(s.filter)
    const prevCount = i === 0 ? subset.length : records.filter(FUNNEL_STAGES[i - 1].filter).length
    const retention = prevCount > 0 ? Math.round((subset.length / prevCount) * 1000) / 10 : 0
    const avgDays = avgDaysInStage(records, s.label)
    return { label: s.label, count: subset.length, retention, avgDays }
  })
  return out
}

// ---------- 各状态平均停留天数 ----------
/**
 * 计算"label 对应的状态"的平均停留天数。
 * 用 timeline：每个 JobRecord 的相邻两个 status event 之间的天数，
 * 取 status == target 的区间。
 */
export function avgDaysInStage(records: JobRecord[], targetLabel: string): number {
  // 1. label → 可能对应多个 status key（"已投递" 是 applied；"面试" 是 interview；"Offer" 是 offer；"笔试" 是 online-test）
  const labelToStatusKeys: Record<string, string[]> = {
    '已投递': ['applied'],
    '笔试': ['online-test'],
    '面试': ['interview'],
    'Offer': ['offer'],
  }
  const keys = labelToStatusKeys[targetLabel] ?? null
  if (!keys) return 0

  const durations: number[] = []
  for (const r of records) {
    const tl: StatusEvent[] = Array.isArray(r.timeline) ? r.timeline : []
    for (let i = 0; i < tl.length; i++) {
      if (!keys.includes(tl[i].status)) continue
      const start = new Date(tl[i].at).getTime()
      const end = i < tl.length - 1 ? new Date(tl[i + 1].at).getTime() : Date.now()
      const days = Math.floor((end - start) / 86400000)
      if (days >= 0) durations.push(days)
    }
  }
  if (durations.length === 0) return 0
  return Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10
}

// ---------- 辅助 ----------
export function uniqueChannels(records: JobRecord[]): string[] {
  return Array.from(new Set(records.map((r) => r.channel).filter(Boolean))).sort() as string[]
}
export function uniqueLocations(records: JobRecord[]): string[] {
  return Array.from(new Set(records.map((r) => r.location).filter(Boolean))).sort() as string[]
}
