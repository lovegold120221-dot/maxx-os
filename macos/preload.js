const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('maxDesktop', {
  getPermissions: () => ipcRenderer.invoke('max:get-permissions'),
  requestPermission: (kind) => ipcRenderer.invoke('max:request-permission', kind),
  setCaptions: (enabled) => ipcRenderer.invoke('max:set-captions', enabled),
  startOrb: (opts) => ipcRenderer.invoke('max:start-orb', opts),
  openSetup: () => ipcRenderer.invoke('max:open-setup'),
  openDocuments: () => ipcRenderer.invoke('max:open-documents'),
  quit: () => ipcRenderer.invoke('max:quit'),
  onCaptionsState: (cb) => {
    const handler = (_event, state) => cb(Boolean(state));
    ipcRenderer.on('max:captions-state', handler);
    return () => ipcRenderer.removeListener('max:captions-state', handler);
  },
});
