import type { IpcMain } from 'electron'
import { createSFClient } from '../api/salesforceClient'

function ok(data: unknown)  { return { success: true,  ...(typeof data === 'object' && data ? data : { data }) } }
function err(e: unknown)    { return { success: false, error: (e as Error).message } }

export function registerOrgHandlers(ipcMain: IpcMain): void {

  ipcMain.handle('sf:orgInfo', async () => {
    try {
      const res = await createSFClient().get('/')
      return ok(res.data)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:limits', async () => {
    try {
      const res = await createSFClient().get('/limits/')
      return ok({ limits: res.data })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:users', async () => {
    try {
      const res = await createSFClient().get('/query/', {
        params: { q: `SELECT Id, Name, Username, IsActive, LastLoginDate FROM User WHERE IsActive = true ORDER BY Name LIMIT 200` }
      })
      return ok({ users: res.data.records, totalSize: res.data.totalSize })
    } catch (e) { return err(e) }
  })
}
