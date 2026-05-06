import type { IpcMain } from 'electron'
import axios from 'axios'
import { saveSession, clearSession, getSession } from '../api/salesforceClient'

function detectOrgType(instanceUrl: string, orgUrl: string): string {
  if (instanceUrl.includes('.sandbox.') || orgUrl.includes('test.salesforce.com')) return 'Sandbox'
  if (instanceUrl.includes('scratch')) return 'Scratch'
  return 'Production'
}

function handleSfError(e: unknown): { success: false; error: string } {
  const sfErr = e as { response?: { data?: { error?: string; error_description?: string } }; message?: string }
  const sfCode = sfErr.response?.data?.error ?? ''
  const sfDesc = sfErr.response?.data?.error_description ?? (e as Error).message ?? 'Login failed'
  if (sfCode === 'invalid_grant' || sfDesc.toLowerCase().includes('authentication failure')) {
    return { success: false, error: `authentication failure — verify your password + security token. If your org uses My Domain, select "My Domain / Custom" and enter that URL as the OAuth endpoint. Note: if MFA is enforced on your org the password grant is blocked — use "Client Credentials" auth method instead.` }
  }
  if (sfCode === 'invalid_client_id') return { success: false, error: `invalid_client_id — Consumer Key is wrong or the External Client App does not exist in this org.` }
  if (sfCode === 'invalid_client')    return { success: false, error: `invalid_client — Consumer Secret is incorrect.` }
  if (sfCode === 'unsupported_grant_type') return { success: false, error: `unsupported_grant_type — the org or Connected App does not have this OAuth flow enabled.` }
  return { success: false, error: sfDesc }
}

export function registerAuthHandlers(ipcMain: IpcMain): void {

  // ── Username-Password (password grant) ────────────────────────────────────
  ipcMain.handle('sf:login', async (_e, opts: {
    orgUrl:          string
    username:        string
    password:        string
    securityToken:   string
    consumerKey:     string
    consumerSecret:  string
  }) => {
    try {
      const base   = opts.orgUrl.replace(/\/$/, '')
      const params = new URLSearchParams({
        grant_type:    'password',
        client_id:     opts.consumerKey,
        client_secret: opts.consumerSecret,
        username:      opts.username,
        password:      opts.password + opts.securityToken
      })
      const res = await axios.post(`${base}/services/oauth2/token`, params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      })
      const { access_token, instance_url, id, token_type } = res.data
      const idRes = await axios.get(id, { headers: { Authorization: `${token_type} ${access_token}` } })
      const { username: sfUser, display_name, organization_id } = idRes.data
      const orgType = detectOrgType(instance_url, opts.orgUrl)
      saveSession({ accessToken: access_token, instanceUrl: instance_url, orgId: organization_id, username: sfUser, displayName: display_name, orgType })
      return { success: true, session: { instanceUrl: instance_url, orgId: organization_id, username: sfUser, displayName: display_name, orgType } }
    } catch (e) { return handleSfError(e) }
  })

  // ── Client Credentials Flow ───────────────────────────────────────────────
  // Uses grant_type=client_credentials — no username/password needed.
  // Requires "Enable Client Credentials Flow" checked in External Client App
  // AND "Run As (Username)" set to a real org user in the Policies section.
  ipcMain.handle('sf:loginClientCredentials', async (_e, opts: {
    orgUrl:         string
    consumerKey:    string
    consumerSecret: string
  }) => {
    try {
      const base   = opts.orgUrl.replace(/\/$/, '')
      const params = new URLSearchParams({
        grant_type:    'client_credentials',
        client_id:     opts.consumerKey,
        client_secret: opts.consumerSecret
      })
      const res = await axios.post(`${base}/services/oauth2/token`, params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      })
      const { access_token, instance_url } = res.data
      // Fetch user identity via userinfo endpoint
      const infoRes = await axios.get(`${instance_url}/services/oauth2/userinfo`, {
        headers: { Authorization: `Bearer ${access_token}` }
      })
      const { preferred_username, name, organization_id } = infoRes.data
      const sfUser     = preferred_username ?? 'unknown'
      const displayName = name ?? sfUser
      const orgType    = detectOrgType(instance_url, opts.orgUrl)
      saveSession({ accessToken: access_token, instanceUrl: instance_url, orgId: organization_id ?? '', username: sfUser, displayName, orgType })
      return { success: true, session: { instanceUrl: instance_url, orgId: organization_id ?? '', username: sfUser, displayName, orgType } }
    } catch (e) { return handleSfError(e) }
  })

  ipcMain.handle('sf:logout', () => {
    clearSession()
    return { success: true }
  })

  ipcMain.handle('sf:getSession', () => {
    const s = getSession()
    return s ? { hasSession: true, session: { instanceUrl: s.instanceUrl, orgId: s.orgId, username: s.username, displayName: s.displayName, orgType: s.orgType } }
             : { hasSession: false, session: null }
  })

  ipcMain.handle('sf:getUserInfo', async () => {
    try {
      const s = getSession()
      if (!s) return { success: false, error: 'Not logged in' }
      const res = await axios.get(`${s.instanceUrl}/services/oauth2/userinfo`, {
        headers: { Authorization: `Bearer ${s.accessToken}` }
      })
      return { success: true, ...res.data }
    } catch (e) { return { success: false, error: (e as Error).message } }
  })
}
