import { contextBridge, ipcRenderer } from 'electron'

const api = {
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close:    () => ipcRenderer.send('window:close'),

  auth: {
    login:                  (opts: { orgUrl: string; username: string; password: string; securityToken: string; consumerKey: string; consumerSecret: string }) => ipcRenderer.invoke('sf:login', opts),
    loginClientCredentials: (opts: { orgUrl: string; consumerKey: string; consumerSecret: string }) => ipcRenderer.invoke('sf:loginClientCredentials', opts),
    logout:     ()  => ipcRenderer.invoke('sf:logout'),
    getSession: ()  => ipcRenderer.invoke('sf:getSession'),
    getUserInfo:()  => ipcRenderer.invoke('sf:getUserInfo')
  },

  org: {
    orgInfo: ()                 => ipcRenderer.invoke('sf:orgInfo'),
    limits:  ()                 => ipcRenderer.invoke('sf:limits'),
    users:   ()                 => ipcRenderer.invoke('sf:users')
  },

  sobjects: {
    list:     ()                => ipcRenderer.invoke('sf:sobjects'),
    describe: (type: string)    => ipcRenderer.invoke('sf:describeSobject', type)
  },

  metadata: {
    apexClasses:      ()            => ipcRenderer.invoke('sf:apexClasses'),
    apexClassBody:    (id: string)  => ipcRenderer.invoke('sf:apexClassBody', id),
    apexTriggers:     ()            => ipcRenderer.invoke('sf:apexTriggers'),
    apexTriggerBody:  (id: string)  => ipcRenderer.invoke('sf:apexTriggerBody', id),
    flows:            ()            => ipcRenderer.invoke('sf:flows'),
    validationRules:  ()            => ipcRenderer.invoke('sf:validationRules'),
    permissionSets:   ()            => ipcRenderer.invoke('sf:permissionSets'),
    customObjects:    ()            => ipcRenderer.invoke('sf:customObjects')
  },

  soql: {
    query:     (soql: string)              => ipcRenderer.invoke('sf:query', soql),
    queryMore: (nextRecordsUrl: string)    => ipcRenderer.invoke('sf:queryMore', nextRecordsUrl)
  },

  logs: {
    getLogs:      ()                  => ipcRenderer.invoke('sf:getLogs'),
    getLogBody:   (id: string)        => ipcRenderer.invoke('sf:getLogBody', id),
    deleteLogs:   (ids: string[])     => ipcRenderer.invoke('sf:deleteLogs', ids),
    deleteAllLogs:()                  => ipcRenderer.invoke('sf:deleteAllLogs')
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('api', api)
} else {
  // @ts-ignore
  window.api = api
}
