import axios, { AxiosInstance } from 'axios'
import Store from 'electron-store'

export interface SFSession {
  accessToken:  string
  instanceUrl:  string
  orgId:        string
  username:     string
  displayName:  string
  orgType:      string
}

const store = new Store<{ sfSession: SFSession }>()

export const SF_API_VERSION = 'v62.0'

export function createSFClient(): AxiosInstance {
  const session = store.get('sfSession') as SFSession | undefined
  if (!session) throw new Error('No active Salesforce session')
  return axios.create({
    baseURL: `${session.instanceUrl}/services/data/${SF_API_VERSION}`,
    timeout: 30_000,
    headers: {
      Authorization:  `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json'
    }
  })
}

export function createToolingClient(): AxiosInstance {
  const session = store.get('sfSession') as SFSession | undefined
  if (!session) throw new Error('No active Salesforce session')
  return axios.create({
    baseURL: `${session.instanceUrl}/services/data/${SF_API_VERSION}/tooling`,
    timeout: 30_000,
    headers: {
      Authorization:  `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json'
    }
  })
}

export function getSession(): SFSession | undefined {
  return store.get('sfSession') as SFSession | undefined
}

export function saveSession(session: SFSession): void {
  store.set('sfSession', session)
}

export function clearSession(): void {
  store.delete('sfSession')
}
