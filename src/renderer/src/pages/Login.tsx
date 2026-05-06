import { useState } from 'react'
import { Cloud, Eye, EyeOff, Loader2, Info, Key, User } from 'lucide-react'
import clsx from 'clsx'
import type { SFSessionInfo } from '../env.d'

type OrgMode    = 'production' | 'sandbox' | 'custom'
type AuthMethod = 'password' | 'client_credentials'

const ORG_PRESETS: { mode: OrgMode; label: string }[] = [
  { mode: 'production', label: 'Production / Developer' },
  { mode: 'sandbox',    label: 'Sandbox'                },
  { mode: 'custom',     label: 'My Domain / Custom'     }
]

export default function Login({ onLoggedIn }: { onLoggedIn: (s: SFSessionInfo) => void }): JSX.Element {
  const [authMethod,  setAuthMethod] = useState<AuthMethod>('client_credentials')
  const [orgMode,     setOrgMode]    = useState<OrgMode>('custom')
  const [customUrl,   setCustomUrl]  = useState('')
  const [form, setForm] = useState({
    username:       '',
    password:       '',
    securityToken:  '',
    consumerKey:    '',
    consumerSecret: ''
  })
  const [showPass,   setShowPass]   = useState(false)
  const [showSecret, setShowSecret] = useState(false)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState('')

  const set = (k: keyof typeof form, v: string): void => setForm((f) => ({ ...f, [k]: v }))

  const resolvedOrgUrl = (): string => {
    if (orgMode === 'production') return 'https://login.salesforce.com'
    if (orgMode === 'sandbox')    return 'https://test.salesforce.com'
    return customUrl.trim().replace(/\/$/, '')
  }

  const handleLogin = async (): Promise<void> => {
    const orgUrl = resolvedOrgUrl()
    if (!orgUrl) { setError('Please enter your org URL (e.g. https://mycompany.my.salesforce.com)'); return }
    if (!form.consumerKey || !form.consumerSecret) {
      setError('Consumer Key and Consumer Secret are required.')
      return
    }
    if (authMethod === 'password' && (!form.username || !form.password)) {
      setError('Username and Password are required for Username-Password flow.')
      return
    }
    setLoading(true); setError('')

    let res: { success: boolean; session?: SFSessionInfo; error?: string }
    if (authMethod === 'client_credentials') {
      res = await window.api.auth.loginClientCredentials({ orgUrl, consumerKey: form.consumerKey, consumerSecret: form.consumerSecret })
    } else {
      res = await window.api.auth.login({ orgUrl, ...form })
    }

    if (!res.success || !res.session) {
      setError(res.error ?? 'Login failed')
      setLoading(false)
      return
    }
    onLoggedIn(res.session)
    setLoading(false)
  }

  const inputCls = 'w-full bg-sf-bg border border-sf-border rounded-lg px-3 py-2 text-sm text-sf-white placeholder-sf-muted focus:outline-none focus:border-sf-blue/50'

  const pwField = (
    id: keyof typeof form,
    label: string,
    placeholder: string,
    show: boolean,
    onToggle: () => void
  ): JSX.Element => (
    <div>
      <label className="block text-[10px] font-medium text-sf-muted uppercase tracking-wider mb-1.5">{label}</label>
      <div className="relative">
        <input type={show ? 'text' : 'password'} value={form[id]}
          onChange={(e) => set(id, e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
          placeholder={placeholder}
          className={`${inputCls} pr-9`} />
        <button onClick={onToggle} className="no-drag absolute right-2.5 top-1/2 -translate-y-1/2 text-sf-muted hover:text-sf-white">
          {show ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex-1 flex items-center justify-center bg-sf-bg animate-fade-in overflow-y-auto py-8">
      <div className="w-full max-w-md bg-sf-surface border border-sf-border rounded-2xl p-8">
        <div className="flex flex-col items-center mb-7">
          <div className="w-14 h-14 rounded-2xl bg-sf-blue/10 border border-sf-blue/20 flex items-center justify-center mb-4">
            <Cloud size={26} className="text-sf-blue" />
          </div>
          <h1 className="text-xl font-semibold text-sf-white">Salesforce Viewer</h1>
          <p className="text-sm text-sf-text mt-1">Connect to your Salesforce org</p>
        </div>

        <div className="space-y-4">
          {/* Auth method toggle */}
          <div>
            <label className="block text-[10px] font-medium text-sf-muted uppercase tracking-wider mb-1.5">Auth Method</label>
            <div className="flex gap-1.5">
              <button onClick={() => setAuthMethod('client_credentials')}
                className={clsx('no-drag flex-1 py-2 rounded-lg text-[11px] font-medium border transition-colors flex items-center justify-center gap-1.5',
                  authMethod === 'client_credentials' ? 'bg-sf-blue/10 border-sf-blue/30 text-sf-blue' : 'bg-sf-bg border-sf-border text-sf-text hover:border-sf-blue/20')}>
                <Key size={11} /> Client Credentials
              </button>
              <button onClick={() => setAuthMethod('password')}
                className={clsx('no-drag flex-1 py-2 rounded-lg text-[11px] font-medium border transition-colors flex items-center justify-center gap-1.5',
                  authMethod === 'password' ? 'bg-sf-blue/10 border-sf-blue/30 text-sf-blue' : 'bg-sf-bg border-sf-border text-sf-text hover:border-sf-blue/20')}>
                <User size={11} /> Username-Password
              </button>
            </div>
            {authMethod === 'client_credentials' && (
              <p className="text-[10px] text-sf-muted mt-1.5 flex items-start gap-1">
                <Info size={10} className="mt-0.5 shrink-0" />
                <span>Recommended. Requires <span className="text-sf-white">Client Credentials Flow</span> enabled in your External Client App + <span className="text-sf-white">Run As (Username)</span> set in Policies.</span>
              </p>
            )}
            {authMethod === 'password' && (
              <p className="text-[10px] text-sf-muted mt-1.5 flex items-start gap-1">
                <Info size={10} className="mt-0.5 shrink-0" />
                <span>Blocked if MFA is enforced on your org. Use Client Credentials instead.</span>
              </p>
            )}
          </div>

          {/* Org type */}
          <div>
            <label className="block text-[10px] font-medium text-sf-muted uppercase tracking-wider mb-1.5">Org Type</label>
            <div className="flex gap-1.5">
              {ORG_PRESETS.map(({ mode, label }) => (
                <button key={mode} onClick={() => setOrgMode(mode)}
                  className={clsx('no-drag flex-1 py-2 rounded-lg text-[11px] font-medium border transition-colors',
                    orgMode === mode ? 'bg-sf-blue/10 border-sf-blue/30 text-sf-blue' : 'bg-sf-bg border-sf-border text-sf-text hover:border-sf-blue/20')}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom domain input */}
          {orgMode === 'custom' && (
            <div>
              <label className="block text-[10px] font-medium text-sf-muted uppercase tracking-wider mb-1.5">My Domain / Org URL</label>
              <input autoFocus value={customUrl} onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://mycompany.my.salesforce.com"
                className={inputCls} />
              <p className="text-[10px] text-sf-muted mt-1 flex items-center gap-1">
                <Info size={10} /> Found in Setup → My Domain
              </p>
            </div>
          )}

          {/* OAuth endpoint hint for non-custom */}
          {orgMode !== 'custom' && (
            <p className="text-[10px] text-sf-muted -mt-1 flex items-center gap-1">
              <Info size={10} /> OAuth endpoint: <span className="font-mono">{resolvedOrgUrl()}</span>
              <span className="ml-1 text-sf-yellow">— if you use My Domain, switch to that option</span>
            </p>
          )}

          {/* Username-Password fields */}
          {authMethod === 'password' && (
            <>
              <div>
                <label className="block text-[10px] font-medium text-sf-muted uppercase tracking-wider mb-1.5">Username</label>
                <input value={form.username} onChange={(e) => set('username', e.target.value)}
                  placeholder="user@example.com" className={inputCls} />
              </div>
              {pwField('password',      'Password',       '••••••••',                     showPass, () => setShowPass((v) => !v))}
              {pwField('securityToken', 'Security Token', 'Leave blank if IP is trusted', showPass, () => setShowPass((v) => !v))}
            </>
          )}

          {/* Consumer Key / Secret */}
          <div className="border-t border-sf-border pt-4 space-y-3">
            <p className="text-[11px] text-sf-muted">External Client App credentials</p>
            <div>
              <label className="block text-[10px] font-medium text-sf-muted uppercase tracking-wider mb-1.5">Consumer Key</label>
              <input value={form.consumerKey} onChange={(e) => set('consumerKey', e.target.value)}
                placeholder="Consumer Key from External Client App" className={inputCls} />
            </div>
            {pwField('consumerSecret', 'Consumer Secret', 'Consumer Secret from External Client App', showSecret, () => setShowSecret((v) => !v))}
          </div>

          {error && (
            <div className="text-xs text-sf-red bg-sf-red/10 border border-sf-red/20 rounded-lg px-3 py-2 space-y-1">
              <p className="font-semibold">{error}</p>
              {error.includes('Run As') || authMethod === 'client_credentials' ? (
                <p className="text-[10px] text-sf-red/80">
                  Ensure in Salesforce: External Client App → Policies tab → "Run As (Username)" is set to a real org user and saved.
                </p>
              ) : null}
            </div>
          )}

          <button onClick={handleLogin} disabled={loading}
            className="no-drag w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-sf-blue text-white font-semibold text-sm hover:opacity-90 disabled:opacity-40 transition-opacity mt-2">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Cloud size={15} />}
            {loading ? 'Connecting…' : 'Connect to Salesforce'}
          </button>
        </div>
      </div>
    </div>
  )
}
