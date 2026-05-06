import { app, BrowserWindow, shell, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { registerAuthHandlers }    from './ipc/auth'
import { registerOrgHandlers }     from './ipc/org'
import { registerSObjectHandlers } from './ipc/sobjects'
import { registerMetadataHandlers }from './ipc/metadata'
import { registerSoqlHandlers }    from './ipc/soql'
import { registerLogsHandlers }    from './ipc/logs'

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 1060, minHeight: 660,
    show: false, frame: false, titleBarStyle: 'hidden',
    backgroundColor: '#0A0C10',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false, contextIsolation: true
    }
  })

  win.on('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' } })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  ipcMain.on('window:minimize', () => win.minimize())
  ipcMain.on('window:maximize', () => win.isMaximized() ? win.unmaximize() : win.maximize())
  ipcMain.on('window:close',    () => win.close())
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.dhurandhar.salesforceviewer')
  app.on('browser-window-created', (_, w) => optimizer.watchWindowShortcuts(w))

  registerAuthHandlers(ipcMain)
  registerOrgHandlers(ipcMain)
  registerSObjectHandlers(ipcMain)
  registerMetadataHandlers(ipcMain)
  registerSoqlHandlers(ipcMain)
  registerLogsHandlers(ipcMain)

  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
