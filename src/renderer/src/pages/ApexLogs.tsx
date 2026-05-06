import { useEffect, useState } from 'react'
import { ScrollText, RefreshCw, Loader2, Trash2, CheckCircle2, XCircle } from 'lucide-react'
import clsx from 'clsx'
import Editor from '@monaco-editor/react'
import type { SFApexLog } from '../env.d'

function formatSize(bytes: number): string {
  if (bytes < 1024)        return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function ApexLogs(): JSX.Element {
  const [logs,        setLogs]        = useState<SFApexLog[]>([])
  const [selected,    setSelected]    = useState<SFApexLog | null>(null)
  const [body,        setBody]        = useState<string | null>(null)
  const [loading,     setLoading]     = useState(true)
  const [bodyLoading, setBodyLoading] = useState(false)
  const [deleting,    setDeleting]    = useState(false)
  const [deleted,     setDeleted]     = useState(false)

  useEffect(() => { load() }, [])

  const load = async (): Promise<void> => {
    setLoading(true); setSelected(null); setBody(null); setDeleted(false)
    const res = await window.api.logs.getLogs()
    if (res.success && res.records) setLogs(res.records)
    setLoading(false)
  }

  const selectLog = async (log: SFApexLog): Promise<void> => {
    setSelected(log); setBody(null); setBodyLoading(true)
    const res = await window.api.logs.getLogBody(log.Id)
    if (res.success && res.body) setBody(res.body)
    setBodyLoading(false)
  }

  const deleteAll = async (): Promise<void> => {
    if (!confirm(`Delete all ${logs.length} debug logs?`)) return
    setDeleting(true)
    const res = await window.api.logs.deleteAllLogs()
    setDeleting(false)
    if (res.success) { setDeleted(true); setLogs([]); setSelected(null); setBody(null) }
  }

  const statusColor = (status: string): string =>
    status === 'Success' ? 'text-sf-green' : status === 'Skipped' ? 'text-sf-muted' : 'text-sf-yellow'

  return (
    <div className="h-full flex overflow-hidden animate-fade-in">
      {/* Log list */}
      <div className="w-80 flex flex-col border-r border-sf-border bg-sf-sidebar">
        <div className="flex items-center justify-between px-4 py-3 border-b border-sf-border">
          <div className="flex items-center gap-2">
            <ScrollText size={14} className="text-sf-blue" />
            <span className="text-sm font-semibold text-sf-white">Apex Logs</span>
            {!loading && <span className="text-[10px] text-sf-muted">({logs.length})</span>}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} disabled={loading}
              className="no-drag text-sf-muted hover:text-sf-white transition-colors disabled:opacity-50">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            </button>
            {logs.length > 0 && (
              <button onClick={deleteAll} disabled={deleting}
                className="no-drag text-sf-muted hover:text-sf-red transition-colors disabled:opacity-50">
                {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center"><Loader2 size={18} className="text-sf-muted animate-spin" /></div>
        ) : deleted ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-sf-green">
            <CheckCircle2 size={28} />
            <p className="text-sm">All logs deleted</p>
            <button onClick={load} className="no-drag text-xs text-sf-muted hover:text-sf-white mt-1">Refresh</button>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-sf-muted gap-2">
            <XCircle size={28} />
            <p className="text-sm">No debug logs found</p>
            <p className="text-[11px] text-center px-4">Enable debug logging in Setup → Debug Logs</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto py-1">
            {logs.map((log) => (
              <button key={log.Id} onClick={() => selectLog(log)}
                className={clsx('no-drag w-full text-left px-4 py-2.5 text-xs transition-colors border-l-2', selected?.Id === log.Id ? 'bg-sf-surface text-sf-white border-sf-blue' : 'text-sf-text hover:bg-sf-surface/50 border-transparent')}>
                <div className="flex items-center justify-between gap-1">
                  <p className="font-medium truncate">{log.LogUser?.Name ?? 'Unknown'}</p>
                  <span className={clsx('text-[10px] shrink-0', statusColor(log.Status))}>{log.Status}</span>
                </div>
                <p className="text-[10px] text-sf-muted truncate mt-0.5">{log.Operation}</p>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-[10px] text-sf-muted">{new Date(log.LastModifiedDate).toLocaleString()}</span>
                  <span className="text-[10px] text-sf-muted">{formatSize(log.LogLength)}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Log body */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!selected ? (
          <div className="flex-1 flex flex-col items-center justify-center text-sf-muted gap-2">
            <ScrollText size={36} /><p className="text-sm">Select a log to view its body</p>
          </div>
        ) : (
          <>
            <div className="shrink-0 px-5 py-3 border-b border-sf-border bg-sf-surface flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-sf-white truncate">{selected.Operation}</p>
                <p className="text-[10px] text-sf-muted mt-0.5">
                  {selected.LogUser?.Name} · {selected.Application} · {formatSize(selected.LogLength)} · {new Date(selected.LastModifiedDate).toLocaleString()}
                </p>
              </div>
              <span className={clsx('text-xs font-semibold shrink-0', statusColor(selected.Status))}>{selected.Status}</span>
            </div>
            <div className="flex-1 overflow-hidden">
              {bodyLoading ? (
                <div className="flex items-center justify-center h-full"><Loader2 size={24} className="text-sf-muted animate-spin" /></div>
              ) : body != null ? (
                <Editor
                  height="100%"
                  defaultLanguage="plaintext"
                  value={body}
                  options={{
                    readOnly: true, minimap: { enabled: false }, fontSize: 12,
                    scrollBeyondLastLine: false, theme: 'vs-dark', wordWrap: 'on',
                    lineNumbers: 'on'
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-sf-muted text-sm">
                  No body available
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
