import { useState } from 'react'
import { Download, Upload, RotateCcw } from 'lucide-react'
import { exportRecords } from '../../lib/export'
import { useJobStore } from '../../store/useJobStore'
import { ConfirmDialog } from '../modals/ConfirmDialog'
import { toast } from '../feedback/Toast'
import { AnimatePresence, motion } from 'framer-motion'
import { useMediaQuery } from '../../hooks'

export function ImportExportBar() {
  const records = useJobStore((s) => s.records)
  const importRecords = useJobStore((s) => s.importRecords)
  const resetAll = useJobStore((s) => s.resetAll)

  const [confirmReset, setConfirmReset] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const isMobile = !useMediaQuery('(min-width: 768px)')

  function doExport() {
    exportRecords(records)
    toast('导出成功，浏览器已下载 JSON 文件', 'success')
  }

  function triggerImport() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      try {
        const text = await file.text()
        const parsed = JSON.parse(text)
        const result = importRecords(parsed)
        toast(
          `导入完成：新增 ${result.added} 条${result.updated ? `，更新 ${result.updated} 条` : ''}${result.skipped ? `，跳过 ${result.skipped} 条重复` : ''}`,
          'success',
        )
      } catch (e) {
        toast('导入失败：文件格式不正确', 'error')
      }
    }
    input.click()
  }

  function doReset() {
    resetAll()
    toast('已恢复示例数据', 'info')
  }

  if (!isMobile) {
    return (
      <div className="hidden md:flex items-center gap-1 px-3 py-2 border-t border-slate-200 dark:border-slate-800">
        <button
          onClick={triggerImport}
          className="w-full h-9 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
        >
          <Upload className="w-4 h-4" />
          导入 JSON
        </button>
        <button
          onClick={doExport}
          className="w-full h-9 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-4 h-4" />
          导出 JSON
        </button>
        <button
          onClick={() => setConfirmReset(true)}
          className="w-full h-9 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center gap-2 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          重置
        </button>

        <ConfirmDialog
          open={confirmReset}
          title="重置所有数据？"
          description="这会清空当前所有记录并恢复为示例数据，无法撤销。"
          confirmLabel="确认重置"
          danger
          onConfirm={() => {
            setConfirmReset(false)
            doReset()
          }}
          onCancel={() => setConfirmReset(false)}
        />
      </div>
    )
  }

  return (
    <>
      <button
        onClick={() => setMobileMenuOpen((v) => !v)}
        aria-label="更多操作"
        className="md:hidden fixed top-3 right-16 z-30 w-9 h-9 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm inline-flex items-center justify-center text-slate-600 dark:text-slate-300"
      >
        <Upload className="w-4 h-4" />
      </button>
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="md:hidden fixed top-[60px] right-3 z-30 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-pop py-1"
          >
            <button
              onClick={() => { setMobileMenuOpen(false); triggerImport() }}
              className="w-full h-9 px-3 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Upload className="w-4 h-4" /> 导入 JSON
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); doExport() }}
              className="w-full h-9 px-3 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-4 h-4" /> 导出 JSON
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); setConfirmReset(true) }}
              className="w-full h-9 px-3 flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <RotateCcw className="w-4 h-4" /> 重置
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={confirmReset}
        title="重置所有数据？"
        description="这会清空当前所有记录并恢复为示例数据，无法撤销。"
        confirmLabel="确认重置"
        danger
        onConfirm={() => {
          setConfirmReset(false)
          doReset()
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  )
}
