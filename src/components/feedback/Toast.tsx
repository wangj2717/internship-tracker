import { create } from 'zustand'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle, XCircle, Info, X } from 'lucide-react'
import { cn } from '../../lib/utils'

type ToastKind = 'success' | 'error' | 'info'

interface Toast {
  id: string
  kind: ToastKind
  title?: string
  message: string
}

interface ToastStore {
  toasts: Toast[]
  push: (t: Omit<Toast, 'id'>) => string
  remove: (id: string) => void
}

export const useToast = create<ToastStore>((set) => ({
  toasts: [],
  push: (t) => {
    const id = 't-' + Math.random().toString(36).slice(2, 10)
    set((s) => ({ toasts: [...s.toasts, { ...t, id }] }))
    return id
  },
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

let timeoutHandles: Record<string, number> = {}

export function toast(message: string, kind: ToastKind = 'info', title?: string) {
  const id = useToast.getState().push({ kind, title, message })
  timeoutHandles[id] = window.setTimeout(() => useToast.getState().remove(id), 3000)
}

export function ToastContainer() {
  const toasts = useToast((s) => s.toasts)

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[320px] max-w-[calc(100vw-2rem)] pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function ToastItem({ toast }: { toast: Toast }) {
  const remove = useToast((s) => s.remove)
  const Icon = toast.kind === 'success' ? CheckCircle : toast.kind === 'error' ? XCircle : Info
  const color =
    toast.kind === 'success'
      ? 'text-emerald-600 dark:text-emerald-400'
      : toast.kind === 'error'
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-sky-600 dark:text-sky-400'

  return (
    <motion.div
      initial={{ opacity: 0, x: 30, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 20, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'pointer-events-auto flex items-start gap-3 rounded-xl bg-white dark:bg-slate-900 shadow-pop border border-slate-200 dark:border-slate-700 p-3',
      )}
    >
      <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', color)} />
      <div className="flex-1 min-w-0">
        {toast.title && (
          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{toast.title}</div>
        )}
        <div className="text-sm text-slate-600 dark:text-slate-300 break-words">{toast.message}</div>
      </div>
      <button
        aria-label="关闭提示"
        onClick={() => {
          clearTimeout(timeoutHandles[toast.id])
          remove(toast.id)
        }}
        className="shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-md w-6 h-6 flex items-center justify-center"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  )
}
