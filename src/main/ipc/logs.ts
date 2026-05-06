import type { IpcMain } from 'electron'
import { createSFClient, createToolingClient } from '../api/salesforceClient'

function ok(data: unknown)  { return { success: true,  ...(typeof data === 'object' && data ? data : { data }) } }
function err(e: unknown)    { return { success: false, error: (e as Error).message } }

export function registerLogsHandlers(ipcMain: IpcMain): void {

  ipcMain.handle('sf:getLogs', async () => {
    try {
      const res = await createToolingClient().get('/query/', {
        params: { q: "SELECT Id,LogUser.Name,Operation,Application,Status,LogLength,LastModifiedDate FROM ApexLog ORDER BY LastModifiedDate DESC LIMIT 50" }
      })
      return ok({ records: res.data.records, totalSize: res.data.totalSize })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:getLogBody', async (_e, id: string) => {
    try {
      const res = await createSFClient().get(`/sobjects/ApexLog/${id}/Body/`, { responseType: 'text' })
      return { success: true, body: res.data as string }
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:deleteLogs', async (_e, ids: string[]) => {
    try {
      const client = createSFClient()
      const results = await Promise.allSettled(ids.map((id) => client.delete(`/sobjects/ApexLog/${id}`)))
      const failed  = results.filter((r) => r.status === 'rejected').length
      return { success: true, deleted: ids.length - failed, failed }
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:deleteAllLogs', async () => {
    try {
      const listRes = await createToolingClient().get('/query/', {
        params: { q: "SELECT Id FROM ApexLog LIMIT 200" }
      })
      const ids: string[] = listRes.data.records.map((r: { Id: string }) => r.Id)
      if (ids.length === 0) return { success: true, deleted: 0, failed: 0 }
      const client  = createSFClient()
      const results = await Promise.allSettled(ids.map((id) => client.delete(`/sobjects/ApexLog/${id}`)))
      const failed  = results.filter((r) => r.status === 'rejected').length
      return { success: true, deleted: ids.length - failed, failed }
    } catch (e) { return err(e) }
  })
}
