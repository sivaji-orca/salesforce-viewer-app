import { useState, useRef } from 'react'
import { Play, Loader2, ChevronRight, AlertCircle, Download } from 'lucide-react'
import Editor from '@monaco-editor/react'
import type { SFQueryResult } from '../env.d'

const DEFAULT_SOQL = 'SELECT Id, Name FROM Account LIMIT 10'

export default function SoqlPlayground(): JSX.Element {
  const [soql,       setSoql]       = useState(DEFAULT_SOQL)
  const [result,     setResult]     = useState<SFQueryResult | null>(null)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState('')
  const [moreLoading,setMoreLoad]   = useState(false)
  const editorRef = useRef<unknown>(null)

  const run = async (): Promise<void> => {
    if (!soql.trim()) return
    setLoading(true); setError(''); setResult(null)
    const res = await window.api.soql.query(soql.trim())
    if (!res.success) { setError(res.error ?? 'Query failed'); setLoading(false); return }
    setResult({ records: res.records ?? [], totalSize: res.totalSize ?? 0, done: res.done ?? true, nextRecordsUrl: res.nextRecordsUrl ?? null })
    setLoading(false)
  }

  const loadMore = async (): Promise<void> => {
    if (!result?.nextRecordsUrl) return
    setMoreLoad(true)
    const res = await window.api.soql.queryMore(result.nextRecordsUrl)
    if (res.success && res.records) {
      setResult((prev) => prev ? { ...prev, records: [...prev.records, ...res.records!], done: res.done ?? true, nextRecordsUrl: res.nextRecordsUrl ?? null } : prev)
    }
    setMoreLoad(false)
  }

  const exportCsv = (): void => {
    if (!result?.records.length) return
    const cols = Object.keys(result.records[0]).filter((k) => k !== 'attributes')
    const rows = result.records.map((r) => cols.map((c) => JSON.stringify(r[c] ?? '')).join(','))
    const csv  = [cols.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a'); a.href = url; a.download = 'soql-results.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const columns = result?.records.length
    ? Object.keys(result.records[0]).filter((k) => k !== 'attributes')
    : []

  return (
    <div className="h-full flex flex-col overflow-hidden animate-fade-in">
      {/* Editor panel */}
      <div className="flex flex-col border-b border-sf-border" style={{ height: '38%', minHeight: 180 }}>
        <div className="flex items-center justify-between px-4 py-2 bg-sf-bar border-b border-sf-border shrink-0">
          <span className="text-xs font-semibold text-sf-white">SOQL Editor</span>
          <button onClick={run} disabled={loading}
            className="no-drag flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sf-blue text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Run
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          <Editor
            height="100%"
            defaultLanguage="sql"
            value={soql}
            onChange={(v) => setSoql(v ?? '')}
            onMount={(ed) => { editorRef.current = ed }}
            options={{
              minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false,
              theme: 'vs-dark', wordWrap: 'on', lineNumbers: 'off'
            }}
          />
        </div>
      </div>

      {/* Results panel */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {error && (
          <div className="flex items-start gap-2 mx-4 my-3 p-3 bg-sf-red/10 border border-sf-red/20 rounded-lg">
            <AlertCircle size={14} className="text-sf-red shrink-0 mt-0.5" />
            <p className="text-xs text-sf-red">{error}</p>
          </div>
        )}

        {result && (
          <>
            <div className="flex items-center justify-between px-4 py-2 border-b border-sf-border shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-sf-white">Results</span>
                <span className="text-[10px] text-sf-muted">{result.records.length} of {result.totalSize.toLocaleString()} rows</span>
                {!result.done && <span className="text-[10px] text-sf-yellow">More available</span>}
              </div>
              <button onClick={exportCsv} className="no-drag flex items-center gap-1 text-xs text-sf-muted hover:text-sf-white transition-colors">
                <Download size={12} /> Export CSV
              </button>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-sf-bar border-b border-sf-border">
                  <tr>
                    {columns.map((c) => (
                      <th key={c} className="text-left px-4 py-2.5 text-[10px] text-sf-muted uppercase tracking-wider font-semibold whitespace-nowrap">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.records.map((row, i) => (
                    <tr key={i} className="border-b border-sf-border hover:bg-sf-surface/40">
                      {columns.map((c) => {
                        const val = row[c]
                        const display = val == null ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val)
                        return <td key={c} className="px-4 py-2.5 text-sf-text whitespace-nowrap max-w-xs truncate">{display}</td>
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!result.done && result.nextRecordsUrl && (
              <div className="px-4 py-3 border-t border-sf-border shrink-0">
                <button onClick={loadMore} disabled={moreLoading}
                  className="no-drag flex items-center gap-1.5 text-xs text-sf-blue hover:text-sf-white transition-colors disabled:opacity-50">
                  {moreLoading ? <Loader2 size={12} className="animate-spin" /> : <ChevronRight size={12} />}
                  Load more rows
                </button>
              </div>
            )}
          </>
        )}

        {!result && !error && !loading && (
          <div className="flex-1 flex flex-col items-center justify-center text-sf-muted gap-2">
            <Play size={32} />
            <p className="text-sm">Write a SOQL query and click Run</p>
          </div>
        )}
      </div>
    </div>
  )
}
