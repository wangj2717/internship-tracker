import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  BUILTIN_STATUS,
  type Filters,
  type JobRecord,
  type SavedFilter,
  type SortDir,
  type SortField,
  type StatusEvent,
  type StatusKey,
  type StatusMeta,
  type Theme,
  type ViewKey,
} from '../types'
import { migrateSchema, backfillTimelines } from '../lib/schema'
import { getDefaultRecords } from '../data/defaultData'
import { uid } from '../lib/utils'

interface JobStoreState {
  records: JobRecord[]
  view: ViewKey
  theme: Theme
  sortBy: SortField
  sortDir: SortDir
  filters: Filters

  // —— V3 新增 ——
  customStatuses: StatusMeta[]
  statusOrder: StatusKey[]
  pendingFollowUpDays: number     // 全局默认阈值，默认 7
  savedFilters: SavedFilter[]
  lastBackupReminderAt?: string
  selectedIds: string[]
  isSelectMode: boolean
}

interface JobStoreActions {
  // —— CRUD ——
  addRecord: (data: Omit<JobRecord, 'id' | 'updatedAt' | 'createdAt' | 'timeline'>) => JobRecord
  updateRecord: (id: string, data: Partial<Omit<JobRecord, 'id' | 'createdAt'>>) => void
  deleteRecord: (id: string) => void

  // —— 状态变更（自动写 timeline）——
  updateStatus: (id: string, status: StatusKey, note?: string) => void
  nextStatus: (id: string, note?: string) => void

  // —— 批量 ——
  batchUpdateStatus: (ids: string[], status: StatusKey) => number
  batchDelete: (ids: string[]) => number
  toggleSelect: (id: string) => void
  toggleSelectAll: () => void
  clearSelection: () => void
  enterSelectMode: () => void

  // —— 视图 / 主题 / 排序 ——
  setView: (v: ViewKey) => void
  setTheme: (t: Theme) => void
  toggleTheme: () => void
  setSort: (field: SortField) => void

  // —— 筛选 ——
  setFilters: (patch: Partial<Filters>) => void
  clearFilters: () => void
  addSavedFilter: (name: string, snapshot?: Partial<Filters>) => void
  removeSavedFilter: (id: string) => void
  applySavedFilter: (id: string) => void

  // —— 状态配置 ——
  addCustomStatus: (meta: Omit<StatusMeta, 'order'>) => void
  updateCustomStatus: (key: StatusKey, patch: Partial<StatusMeta>) => void
  removeCustomStatus: (key: StatusKey) => void
  reorderStatuses: (order: StatusKey[]) => void

  // —— 跟进阈值 ——
  setPendingFollowUpDays: (n: number) => void
  markBackupReminderShown: () => void

  // —— 导入导出 / 重置 ——
  importRecords: (raw: unknown) => { added: number; updated: number; skipped: number }
  resetAll: () => void
}

export type JobStore = JobStoreState & JobStoreActions

const now = () => new Date().toISOString()
const defaultOrder: StatusKey[] = Object.keys(BUILTIN_STATUS)

const defaultFilters: Filters = {
  search: '',
  statuses: null,
  channels: null,
  locations: null,
  dateRange: null,
  followUpOnly: false,
}

const initialState: JobStoreState = {
  records: [],
  view: 'today',
  theme: 'light',
  sortBy: 'dateApplied',
  sortDir: 'desc',
  filters: defaultFilters,

  customStatuses: [],
  statusOrder: defaultOrder,
  pendingFollowUpDays: 7,
  savedFilters: [],
  selectedIds: [],
  isSelectMode: false,
}

export const useJobStore = create<JobStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      addRecord: (data) => {
        const created = now()
        const timeline: StatusEvent[] = [{ status: data.status, at: created }]
        const rec: JobRecord = {
          ...data,
          id: uid(),
          createdAt: created,
          updatedAt: created,
          timeline,
        }
        set({ records: [rec, ...get().records] })
        return rec
      },

      updateRecord: (id, data) => {
        set({
          records: get().records.map((r) =>
            r.id === id ? { ...r, ...data, updatedAt: now() } : r,
          ),
        })
      },

      deleteRecord: (id) => {
        set({
          records: get().records.filter((r) => r.id !== id),
          selectedIds: get().selectedIds.filter((x) => x !== id),
        })
      },

      updateStatus: (id, status, note) => {
        const t = now()
        set({
          records: get().records.map((r) => {
            if (r.id !== id) return r
            // 只在状态真的变化时追加 timeline
            const timeline: StatusEvent[] = [...(r.timeline ?? [])]
            if (r.status !== status) {
              timeline.push({ status, at: t, ...(note ? { note } : {}) })
            }
            return { ...r, status, updatedAt: t, timeline }
          }),
        })
      },

      nextStatus: (id, note) => {
        const r = get().records.find((x) => x.id === id)
        if (!r) return
        const order = get().statusOrder
        const all = [...order, ...get().customStatuses.map((c) => c.key)]
        const idx = all.indexOf(r.status)
        if (idx < 0 || idx >= all.length - 1) return
        get().updateStatus(id, all[idx + 1], note)
      },

      batchUpdateStatus: (ids, status) => {
        const t = now()
        let changed = 0
        set({
          records: get().records.map((r) => {
            if (!ids.includes(r.id) || r.status === status) return r
            changed++
            const timeline: StatusEvent[] = [...(r.timeline ?? []), { status, at: t }]
            return { ...r, status, updatedAt: t, timeline }
          }),
          selectedIds: [],
          isSelectMode: false,
        })
        return changed
      },

      batchDelete: (ids) => {
        const toDelete = new Set(ids)
        set({
          records: get().records.filter((r) => !toDelete.has(r.id)),
          selectedIds: [],
          isSelectMode: false,
        })
        return ids.length
      },

      toggleSelect: (id) => {
        const cur = get().selectedIds
        const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
        set({ selectedIds: next })
      },
      toggleSelectAll: () => {
        const all = get().records.map((r) => r.id)
        const cur = get().selectedIds
        const next = cur.length === all.length ? [] : all
        set({ selectedIds: next })
      },
      clearSelection: () => set({ selectedIds: [], isSelectMode: false }),
      enterSelectMode: () => set({ isSelectMode: true, selectedIds: [] }),

      setView: (v) => set({ view: v }),
      setTheme: (t) => set({ theme: t }),
      toggleTheme: () => set({ theme: get().theme === 'light' ? 'dark' : 'light' }),

      setSort: (field) => {
        const { sortBy, sortDir } = get()
        if (sortBy !== field) {
          set({ sortBy: field, sortDir: 'asc' })
        } else if (sortDir === 'asc') {
          set({ sortDir: 'desc' })
        } else {
          set({ sortBy: 'dateApplied', sortDir: 'desc' })
        }
      },

      setFilters: (patch) => set({ filters: { ...get().filters, ...patch } }),
      clearFilters: () => set({ filters: defaultFilters }),

      addSavedFilter: (name, snapshot) => {
        const cur = get()
        const sf: SavedFilter = {
          id: uid(),
          name: name.trim(),
          filters: snapshot ?? cur.filters,
          createdAt: now(),
        }
        if (!sf.name) return
        set({ savedFilters: [sf, ...cur.savedFilters] })
      },
      removeSavedFilter: (id) =>
        set({ savedFilters: get().savedFilters.filter((s) => s.id !== id) }),
      applySavedFilter: (id) => {
        const f = get().savedFilters.find((s) => s.id === id)
        if (!f) return
        set({ filters: { ...defaultFilters, ...f.filters } })
      },

      addCustomStatus: (meta) => {
        const order = get().statusOrder
        const nextOrder = order.length + get().customStatuses.length
        set({
          customStatuses: [...get().customStatuses, { ...meta, order: nextOrder }],
          statusOrder: [...order, meta.key],
        })
      },
      updateCustomStatus: (key, patch) => {
        set({
          customStatuses: get().customStatuses.map((s) =>
            s.key === key ? { ...s, ...patch } : s,
          ),
        })
      },
      removeCustomStatus: (key) => {
        // 任何正在使用这个状态的记录 → 回退到"已投递"（用 action，自动写 timeline）
        const records = get().records
        const t = now()
        const updatedRecords = records.map((r) => {
          if (r.status !== key) return r
          const timeline: StatusEvent[] = [...(r.timeline ?? []), { status: 'applied', at: t }]
          return { ...r, status: 'applied', updatedAt: t, timeline }
        })
        set({
          customStatuses: get().customStatuses.filter((s) => s.key !== key),
          statusOrder: get().statusOrder.filter((k) => k !== key),
          records: updatedRecords,
        })
      },
      reorderStatuses: (order) => set({ statusOrder: order }),

      setPendingFollowUpDays: (n) =>
        set({ pendingFollowUpDays: Math.max(1, Math.min(60, Math.round(n))) }),
      markBackupReminderShown: () => set({ lastBackupReminderAt: now() }),

      importRecords: (raw) => {
        const incoming = migrateSchema(raw)
        const existing = get().records
        const byId = new Map(existing.map((r) => [r.id, r]))
        let added = 0
        let updated = 0
        let skipped = 0
        for (const item of incoming) {
          if (item.id && byId.has(item.id)) {
            const merged: JobRecord = {
              ...byId.get(item.id)!,
              ...item,
              updatedAt: now(),
              timeline: backfillTimelines([{ ...item, timeline: undefined }])[0].timeline,
            }
            byId.set(item.id, merged)
            updated++
          } else {
            const duplicate = existing.find(
              (e) =>
                e.company.toLowerCase() === item.company.toLowerCase() &&
                e.position.toLowerCase() === item.position.toLowerCase() &&
                e.dateApplied === item.dateApplied,
            )
            if (duplicate) {
              skipped++
              continue
            }
            byId.set(item.id, {
              ...item,
              createdAt: item.createdAt || now(),
              updatedAt: now(),
              timeline: backfillTimelines([{ ...item, timeline: undefined }])[0].timeline,
            })
            added++
          }
        }
        set({ records: Array.from(byId.values()) })
        return { added, updated, skipped }
      },

      resetAll: () => {
        const def = getDefaultRecords()
        set({
          records: def,
          view: 'today',
          theme: get().theme,
          filters: defaultFilters,
          customStatuses: [],
          statusOrder: defaultOrder,
          pendingFollowUpDays: 7,
          savedFilters: [],
          selectedIds: [],
          isSelectMode: false,
        })
      },
    }),
    {
      name: 'intern-tracker-v3',
      version: 3,
      partialize: (state) => ({
        records: state.records,
        theme: state.theme,
        customStatuses: state.customStatuses,
        statusOrder: state.statusOrder,
        pendingFollowUpDays: state.pendingFollowUpDays,
        savedFilters: state.savedFilters,
        lastBackupReminderAt: state.lastBackupReminderAt,
        view: state.view,
        sortBy: state.sortBy,
        sortDir: state.sortDir,
      }),
      onRehydrateStorage: () => (state) => {
        // 兜底：persist 后 records 仍空 → 注入示例数据
        if (!state || !Array.isArray(state.records) || state.records.length === 0) {
          useJobStore.setState({
            records: getDefaultRecords(),
            customStatuses: state?.customStatuses ?? [],
            statusOrder: state?.statusOrder ?? defaultOrder,
            pendingFollowUpDays: state?.pendingFollowUpDays ?? 7,
          })
        } else {
          // 迁移保证：给每条补 timeline
          const withTimeline = backfillTimelines(state.records)
          if (withTimeline.some((r, i) => r.timeline !== state.records[i].timeline)) {
            useJobStore.setState({ records: withTimeline })
          }
        }
      },
      migrate: (persisted: any, _version: number) => {
        if (!persisted || typeof persisted !== 'object') {
          return {
            records: getDefaultRecords(),
            theme: 'light',
            customStatuses: [],
            statusOrder: defaultOrder,
            pendingFollowUpDays: 7,
            savedFilters: [],
            view: 'today',
            sortBy: 'dateApplied',
            sortDir: 'desc',
          }
        }

        const rawRecords = Array.isArray(persisted.records)
          ? persisted.records
          : migrateSchema(persisted)
        const records = backfillTimelines(
          rawRecords.map((r: any) => ({
            ...r,
            status: typeof r?.status === 'string' ? r.status : 'applied',
          })),
        )

        return {
          records,
          theme: persisted.theme === 'dark' ? 'dark' : 'light',
          customStatuses: Array.isArray(persisted.customStatuses) ? persisted.customStatuses : [],
          statusOrder: Array.isArray(persisted.statusOrder) && persisted.statusOrder.length > 0
            ? persisted.statusOrder
            : defaultOrder,
          pendingFollowUpDays:
            typeof persisted.pendingFollowUpDays === 'number' && persisted.pendingFollowUpDays > 0
              ? persisted.pendingFollowUpDays
              : 7,
          savedFilters: Array.isArray(persisted.savedFilters) ? persisted.savedFilters : [],
          lastBackupReminderAt:
            typeof persisted.lastBackupReminderAt === 'string' ? persisted.lastBackupReminderAt : undefined,
          view: persisted.view ?? 'today',
          sortBy: persisted.sortBy ?? 'dateApplied',
          sortDir: persisted.sortDir ?? 'desc',
        }
      },
    },
  ),
)
