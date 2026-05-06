import { useNavigate, useLocation } from 'react-router-dom'
import { LayoutDashboard, Database, Code2, Terminal, ScrollText, Cloud, LogOut } from 'lucide-react'
import clsx from 'clsx'
import type { SFSessionInfo } from '../../env.d'

const NAV = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard'    },
  { path: '/objects',   icon: Database,        label: 'Object Explorer' },
  { path: '/metadata',  icon: Code2,           label: 'Metadata'     },
  { path: '/soql',      icon: Terminal,        label: 'SOQL'         },
  { path: '/logs',      icon: ScrollText,      label: 'Apex Logs'    }
]

interface Props { session: SFSessionInfo; onLogout: () => void }

export default function Sidebar({ session, onLogout }: Props): JSX.Element {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const handleLogout = async (): Promise<void> => {
    await window.api.auth.logout()
    onLogout()
  }

  return (
    <aside className="w-52 flex flex-col bg-sf-sidebar border-r border-sf-border shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-sf-border">
        <div className="w-7 h-7 rounded-lg bg-sf-blue/15 border border-sf-blue/25 flex items-center justify-center shrink-0">
          <Cloud size={13} className="text-sf-blue" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-sf-white truncate">Salesforce Viewer</p>
          <p className="text-[10px] text-sf-muted truncate">{session.orgType}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto pt-2 pb-2 px-2 space-y-0.5">
        {NAV.map(({ path, icon: Icon, label }) => {
          const active = pathname === path
          return (
            <button key={path} onClick={() => navigate(path)}
              className={clsx(
                'no-drag flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-xs transition-colors',
                active ? 'bg-sf-surface text-sf-white border border-sf-border' : 'text-sf-text hover:bg-sf-surface/60 hover:text-sf-white'
              )}>
              <Icon size={14} className={active ? 'text-sf-blue' : ''} />
              {label}
            </button>
          )
        })}
      </nav>

      {/* User info + logout */}
      <div className="border-t border-sf-border px-3 py-3 space-y-2">
        <div className="min-w-0">
          <p className="text-[11px] text-sf-white font-medium truncate">{session.displayName}</p>
          <p className="text-[10px] text-sf-muted truncate">{session.username}</p>
        </div>
        <button onClick={handleLogout}
          className="no-drag flex items-center gap-1.5 w-full text-xs text-sf-muted hover:text-sf-red transition-colors">
          <LogOut size={12} /> Disconnect
        </button>
      </div>
    </aside>
  )
}
