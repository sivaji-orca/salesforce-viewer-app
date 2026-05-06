import { useEffect, useState } from 'react'
import { RefreshCw, Loader2, Database, Code2, Terminal, ScrollText, Users, AlertTriangle } from 'lucide-react'
import clsx from 'clsx'
import type { SFSessionInfo, SFLimits } from '../env.d'

const KEY_LIMITS = [
  { key: 'DailyApiRequests',          label: 'Daily API Requests' },
  { key: 'DailyAsyncApexExecutions',  label: 'Async Apex Executions' },
  { key: 'DataStorageMB',             label: 'Data Storage (MB)' },
  { key: 'FileStorageMB',             label: 'File Storage (MB)' },
  { key: 'DailyBulkV2QueryJobs',      label: 'Bulk V2 Query Jobs' },
  { key: 'HourlyTimeBasedWorkflow',   label: 'Hourly Workflow' }
]

function LimitBar({ max, remaining, label }: { max: number; remaining: number; label: string }): JSX.Element {
  const used  = max - remaining
  const pct   = max > 0 ? Math.round((used / max) * 100) : 0
  const color = pct > 80 ? '#F85149' : pct > 60 ? '#D29922' : '#1589EE'
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-sf-text">{label}</span>
        <span className="text-sf-muted">{used.toLocaleString()} / {max.toLocaleString()} ({pct}%)</span>
      </div>
      <div className="h-1.5 bg-sf-border rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: color }} />
      </div>
    </div>
  )
}

export default function Dashboard({ session }: { session: SFSessionInfo }): JSX.Element {
  const [limits,     setLimits]     = useState<SFLimits | null>(null)
  const [userCount,  setUserCount]  = useState<number | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [lastSync,   setLastSync]   = useState('')

  useEffect(() => { load() }, [])

  const load = async (): Promise<void> => {
    setLoading(true)
    const [limitsRes, usersRes] = await Promise.allSettled([
      window.api.org.limits(),
      window.api.org.users()
    ])
    if (limitsRes.status === 'fulfilled' && limitsRes.value.limits) setLimits(limitsRes.value.limits)
    if (usersRes.status === 'fulfilled'  && usersRes.value.totalSize != null) setUserCount(usersRes.value.totalSize)
    setLastSync(new Date().toLocaleTimeString())
    setLoading(false)
  }

  const cards = [
    { icon: Database,    label: 'Object Explorer', desc: 'Browse sObjects & fields',     path: '/objects'  },
    { icon: Code2,       label: 'Metadata',        desc: 'Apex, Flows, Validation Rules', path: '/metadata' },
    { icon: Terminal,    label: 'SOQL Playground', desc: 'Run read-only SOQL queries',   path: '/soql'     },
    { icon: ScrollText,  label: 'Apex Logs',       desc: 'Debug logs & body viewer',     path: '/logs'     }
  ]

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-sf-white">{session.displayName}</h1>
            <span className={clsx('text-[10px] font-semibold px-2 py-0.5 rounded-full', session.orgType === 'Production' ? 'bg-sf-red/10 text-sf-red' : 'bg-sf-blue/10 text-sf-blue')}>
              {session.orgType}
            </span>
          </div>
          <p className="text-xs text-sf-text mt-0.5">{session.username} · {session.orgId}</p>
          {lastSync && <p className="text-[10px] text-sf-muted mt-0.5">Refreshed at {lastSync}</p>}
        </div>
        <button onClick={load} disabled={loading}
          className="no-drag flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sf-surface border border-sf-border text-xs text-sf-text hover:text-sf-white disabled:opacity-50">
          {loading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Refresh
        </button>
      </div>

      {/* Active users card */}
      {userCount != null && (
        <div className="flex items-center gap-3 bg-sf-surface border border-sf-border rounded-xl px-5 py-4">
          <div className="w-9 h-9 rounded-lg bg-sf-blue/10 border border-sf-blue/20 flex items-center justify-center">
            <Users size={16} className="text-sf-blue" />
          </div>
          <div>
            <p className="text-2xl font-bold text-sf-white">{userCount.toLocaleString()}</p>
            <p className="text-xs text-sf-text">Active Users</p>
          </div>
        </div>
      )}

      {/* API limits */}
      <div className="bg-sf-surface border border-sf-border rounded-xl p-5">
        <h2 className="text-xs font-semibold text-sf-white uppercase tracking-wider mb-4">API & Storage Limits</h2>
        {loading ? (
          <div className="flex justify-center py-4"><Loader2 size={20} className="text-sf-muted animate-spin" /></div>
        ) : !limits ? (
          <div className="flex items-center gap-2 text-xs text-sf-muted"><AlertTriangle size={14} /> Could not load limits</div>
        ) : (
          <div className="space-y-4">
            {KEY_LIMITS.map(({ key, label }) => limits[key] && (
              <LimitBar key={key} label={label} max={limits[key].Max} remaining={limits[key].Remaining} />
            ))}
          </div>
        )}
      </div>

      {/* Quick nav */}
      <div className="bg-sf-surface border border-sf-border rounded-xl p-5">
        <h2 className="text-xs font-semibold text-sf-white uppercase tracking-wider mb-4">Quick Navigation</h2>
        <div className="grid grid-cols-2 gap-3">
          {cards.map(({ icon: Icon, label, desc, path }) => (
            <a key={path} href={`#${path}`}
              className="flex items-center gap-3 p-3 rounded-lg bg-sf-panel border border-sf-border hover:border-sf-blue/30 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-sf-blue/10 border border-sf-blue/20 flex items-center justify-center shrink-0">
                <Icon size={14} className="text-sf-blue" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-sf-white">{label}</p>
                <p className="text-[10px] text-sf-muted truncate">{desc}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
