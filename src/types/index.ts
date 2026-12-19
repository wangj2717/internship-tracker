// ============================================================
// 核心类型 —— V3（引入可配置状态 + timeline + rejectReason）
// ============================================================

/** 内置状态的 meta 定义（immutable） */
export const BUILTIN_STATUS = {
  applied: {
    key: 'applied',
    label: '已投递',
    dot: '#0ea5e9',
    tone: 'sky' as const,
    icon: 'PaperPlane',
    builtin: true as const,
  },
  'online-test': {
    key: 'online-test',
    label: '笔试',
    dot: '#f59e0b',
    tone: 'amber' as const,
    icon: 'FileText',
    builtin: true as const,
  },
  interview: {
    key: 'interview',
    label: '面试',
    dot: '#8b5cf6',
    tone: 'violet' as const,
    icon: 'MessageCircle',
    builtin: true as const,
  },
  offer: {
    key: 'offer',
    label: 'Offer',
    dot: '#10b981',
    tone: 'emerald' as const,
    icon: 'Award',
    builtin: true as const,
  },
  rejected: {
    key: 'rejected',
    label: '拒绝',
    dot: '#f43f5e',
    tone: 'rose' as const,
    icon: 'XCircle',
    builtin: true as const,
  },
} as const

export type BuiltinStatusKey = keyof typeof BUILTIN_STATUS

/** 任意状态 key：内置的 5 个 + 用户自定义 */
export type StatusKey = string

export type StatusTone = 'sky' | 'amber' | 'violet' | 'emerald' | 'rose' | 'brand' | 'slate'

export interface StatusMeta {
  key: StatusKey
  label: string
  /** dot 十六进制颜色，Badge / column header 里的小圆点 */
  dot: string
  tone: StatusTone
  icon: string
  builtin?: boolean
  /** 看板列显示顺序（全局唯一） */
  order: number
}

// ---------- 渠道联想 ----------
export const CHANNEL_SUGGESTIONS = [
  '牛客网', 'BOSS直聘', '实习僧', '官网校招', '内部推荐',
  'LinkedIn', 'GitHub', '拉勾', '前程无忧', '猎聘',
] as const

// ---------- 被拒原因 ----------
export const REJECT_REASONS = [
  '算法', '八股', '项目经历', '表达能力',
  '岗位不匹配', '薪资不符', '无反馈', '其他',
] as const
export type RejectReason = typeof REJECT_REASONS[number]

// ---------- 时间线 ----------
export interface StatusEvent {
  status: StatusKey
  at: string           // ISO datetime
  note?: string
}

// ---------- 记录 ----------
export interface JobRecord {
  id: string
  company: string
  position: string
  channel?: string
  location?: string
  salaryRange?: string
  jobUrl?: string
  notes?: string
  interviewAt?: string        // ISO datetime
  status: StatusKey           // ← 从 literal union → string
  dateApplied: string         // YYYY-MM-DD
  updatedAt: string
  createdAt: string

  // —— V3 新增 ——
  timeline?: StatusEvent[]
  rejectReason?: RejectReason
  autoFollowUpDays?: number   // 本条覆盖全局阈值
}

// ---------- View ----------
export type ViewKey = 'today' | 'board' | 'list' | 'stats'

export type Theme = 'light' | 'dark'

export type SortField = 'dateApplied' | 'company' | 'position' | 'updatedAt'
export type SortDir = 'asc' | 'desc'

// ---------- 筛选 ----------
export interface DateRangeFilter {
  from?: string       // YYYY-MM-DD
  to?: string
}

export interface Filters {
  search: string
  statuses: StatusKey[] | null
  channels: string[] | null
  locations: string[] | null
  dateRange: DateRangeFilter | null
  followUpOnly: boolean
}

export interface SavedFilter {
  id: string
  name: string
  filters: Partial<Filters>
  createdAt: string
}

// ---------- 统计 ----------
export interface Stats {
  total: number
  inProgress: number
  interviewing: number
  offer: number
  rejected: number
  conversion: number          // offer / total * 100，1 位小数
  followUp: number            // V3 新增：当前需要跟进的条数
}

export interface WeekData {
  weekLabel: string
  count: number
}

export interface ChannelStat {
  channel: string
  total: number
  interview: number
  interviewRate: number       // 0-100
  offer: number
  offerRate: number           // 0-100
}

export interface StageStat {
  label: string
  count: number
  retention: number           // 0-100，相对上一级；首级 = 100
  avgDays: number             // 进入此状态的平均停留天数
}
