import type { IpcMain } from 'electron'
import { createSFClient, getSession } from '../api/salesforceClient'

function ok(data: unknown)  { return { success: true,  ...(typeof data === 'object' && data ? data : { data }) } }
function err(e: unknown)    { return { success: false, error: (e as Error).message } }

export function registerSoqlHandlers(ipcMain: IpcMain): void {

  ipcMain.handle('sf:query', async (_e, soql: string) => {
    try {
      const res = await createSFClient().get('/query/', { params: { q: soql } })
      return ok({ records: res.data.records, totalSize: res.data.totalSize, done: res.data.done, nextRecordsUrl: res.data.nextRecordsUrl ?? null })
    } catch (e: unknown) {
      const sfErr = e as { response?: { data?: Array<{ message?: string; errorCode?: string }> }; message?: string }
      const detail = sfErr.response?.data?.[0]?.message ?? sfErr.message ?? 'Query failed'
      return { success: false, error: detail }
    }
  })

  ipcMain.handle('sf:queryMore', async (_e, nextRecordsUrl: string) => {
    try {
      const s = getSession()
      if (!s) return { success: false, error: 'Not logged in' }
      const res = await createSFClient().get(nextRecordsUrl.replace(/\/services\/data\/v\d+\.\d+/, ''))
      return ok({ records: res.data.records, totalSize: res.data.totalSize, done: res.data.done, nextRecordsUrl: res.data.nextRecordsUrl ?? null })
    } catch (e) { return err(e) }
  })
}
