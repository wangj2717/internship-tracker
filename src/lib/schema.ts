import type { JobRecord, RejectReason, StatusEvent, StatusKey } from '../types'

const REJECT_SET = new Set<string>([
  '算法', '八股', '项目经历', '表达能力',
  '岗位不匹配', '薪资不符', '无反馈', '其他',
])

function validStatusKey(s: unknown): StatusKey | null {
  if (typeof s === 'string' && s.length > 0) return s
  return null
}

export function validateRecord(obj: unknown): JobRecord | null {
  if (!obj || typeof obj !== 'object') return null
  const o = obj as Record<string, unknown>

  const company = typeof o.company === 'string' ? o.company.trim() : ''
  const position = typeof o.position === 'string' ? o.position.trim() : ''
  const status = validStatusKey(o.status) ?? 'applied'
  const dateApplied =
    typeof o.dateApplied === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.dateApplied)
      ? o.dateApplied
      : new Date().toISOString().slice(0, 10)

  if (!company || !position) return null

  const now = new Date().toISOString()
  const id =
    typeof o.id === 'string' && o.id
      ? o.id
      : 'id-' + Math.random().toString(36).slice(2, 10)

  // timeline：从旧数据推断
  let timeline: StatusEvent[] | undefined
  if (Array.isArray(o.timeline) && o.timeline.length > 0) {
    timeline = o.timeline
      .map((t: any) => {
        const s = validStatusKey(t?.status)
        const at = typeof t?.at === 'string' ? t.at : null
        if (!s || !at) return null
        return { status: s, at, ...(typeof t?.note === 'string' ? { note: t.note } : {}) }
      })
      .filter(Boolean) as StatusEvent[]
  } else {
    // 没有 timeline：用 createdAt 初始化第一条
    timeline = [{ status, at: typeof o.createdAt === 'string' ? o.createdAt : now }]
  }

  let rejectReason: RejectReason | undefined
  if (typeof o.rejectReason === 'string' && REJECT_SET.has(o.rejectReason)) {
    rejectReason = o.rejectReason as RejectReason
  }

  return {
    id,
    company,
    position,
    channel: typeof o.channel === 'string' && o.channel ? o.channel : undefined,
    location: typeof o.location === 'string' && o.location ? o.location : undefined,
    salaryRange: typeof o.salaryRange === 'string' && o.salaryRange ? o.salaryRange : undefined,
    jobUrl: typeof o.jobUrl === 'string' && o.jobUrl ? o.jobUrl : undefined,
    notes: typeof o.notes === 'string' && o.notes ? o.notes : undefined,
    interviewAt: typeof o.interviewAt === 'string' && o.interviewAt ? o.interviewAt : undefined,
    status,
    dateApplied,
    createdAt: typeof o.createdAt === 'string' ? o.createdAt : now,
    updatedAt: typeof o.updatedAt === 'string' ? o.updatedAt : now,
    timeline,
    rejectReason,
    autoFollowUpDays:
      typeof o.autoFollowUpDays === 'number' && o.autoFollowUpDays > 0
        ? o.autoFollowUpDays
        : undefined,
  }
}

/**
 * 把任意 JSON 结构转成 JobRecord[]。
 * 支持：数组 / { records: [...] } / { data: [...] } / 单条对象。
 */
export function migrateSchema(raw: unknown): JobRecord[] {
  let list: unknown[] = []
  if (Array.isArray(raw)) {
    list = raw
  } else if (raw && typeof raw === 'object') {
    const r = raw as Record<string, unknown>
    if (Array.isArray(r.records)) list = r.records
    else if (Array.isArray(r.data)) list = r.data
    else list = [raw]
  }
  const out: JobRecord[] = []
  for (const item of list) {
    const rec = validateRecord(item)
    if (rec) out.push(rec)
  }
  return out
}

/**
 * 一次性给旧数据补 timeline（当从 intern-tracker-v2 升级过来时调用）。
 * 如果某条记录没有 timeline，用 createdAt + 当时 status 初始化。
 */
export function backfillTimelines(records: JobRecord[]): JobRecord[] {
  return records.map((r) => {
    if (Array.isArray(r.timeline) && r.timeline.length > 0) return r
    return {
      ...r,
      timeline: [{ status: r.status, at: r.createdAt }],
    }
  })
}
