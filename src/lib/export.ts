import type { JobRecord } from '../types'

export function buildExportData(records: JobRecord[]) {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    records,
  }
}

export function triggerDownload(data: unknown, filename: string): void {
  const text = JSON.stringify(data, null, 2)
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function exportRecords(records: JobRecord[]): void {
  const data = buildExportData(records)
  const d = new Date()
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  triggerDownload(data, `intern-tracker-backup-${stamp}.json`)
}
