'use strict'

const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('tripscapeChrome', {
  back: () => ipcRenderer.send('nav:back'),
  forward: () => ipcRenderer.send('nav:forward'),
  reload: () => ipcRenderer.send('nav:reload'),
  home: () => ipcRenderer.send('nav:home'),
  openExternal: () => ipcRenderer.send('nav:open-external'),
  retry: () => ipcRenderer.send('nav:retry'),
  onState: (listener) => {
    const handler = (_event, state) => listener(state)
    ipcRenderer.on('nav:state', handler)
    return () => ipcRenderer.removeListener('nav:state', handler)
  },
})
