import type { IpcMain } from 'electron'
import { createSFClient, createToolingClient } from '../api/salesforceClient'

function ok(data: unknown)  { return { success: true,  ...(typeof data === 'object' && data ? data : { data }) } }
function err(e: unknown)    { return { success: false, error: (e as Error).message } }

const tooling = () => createToolingClient()
const rest    = () => createSFClient()

export function registerMetadataHandlers(ipcMain: IpcMain): void {

  ipcMain.handle('sf:apexClasses', async () => {
    try {
      const res = await tooling().get('/query/', {
        params: { q: 'SELECT Id,Name,Status,LastModifiedDate,LastModifiedBy.Name FROM ApexClass ORDER BY Name LIMIT 500' }
      })
      return ok({ records: res.data.records, totalSize: res.data.totalSize })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:apexClassBody', async (_e, id: string) => {
    try {
      const res = await tooling().get(`/sobjects/ApexClass/${id}`, {
        params: { fields: 'Id,Name,Body,ApiVersion,Status' }
      })
      return ok(res.data)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:apexTriggers', async () => {
    try {
      const res = await tooling().get('/query/', {
        params: { q: 'SELECT Id,Name,TableEnumOrId,Status,LastModifiedDate,LastModifiedBy.Name FROM ApexTrigger ORDER BY Name LIMIT 500' }
      })
      return ok({ records: res.data.records, totalSize: res.data.totalSize })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:apexTriggerBody', async (_e, id: string) => {
    try {
      const res = await tooling().get(`/sobjects/ApexTrigger/${id}`, {
        params: { fields: 'Id,Name,Body,TableEnumOrId,Status' }
      })
      return ok(res.data)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:flows', async () => {
    try {
      const res = await tooling().get('/query/', {
        params: { q: "SELECT Id,DeveloperName,Status,ProcessType,LastModifiedDate FROM FlowDefinition ORDER BY DeveloperName LIMIT 500" }
      })
      return ok({ records: res.data.records, totalSize: res.data.totalSize })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:validationRules', async () => {
    try {
      const res = await tooling().get('/query/', {
        params: { q: "SELECT Id,ValidationName,Active,Description,EntityDefinition.QualifiedApiName FROM ValidationRule ORDER BY ValidationName LIMIT 500" }
      })
      return ok({ records: res.data.records, totalSize: res.data.totalSize })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:permissionSets', async () => {
    try {
      const res = await rest().get('/query/', {
        params: { q: "SELECT Id,Name,Label,IsCustom,Description FROM PermissionSet WHERE IsOwnedByProfile=false ORDER BY Label LIMIT 500" }
      })
      return ok({ records: res.data.records, totalSize: res.data.totalSize })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('sf:customObjects', async () => {
    try {
      const res = await tooling().get('/query/', {
        params: { q: "SELECT Id,DeveloperName,Label,DeploymentStatus,Description FROM CustomObject ORDER BY DeveloperName LIMIT 500" }
      })
      return ok({ records: res.data.records, totalSize: res.data.totalSize })
    } catch (e) { return err(e) }
  })
}
