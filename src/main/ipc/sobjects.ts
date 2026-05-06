import type { IpcMain } from 'electron'
import { createSFClient } from '../api/salesforceClient'

function ok(data: unknown)  { return { success: true,  ...(typeof data === 'object' && data ? data : { data }) } }
function err(e: unknown)    { return { success: false, error: (e as Error).message } }

export function registerSObjectHandlers(ipcMain: IpcMain): void {

  ipcMain.handle('sf:sobjects', async () => {
    try {
      const res = await createSFClient().get('/sobjects/')
      return ok({ sobjects: res.data.sobjects })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:describeSobject', async (_e, type: string) => {
    try {
      const res = await createSFClient().get(`/sobjects/${type}/describe/`)
      return ok(res.data)
    } catch (e) { return err(e) }
  })
}
