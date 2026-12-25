// Tiny, safe bridge: taskbar flash, OS deep links, update events and user plugins
const { contextBridge, ipcRenderer } = require('electron');

const bufferedLinks = [];
const linkListeners = new Set();

ipcRenderer.on('meow:deep-link', (_e, url) => {
  if (!url) return;
  if (linkListeners.size) linkListeners.forEach((cb) => { try { cb(String(url)); } catch { /* ignore */ } });
  else bufferedLinks.push(String(url));
});

contextBridge.exposeInMainWorld('meow', {
  flash: () => ipcRenderer.send('meow:flash'),
  onDeepLink: (cb) => { if (typeof cb === 'function') linkListeners.add(cb); },
  getDeepLink: async () => {
    const out = bufferedLinks.splice(0);
    try {
      const fromMain = await ipcRenderer.invoke('meow:deep-link:get');
      for (const u of (Array.isArray(fromMain) ? fromMain : fromMain ? [fromMain] : [])) out.push(String(u));
    } catch { /* ignore */ }
    return out;
  },
  onUpdateStatus: (cb) => { if (typeof cb === 'function') ipcRenderer.on('meow:update-status', (_e, info) => cb(info)); },
  checkForUpdates: () => ipcRenderer.invoke('meow:update:check'),
  // screen share picker (screens + windows with thumbnails)
  screens: {
    list: () => ipcRenderer.invoke('meow:screens:list'),
    select: (id) => ipcRenderer.invoke('meow:screens:select', id)
  },
  // user plugins: plain .js files in the plugins folder, evaluated by the renderer
  plugins: {
    list: () => ipcRenderer.invoke('meow:plugins:list'),
    dir: () => ipcRenderer.invoke('meow:plugins:dir'),
    openFolder: () => ipcRenderer.invoke('meow:plugins:open'),
    createExample: () => ipcRenderer.invoke('meow:plugins:create-example'),
    install: () => ipcRenderer.invoke('meow:plugins:install'),
    remove: (file) => ipcRenderer.invoke('meow:plugins:remove', file),
    write: (file, source) => ipcRenderer.invoke('meow:plugins:write', { file, source })
  },
  // first-run mode picker (server / client / both)
  mode: {
    info: () => ipcRenderer.invoke('meow:mode:info'),
    choose: (mode) => ipcRenderer.invoke('meow:mode:choose', mode),
    cancel: () => ipcRenderer.invoke('meow:mode:cancel')
  },
  // embedded server host controls
  server: {
    status: () => ipcRenderer.invoke('meow:server:status'),
    setup: (inviteCode, port) => ipcRenderer.invoke('meow:server:setup', { inviteCode, port }),
    start: () => ipcRenderer.invoke('meow:server:start'),
    stop: () => ipcRenderer.invoke('meow:server:stop'),
    changePassword: (inviteCode) => ipcRenderer.invoke('meow:server:change-password', { inviteCode }),
    changePort: (port) => ipcRenderer.invoke('meow:server:change-port', { port }),
    openUrl: (url) => ipcRenderer.invoke('meow:server:open-url', url),
    onStatus: (cb) => { if (typeof cb === 'function') ipcRenderer.on('meow:server:status', (_e, info) => cb(info)); }
  }
});
