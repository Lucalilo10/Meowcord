const { app, BrowserWindow, shell, session, ipcMain, desktopCapturer, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn, spawnSync } = require('child_process');

const SMOKE = process.env.MEOWCORD_SMOKE === '1';
if (SMOKE) {
  // self-test mode: keep everything (userData, plugins) inside a temp sandbox
  app.setPath('userData', path.join(require('os').tmpdir(), 'meowcord-smoke'));
}
if (process.env.MEOWCORD_USERDATA) app.setPath('userData', process.env.MEOWCORD_USERDATA);

// One window only: opening the app twice just focuses the first one
const gotSingleInstance = app.requestSingleInstanceLock();
if (!gotSingleInstance) app.quit();
if (process.platform === 'win32') app.setAppUserModelId('com.meowcord.app');

let win = null;
let pendingLinks = [];
let autoUpdater = null;
let pickedDisplaySource = null;
let screenCache = { at: 0, list: [] };

async function listScreenSources() {
  const now = Date.now();
  if (now - screenCache.at < 1500 && screenCache.list.length) return screenCache.list;
  const sources = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 320, height: 180 }, fetchWindowIcons: true });
  const list = sources.map((s) => ({
    id: s.id, name: s.name, type: s.id.startsWith('screen:') ? 'screen' : 'window',
    thumbnail: s.thumbnail && !s.thumbnail.isEmpty() ? s.thumbnail.toDataURL() : '',
    appIcon: s.appIcon && !s.appIcon.isEmpty() ? s.appIcon.toDataURL() : ''
  }));
  screenCache = { at: now, list };
  return list;
}

const PROTOCOL = 'meowcord';
const deepLinkFrom = (argv) => (argv || []).find((a) => typeof a === 'string' && /^meowcord:\/\//i.test(a)) || null;

// Register the meowcord:// protocol (invite links open the desktop app)
function registerProtocol() {
  try {
    if (process.defaultApp && process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [path.resolve(process.argv[1])]);
    } else {
      app.setAsDefaultProtocolClient(PROTOCOL);
    }
  } catch { /* not fatal on unsupported platforms */ }
}

function deliverLink(url) {
  if (!url) return;
  if (win && !win.webContents.isLoading()) {
    win.webContents.send('meow:deep-link', url);
    if (win.isMinimized()) win.restore();
    win.focus();
  } else {
    pendingLinks.push(url);
  }
}

const initialLink = deepLinkFrom(process.argv);
if (initialLink) pendingLinks.push(initialLink);
registerProtocol();

// macOS delivers protocol links through open-url
app.on('open-url', (e, url) => { e.preventDefault(); deliverLink(url); });

// ---------- user plugins (Vencord-style: plain .js files in a folder) ----------
const bundledPluginsDir = path.join(__dirname, 'plugins');
const pluginsDir = path.join(app.getPath('userData'), 'plugins');
const MAX_PLUGIN_BYTES = 512 * 1024;

function ensurePluginsDir() {
  try { fs.mkdirSync(pluginsDir, { recursive: true }); } catch { /* ignore */ }
}
function listPlugins() {
  ensurePluginsDir();
  const out = [];
  for (const [dir, builtin] of [[bundledPluginsDir, true], [pluginsDir, false]]) {
    let names = [];
    try { names = fs.readdirSync(dir); } catch { continue; }
    for (const file of names.sort()) {
      if (!/\.js$/i.test(file)) continue;
      const full = path.join(dir, file);
      try {
        const stat = fs.statSync(full);
        if (!stat.isFile() || stat.size > MAX_PLUGIN_BYTES) continue;
        out.push({ id: (builtin ? 'builtin/' : 'user/') + file, file, builtin, source: fs.readFileSync(full, 'utf8'), mtime: stat.mtimeMs });
      } catch { /* skip unreadable plugin */ }
    }
  }
  return out;
}

const EXAMPLE_PLUGIN = `// Meowcord user plugin — saved in your plugins folder.
// Toggle it off/on in Settings → Plugins. Reload plugins after editing the file.
//
// API quick reference:
//   api.commands.register(name, { description, run(rest) })   add a /slash command (return text to send, or 'handled')
//   api.themes.register({ id, name, color, css })             add a theme to Settings → Appearance
//   api.css(css)                                              inject custom CSS; returns an element you can remove()
//   api.on('message:render', (message, row) => {})            tweak each rendered message row
//   api.on('view:open', (view) => {})                         runs when a channel/DM is opened
//   api.storage.get(key, fallback) / api.storage.set(key, value)
//   api.toast(text)  api.ui.openSettings(tab)  api.ui.openView(view)

module.exports = {
  name: 'Sparkle Messages',
  description: 'Adds a /sparkle command and a small glow to your own messages.',
  author: 'you',
  version: '1.0.0',
  start(api) {
    api.commands.register('sparkle', {
      description: 'sparkle a message: /sparkle hello!',
      run(rest) {
        const text = (rest || 'sparkle sparkle').trim();
        return '✨ ' + text + ' ✨';
      }
    });
    const style = api.css('.msg.mine .content { text-shadow: 0 0 10px color-mix(in srgb, var(--accent) 55%, transparent); }');
    return () => { style.remove(); };
  }
};
`;

function installPluginFiles(files) {
  ensurePluginsDir();
  const copied = [];
  for (const f of files) {
    try {
      const stat = fs.statSync(f);
      if (!stat.isFile() || stat.size > MAX_PLUGIN_BYTES) continue;
      const base = path.basename(f).replace(/[^\w.-]/g, '_');
      if (!/\.js$/i.test(base)) continue;
      fs.copyFileSync(f, path.join(pluginsDir, base));
      copied.push(base);
    } catch { /* skip bad file */ }
  }
  return copied;
}

// ---------- auto-update (packaged builds only; silent when there is no feed) ----------
function setupAutoUpdater() {
  if (!app.isPackaged) return;
  try { autoUpdater = require('electron-updater').autoUpdater; } catch { return; }
  if (!autoUpdater) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  const send = (info) => { try { win?.webContents.send('meow:update-status', info); } catch { /* ignore */ } };
  autoUpdater.on('checking-for-update', () => send({ state: 'checking' }));
  autoUpdater.on('update-available', (i) => send({ state: 'available', version: i?.version }));
  autoUpdater.on('update-not-available', () => send({ state: 'none' }));
  autoUpdater.on('download-progress', (p) => send({ state: 'downloading', percent: Math.round(p?.percent || 0) }));
  autoUpdater.on('update-downloaded', (i) => {
    send({ state: 'ready', version: i?.version });
    if (win) win.flashFrame(true);
  });
  autoUpdater.on('error', () => send({ state: 'error' }));
  autoUpdater.checkForUpdatesAndNotify().catch(() => send({ state: 'error' }));
}

// ---------- mode (server / client / both) ----------
const MODES = ['server', 'client', 'both'];
const MODE_FILE = () => path.join(app.getPath('userData'), 'meowcord.mode.json');
function getMode() {
  try { return JSON.parse(fs.readFileSync(MODE_FILE(), 'utf8')).mode; } catch { return null; }
}
function setMode(mode) {
  try { fs.writeFileSync(MODE_FILE(), JSON.stringify({ mode }), 'utf8'); } catch { /* ignore */ }
}

let modePickerWin = null;
let pickedMode = null; // mode chosen in the picker, read when its window closes
let launchInProgress = false;

function modeInfo() {
  const cfg = readServerConfig();
  const port = cfg && validPort(cfg.port) ? validPort(cfg.port) : 3000;
  const last = getMode();
  return {
    last: MODES.includes(last) ? last : null,
    server: { configured: !!(cfg && cfg.inviteCode), port }
  };
}

// Themed mode picker: a small frameless window styled like the rest of Meowcord.
// Resolves with 'server' | 'client' | 'both', or null when closed without a choice.
function pickMode() {
  return new Promise((resolve) => {
    pickedMode = null;
    modePickerWin = new BrowserWindow({
      width: 600,
      height: 360,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      frame: false,
      show: false,
      backgroundColor: '#11111b',
      title: 'Meowcord',
      icon: path.join(__dirname, 'assets', 'Meowcord.ico'),
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        preload: path.join(__dirname, 'preload.js')
      }
    });
    modePickerWin.once('ready-to-show', () => {
      try { modePickerWin.show(); modePickerWin.focus(); } catch { /* ignore */ }
    });
    modePickerWin.on('closed', () => {
      const chosen = pickedMode;
      pickedMode = null;
      modePickerWin = null;
      resolve(chosen);
    });
    modePickerWin.loadFile(path.join(__dirname, 'renderer', 'mode-picker.html'));
  });
}

// Opens the windows for the chosen mode. 'both' = server host (with the server auto-started when
// configured) next to the chat client window.
function openMode(mode) {
  if (mode === 'server' || mode === 'both') {
    try { createServerHostWindow(); } catch { /* ignore */ }
    const cfg = readServerConfig();
    if (cfg) startServerProcess(cfg);
  }
  if (mode === 'client' || mode === 'both') createWindow();
  if (!SMOKE && (mode === 'client' || mode === 'both')) setupAutoUpdater();
}

// ---------- embedded server host ----------
const SERVER_SOURCE_DIR = () => app.isPackaged ? path.join(process.resourcesPath, 'server') : path.join(__dirname, '..', 'server');
// Node runtime bundled with the app (the server needs Node 22.13+ for node:sqlite)
const SERVER_NODE_BIN = () => {
  const exe = process.platform === 'win32' ? 'node.exe' : 'node';
  const bundled = app.isPackaged
    ? path.join(process.resourcesPath, 'runtime', exe)
    : path.join(__dirname, 'runtime', exe);
  return fs.existsSync(bundled) ? bundled : (process.platform === 'win32' ? 'node.exe' : 'node');
};
const SERVER_HOME_DIR = () => path.join(app.getPath('userData'), 'server');
const SERVER_CONFIG_FILE = () => path.join(app.getPath('userData'), 'server-config.json');
const SERVER_DATA_DIR = () => path.join(app.getPath('userData'), 'server-data');

function readServerConfig() {
  // strip a UTF-8 BOM: Notepad and PowerShell often add one when the file is edited by hand
  try { return JSON.parse(fs.readFileSync(SERVER_CONFIG_FILE(), 'utf8').replace(/^\uFEFF/, '')); } catch { return null; }
}
function writeServerConfig(cfg) {
  try { fs.writeFileSync(SERVER_CONFIG_FILE(), JSON.stringify(cfg, null, 2), 'utf8'); } catch { /* ignore */ }
}
function validPort(p) {
  const n = Number(p);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? n : null;
}

// Copy a folder from the app bundle (may live inside app.asar) to a real folder on disk.
function copyTree(src, dst) {
  let st;
  try { st = fs.statSync(src); } catch { return; }
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const name of fs.readdirSync(src)) copyTree(path.join(src, name), path.join(dst, name));
  } else if (st.isFile()) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, fs.readFileSync(src));
  }
}

function ensureServerHome() {
  const home = SERVER_HOME_DIR();
  const src = SERVER_SOURCE_DIR();
  if (!fs.existsSync(path.join(home, 'index.js'))) {
    fs.mkdirSync(path.dirname(home), { recursive: true });
    try {
      fs.cpSync(src, home, {
        recursive: true,
        filter: (p) => {
          const rel = path.relative(src, p);
          return rel !== 'data' && !rel.startsWith('data' + path.sep);
        }
      });
    } catch { /* ignore */ }
  } else {
    // an older copy of the server may already sit in the app data folder: refresh its code
    // (index.js, package.json, assets) from the bundle so the host never runs a stale server
    for (const name of ['index.js', 'package.json']) {
      try {
        const a = fs.readFileSync(path.join(src, name));
        const to = path.join(home, name);
        const b = fs.existsSync(to) ? fs.readFileSync(to) : null;
        if (!b || !a.equals(b)) fs.writeFileSync(to, a);
      } catch { /* ignore */ }
    }
    try { copyTree(path.join(src, 'assets'), path.join(home, 'assets')); } catch { /* ignore */ }
  }
  // make sure assets exist
  try { fs.mkdirSync(path.join(home, 'assets', 'gifs'), { recursive: true }); } catch { /* ignore */ }
  // copy the browser client + bundled plugins next to the server home:
  // the server serves /client from ../client, so people can still open it in a browser / on a phone
  const clientDst = path.join(path.dirname(home), 'client');
  try { copyTree(path.join(__dirname, 'renderer'), path.join(clientDst, 'renderer')); } catch { /* ignore */ }
  try { copyTree(path.join(__dirname, 'assets'), path.join(clientDst, 'assets')); } catch { /* ignore */ }
  try {
    const clientPluginsSrc = path.join(__dirname, 'plugins');
    const clientPluginsDst = path.join(clientDst, 'plugins');
    for (const f of fs.readdirSync(clientPluginsSrc)) {
      if (!/\.js$/i.test(f)) continue;
      try { copyTree(path.join(clientPluginsSrc, f), path.join(clientPluginsDst, f)); } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
  // the browser page loads socket.io from ../node_modules (works in dev; packaged builds need a copy)
  try {
    const sockSrc = path.join(__dirname, 'node_modules', 'socket.io-client', 'dist', 'socket.io.min.js');
    const sockDst = path.join(clientDst, 'node_modules', 'socket.io-client', 'dist', 'socket.io.min.js');
    if (!fs.existsSync(sockDst)) copyTree(sockSrc, sockDst);
  } catch { /* ignore */ }
  return home;
}

// ---------- one-time import of data from the old batch-file server (server/data) ----------
const LEGACY_IMPORT_MARKER = () => path.join(SERVER_DATA_DIR(), '.legacy-imported');
function legacyServerDataDirs() {
  const dirs = [];
  if (process.env.MEOWCORD_IMPORT_DATA) dirs.push(process.env.MEOWCORD_IMPORT_DATA);
  // older builds kept a copy of the old server/data folder next to the app's data folder
  dirs.push(path.join(path.dirname(SERVER_HOME_DIR()), 'server', 'data'));
  if (!app.isPackaged) dirs.push(path.join(__dirname, '..', 'server', 'data'));
  return dirs;
}
// Count accounts in a Meowcord database using the bundled Node (node:sqlite); 0 when unreadable.
function countUsersInDb(dbFile) {
  try {
    if (!fs.existsSync(dbFile)) return 0;
    const code = "const{DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(process.argv[1],{readOnly:true});let c=0;try{c=db.prepare('SELECT COUNT(*) c FROM users').get().c}catch(e){}db.close();console.log(c)";
    const r = spawnSync(SERVER_NODE_BIN(), ['--no-warnings', '-e', code, dbFile], { encoding: 'utf8', windowsHide: true, timeout: 20000 });
    const n = parseInt(String(r.stdout || '').trim(), 10);
    return Number.isFinite(n) ? n : 0;
  } catch { return 0; }
}
// When the host has no accounts yet, copy the old server's database, login secret and uploads
// into the host data folder. The old folder is only read, never changed.
function importLegacyServerData() {
  try {
    const dataDir = SERVER_DATA_DIR();
    if (fs.existsSync(LEGACY_IMPORT_MARKER())) return false;
    if (countUsersInDb(path.join(dataDir, 'meowcord.db')) > 0) {
      try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(LEGACY_IMPORT_MARKER(), 'existing data\n', 'utf8'); } catch { /* ignore */ }
      return false;
    }
    for (const src of legacyServerDataDirs()) {
      if (!src || path.resolve(src) === path.resolve(dataDir)) continue;
      if (countUsersInDb(path.join(src, 'meowcord.db')) <= 0) continue;
      // keep the unused/empty data folder aside, then copy the old database over
      if (fs.existsSync(dataDir)) {
        try { fs.renameSync(dataDir, `${dataDir}.before-import-${Date.now()}`); }
        catch {
          for (const f of ['meowcord.db', 'meowcord.db-wal', 'meowcord.db-shm']) {
            try { fs.rmSync(path.join(dataDir, f), { force: true }); } catch { /* ignore */ }
          }
        }
      }
      fs.mkdirSync(dataDir, { recursive: true });
      for (const name of fs.readdirSync(src)) {
        const from = path.join(src, name);
        try { if (fs.statSync(from).isFile()) fs.copyFileSync(from, path.join(dataDir, name)); } catch { /* skip */ }
      }
      try { copyTree(path.join(src, 'uploads'), path.join(dataDir, 'uploads')); } catch { /* ignore */ }
      fs.writeFileSync(LEGACY_IMPORT_MARKER(), `imported from ${src}\n`, 'utf8');
      return true;
    }
  } catch { /* never block the server from starting */ }
  return false;
}

let serverProc = null;
const serverLogs = [];
function broadcastServerStatus() {
  try { if (serverHostWin && !serverHostWin.isDestroyed()) serverHostWin.webContents.send('meow:server:status', getServerStatus()); } catch { /* ignore */ }
}
function getServerStatus() {
  const cfg = readServerConfig();
  return {
    running: !!serverProc,
    pid: serverProc ? serverProc.pid : null,
    port: cfg ? (cfg.port || 3000) : 3000,
    inviteCode: cfg ? (cfg.inviteCode || '') : '',
    url: cfg ? `http://localhost:${cfg.port || 3000}` : 'http://localhost:3000',
    logs: serverLogs.slice(-200).join('')
  };
}
function startServerProcess(cfg) {
  if (serverProc) return { ok: true, already: true };
  const home = ensureServerHome();
  if (importLegacyServerData()) serverLogs.push('[imported the database from the old server/data folder]\n');
  const nm = path.join(home, 'node_modules', 'express', 'package.json');
  if (!fs.existsSync(nm)) {
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const r = spawnSync(npmCmd, ['install'], { cwd: home, stdio: 'inherit', shell: process.platform === 'win32', windowsHide: true });
    if (r.status !== 0) return { ok: false, error: 'server dependencies are missing (npm install failed)' };
  }
  const dataDir = SERVER_DATA_DIR();
  fs.mkdirSync(dataDir, { recursive: true });
  const env = Object.assign({}, process.env, {
    PORT: String(cfg.port || 3000),
    INVITE_CODE: String(cfg.inviteCode || 'letmein'),
    DATA_DIR: dataDir,
    MEOWCORD_CLIENT_PLUGINS: path.join(path.dirname(SERVER_HOME_DIR()), 'client', 'plugins')
  });
  const nodeBin = SERVER_NODE_BIN();
  serverProc = spawn(nodeBin, ['index.js'], { cwd: home, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  serverProc.on('error', (err) => {
    serverLogs.push(`\n[failed to start server: ${err && err.message}]\n`);
    serverProc = null;
    broadcastServerStatus();
  });
  serverProc.stdout.on('data', (d) => { serverLogs.push(String(d)); if (serverLogs.length > 500) serverLogs.splice(0, serverLogs.length - 500); broadcastServerStatus(); });
  serverProc.stderr.on('data', (d) => { serverLogs.push(String(d)); if (serverLogs.length > 500) serverLogs.splice(0, serverLogs.length - 500); broadcastServerStatus(); });
  serverProc.on('exit', (code) => {
    serverLogs.push(`\n[server exited with code ${code}]\n`);
    if (serverLogs.length > 500) serverLogs.splice(0, serverLogs.length - 500);
    serverProc = null;
    broadcastServerStatus();
  });
  return { ok: true };
}
function stopServerProcess() {
  const proc = serverProc;
  if (!proc) { broadcastServerStatus(); return Promise.resolve({ ok: true }); }
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (serverProc === proc) serverProc = null;
      broadcastServerStatus();
      resolve({ ok: true });
    };
    proc.once('exit', finish);
    try { proc.kill(); } catch { finish(); }
    // never leave a zombie server holding the port during a password/port change
    setTimeout(() => {
      if (done) return;
      try { proc.kill('SIGKILL'); } catch { /* ignore */ }
      finish();
    }, 2500);
  });
}

let serverHostWin = null;
function createServerHostWindow() {
  if (serverHostWin && !serverHostWin.isDestroyed()) { serverHostWin.focus(); return serverHostWin; }
  serverHostWin = new BrowserWindow({
    width: 760,
    height: 640,
    minWidth: 600,
    minHeight: 500,
    backgroundColor: '#1e1e2e',
    title: 'Meowcord Server Host',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'assets', 'Meowcord.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  serverHostWin.loadFile(path.join(__dirname, 'renderer', 'server-host.html'));
  serverHostWin.on('closed', () => { serverHostWin = null; });
  return serverHostWin;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 560,
    backgroundColor: '#1e1e2e',
    title: 'Meowcord',
    icon: path.join(__dirname, 'assets', 'Meowcord.ico'),
    show: !SMOKE,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Links and downloads open in the system browser, never inside the app window
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  win.on('focus', () => win.flashFrame(false));
  win.on('closed', () => { win = null; });

  if (SMOKE) {
    const timer = setTimeout(() => { console.log('SMOKE_FAIL timeout'); app.exit(1); }, 20000);
    const logs = [];
    win.webContents.on('console-message', (_e, _level, message) => { logs.push(String(message)); });
    win.webContents.on('did-finish-load', async () => {
      try {
        const result = await win.webContents.executeJavaScript(`(async () => ({
          title: document.title,
          bridge: typeof window.meow === 'object',
          plugins: typeof window.meow?.plugins?.list === 'function' ? (await window.meow.plugins.list()).map(p => p.id) : null,
          dir: typeof window.meow?.plugins?.dir === 'function' ? await window.meow.plugins.dir() : null,
          login: !!document.querySelector('#loginForm'),
          settings: !!document.querySelector('#settings')
        }))()`);
        await new Promise((r) => setTimeout(r, 400));
        clearTimeout(timer);
        const pluginLogs = logs.filter((l) => l.startsWith('[plugin]'));
        const ok = result.bridge && result.login && result.settings && Array.isArray(result.plugins) && result.plugins.length > 0
          && pluginLogs.some((l) => l.includes('loaded'));
        console.log('SMOKE_' + (ok ? 'OK ' : 'FAIL ') + JSON.stringify({ ...result, pluginLogs }));
        app.exit(ok ? 0 : 1);
      } catch (e) {
        clearTimeout(timer);
        console.log('SMOKE_FAIL ' + (e && e.message));
        app.exit(1);
      }
    });
  }
}

app.on('second-instance', (_e, argv) => {
  const link = deepLinkFrom(argv);
  if (link) deliverLink(link);
  const target = modePickerWin || win || serverHostWin;
  if (!target) return;
  if (target.isMinimized()) target.restore();
  target.focus();
});

app.whenReady().then(async () => {
  if (!gotSingleInstance) return;
  // Microphone (voice), notifications, and copying to the clipboard are the only things the page may use
  const allowed = new Set(['media', 'notifications', 'clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((wc, permission, callback) => callback(allowed.has(permission)));
  session.defaultSession.setPermissionCheckHandler((wc, permission) => allowed.has(permission));

  // Screen share: the renderer shows its own picker (screens + windows with thumbnails) and tells us which source to use
  session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } });
      const wanted = pickedDisplaySource && sources.find((s) => s.id === pickedDisplaySource);
      const pick = wanted || sources.find((s) => s.id.startsWith('screen:')) || sources[0];
      callback(pick ? { video: pick } : {});
    } catch { callback({}); }
    pickedDisplaySource = null;
  }, { useSystemPicker: false });

  ipcMain.handle('meow:screens:list', async () => { try { return await listScreenSources(); } catch { return []; } });
  ipcMain.handle('meow:screens:select', (_e, id) => { pickedDisplaySource = typeof id === 'string' && /^(screen|window):/.test(id) ? id : null; return true; });
  ipcMain.on('meow:flash', () => { if (win && !win.isFocused()) win.flashFrame(true); });
  ipcMain.handle('meow:deep-link:get', () => { const out = pendingLinks; pendingLinks = []; return out; });
  ipcMain.handle('meow:plugins:list', () => listPlugins());
  ipcMain.handle('meow:plugins:dir', () => { ensurePluginsDir(); return pluginsDir; });
  ipcMain.handle('meow:plugins:open', async () => { ensurePluginsDir(); await shell.openPath(pluginsDir); return pluginsDir; });
  ipcMain.handle('meow:plugins:create-example', () => {
    ensurePluginsDir();
    const target = path.join(pluginsDir, 'my-plugin.js');
    if (!fs.existsSync(target)) fs.writeFileSync(target, EXAMPLE_PLUGIN, 'utf8');
    return { file: 'my-plugin.js', created: true };
  });
  ipcMain.handle('meow:plugins:install', async () => {
    const res = await dialog.showOpenDialog(win, {
      title: 'Install Meowcord plugins',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Meowcord plugin (.js)', extensions: ['js'] }]
    });
    if (res.canceled || !res.filePaths?.length) return { copied: [] };
    return { copied: installPluginFiles(res.filePaths) };
  });
  ipcMain.handle('meow:plugins:remove', (_e, file) => {
    const base = path.basename(String(file || ''));
    if (!/\.js$/i.test(base)) return { ok: false };
    const target = path.join(pluginsDir, base);
    try { if (fs.existsSync(target)) fs.unlinkSync(target); return { ok: true }; } catch { return { ok: false }; }
  });
  ipcMain.handle('meow:plugins:write', (_e, { file, source } = {}) => {
    const base = path.basename(String(file || '')).replace(/[^\w.-]/g, '_');
    if (!/\.js$/i.test(base) || typeof source !== 'string' || source.length > MAX_PLUGIN_BYTES) return { ok: false };
    try { ensurePluginsDir(); fs.writeFileSync(path.join(pluginsDir, base), source, 'utf8'); return { ok: true, file: base }; }
    catch { return { ok: false }; }
  });
  ipcMain.handle('meow:update:check', async () => {
    if (!autoUpdater) return { state: 'unsupported' };
    try { await autoUpdater.checkForUpdates(); return { state: 'checking' }; } catch { return { state: 'error' }; }
  });

  // ---------- server host IPC ----------
  ipcMain.handle('meow:server:status', () => getServerStatus());
  ipcMain.handle('meow:server:setup', (_e, { inviteCode, port } = {}) => {
    const pass = String(inviteCode || '').trim();
    if (!pass) return Object.assign({ ok: false, error: 'Enter a server password' }, getServerStatus());
    const p = validPort(port == null || port === '' ? 3000 : port);
    if (!p) return Object.assign({ ok: false, error: 'Port must be between 1 and 65535' }, getServerStatus());
    const cfg = { inviteCode: pass, port: p, configured: true };
    writeServerConfig(cfg);
    const r = startServerProcess(cfg);
    broadcastServerStatus();
    return Object.assign({}, r, getServerStatus());
  });
  ipcMain.handle('meow:server:start', () => {
    const cfg = readServerConfig();
    if (!cfg) return { ok: false, error: 'not configured' };
    const r = startServerProcess(cfg);
    broadcastServerStatus();
    return Object.assign({}, r, getServerStatus());
  });
  ipcMain.handle('meow:server:stop', async () => { const r = await stopServerProcess(); return Object.assign({}, r, getServerStatus()); });
  ipcMain.handle('meow:server:change-password', async (_e, { inviteCode } = {}) => {
    const cfg = readServerConfig() || { port: 3000 };
    cfg.inviteCode = String(inviteCode || '').trim();
    if (!cfg.inviteCode) return Object.assign({ ok: false, error: 'Enter a new password' }, getServerStatus());
    cfg.configured = true;
    writeServerConfig(cfg);
    await stopServerProcess();
    const r = startServerProcess(cfg);
    broadcastServerStatus();
    return Object.assign({}, r, getServerStatus());
  });
  ipcMain.handle('meow:server:change-port', async (_e, { port } = {}) => {
    const p = validPort(port);
    if (!p) return Object.assign({ ok: false, error: 'Port must be between 1 and 65535' }, getServerStatus());
    const cfg = readServerConfig() || { inviteCode: 'letmein' };
    cfg.port = p;
    writeServerConfig(cfg);
    await stopServerProcess();
    const r = startServerProcess(cfg);
    broadcastServerStatus();
    return Object.assign({}, r, getServerStatus());
  });
  ipcMain.handle('meow:server:open-url', (_e, url) => { if (url) shell.openExternal(url); return true; });

  // mode picker IPC (only alive while the picker window is open)
  ipcMain.handle('meow:mode:info', () => modeInfo());
  ipcMain.handle('meow:mode:choose', (e, mode) => {
    if (!modePickerWin || e.sender !== modePickerWin.webContents) return { ok: false, error: 'no picker' };
    if (!MODES.includes(mode)) return { ok: false, error: 'unknown mode' };
    pickedMode = mode;
    launchInProgress = true;
    setMode(mode);
    setTimeout(() => { try { if (modePickerWin) modePickerWin.close(); } catch { /* ignore */ } }, 0);
    return { ok: true };
  });
  ipcMain.handle('meow:mode:cancel', (e) => {
    if (!modePickerWin || e.sender !== modePickerWin.webContents) return { ok: false };
    pickedMode = null;
    setTimeout(() => { try { if (modePickerWin) modePickerWin.close(); } catch { /* ignore */ } }, 0);
    return { ok: true };
  });

  // ask how to run on every launch: server, client, or both together
  let mode = null;
  const forcedMode = process.env.MEOWCORD_MODE;
  if (MODES.includes(forcedMode)) {
    mode = forcedMode;
  } else if (!SMOKE) {
    mode = await pickMode();
  }
  if (!mode && SMOKE) mode = 'client';
  if (!mode) {
    // picker closed without a choice: quit without starting anything
    launchInProgress = false;
    app.quit();
    return;
  }
  try {
    openMode(mode);
  } catch (e) {
    console.error('[meowcord] failed to open mode ' + mode + ':', e);
    launchInProgress = false;
    app.quit();
    return;
  }
  launchInProgress = false;

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const last = getMode();
      openMode(MODES.includes(last) ? last : 'client');
    }
  });
});

app.on('window-all-closed', () => {
  // the picker closing to launch the chosen mode is not "all windows closed"
  if (launchInProgress) return;
  try { if (serverProc) serverProc.kill(); } catch { /* ignore */ }
  if (process.platform !== 'darwin' || SMOKE) app.quit();
});
