(() => {
  'use strict';

  const VERSION = '3.2.0';
  const $ = (sel) => document.querySelector(sel);
  // phone layout: narrow portrait screens and short landscape phones
  const MOBILE_MQ = window.matchMedia('(max-width: 768px), (max-height: 500px) and (pointer: coarse)');
  const isMobileLayout = () => MOBILE_MQ.matches;

  // ---------- constants ----------
  const SERVER_COLORS = ['#cba6f7', '#89b4fa', '#94e2d5', '#a6e3a1', '#f9e2af', '#fab387', '#f38ba8', '#f5c2e7', '#b4befe', '#74c7ec'];
  const THEMES = [
    { id: 'mocha', name: 'Mocha', color: '#cba6f7' },
    { id: 'latte', name: 'Latte', color: '#8839ef' },
    { id: 'tokyo', name: 'Tokyo', color: '#7aa2f7' },
    { id: 'terminal', name: 'Terminal', color: '#3dff8b' },
    { id: 'nord', name: 'Nord', color: '#88c0d0' },
    { id: 'dracula', name: 'Dracula', color: '#bd93f9' },
    { id: 'gruvbox', name: 'Gruvbox', color: '#fabd2f' },
    { id: 'rosepine', name: 'Rosé Pine', color: '#eb6f92' },
    { id: 'amoled', name: 'AMOLED', color: '#a6e3a1' },
    { id: 'sunset', name: 'Sunset', color: '#ff7e5f' },
    { id: 'forest', name: 'Forest', color: '#7bc96f' },
    { id: 'synthwave', name: 'Synthwave', color: '#ff7edb' }
  ];
  const PERMS = ['manageChannels', 'manageRoles', 'manageServer', 'kickMembers', 'banMembers', 'timeoutMembers', 'manageMessages', 'manageNicknames', 'manageEmojis', 'mentionEveryone'];
  const PERM_LABELS = {
    manageChannels: 'Manage channels & categories', manageRoles: 'Manage roles', manageServer: 'Manage server',
    kickMembers: 'Kick members', banMembers: 'Ban members', timeoutMembers: 'Timeout members',
    manageMessages: 'Manage messages', manageNicknames: 'Manage nicknames & avatars', manageEmojis: 'Manage emoji & stickers',
    mentionEveryone: 'Mention @everyone'
  };
  const PLUGINS = [
    { id: 'mdExtras', name: 'Markdown Extras', tag: 'formatting', desc: 'Headings (#, ##), horizontal rules (---) and task lists (- [ ] / - [x]) in messages.' },
    { id: 'ytEmbed', name: 'YouTube Embeds', tag: 'media', desc: 'Turn YouTube links into playable videos right inside chat.' },
    { id: 'imageEmbed', name: 'Image Previews', tag: 'media', desc: 'Show image links inline as a preview instead of a plain URL.' },
    { id: 'lineNumbers', name: 'Code Line Numbers', tag: 'formatting', desc: 'Number every line of multi-line code blocks for easier reference.' },
    { id: 'gameStats', name: 'Minigame Stats', tag: 'fun', desc: 'Track wins and rounds played for /rps, /8ball, /coinflip and /trivia in Settings → Plugins.' },
    { id: 'joinSounds', name: 'Call Chimes', tag: 'voice', desc: 'Play a soft chime when someone joins or leaves your call, and when a call rings.' }
  ];
  const ALL_PERMS = PERMS;
  const USER_COLORS = ['#f38ba8', '#eba0ac', '#fab387', '#f9e2af', '#a6e3a1', '#94e2d5', '#89dceb', '#74c7ec', '#89b4fa', '#b4befe', '#cba6f7', '#f5c2e7'];
  const QUICK_EMOJI = ['👍', '❤️', '😂', '😮', '😢', '🎉', '🐱', '🔥'];
  const EMOJI = ('😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😛 😜 🤪 🤔 🤨 😐 😑 😶 🙄 😏 😴 🤤 😪 😮 😲 😳 🥺 😢 😭 😤 😠 😡 🤯 😱 😨 😰 😓 🤗 🫡 🤫 🤭 😎 🤓 🥳 🤠 😈 💀 👻 🤖 😺 😸 😹 😻 😼 🙀 🐱 🐾 👍 👎 👌 ✌️ 🤞 🤝 🙏 👏 🙌 💪 👋 🫶 ❤️ 🧡 💛 💚 💙 💜 🖤 💔 ✨ 🔥 ⭐ 🎉 🎊 💯 ✅ ❌ ⚠️ ❓ 👀 🚀 💡 🐛 🔧 💻 ⌨️ 🖥️ 📦 📌 📎 🔒 🔑 ☕ 🍕 🍔 🍻 🎮 🎧 🎵 📸').split(' ');
  const SHORTCODES = {
    cat: '🐱', paw: '🐾', smile: '😄', grin: '😁', joy: '😂', wink: '😉', heart: '❤️', fire: '🔥', thumbsup: '👍', thumbsdown: '👎',
    tada: '🎉', eyes: '👀', thinking: '🤔', pray: '🙏', clap: '👏', rocket: '🚀', bug: '🐛', sob: '😭', skull: '💀', '100': '💯',
    wave: '👋', sparkles: '✨', coffee: '☕', sunglasses: '😎', check: '✅', x: '❌', warning: '⚠️', bulb: '💡', laptop: '💻', robot: '🤖',
    ghost: '👻', pizza: '🍕', beer: '🍻', zzz: '😴', facepalm: '🤦', shrug: '🤷', party: '🥳', cry: '😢', angry: '😠', nerd: '🤓'
  };

  // ---------- user plugins (Vencord-style: .js files in a plugins folder) ----------
  const pluginRuntime = {
    files: [],            // [{ id, file, builtin, source, mtime }]
    loaded: new Map(),    // id -> { def, dispose, api, file }
    errors: {},           // id -> message
    dir: '',
    listeners: new Map(), // event -> Set<{ pluginId, cb }>
    commands: new Map(),  // name -> { description, run, pluginId }
    themes: new Map()     // id -> { id, name, color, pluginId }
  };
  function pluginDisabledSet() {
    try { return new Set(JSON.parse(localStorage.getItem('meowcord.plugins.disabled') || '[]')); } catch { return new Set(); }
  }
  function setPluginEnabled(id, enabled) {
    const set = pluginDisabledSet();
    if (enabled) set.delete(id); else set.add(id);
    try { localStorage.setItem('meowcord.plugins.disabled', JSON.stringify([...set])); } catch { /* ignore */ }
  }
  const pluginEnabledById = (id) => !pluginDisabledSet().has(id);

  function emitPluginEvent(name, ...args) {
    for (const p of [...pluginRuntime.loaded.values()]) {
      const cbs = p.api._listeners[name];
      if (!cbs) continue;
      for (const fn of [...cbs]) {
        try { fn(...args); } catch (err) { console.error(`[plugin] ${p.def.name || p.file.file} "${name}" error`, err); }
      }
    }
  }

  function createPluginApi(file) {
    const storeKey = 'meowcord.plugin.' + file.id;
    const api = {
      id: file.id,
      file: file.file,
      builtin: !!file.builtin,
      _listeners: {},
      _cleanup: [],
      on(event, cb) {
        if (typeof cb !== 'function') throw new Error('on(event, cb) needs a function');
        (api._listeners[String(event)] ||= new Set()).add(cb);
        return () => api._listeners[String(event)]?.delete(cb);
      },
      css(cssText) {
        const style = document.createElement('style');
        style.dataset.plugin = file.id;
        style.textContent = String(cssText || '');
        document.head.append(style);
        api._cleanup.push(() => style.remove());
        return style;
      },
      toast: (text, ms) => toast(String(text), ms || 1800),
      storage: {
        get(k, fallback) { try { const all = JSON.parse(localStorage.getItem(storeKey) || '{}'); return k in all ? all[k] : fallback; } catch { return fallback; } },
        set(k, v) { try { const all = JSON.parse(localStorage.getItem(storeKey) || '{}'); all[k] = v; localStorage.setItem(storeKey, JSON.stringify(all)); } catch { /* ignore */ } },
        all() { try { return JSON.parse(localStorage.getItem(storeKey) || '{}'); } catch { return {}; } }
      },
      ui: { openSettings: (tab) => openSettings(tab), openView: (view) => openView(view), toast: (t, ms) => toast(String(t), ms || 1800) }
    };
    api.commands = {
      register(name, opts) {
        const n = String(name || '').replace(/^\//, '').toLowerCase();
        if (!/^\w+$/.test(n)) throw new Error('Invalid command name: ' + name);
        const o = typeof opts === 'function' ? { run: opts } : (opts || {});
        if (typeof o.run !== 'function') throw new Error('Command /' + n + ' needs a run(rest) function');
        pluginRuntime.commands.set(n, { description: String(o.description || ''), run: o.run, pluginId: file.id });
      }
    };
    api.command = (name, descriptionOrOpts, fn) => api.commands.register(name, typeof descriptionOrOpts === 'function' ? { run: descriptionOrOpts } : { ...descriptionOrOpts, run: fn || descriptionOrOpts?.run });
    api.themes = {
      register(theme) {
        if (!theme || !/^[a-z0-9_-]+$/i.test(String(theme.id || ''))) throw new Error('Theme needs an id with letters, numbers, - or _');
        const t = { id: String(theme.id).toLowerCase(), name: String(theme.name || theme.id), color: theme.color || '#cba6f7', pluginId: file.id };
        if (!THEMES.some((x) => x.id === t.id)) THEMES.push(t);
        pluginRuntime.themes.set(t.id, t);
        if (theme.css) api.css(String(theme.css));
      }
    };
    return api;
  }

  const PLUGIN_LS_KEY = 'meowcord.plugins.files';
  const BROWSER_EXAMPLE_PLUGIN = `// Meowcord plugin — saved in this browser (desktop app keeps plugins as .js files in a folder).
// Toggle it off/on in Settings -> Plugins. Edit the file and press Reload after changing it.
//
// API quick reference:
//   api.commands.register(name, { description, run(rest) })   add a /slash command (return text to send, or 'handled')
//   api.themes.register({ id, name, color, css })             add a theme to Settings -> Appearance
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
        return '\\u2728 ' + text + ' \\u2728';
      }
    });
    const style = api.css('.msg.mine .content { text-shadow: 0 0 10px color-mix(in srgb, var(--accent) 55%, transparent); }');
    return () => { style.remove(); };
  }
};
`;
  const pluginIsDesktop = () => !!window.meow?.plugins;
  function browserPlugins() {
    try {
      const arr = JSON.parse(localStorage.getItem(PLUGIN_LS_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter((p) => p && typeof p.id === 'string' && typeof p.source === 'string') : [];
    } catch { return []; }
  }
  function saveBrowserPlugins(list) {
    try { localStorage.setItem(PLUGIN_LS_KEY, JSON.stringify(list)); return true; } catch { return false; }
  }

  async function loadUserPlugins() {
    for (const p of pluginRuntime.loaded.values()) { try { p.dispose?.(); } catch (err) { console.error(err); } }
    pluginRuntime.loaded.clear();
    pluginRuntime.errors = {};
    pluginRuntime.commands.clear();
    pluginRuntime.themes.clear();
    for (let i = THEMES.length - 1; i >= 0; i--) if (THEMES[i].pluginId) THEMES.splice(i, 1);
    pluginRuntime.files = [];
    let files = [];
    if (pluginIsDesktop()) {
      try {
        files = await window.meow.plugins.list();
        pluginRuntime.dir = await window.meow.plugins.dir();
      } catch (err) { console.error('Could not list plugins', err); return; }
    } else {
      // web build: bundled plugins come from the server's /api/client-plugins list, user plugins from this browser's storage
      const user = browserPlugins();
      let bundled = [];
      try {
        const r = await fetch('/api/client-plugins');
        if (r.ok) {
          const list = await r.json();
          if (Array.isArray(list)) {
            bundled = list.filter((p) => p && typeof p.file === 'string' && typeof p.source === 'string')
              .map((p) => ({ id: 'builtin/' + p.file, file: p.file, builtin: true, source: p.source }));
          }
        }
      } catch { /* offline page or file:// — bundled plugins simply will not be listed */ }
      files = bundled.concat(user);
      pluginRuntime.dir = '';
    }
    pluginRuntime.files = Array.isArray(files) ? files : [];
    for (const file of pluginRuntime.files) {
      if (!pluginEnabledById(file.id)) continue;
      const api = createPluginApi(file);
      const before = { commands: new Set(pluginRuntime.commands.keys()), themes: new Set(pluginRuntime.themes.keys()) };
      try {
        const module = { exports: {} };
        const factory = new Function('module', 'exports', 'api', 'console', '"use strict";\n' + file.source + '\n//# sourceURL=meowcord-plugin/' + file.id.replace(/[^\w./-]/g, '_'));
        factory(module, module.exports, api, console);
        const def = module.exports?.default || module.exports || {};
        if (typeof def !== 'object') throw new Error('Set module.exports = { name, description, start(api) }');
        if (def.start !== undefined && typeof def.start !== 'function') throw new Error('start(api) must be a function');
        const res = def.start?.(api);
        const dispose = () => {
          try { if (typeof res === 'function') res(); } catch (err) { console.error(err); }
          try { if (res && typeof res.dispose === 'function') res.dispose(); } catch (err) { console.error(err); }
          try { if (typeof def.stop === 'function') def.stop(api); } catch (err) { console.error(err); }
          for (const c of api._cleanup.splice(0)) { try { c(); } catch { /* ignore */ } }
          api._listeners = {};
          for (const [n, c] of [...pluginRuntime.commands]) if (c.pluginId === file.id) pluginRuntime.commands.delete(n);
          let removedActiveTheme = false;
          for (const [id, t] of [...pluginRuntime.themes]) if (t.pluginId === file.id) { pluginRuntime.themes.delete(id); removedActiveTheme ||= state.settings.theme === id; }
          for (let i = THEMES.length - 1; i >= 0; i--) if (THEMES[i].pluginId === file.id) THEMES.splice(i, 1);
          if (removedActiveTheme) { state.settings.theme = 'mocha'; saveSettings(); applySettings(); }
        };
        pluginRuntime.loaded.set(file.id, { def, dispose, api, file });
        rememberPluginMeta(file.id, def, file);
        console.log('[plugin] loaded ' + (def.name || file.file));
      } catch (err) {
        for (const n of [...pluginRuntime.commands.keys()]) if (!before.commands.has(n)) pluginRuntime.commands.delete(n);
        for (const n of [...pluginRuntime.themes.keys()]) if (!before.themes.has(n)) pluginRuntime.themes.delete(n);
        for (let i = THEMES.length - 1; i >= 0; i--) if (THEMES[i].pluginId === file.id) THEMES.splice(i, 1);
        for (const c of api._cleanup.splice(0)) { try { c(); } catch { /* ignore */ } }
        pluginRuntime.errors[file.id] = err?.message || String(err);
        console.error('[plugin] failed ' + file.id, err);
      }
    }
  }

  // remember plugin name/description after the first successful load, so disabled plugins still show them
  function pluginMeta(id) {
    try { const all = JSON.parse(localStorage.getItem('meowcord.plugins.meta') || '{}'); return all && typeof all[id] === 'object' ? all[id] : null; } catch { return null; }
  }
  function rememberPluginMeta(id, def, file) {
    try {
      const all = JSON.parse(localStorage.getItem('meowcord.plugins.meta') || '{}');
      all[id] = {
        name: String(def.name || file.file.replace(/\.js$/i, '')),
        description: String(def.description || ''), author: String(def.author || ''), version: String(def.version || '')
      };
      localStorage.setItem('meowcord.plugins.meta', JSON.stringify(all));
    } catch { /* storage full or blocked */ }
  }

  async function runPluginCommand(name, rest) {
    const c = pluginRuntime.commands.get(name);
    if (!c) return null;
    try {
      const r = await c.run(rest);
      if (r === 'handled' || r === 'keep') return r;
      if (typeof r === 'string' && r) return r;
      return 'handled';
    } catch (err) {
      console.error('[plugin] command /' + name + ' failed', err);
      toast('Plugin command failed: ' + (err?.message || err));
      return 'handled';
    }
  }

  async function refreshPlugins() {
    await loadUserPlugins();
    applySettings();
    if (state.me) { renderSidebar(); refreshMembers(); renderHeader(); renderMessages({ preserve: true }); }
    if (!$('#settings').classList.contains('hidden')) await openSettings('plugins');
  }
  let pluginInstallInput = null;
  function installPluginsInBrowser() {
    if (!pluginInstallInput) {
      pluginInstallInput = document.createElement('input');
      pluginInstallInput.type = 'file'; pluginInstallInput.accept = '.js,text/javascript'; pluginInstallInput.multiple = true; pluginInstallInput.className = 'hidden';
      pluginInstallInput.id = 'pluginInstallInput';
      document.body.append(pluginInstallInput);
      pluginInstallInput.onchange = async () => {
        const picked = [...pluginInstallInput.files]; pluginInstallInput.value = '';
        if (!picked.length) return;
        const list = browserPlugins();
        const added = [];
        for (const f of picked) {
          if (f.size > 512 * 1024) { toast(f.name + ' is too large (max 512 KB)'); continue; }
          const base = f.name.replace(/[^\w.-]/g, '_').replace(/\.js$/i, '') + '.js';
          const source = await f.text();
          const id = 'user/' + base;
          const i = list.findIndex((p) => p.id === id);
          const entry = { id, file: base, builtin: false, source };
          if (i >= 0) list[i] = entry; else list.push(entry);
          setPluginEnabled(id, true);
          added.push(base);
        }
        if (!added.length) return;
        if (!saveBrowserPlugins(list)) { toast('Browser storage is full — remove a plugin and try again'); return; }
        toast('Installed ' + added.map((a) => a.replace(/\.js$/i, '')).join(', '), 2600);
        await refreshPlugins();
      };
    }
    pluginInstallInput.click();
  }
  async function pluginAction(kind) {
    try {
      if (kind === 'open') {
        if (pluginIsDesktop()) { await window.meow.plugins.openFolder(); return; }
        toast('In the browser build plugins are saved in this browser. The desktop app uses a plugins folder you can open.', 3200);
        return;
      }
      if (kind === 'install') {
        if (!pluginIsDesktop()) { installPluginsInBrowser(); return; }
        const r = await window.meow.plugins.install();
        if (!r?.copied?.length) return;
        toast('Installed ' + r.copied.map((c) => c.replace(/\.js$/i, '')).join(', '), 2600);
      } else if (kind === 'example') {
        if (pluginIsDesktop()) {
          const r = await window.meow.plugins.createExample();
          if (r?.file) setPluginEnabled('user/' + r.file, true);
          toast('Created ' + (r?.file || 'my-plugin.js') + ' in your plugins folder — edit it, then press Reload', 3400);
        } else {
          const list = browserPlugins();
          const id = 'user/my-plugin.js';
          if (!list.some((p) => p.id === id)) list.push({ id, file: 'my-plugin.js', builtin: false, source: BROWSER_EXAMPLE_PLUGIN });
          if (!saveBrowserPlugins(list)) { toast('Browser storage is full'); return; }
          setPluginEnabled(id, true);
          toast('Created my-plugin.js — it is already enabled. Try /sparkle hello!', 3200);
        }
      }
      await refreshPlugins();
    } catch (ex) { toast(ex.message); }
  }
  async function toggleUserPlugin(file, enabled) {
    setPluginEnabled(file.id, enabled);
    await refreshPlugins();
    const def = pluginRuntime.loaded.get(file.id)?.def;
    toast((def?.name || file.file) + (enabled ? ' enabled' : ' disabled'), 1500);
  }
  async function removeUserPlugin(file) {
    const ok = await askConfirm('Remove ' + file.file + '?', pluginIsDesktop() ? 'The plugin file will be deleted from your plugins folder.' : 'The plugin will be removed from this browser.', 'Remove');
    if (!ok) return;
    let done = false;
    if (pluginIsDesktop()) {
      const r = await window.meow.plugins.remove(file.file);
      done = !!r?.ok;
    } else {
      done = saveBrowserPlugins(browserPlugins().filter((p) => p.id !== file.id));
    }
    if (done) { setPluginEnabled(file.id, false); toast('Plugin removed', 1400); await refreshPlugins(); }
    else toast('Could not remove the plugin');
  }

  const DEFAULT_SETTINGS = {
    theme: 'mocha', layout: 'compact', msgFont: 'sans', fontSize: 14,
    timestamps: 'always', clock24: true, dateDividers: true, reduceMotion: false, codeWrap: false,
    enterToSend: true, groupMessages: true, typing: true, confirmDelete: true,
    notify: 'mentions', sound: true, volume: 100, preview: true, flash: true,
    showSide: true, panel: 'members',
    micId: '', outputId: '', micCleanup: true, muteOnJoin: false, folded: {},
    ptt: false, pttKey: 'v', autoIdle: 5,
    userVolumes: {}, localMuted: {},
    accent: '', customCss: '', shareQuality: '1080p30', shareAudio: false, audioBitrate: 64,
    plugins: { mdExtras: true, ytEmbed: true, imageEmbed: true, lineNumbers: true, gameStats: true, joinSounds: true }
  };

  const state = {
    server: '', serverVersion: '', token: '', me: null, socket: null,
    admin: false, actor: null, adminUsers: [], // admin account switching: actor = admin whose account is being used
    users: new Map(), channels: [], online: new Set(), voiceState: {},
    servers: [], activeServer: null, lastChannelFor: {},
    view: null,            // { type: 'c' | 'd' | 'g' | 'f', id }
    profileCard: null,     // { userId, rect } while a profile popout is open
    cache: {},             // 'c:1' / 'd:5' / 'g:2' -> messages[]
    noMore: {},            // no older messages on the server
    atEnd: {},             // cache reaches the newest message (false after jumping to an old one)
    unread: {}, mentions: {}, lastRead: {}, divider: {},
    typing: {},            // viewKey -> { userId: {name, timer} }
    drafts: loadDrafts(),
    replyTo: null, editing: null,
    panel: null,           // 'members' | 'pins' | 'search' | null
    searchQuery: '', searchScope: false,
    conn: 'offline', ping: null, firstConnect: true,
    groups: new Map(),     // id -> group {id,name,icon,color,ownerId,memberIds,createdAt} + lastMessage
    friends: { friends: [], incoming: [], outgoing: [] },
    relations: { blocked: [], muted: [] },
    friendsTab: 'all', callRing: null, callRingTimer: null,
    ss: { serverId: null, tab: 'overview', editRole: null, memberRoles: null }, // server settings overlay
    forwardMsgId: null, editingGroup: null, trivia: null, gifCache: {},
    lastActivity: Date.now(), autoIdled: false, draftTimer: null,
    vcView: loadVcView(),  // { chat, stage } toggles for the Discord-like call view
    notify: { server: {}, channel: {} }, // per-server / per-channel notification overrides
    settings: loadSettings()
  };

  const MAX_CUSTOM_CSS = 20000;
  // strip anything that could load remote code or break out of the style element; returns the safe CSS
  function cssWarnings(raw) {
    const w = [];
    const low = String(raw || '').toLowerCase();
    if (/@import/.test(low)) w.push('@import rules are removed');
    if (/expression\s*\(/.test(low)) w.push('expression() is removed');
    if (/javascript\s*:/.test(low)) w.push('javascript: URLs are removed');
    if (/(?:^|[;{\s])behavior\s*:|-moz-binding/.test(low)) w.push('legacy script bindings are removed');
    if (/<\/?style/.test(low)) w.push('style tags are removed');
    if (String(raw || '').length > MAX_CUSTOM_CSS) w.push('CSS is cut to ' + MAX_CUSTOM_CSS.toLocaleString() + ' characters');
    return w;
  }
  function sanitizeCustomCss(raw) {
    let s = String(raw || '').slice(0, MAX_CUSTOM_CSS);
    s = s.replace(/\/\*[\s\S]*?\*\//g, '');
    s = s.replace(/<\/?style[^>]*>/gi, '');
    s = s.replace(/@import[^;]*(;|$)/gi, '');
    s = s.replace(/\bexpression\s*\([^;}]*/gi, 'none');
    s = s.replace(/url\s*\([^)]*javascript\s*:[^)]*\)?/gi, 'none');
    s = s.replace(/javascript\s*:/gi, '');
    s = s.replace(/behavior\s*:[^;}]*;?/gi, '');
    s = s.replace(/-moz-binding\s*:[^;}]*;?/gi, '');
    return s.trim();
  }
  function accentFg(hex) {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return '#11111b';
    const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? '#11111b' : '#ffffff';
  }
  function applyCustomCss() {
    const s = state.settings;
    let el = document.getElementById('customCss');
    if (!el) { el = document.createElement('style'); el.id = 'customCss'; document.head.append(el); }
    const accent = /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent : '';
    const css = sanitizeCustomCss(s.customCss || '');
    el.textContent = (accent ? `html[data-theme] { --accent: ${accent}; --accent-fg: ${accentFg(accent)}; }\n` : '') + css;
  }

  function loadVcView() {
    try { const v = JSON.parse(localStorage.getItem('meowcord.vcView') || '{}'); return { chat: v.chat !== false, stage: v.stage !== false }; }
    catch { return { chat: true, stage: true }; }
  }
  function saveVcView() { try { localStorage.setItem('meowcord.vcView', JSON.stringify(state.vcView)); } catch { /* ignore */ } }

  const RTC_CONFIG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };
  // One voice session at a time. room is the server room key: 'c:<channelId>' | 'g:<groupId>' | 'dm:<min>:<max>'
  const voice = {
    room: null, stream: null, peers: new Map(), muted: false, deafened: false,
    screenStream: null, screenSharing: false,
    watch: null, watchInput: '', watchOpen: false, watchApplying: false,
    stageRequests: [], audience: false, speakingRequested: false,
    ctx: null, analysers: new Map(), timer: null, pttHeld: false,
    get channelId() { return this.room && this.room.startsWith('c:') ? Number(this.room.slice(2)) : null; }
  };

  const keyOf = (v) => `${v.type}:${v.id ?? 0}`;

  function loadDrafts() {
    try { return JSON.parse(localStorage.getItem('meowcord.drafts') || '{}') || {}; } catch { return {}; }
  }
  function saveDrafts() { try { localStorage.setItem('meowcord.drafts', JSON.stringify(state.drafts)); } catch { /* storage full */ } }

  // ---------- settings ----------
  function lsGet(name) {
    // keys written by the old "Hangout" client are still read so nobody has to log in again
    return localStorage.getItem('meowcord.' + name) ?? localStorage.getItem('hangout.' + name);
  }
  function loadSettings() {
    const base = () => ({ ...DEFAULT_SETTINGS, plugins: { ...DEFAULT_SETTINGS.plugins }, userVolumes: {}, localMuted: {}, folded: {} });
    try {
      const s = JSON.parse(localStorage.getItem('meowcord.settings') || '{}') || {};
      return {
        ...base(), ...s,
        plugins: { ...DEFAULT_SETTINGS.plugins, ...(s.plugins || {}) },
        userVolumes: { ...(s.userVolumes || {}) },
        localMuted: { ...(s.localMuted || {}) },
        folded: { ...(s.folded || {}) }
      };
    } catch { return base(); }
  }
  function saveSettings() { localStorage.setItem('meowcord.settings', JSON.stringify(state.settings)); }
  function pluginOn(id) { return state.settings.plugins?.[id] !== false; }
  function applySettings() {
    const s = state.settings, r = document.documentElement;
    r.dataset.theme = s.theme;
    r.dataset.layout = s.layout;
    r.dataset.msgfont = s.msgFont;
    r.dataset.ts = s.timestamps;
    r.dataset.codewrap = s.codeWrap ? 'on' : 'off';
    r.dataset.motion = s.reduceMotion ? 'off' : 'on';
    r.style.setProperty('--fs', s.fontSize + 'px');
    applyCustomCss();
  }

  // ---------- icons ----------
  const ICONS = {
    hash: '<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>',
    mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
    micOff: '<line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
    headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    headphonesOff: '<line x1="1" y1="1" x2="23" y2="23"/><path d="M3 18v-6a9 9 0 0 1 14.5-7.1M21 12v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    paperclip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    reply: '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
    edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    pin: '<line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    chevron: '<polyline points="6 9 12 15 18 9"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    server: '<rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><line x1="6" y1="7" x2="6.01" y2="7"/><line x1="6" y1="17" x2="6.01" y2="17"/>',
    key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    play: '<polygon points="5 3 19 12 5 21 5 3"/>',
    pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    phoneOff: '<line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 5a10.94 10.94 0 0 0-2 3.55 19.79 19.79 0 0 0 3.07 8.63 19.5 19.5 0 0 0 6 6 19.79 19.79 0 0 0 8.63 3.07 2 2 0 0 0 2.18-2v-3a2 2 0 0 0-1.72-2c-.96-.13-1.9-.36-2.81-.7"/>',
    forward: '<polyline points="15 17 20 12 15 7"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    ban: '<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    sticker: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3z"/><polyline points="14 3 14 9 20 9"/>',
    poll: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    puzzle: '<path d="M19 13h-2V9a2 2 0 0 0-2-2h-2V5a2 2 0 0 0-4 0v2H7a2 2 0 0 0-2 2v2H3a2 2 0 0 0 0 4h2v2a2 2 0 0 0 2 2h2v2a2 2 0 0 0 4 0v-2h2a2 2 0 0 0 2-2v-2h2a2 2 0 0 0 0-4z"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.83-.44-1.12-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    volumeX: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    gamepad: '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="4"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    bellOff: '<path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.9 17.9 0 0 1 18 8"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><path d="M18 8a6 6 0 0 0-9.33-5"/><line x1="1" y1="1" x2="23" y2="23"/>',
    stage: '<circle cx="12" cy="7" r="3"/><path d="M6 21v-2a6 6 0 0 1 12 0v2"/><path d="M2 9a10 10 0 0 0 2 6M22 9a10 10 0 0 1-2 6"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    screen: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><path d="M7 8l3 3-3 3"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    css: '<path d="M4 4h16l-1.5 15L12 21l-6.5-2L4 4z"/><path d="M8 8h8l-.3 3H9l.2 2.5 2.8.8 2.8-.8.2-1.5"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>'
  };
  function icon(name) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name] || '';
    return s;
  }
  function setIcon(sel, name) { const b = $(sel); b.textContent = ''; b.append(icon(name)); }
  function fillIcons() {
    setIcon('#btnSettings', 'sliders'); setIcon('#tabPins', 'pin'); setIcon('#tabSearch', 'search'); setIcon('#tabMembers', 'users');
    setIcon('#sideClose', 'x'); setIcon('#settingsClose', 'x'); setIcon('#helpClose', 'x'); setIcon('#fwdClose', 'x'); setIcon('#ssClose', 'x'); setIcon('#accountsClose', 'x');
    setIcon('#btnMore', 'plus'); setIcon('#btnAttach', 'paperclip'); setIcon('#btnEmoji', 'smile'); setIcon('#btnSticker', 'sticker'); setIcon('#btnPoll', 'poll'); setIcon('#btnVoice', 'mic');
    setIcon('#tabGroup', 'more'); setIcon('#tabCall', 'phone'); setIcon('#tabVoice', 'volume');
    setIcon('#tabVcChat', 'message'); setIcon('#tabVcStage', 'monitor');
    setIcon('#btnLeave', 'logout'); setIcon('#btnScreen', 'monitor'); setIcon('#btnWatch', 'play'); setIcon('#railAdd', 'plus'); setIcon('#serverHeaderBtn', 'chevron');
    setIcon('#mobileNavBtn', 'menu');
    setIcon('#mTabHome .mtab-ic', 'message'); setIcon('#mTabServers .mtab-ic', 'server');
    setIcon('#mTabSearch .mtab-ic', 'search'); setIcon('#mTabYou .mtab-ic', 'user');
  }

  // ---------- small helpers ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function toast(text, ms = 3500, pct) {
    const t = $('#toast');
    t.textContent = text;
    if (typeof pct === 'number') {
      const bar = el('div', 'bar'); const fill = el('i'); fill.style.width = Math.round(pct) + '%'; bar.append(fill); t.append(bar);
    }
    t.classList.remove('hidden');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.add('hidden'), ms);
  }

  function openModal({ title, text = '', value = null, okLabel = 'OK', placeholder = '', danger = false }) {
    return new Promise((resolve) => {
      const modal = $('#modal'), input = $('#modalInput'), ok = $('#modalOk');
      $('#modalTitle').textContent = title;
      const p = $('#modalText');
      p.textContent = text;
      p.classList.toggle('hidden', !text);
      input.classList.toggle('hidden', value === null);
      input.value = value ?? '';
      input.placeholder = placeholder;
      ok.textContent = okLabel;
      ok.classList.toggle('danger', danger);
      ok.classList.toggle('primary', !danger);
      modal.classList.remove('hidden');
      (value === null ? ok : input).focus();
      const close = (val) => {
        modal.classList.add('hidden');
        $('#modalForm').onsubmit = null;
        $('#modalCancel').onclick = null;
        resolve(val);
      };
      $('#modalForm').onsubmit = (e) => { e.preventDefault(); close(value === null ? true : input.value.trim()); };
      $('#modalCancel').onclick = () => close(value === null ? false : null);
    });
  }
  const askText = (title, initial = '', placeholder = '') => openModal({ title, value: initial, placeholder });
  const askConfirm = (title, text, okLabel = 'Delete') => openModal({ title, text, okLabel, danger: true });

  async function api(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    const init = { method: opts.method || 'GET', headers };
    if (opts.json) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.json);
    }
    const res = await fetch(state.server + path, init);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && state.token && state.me) { toast('Session expired, please log in again'); logout(); }
      throw new Error(data.error || 'Request failed (' + res.status + ')');
    }
    return data;
  }

  function normalizeServer(raw) {
    let s = raw.trim();
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    return s.replace(/\/+$/, '');
  }

  const userById = (id) => state.users.get(id);
  const userName = (id) => state.users.get(id)?.username || '?';
  const displayName = (u) => (u?.displayName || u?.username || '?');
  const channelById = (id) => state.channels.find((c) => c.id === id);
  const channelName = (id) => channelById(id)?.name || '?';
  const findUserByName = (name) => { const n = String(name || '').replace(/^@/, '').toLowerCase(); for (const u of state.users.values()) if (u.username.toLowerCase() === n) return u; return null; };
  const serverById = (id) => state.servers.find((s) => s.id === id);
  const activeServerObj = () => serverById(state.activeServer);
  const serverOfChannel = (ch) => (ch ? serverById(ch.serverId) : null);
  const groupById = (id) => state.groups.get(Number(id)) || null;
  const isServerOwner = (s) => !!state.me && !!s && s.ownerId === state.me.id;
  const isGroupOwner = (g) => !!state.me && !!g && g.ownerId === state.me.id;

  // ---------- permissions & presence ----------
  function hasPerm(srv, perm) {
    if (!srv || !state.me) return false;
    if (srv.ownerId === state.me.id) return true;
    const mine = srv.members?.[state.me.id]?.roles || [];
    return (srv.roles || []).some((r) => mine.includes(r.id) && (r.permissions || []).includes(perm));
  }
  const hasAnyManage = (srv) => !!srv && (srv.ownerId === state.me?.id || PERMS.some((p) => hasPerm(srv, p)));
  function memberTopPos(srv, uid) {
    if (!srv) return 0;
    if (srv.ownerId === uid) return 1e9;
    const roles = srv.members?.[uid]?.roles || [];
    let top = 0;
    for (const r of srv.roles || []) if (roles.includes(r.id)) top = Math.max(top, r.position || 0);
    return top;
  }
  const canActOnMember = (srv, uid) => !!state.me && !!srv && uid !== state.me.id && uid !== srv.ownerId
    && (srv.ownerId === state.me.id || memberTopPos(srv, state.me.id) > memberTopPos(srv, uid));
  // how a user looks inside a server (nickname, server avatar, highest role color)
  function serverMemberUser(u, srv) {
    if (!srv || !u) return u;
    const m = srv.members?.[u.id];
    if (!m) return u;
    const topRole = [...(srv.roles || [])].filter((r) => (m.roles || []).includes(r.id)).sort((a, b) => (b.position || 0) - (a.position || 0))[0];
    return { ...u, displayName: m.nickname || u.displayName || '', avatar: m.avatar || u.avatar || null, color: topRole?.color || u.color, member: m, topRole };
  }
  function memberRoles(srv, uid) {
    const m = srv?.members?.[uid];
    if (!m) return [];
    return [...(srv.roles || [])].filter((r) => (m.roles || []).includes(r.id)).sort((a, b) => (b.position || 0) - (a.position || 0));
  }
  const isBlockedByMe = (uid) => state.relations.blocked.includes(uid);
  const isMutedByMe = (uid) => state.relations.muted.includes(uid);
  const isDnd = () => state.me?.presence === 'dnd';
  function presenceOf(u) {
    if (!u) return 'off';
    if (u.id === state.me?.id && state.conn === 'connected') return ['idle', 'dnd', 'invisible'].includes(u.presence) ? u.presence : 'online';
    if (u.presence === 'invisible') return u.id === state.me?.id && state.conn === 'connected' ? 'invisible' : 'off';
    if (!state.online.has(u.id)) return 'off';
    if (u.presence === 'idle') return 'idle';
    if (u.presence === 'dnd') return 'dnd';
    return 'online';
  }
  const dotClass = (p) => (p === 'online' ? 'on' : p === 'invisible' ? 'off' : p);
  const presenceLabel = (p) => (p === 'off' ? 'offline' : p === 'online' ? 'online' : p === 'dnd' ? 'do not disturb' : p);

  // ---------- presence, auto-idle & status menu ----------
  async function setPresence(presence, opts = {}) {
    if (!state.me) return;
    try {
      const res = await api('/api/me', { method: 'PATCH', json: { presence } });
      if (res?.user) { state.me = res.user; state.users.set(res.user.id, res.user); }
      if (!opts.auto) state.autoIdled = false;
      renderMe(); renderSidebar(); renderStatus();
      if (!opts.silent) toast('Status: ' + presenceLabel(presence), 1600);
    } catch (ex) { toast(ex.message); }
  }

  function startPresenceLoop() {
    const bump = () => {
      state.lastActivity = Date.now();
      if (state.autoIdled && state.me && state.me.presence === 'idle') {
        state.autoIdled = false;
        setPresence('online', { silent: true });
      }
    };
    for (const ev of ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(ev, bump, { passive: true });
    clearInterval(startPresenceLoop.timer);
    startPresenceLoop.timer = setInterval(() => {
      if (!state.me || !state.socket?.connected) return;
      const mins = Number(state.settings.autoIdle);
      if (!(mins > 0) || state.autoIdled) return;
      if ((state.me.presence || 'online') !== 'online') return;
      if (Date.now() - state.lastActivity >= mins * 60000) {
        state.autoIdled = true;
        setPresence('idle', { silent: true, auto: true });
      }
    }, 15000);
  }

  // deep links: meowcord://invite/<code> (from the OS protocol handler)
  const pendingDeepLinks = [];
  let deepLinkWired = false;
  function queueDeepLink(url) {
    if (url) pendingDeepLinks.push(String(url));
    drainDeepLinks();
  }
  async function drainDeepLinks() {
    if (!deepLinkWired) {
      deepLinkWired = true;
      window.meow?.onDeepLink?.((url) => queueDeepLink(url));
      try {
        const initial = await window.meow?.getDeepLink?.();
        for (const u of (Array.isArray(initial) ? initial : initial ? [initial] : [])) pendingDeepLinks.push(String(u));
      } catch { /* web build */ }
    }
    while (pendingDeepLinks.length) {
      const raw = pendingDeepLinks.shift();
      const m = String(raw).match(/(?:meowcord:\/\/[^/]*\/|\/invite\/)([A-Za-z0-9_-]+)/);
      const code = m ? decodeURIComponent(m[1]) : '';
      if (!code) continue;
      if (!state.me) { state.pendingInvite = code; continue; }
      await joinServer(code);
    }
  }

  async function setCustomStatus() {
    const s = await askText('Custom status', state.me?.status || '', 'What are you up to?');
    if (s === null) return;
    try {
      const res = await api('/api/me', { method: 'PATCH', json: { status: s } });
      if (res?.user) { state.me = res.user; state.users.set(res.user.id, res.user); }
      renderMe(); renderSidebar();
      toast(s ? 'Status updated' : 'Status cleared', 1600);
    } catch (ex) { toast(ex.message); }
  }

  function openStatusMenu(rect) {
    if (!state.me) return;
    const current = state.me.presence || 'online';
    const items = [];
    for (const [p, label] of [['online', 'Online'], ['idle', 'Idle'], ['dnd', 'Do not disturb'], ['invisible', 'Invisible']]) {
      items.push({ label: (current === p ? '✓ ' : '') + label, run: () => setPresence(p) });
    }
    items.push(null);
    items.push({ label: state.me.status ? 'Edit custom status…' : 'Set a custom status…', run: setCustomStatus });
    if (state.me.status) items.push({ label: 'Clear custom status', run: async () => { try { const res = await api('/api/me', { method: 'PATCH', json: { status: '' } }); if (res?.user) { state.me = res.user; state.users.set(res.user.id, res.user); } renderMe(); renderSidebar(); } catch (ex) { toast(ex.message); } } });
    items.push({ label: 'Edit profile', run: () => openSettings('profile') });
    items.push({ label: 'Settings', run: () => openSettings() });
    if (state.admin) items.push({ label: state.actor ? 'Switch account…' : 'Use another account…', run: openAccountsDialog });
    const r = rect || $('#meInfo').getBoundingClientRect();
    showMenu(Math.max(8, r.left), Math.max(8, r.top - 232), items);
  }
  const canModerateMessage = (m) => {
    if (!state.me) return false;
    if (m.fromId === state.me.id) return true;
    if (m.channelId != null) return hasPerm(serverOfChannel(channelById(m.channelId)), 'manageMessages');
    if (m.groupId != null) return groupById(m.groupId)?.ownerId === state.me.id;
    return false;
  };
  const isChannelLockedForMe = (ch) => { const srv = serverOfChannel(ch); const until = srv?.members?.[state.me?.id]?.timeoutUntil || 0; return until > Date.now(); };

  // ---------- image framing (avatar / banner focal point) ----------
  const DEFAULT_POS = { x: 50, y: 50, z: 1 };
  function normPos(p) {
    const n = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
    return { x: n(p?.x, 0, 100, 50), y: n(p?.y, 0, 100, 50), z: n(p?.z, 1, 3, 1) };
  }
  function applyImgPos(img, p) {
    const q = normPos(p);
    img.style.objectPosition = q.x + '% ' + q.y + '%';
    img.style.transform = q.z !== 1 ? `scale(${q.z})` : '';
    img.style.transformOrigin = q.x + '% ' + q.y + '%';
  }
  function avatarImgEl(src, pos) {
    const wrap = el('span', 'av-img');
    const img = document.createElement('img');
    img.src = src; img.alt = ''; img.loading = 'lazy'; img.draggable = false;
    applyImgPos(img, pos);
    wrap.append(img);
    return wrap;
  }
  // drag / zoom dialog that picks which part of an avatar or banner stays visible
  function openImageAdjust({ title, src, aspect, shape, initial, onSave }) {
    document.querySelector('#imgAdjust')?.remove();
    const ov = el('div', 'overlay'); ov.id = 'imgAdjust';
    const dlg = el('div', 'dialog img-adjust-dialog'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-label', title);
    dlg.append(el('h2', '', title), el('p', 'hint', 'Drag the image to pick what shows. Scroll or use the slider to zoom.'));
    const stage = el('div', 'ia-stage' + (shape === 'avatar' ? ' ia-round' : ''));
    stage.style.aspectRatio = aspect;
    const img = document.createElement('img'); img.src = src; img.alt = ''; img.draggable = false;
    stage.append(img);
    const pos = normPos(initial);

    const zoom = el('input'); zoom.type = 'range'; zoom.min = '1'; zoom.max = '3'; zoom.step = '0.01'; zoom.setAttribute('aria-label', 'Zoom');
    const zoomLabel = el('span', 'ia-pct', '100%');
    const zoomOut = el('button', '', '−'); zoomOut.type = 'button'; zoomOut.title = 'Zoom out';
    const zoomIn = el('button', '', '+'); zoomIn.type = 'button'; zoomIn.title = 'Zoom in';
    const apply = () => { applyImgPos(img, pos); zoom.value = String(pos.z); zoomLabel.textContent = Math.round(pos.z * 100) + '%'; };
    zoom.oninput = () => { pos.z = Number(zoom.value); apply(); };
    zoomOut.onclick = () => { pos.z = Math.max(1, pos.z - 0.1); apply(); };
    zoomIn.onclick = () => { pos.z = Math.min(3, pos.z + 0.1); apply(); };
    const zoomRow = el('div', 'ia-zoom');
    zoomRow.append(el('span', 'hint', 'Zoom'), zoomOut, zoom, zoomIn, zoomLabel);

    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
      try { stage.setPointerCapture(e.pointerId); } catch { /* fine */ }
      stage.classList.add('dragging');
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const r = stage.getBoundingClientRect();
      const dx = (e.clientX - drag.x) / r.width * 100;
      const dy = (e.clientY - drag.y) / r.height * 100;
      pos.x = Math.min(100, Math.max(0, drag.px - dx / pos.z));
      pos.y = Math.min(100, Math.max(0, drag.py - dy / pos.z));
      apply();
    });
    const endDrag = (e) => { if (drag && e.pointerId === drag.id) { drag = null; stage.classList.remove('dragging'); } };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      pos.z = Math.min(3, Math.max(1, pos.z + (e.deltaY < 0 ? 0.08 : -0.08)));
      apply();
    }, { passive: false });
    stage.addEventListener('dblclick', () => { pos.x = 50; pos.y = 50; apply(); });

    const row = el('div', 'row ia-actions');
    const reset = el('button', '', 'Reset'); reset.type = 'button';
    reset.onclick = () => { pos.x = 50; pos.y = 50; pos.z = 1; apply(); };
    const cancel = el('button', '', 'Cancel'); cancel.type = 'button';
    const save = el('button', 'primary', 'Save framing'); save.type = 'button';
    row.append(reset, el('span', 'ia-spacer'), cancel, save);
    dlg.append(stage, zoomRow, row);
    ov.append(dlg); document.body.append(ov);
    apply();

    const close = () => { ov.remove(); document.removeEventListener('keydown', onEsc, true); };
    const onEsc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
    cancel.onclick = close;
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', onEsc, true);
    save.onclick = async () => {
      save.disabled = true;
      try { await onSave(normPos(pos)); close(); }
      catch (ex) { toast(ex.message); save.disabled = false; }
    };
    return { close, pos: () => ({ ...pos }), stage };
  }

  function avatarEl(user, withDot) {
    const a = el('div', 'avatar');
    a.style.background = user.color || '#89b4fa';
    if (user.id != null) a.dataset.profile = user.id;
    if (user.avatar) {
      a.classList.add('has-img');
      a.append(avatarImgEl(state.server + user.avatar, user.avatarPos));
    } else {
      a.textContent = (displayName(user) || '?')[0].toUpperCase();
    }
    if (withDot) a.append(el('span', 'dot ' + dotClass(presenceOf(user))));
    return a;
  }

  function serverBadgeEl(s) {
    const span = el('span', 'rail-glyph');
    span.textContent = s.icon || (s.name || '?').trim().slice(0, 2).toUpperCase();
    return span;
  }

  function serverUnread(s) {
    let n = 0, mention = false;
    for (const ch of state.channels) {
      if (ch.serverId !== s.id) continue;
      const key = `c:${ch.id}`;
      n += state.unread[key] || 0;
      if (state.mentions[key]) mention = true;
    }
    return { n, mention };
  }

  // server emoji / sticker lookup
  function serverEmojis(srv, kind) { return (srv?.emojis || []).filter((e) => !kind || e.kind === kind); }
  function findCustomEmoji(srv, name) {
    const nm = String(name || '').toLowerCase();
    if (srv) return (srv.emojis || []).find((e) => e.kind === 'emoji' && e.name === nm) || null;
    for (const s of state.servers) { const hit = (s.emojis || []).find((e) => e.kind === 'emoji' && e.name === nm); if (hit) return { ...hit, _srv: s }; }
    return null;
  }
  function emojiImg(e) {
    const img = document.createElement('img');
    img.className = 'custom-emoji'; img.src = state.server + e.url; img.alt = ':' + e.name + ':'; img.title = ':' + e.name + ':';
    return img;
  }

  // ---------- views, rooms & calls ----------
  const dmRoomKey = (a, b) => `dm:${Math.min(a, b)}:${Math.max(a, b)}`;
  const groupRoomKey = (gid) => `g:${gid}`;
  const channelRoomKey = (cid) => `c:${cid}`;
  const viewOfMessage = (m) => (m.channelId != null ? { type: 'c', id: m.channelId } : m.groupId != null ? { type: 'g', id: m.groupId } : { type: 'd', id: m.fromId === state.me.id ? m.toId : m.fromId });
  const viewKeyOfMessage = (m) => keyOf(viewOfMessage(m));
  const urlFor = (v) => (v.type === 'c' ? `/api/channels/${v.id}/messages` : v.type === 'g' ? `/api/groups/${v.id}/messages` : `/api/dm/${v.id}/messages`);
  const getMessage = (id) => (state.view ? (state.cache[keyOf(state.view)] || []).find((m) => m.id === id) : null);
  function roomLabel(room) {
    if (!room) return '';
    if (room.startsWith('c:')) { const ch = channelById(Number(room.slice(2))); return ch ? '#' + ch.name : 'voice channel'; }
    if (room.startsWith('g:')) { const g = groupById(Number(room.slice(2))); return g?.name || 'group call'; }
    if (room.startsWith('dm:')) { const parts = room.slice(3).split(':').map(Number); const other = parts.find((id) => id !== state.me?.id); return 'Call with ' + (displayName(userById(other)) || 'friend'); }
    return room;
  }
  function roomKind(room) {
    if (!room) return '';
    if (room.startsWith('c:')) return 'voice channel';
    if (room.startsWith('g:')) return 'group call';
    return 'direct call';
  }
  function voiceMembers(room) {
    if (!room) return [];
    if (room.startsWith('c:')) return state.voiceState[room.slice(2)] || [];
    return state.voiceState[room] || [];
  }
  function roomForView(v) {
    if (!v) return null;
    if (v.type === 'c') { const ch = channelById(v.id); if (ch?.type === 'voice') return channelRoomKey(ch.id); return null; }
    if (v.type === 'd') return dmRoomKey(state.me.id, v.id);
    if (v.type === 'g') return groupRoomKey(v.id);
    return null;
  }

  const absUrl = (u) => (!u ? '' : /^https?:\/\//i.test(u) ? u : state.server + u);
  const pad2 = (n) => String(n).padStart(2, '0');
  function fmtClock(ts) {
    const d = new Date(ts);
    if (state.settings.clock24 === false) {
      const h = d.getHours();
      return (h % 12 || 12) + ':' + pad2(d.getMinutes()) + ' ' + (h < 12 ? 'AM' : 'PM');
    }
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtTime(ts) {
    const d = new Date(ts);
    if (d.toDateString() === new Date().toDateString()) return fmtClock(ts);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + fmtClock(ts);
  }
  function fmtDay(ts) {
    const d = new Date(ts), today = new Date();
    const y = new Date(); y.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
  }
  function fmtSize(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(1) + ' MB';
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.append(ta); ta.select();
      try { document.execCommand('copy'); } catch { /* nothing else to try */ }
      ta.remove();
    }
  }

  // ---------- rich text: markdown-lite, mentions, code blocks ----------
  const KW = {
    js: 'break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield async await true false null undefined interface type enum implements private public protected readonly abstract as namespace declare',
    py: 'and as assert async await break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return try while with yield True False self end do then begin unless module',
    sh: 'if then else elif fi for while do done case esac function in echo cd export sudo ls cat grep git npm npx node python pip return exit set unset local true false mkdir rm cp mv curl',
    c: 'auto break case char class const continue default do double else enum extern float for func fn go goto if import int interface let long match mod mut new null nil package private protected public pub return short signed sizeof static struct switch this throw try type typedef union unsigned use using var virtual void volatile while where impl trait true false string bool defer range select chan map namespace override final',
    sql: 'select from where insert into values update set delete create table alter drop index join left right inner outer on group by order having limit offset and or not null as distinct union primary key foreign references default integer text int varchar like in is exists case when then else end count sum avg min max',
    yaml: 'true false null yes no on off',
    json: 'true false null',
    lua: 'and break do else elseif end false for function goto if in local nil not or repeat return then true until while',
    css: '', html: ''
  };
  const KW_SETS = {};
  const kwSet = (fam) => (KW_SETS[fam] ||= new Set(KW[fam].split(' ').filter(Boolean)));
  const ALIAS = {
    js: 'js', javascript: 'js', jsx: 'js', mjs: 'js', ts: 'js', tsx: 'js', typescript: 'js', node: 'js', json: 'json',
    py: 'py', python: 'py', rb: 'py', ruby: 'py',
    sh: 'sh', bash: 'sh', zsh: 'sh', shell: 'sh', powershell: 'sh', ps1: 'sh', bat: 'sh', cmd: 'sh',
    c: 'c', cpp: 'c', 'c++': 'c', cs: 'c', csharp: 'c', java: 'c', go: 'c', rust: 'c', rs: 'c', kotlin: 'c', swift: 'c', php: 'c', dart: 'c',
    sql: 'sql', css: 'css', scss: 'css', html: 'html', xml: 'html', yaml: 'yaml', yml: 'yaml', toml: 'yaml', ini: 'yaml', lua: 'lua'
  };
  const COMMENT_RE = {
    js: /\/\/[^\n]*|\/\*[\s\S]*?\*\//, c: /\/\/[^\n]*|\/\*[\s\S]*?\*\//, css: /\/\*[\s\S]*?\*\//,
    py: /#[^\n]*/, sh: /#[^\n]*/, yaml: /#[^\n]*/, sql: /--[^\n]*|\/\*[\s\S]*?\*\//, lua: /--[^\n]*/,
    html: /<!--[\s\S]*?-->/, json: /(?!)/
  };
  const STR_RE = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/;
  const NUM_RE = /\b0x[\da-f]+\b|\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b/;
  const ID_RE = /[A-Za-z_$][\w$]*/;
  const TOKEN_RES = {};
  const tokenRe = (fam) => (TOKEN_RES[fam] ||= new RegExp('(' + COMMENT_RE[fam].source + ')|(' + STR_RE.source + ')|(' + NUM_RE.source + ')|(' + ID_RE.source + ')', 'gi'));

  function highlight(code, lang) {
    const frag = document.createDocumentFragment();
    const fam = ALIAS[(lang || '').toLowerCase()];
    if (!fam || code.length > 20000) { frag.append(code); return frag; }
    const re = tokenRe(fam);
    re.lastIndex = 0;
    const kw = kwSet(fam);
    let last = 0, m;
    const put = (text, cls) => { if (cls) frag.append(el('span', cls, text)); else frag.append(text); };
    while ((m = re.exec(code))) {
      if (m.index > last) frag.append(code.slice(last, m.index));
      last = m.index + m[0].length;
      if (m[1] !== undefined) put(m[0], 't-com');
      else if (m[2] !== undefined) put(m[0], 't-str');
      else if (m[3] !== undefined) put(m[0], 't-num');
      else {
        const w = m[4];
        if (kw.has(fam === 'sql' ? w.toLowerCase() : w)) put(w, 't-kw');
        else if (code[last] === '(') put(w, 't-fn');
        else if (/^[A-Z][a-z]/.test(w) && (fam === 'js' || fam === 'c' || fam === 'py')) put(w, 't-type');
        else put(w);
      }
    }
    if (last < code.length) frag.append(code.slice(last));
    return frag;
  }

  function codeBlock(code, lang) {
    const box = el('div', 'code');
    const head = el('div', 'code-head');
    head.append(el('span', '', lang || 'text'));
    const btn = el('button');
    btn.type = 'button';
    btn.dataset.copy = '1';
    btn.append(icon('copy'), el('span', '', 'copy'));
    head.append(btn);
    const pre = el('pre');
    pre.dir = 'ltr';
    const c = el('code');
    if (pluginOn('lineNumbers') && code.includes('\n')) {
      box.classList.add('line-nums');
      const lines = code.split('\n');
      lines.forEach((line, i) => {
        const span = el('span', 'cl');
        span.append(highlight(line, lang));
        c.append(span);
        if (i < lines.length - 1) c.append('\n');
      });
    } else c.append(highlight(code, lang));
    pre.append(c);
    box.append(head, pre);
    return box;
  }

  function inline(text, parent, srv) {
    const re = /(`[^`\n]+`)|(\*\*[^*\n]+?\*\*)|(~~[^~\n]+?~~)|(\|\|[^|\n]+?\|\|)|(\*[^*\s][^*\n]*?\*)|(https?:\/\/[^\s<]+)|(@[\w.-]{2,24})|(:([a-z0-9_+-]{2,24}):)/gi;
    let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) parent.append(text.slice(last, m.index));
      last = m.index + m[0].length;
      const tok = m[0];
      if (m[1]) parent.append(el('code', '', tok.slice(1, -1)));
      else if (m[2]) { const b = el('strong'); inline(tok.slice(2, -2), b, srv); parent.append(b); }
      else if (m[3]) { const s = el('s'); inline(tok.slice(2, -2), s, srv); parent.append(s); }
      else if (m[4]) { const sp = el('span', 'spoiler'); inline(tok.slice(2, -2), sp, srv); sp.title = 'Click to reveal'; parent.append(sp); }
      else if (m[5]) { const i = el('em'); inline(tok.slice(1, -1), i, srv); parent.append(i); }
      else if (m[6]) {
        let url = tok, tail = '';
        const trim = url.match(/[.,;:!?)\]]+$/);
        if (trim) { tail = trim[0]; url = url.slice(0, -tail.length); }
        const a = el('a', '', url);
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        parent.append(a);
        const embed = linkEmbed(url, srv);
        if (embed) parent.append(embed);
        if (tail) parent.append(tail);
      } else if (m[7]) {
        const name = tok.slice(1).replace(/[.-]+$/, '');
        const special = /^(everyone|here)$/i.test(name);
        const u = special ? null : findUserByName(name);
        if (u || special) {
          const sp = el('span', 'mention' + (special || u.id === state.me?.id ? ' me' : ''), '@' + (u ? u.username : name.toLowerCase()));
          if (u) sp.dataset.user = u.id;
          parent.append(sp);
          const rest = tok.slice(1 + name.length);
          if (rest) parent.append(rest);
        } else parent.append(tok);
      } else if (m[8]) {
        const name = m[9].toLowerCase();
        const ce = findCustomEmoji(srv, name);
        if (ce) parent.append(emojiImg(ce));
        else if (SHORTCODES[name]) parent.append(SHORTCODES[name]);
        else parent.append(tok);
      }
    }
    if (last < text.length) parent.append(text.slice(last));
  }

  function imageExtUrl(url) {
    try { const p = new URL(url, 'http://x').pathname; return /\.(png|jpe?g|gif|webp|apng|bmp|svg)$/i.test(p); } catch { return false; }
  }
  function youtubeId(url) {
    const m = String(url || '').match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i);
    return m ? m[1] : '';
  }
  function linkEmbed(url, srv) {
    if (pluginOn('ytEmbed')) {
      const id = youtubeId(url);
      if (id) {
        const box = el('div', 'md-img-embed');
        const f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0';
        f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        f.loading = 'lazy';
        f.title = 'YouTube video';
        f.style.cssText = 'width:min(360px,100%);aspect-ratio:16/9;height:auto;border:0;border-radius:6px;display:block;background:#000';
        box.append(f);
        return box;
      }
    }
    if (pluginOn('imageEmbed') && imageExtUrl(url)) {
      const box = el('div', 'md-img-embed');
      const img = el('img');
      img.src = url; img.alt = ''; img.loading = 'lazy';
      img.dataset.lightbox = url; img.dataset.name = '';
      box.append(img);
      return box;
    }
    return null;
  }

  function renderBlocks(text, parent, srv) {
    const lines = text.split('\n');
    const extras = pluginOn('mdExtras');
    let buf = [], quote = [];
    const flushText = () => { if (!buf.length) return; const d = el('div', 'tb'); inline(buf.join('\n'), d, srv); parent.append(d); buf = []; };
    const flushQuote = () => { if (!quote.length) return; const q = el('blockquote'); inline(quote.join('\n'), q, srv); parent.append(q); quote = []; };
    for (const line of lines) {
      if (/^>\s?/.test(line)) { flushText(); quote.push(line.replace(/^>\s?/, '')); continue; }
      flushQuote();
      if (extras) {
        let m;
        if ((m = line.match(/^(#{1,3})\s+(.+)$/))) {
          flushText();
          const h = el('div', m[1].length === 1 ? 'md-h' : 'md-h2');
          inline(m[2], h, srv);
          parent.append(h);
          continue;
        }
        if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) { flushText(); parent.append(el('hr', 'md-hr')); continue; }
        if ((m = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/))) {
          flushText();
          const done = m[1].toLowerCase() === 'x';
          const task = el('div', 'md-task' + (done ? ' done' : ''));
          const box = el('span', 'box' + (done ? ' done' : ''), done ? '✓' : '');
          const txt = el('span');
          inline(m[2], txt, srv);
          task.append(box, txt);
          parent.append(task);
          continue;
        }
      }
      buf.push(line);
    }
    flushText(); flushQuote();
  }

  function renderRich(text, srv) {
    const frag = document.createDocumentFragment();
    const fence = /```(?:([\w+#-]+)\n)?([\s\S]*?)```/g;
    let last = 0, m;
    const segment = (s, before, after) => {
      if (before) s = s.replace(/^\n/, '');
      if (after) s = s.replace(/\n$/, '');
      if (s) renderBlocks(s, frag, srv || null);
    };
    while ((m = fence.exec(text))) {
      segment(text.slice(last, m.index), last > 0, true);
      frag.append(codeBlock(m[2].replace(/^\n/, '').replace(/\n$/, ''), m[1] || ''));
      last = m.index + m[0].length;
    }
    segment(text.slice(last), last > 0, false);
    return frag;
  }

  const mentionsMe = (content) => !!state.me && new RegExp('@(' + escapeRe(state.me.username) + '|everyone|here)(?![\\w.-])', 'i').test(content || '');

  // ---------- login ----------
  let registering = false;

  function setRegistering(on) {
    registering = on;
    $('#inviteRow').classList.toggle('hidden', !on);
    $('#loginSubmit').textContent = on ? 'Create account' : 'Log in';
    $('#loginToggle').textContent = on ? 'Already have an account? Log in' : 'New here? Create an account';
    $('#loginPass').autocomplete = on ? 'new-password' : 'current-password';
    $('#loginError').textContent = '';
  }

  function rememberServer(server) {
    let list = [];
    try { list = JSON.parse(localStorage.getItem('meowcord.servers') || '[]'); } catch { /* ignore */ }
    list = [server, ...list.filter((s) => s !== server)].slice(0, 5);
    localStorage.setItem('meowcord.servers', JSON.stringify(list));
  }

  async function submitLogin(e) {
    e.preventDefault();
    const err = $('#loginError');
    err.textContent = '';
    const server = normalizeServer($('#loginServer').value);
    if (!server) { err.textContent = 'enter the server address'; return; }
    state.server = server;
    state.token = '';
    $('#loginSubmit').disabled = true;
    try {
      const ping = await api('/api/ping');
      state.serverVersion = ping.version || '';
    } catch {
      err.textContent = 'cannot reach the server at that address';
      $('#loginSubmit').disabled = false;
      return;
    }
    try {
      const body = { username: $('#loginUser').value.trim(), password: $('#loginPass').value };
      if (registering) body.invite = $('#loginInvite').value.trim();
      const data = await api(registering ? '/api/register' : '/api/login', { method: 'POST', json: body });
      state.token = data.token;
      state.admin = !!data.admin;
      state.actor = data.actor || null;
      localStorage.setItem('meowcord.server', server);
      localStorage.setItem('meowcord.token', data.token);
      localStorage.setItem('meowcord.user', body.username);
      rememberServer(server);
      await startApp(data.user);
    } catch (ex) {
      err.textContent = ex.message;
    } finally {
      $('#loginSubmit').disabled = false;
    }
  }

  async function tryAutoLogin() {
    const server = lsGet('server');
    const token = lsGet('token');
    $('#loginServer').value = server || '';
    $('#loginUser').value = lsGet('user') || '';
    let history = [];
    try { history = JSON.parse(localStorage.getItem('meowcord.servers') || '[]'); } catch { /* ignore */ }
    $('#serverHistory').replaceChildren(...history.map((s) => { const o = el('option'); o.value = s; return o; }));
    const firstRun = !server && !token && !lsGet('user');
    if (!server || !token) {
      // first time on this device: open the sign-up page right away
      setRegistering(firstRun);
      if (firstRun && !$('#loginServer').value) $('#loginServer').value = history[0] || 'http://localhost:3000';
      return;
    }
    state.server = server;
    state.token = token;
    try {
      const [{ user, admin, actor }, ping] = await Promise.all([api('/api/me'), api('/api/ping')]);
      state.serverVersion = ping.version || '';
      state.admin = !!admin;
      state.actor = actor || null;
      localStorage.setItem('meowcord.server', server);
      localStorage.setItem('meowcord.token', token);
      await startApp(user);
    } catch {
      state.token = '';
    }
  }

  // Tear down everything tied to the signed-in user (socket, caches, drafts) without touching the DOM shell.
  function teardownSession() {
    leaveVoice();
    if (state.socket) state.socket.disconnect();
    state.socket = null;
    state.view = null;
    state.cache = {}; state.unread = {}; state.mentions = {}; state.lastRead = {}; state.divider = {}; state.atEnd = {};
    state.panel = null; state.replyTo = null; state.editing = null;
    state.servers = []; state.activeServer = null; state.lastChannelFor = {}; state.profileCard = null;
    state.searchQuery = ''; state.typing = {}; state.noMore = {}; state.drafts = {};
    state.groups = new Map(); state.friends = { friends: [], incoming: [], outgoing: [] }; state.relations = { blocked: [], muted: [] };
    state.callRing = null; state.forwardMsgId = null; state.editingGroup = null; state.trivia = null; state.gifCache = {};
    state.ss = { serverId: null, tab: 'overview', editRole: null, memberRoles: null }; state.autoIdled = false; state.friendsTab = 'all';
    state.online = new Set(); state.adminUsers = [];
    localStorage.removeItem('meowcord.drafts');
    localStorage.removeItem('meowcord.lastview');
  }

  function logout() {
    teardownSession();
    state.token = '';
    state.me = null;
    state.admin = false;
    state.actor = null;
    localStorage.removeItem('meowcord.token');
    localStorage.removeItem('hangout.token');
    renderActingBar();
    document.title = 'Meowcord';
    $('#app').classList.add('hidden');
    $('#login').classList.remove('hidden');
    $('#loginPass').value = '';
    setRegistering(false);
    closeOverlays();
  }

  // Boot a fresh session (own account, another account, or back to the admin account) with a token from the server.
  async function switchSession(data) {
    teardownSession();
    closeOverlays();
    state.token = data.token;
    state.me = null;
    state.admin = !!data.admin;
    state.actor = data.actor || null;
    localStorage.setItem('meowcord.token', data.token);
    localStorage.setItem('meowcord.user', data.user.username);
    await startApp(data.user);
  }

  // ---------- admin: use any account ----------
  function renderActingBar() {
    const bar = $('#actingBar');
    if (!bar) return;
    bar.textContent = '';
    if (!state.me || !state.actor) { bar.classList.add('hidden'); return; }
    bar.append(el('span', '', `Acting as @${state.me.username} · signed in as @${state.actor.username}`));
    const back = el('button', '', 'Return to my account'); back.type = 'button';
    back.onclick = returnToAdmin;
    bar.append(back);
    bar.classList.remove('hidden');
  }

  async function returnToAdmin() {
    try {
      const data = await api('/api/admin/return', { method: 'POST' });
      await switchSession(data);
      toast(`Back to @${data.user.username}`, 2200);
    } catch (ex) { toast(ex.message); }
  }

  async function openAccountsDialog() {
    if (!state.admin) return;
    let users;
    try { users = await api('/api/admin/users'); } catch (ex) { toast(ex.message); return; }
    state.adminUsers = users;
    $('#accountsSearch').value = '';
    renderAccountsList();
    $('#accountsDialog').classList.remove('hidden');
    setTimeout(() => $('#accountsSearch').focus(), 0);
  }
  function closeAccountsDialog() { $('#accountsDialog').classList.add('hidden'); }

  function renderAccountsList() {
    const ul = $('#accountsList');
    ul.textContent = '';
    const q = ($('#accountsSearch').value || '').trim().toLowerCase();
    const list = (state.adminUsers || []).filter((u) => !q || (u.username + ' ' + (u.displayName || '')).toLowerCase().includes(q));
    if (!list.length) { ul.append(el('li', 'p-empty', 'No accounts match')); return; }
    for (const u of list) {
      const li = el('li');
      const ic = el('span', 'p-ic'); ic.append(icon('user'));
      const tags = [u.current ? 'current account' : (u.online ? 'online' : 'offline')];
      if (u.admin) tags.push('admin');
      li.append(ic, el('span', '', '@' + u.username), el('span', 'p-kind', tags.join(' · ')));
      if (u.current) li.style.cursor = 'default';
      else li.onclick = () => { closeAccountsDialog(); impersonateUser(u); };
      ul.append(li);
    }
  }

  async function impersonateUser(u) {
    const adminName = state.actor?.username || state.me.username;
    const ok = await openModal({
      title: 'Use another account',
      text: `Continue as @${u.username}? You can go back to @${adminName} at any time from the banner at the top of the screen.`,
      okLabel: `Continue as @${u.username}`
    });
    if (!ok) return;
    try {
      const data = await api('/api/admin/impersonate', { method: 'POST', json: { userId: u.id } });
      await switchSession(data);
      toast(`Now using @${data.user.username}`, 2200);
    } catch (ex) { toast(ex.message); }
  }

  // ---------- app start ----------
  function setUsers(list) {
    state.users = new Map(list.map((u) => [u.id, u]));
    if (state.me) { const mine = state.users.get(state.me.id); if (mine) state.me = mine; }
  }

  function applyUnread(data) {
    state.unread = {}; state.mentions = {}; state.lastRead = {};
    for (const kind of ['c', 'd', 'g']) {
      for (const [id, v] of Object.entries(data[kind] || {})) { state.unread[`${kind}:${id}`] = v.n; state.mentions[`${kind}:${id}`] = v.m || 0; }
      for (const [id, last] of Object.entries(data.last?.[kind] || {})) state.lastRead[`${kind}:${id}`] = last;
    }
  }

  const persistActiveServer = () => localStorage.setItem('meowcord.activeServer', state.activeServer == null ? 'home' : String(state.activeServer));

  function upsertChannel(ch) {
    const i = state.channels.findIndex((c) => c.id === ch.id);
    if (i >= 0) state.channels[i] = ch; else state.channels.push(ch);
  }

  function applyServerJoined(server, channels) {
    const i = state.servers.findIndex((s) => s.id === server.id);
    if (i >= 0) state.servers[i] = server;
    else { state.servers.push(server); state.servers.sort((a, b) => a.id - b.id); }
    for (const ch of channels || []) upsertChannel(ch);
  }

  function defaultViewForActive() {
    if (state.activeServer == null) return null;
    const chans = state.channels.filter((c) => c.serverId === state.activeServer);
    const last = state.lastChannelFor[state.activeServer];
    return chans.find((c) => c.type === 'text' && c.id === last) || chans.find((c) => c.type === 'text') || null;
  }

  // Clear the current conversation but stay in the active server (or Home)
  function setViewEmpty() {
    if (state.view) { state.drafts[keyOf(state.view)] = $('#composerInput').value; saveDrafts(); }
    state.view = null;
    state.replyTo = null; state.editing = null;
    localStorage.removeItem('meowcord.lastview');
    renderReplyBar();
    $('#composerInput').value = ''; $('#composerInput').disabled = false; autosize();
    renderSidebar(); refreshMembers(); renderHeader(); renderTyping(); renderMessages(); updateBanner(); updateTitle(); renderStatus();
    $('#composerInput').blur();
  }

  function openDefaultView(opts = {}) {
    const v = defaultViewForActive();
    if (v) openView({ type: 'c', id: v.id }, opts);
    else setViewEmpty();
  }

  function removeServerLocal(id) {
    if (!serverById(id)) return;
    for (const ch of state.channels.filter((c) => c.serverId === id)) {
      delete state.cache[`c:${ch.id}`]; delete state.unread[`c:${ch.id}`]; delete state.mentions[`c:${ch.id}`];
      if (voice.room === 'c:' + ch.id) leaveVoice();
    }
    state.channels = state.channels.filter((c) => c.serverId !== id);
    state.servers = state.servers.filter((s) => s.id !== id);
    delete state.lastChannelFor[id];
    if (state.activeServer === id) {
      state.activeServer = state.servers[0]?.id ?? null;
      persistActiveServer();
      openDefaultView({ noFocus: true });
    }
    renderSidebar(); refreshMembers(); updateTitle();
  }

  async function fetchGroups() {
    try {
      const list = await api('/api/groups');
      state.groups = new Map(list.map((g) => [g.id, g]));
      return list;
    } catch { return null; }
  }
  async function fetchFriends() { try { state.friends = await api('/api/friends'); } catch { /* keep old */ } }
  async function fetchRelations() { try { state.relations = await api('/api/relations'); } catch { /* keep old */ } }

  async function refreshGroups() {
    if (!state.me) return;
    const list = await fetchGroups();
    if (!list) return;
    const viewing = state.view?.type === 'g' ? state.view.id : null;
    for (const g of list) {
      const key = `g:${g.id}`;
      if (g.id === viewing && document.hasFocus()) { state.unread[key] = 0; state.mentions[key] = 0; }
      else state.unread[key] = g.unread || 0;
    }
    renderSidebar();
    if (state.view?.type === 'g') {
      if (!groupById(state.view.id)) { toast('This group is gone'); openDefaultView({ noFocus: true }); return; }
      renderHeader();
      if (state.panel === 'pins') loadPins();
    }
    updateTitle();
  }

  async function startApp(me) {
    state.me = me;
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    renderMe();
    renderActingBar();
    const [users, servers, channels, unread, groups, friends, relations, notify] = await Promise.all([
      api('/api/users'), api('/api/servers'), api('/api/channels'), api('/api/unread'),
      api('/api/groups').catch(() => []),
      api('/api/friends').catch(() => ({ friends: [], incoming: [], outgoing: [] })),
      api('/api/relations').catch(() => ({ blocked: [], muted: [] })),
      api('/api/notify').catch(() => ({ server: {}, channel: {} }))
    ]);
    setUsers(users);
    state.servers = servers;
    state.channels = channels;
    state.groups = new Map(groups.map((g) => [g.id, g]));
    state.friends = friends;
    state.relations = relations;
    state.notify = notify || { server: {}, channel: {} };
    applyUnread(unread);
    state.panel = state.settings.showSide ? state.settings.panel || 'members' : null;
    if (isMobileLayout()) state.panel = null; // on phones the members/search panel only opens on demand

    const savedSrv = localStorage.getItem('meowcord.activeServer');
    state.activeServer = null;
    if (savedSrv === null) { if (servers.length) state.activeServer = servers[0].id; }
    else if (savedSrv !== 'home') { const n = Number(savedSrv); if (servers.some((s) => s.id === n)) state.activeServer = n; }

    connectSocket();
    renderSidebar();
    setPanel(state.panel, { persist: false });
    renderStatus();
    updateTitle();
    const saved = localStorage.getItem('meowcord.lastview');
    let start = null;
    if (saved) {
      const [t, id] = saved.split(':'); const n = Number(id);
      if (t === 'c' && channelById(n)) start = { type: 'c', id: n };
      if (t === 'd' && state.users.has(n) && n !== me.id) start = { type: 'd', id: n };
      if (t === 'g' && state.groups.has(n)) start = { type: 'g', id: n };
      if (t === 'f') start = { type: 'f', id: 0 };
    }
    if (start?.type === 'c' && savedSrv === 'home') start = null;
    if (!start) {
      const first = defaultViewForActive();
      if (first) start = { type: 'c', id: first.id };
    }
    if (start) openView(start);
    else { renderHeader(); renderMessages(); updateBanner(); updateTitle(); }
    startPresenceLoop();
    emitPluginEvent('app:ready', { me: state.me });
    if (state.pendingInvite) { const code = state.pendingInvite; state.pendingInvite = null; setTimeout(() => joinServer(code), 350); }
    setTimeout(drainDeepLinks, 400);
  }

  function renderMe() {
    const me = state.me;
    const old = $('#meAvatar');
    const fresh = avatarEl(me, false);
    fresh.id = 'meAvatar';
    if (old) old.replaceWith(fresh); else $('#userBar').prepend(fresh);
    $('#meName').textContent = displayName(me);
    const stEl = $('#meStatus');
    stEl.textContent = '';
    const p = presenceOf(me);
    if (me.status) stEl.append(el('span', '', me.status));
    else stEl.append(el('span', 'presence-label', presenceLabel(p)));
    stEl.title = me.status ? `${me.status} (${presenceLabel(p)})` : presenceLabel(p);
  }

  // ---------- connection ----------
  function setConn(c) { state.conn = c; renderStatus(); if (state.me) renderMe(); }

  function pingNow() {
    if (!state.socket?.connected) { state.ping = null; renderStatus(); return; }
    const t0 = performance.now();
    state.socket.timeout(3000).emit('ping:check', (err) => {
      state.ping = err ? null : Math.round(performance.now() - t0);
      renderStatus();
    });
  }
  setInterval(pingNow, 5000);

  async function resync() {
    try {
      const [users, servers, channels, unread, groups, friends, relations, notify] = await Promise.all([
        api('/api/users'), api('/api/servers'), api('/api/channels'), api('/api/unread'),
        api('/api/groups').catch(() => null), api('/api/friends').catch(() => null), api('/api/relations').catch(() => null),
        api('/api/notify').catch(() => null)
      ]);
      setUsers(users); state.servers = servers; state.channels = channels; applyUnread(unread);
      if (notify) state.notify = notify;
      if (groups) state.groups = new Map(groups.map((g) => [g.id, g]));
      if (friends) state.friends = friends;
      if (relations) state.relations = relations;
      if (state.activeServer != null && !serverById(state.activeServer)) state.activeServer = servers[0]?.id ?? null;
      renderSidebar(); refreshMembers(); renderHeader(); renderCallStage(); renderVoicePanel();
      const v = state.view;
      if (v) {
        const key = keyOf(v);
        if (v.type === 'c' && !channelById(v.id)) { toast('This channel is gone'); openDefaultView({ noFocus: true }); return; }
        if (v.type === 'g' && !groupById(v.id)) { toast('This group is gone'); openDefaultView({ noFocus: true }); return; }
        if (v.type === 'f') { renderMessages({ preserve: true }); return; }
        if (v.type === 'd' && !state.users.has(v.id)) { setViewEmpty(); return; }
        if (state.atEnd[key] !== false) {
          state.cache[key] = await api(urlFor(v));
          state.noMore[key] = state.cache[key].length < 50;
          renderMessages({ stickBottom: true });
          markRead();
        }
      }
    } catch { /* the next reconnect will try again */ }
  }

  function refreshPresenceViews() {
    renderSidebar(); refreshMembers();
    if (state.view?.type === 'f') renderMessages({ preserve: true });
    if (state.profileCard) drawProfileCard();
  }

  function connectSocket() {
    if (state.socket) state.socket.disconnect();
    const socket = io(state.server, { auth: { token: state.token } });
    state.socket = socket;
    let first = true;
    setConn('connecting');

    socket.on('connect', () => { setConn('connected'); if (!first) resync(); first = false; pingNow(); });
    socket.on('connect_error', (err) => {
      if (err.message === 'unauthorized') { toast('Session expired, please log in again'); logout(); }
      else setConn('offline');
    });
    socket.on('disconnect', () => { setConn('offline'); if (voice.room) leaveVoice(); });
    socket.io.on('reconnect_attempt', () => setConn('reconnecting'));

    socket.on('presence', (ids) => { state.online = new Set(ids || []); refreshPresenceViews(); });

    socket.on('server:joined', ({ server, channels }) => {
      const known = !!serverById(server.id);
      applyServerJoined(server, channels);
      if (!known && server.ownerId !== state.me.id) toast(`You joined ${server.name}`);
      renderSidebar(); refreshMembers();
      if (state.view?.type === 'c' && channelById(state.view.id)?.serverId === server.id) renderHeader();
    });
    socket.on('server:updated', (server) => {
      const i = state.servers.findIndex((s) => s.id === server.id);
      if (i < 0) return;
      state.servers[i] = server;
      renderSidebar(); refreshMembers();
      if (state.activeServer === server.id) renderHeader();
      if (state.ss.serverId === server.id && !$('#serverSettings').classList.contains('hidden')) renderServerSettings();
      if (state.view?.type === 'd' && state.profileCard) drawProfileCard();
    });
    socket.on('server:removed', (payload) => {
      const { id, reason, serverName } = payload || {};
      const name = serverName || serverById(id)?.name || 'that server';
      if (reason === 'kicked') toast(`You were kicked from ${name}`, 5000);
      else if (reason === 'banned') toast(`You were banned from ${name}`, 5000);
      else if (serverById(id)) toast(`You left ${name}`);
      if (state.ss.serverId === id) closeServerSettings();
      removeServerLocal(id);
    });
    socket.on('server:deleted', ({ id }) => {
      if (serverById(id)) toast(`${serverById(id).name} was deleted`);
      if (state.ss.serverId === id) closeServerSettings();
      removeServerLocal(id);
    });

    socket.on('channel:created', (ch) => {
      upsertChannel(ch);
      renderSidebar();
      if (state.view?.type === 'c' && state.view.id === ch.id) renderHeader();
    });
    socket.on('channel:updated', (ch) => {
      upsertChannel(ch);
      renderSidebar(); renderHeader(); renderStatus();
      if (state.view?.type === 'c' && state.view.id === ch.id && state.panel === 'pins') loadPins();
    });
    socket.on('channel:deleted', ({ id }) => {
      state.channels = state.channels.filter((c) => c.id !== id);
      delete state.cache[`c:${id}`]; delete state.unread[`c:${id}`]; delete state.mentions[`c:${id}`];
      if (voice.room === `c:${id}`) leaveVoice();
      if (state.view?.type === 'c' && state.view.id === id) {
        toast('This channel was deleted');
        openDefaultView({ noFocus: true });
      }
      renderSidebar(); updateTitle();
    });

    socket.on('message:new', (msg) => onIncoming(msg, { type: 'c', id: msg.channelId }));
    socket.on('dm:new', (msg) => onIncoming(msg, { type: 'd', id: msg.fromId === state.me.id ? msg.toId : msg.fromId }));
    socket.on('group:new', (msg) => onIncoming(msg, { type: 'g', id: msg.groupId }));
    socket.on('message:update', onMessageUpdate);
    socket.on('message:delete', onMessageDelete);
    socket.on('user:updated', onUserUpdated);

    socket.on('group:created', () => { refreshGroups(); });
    socket.on('groups:updated', () => { refreshGroups(); });
    socket.on('group:updated', (g) => {
      const prev = groupById(g.id);
      if (!prev) { refreshGroups(); return; }
      state.groups.set(g.id, { ...prev, ...g, lastMessage: prev.lastMessage, unread: prev.unread });
      renderSidebar();
      if (state.view?.type === 'g' && state.view.id === g.id) { renderHeader(); renderMessages({ preserve: true }); }
      if (state.panel === 'members') refreshMembers();
    });
    socket.on('group:removed', ({ id, name }) => {
      if (!groupById(id)) return;
      state.groups.delete(id);
      delete state.cache[`g:${id}`]; delete state.unread[`g:${id}`]; delete state.mentions[`g:${id}`];
      if (voice.room === `g:${id}`) leaveVoice();
      if (state.view?.type === 'g' && state.view.id === id) {
        toast(`You are no longer in ${name || 'that group'}`);
        setViewEmpty();
      }
      renderSidebar(); updateTitle();
    });
    socket.on('friends:updated', async () => { await fetchFriends(); renderSidebar(); if (state.view?.type === 'f') renderMessages({ preserve: true }); if (state.profileCard) drawProfileCard(); });
    socket.on('relations:updated', async () => {
      await fetchRelations();
      renderSidebar(); refreshMembers();
      if (state.view?.type === 'f') renderMessages({ preserve: true });
      if (state.view?.type === 'd') { renderHeader(); renderMessages({ preserve: true }); }
      if (state.profileCard) drawProfileCard();
    });
    socket.on('user:moderated', async ({ serverName, minutes }) => {
      toast(`You are timed out in ${serverName || 'a server'} for ${minutes} minute${minutes === 1 ? '' : 's'}`, 6000);
      try { state.servers = await api('/api/servers'); } catch { /* next resync will refresh */ }
      renderSidebar(); refreshMembers(); renderHeader();
      if (state.ss.serverId && !$('#serverSettings').classList.contains('hidden')) renderServerSettings();
    });

    socket.on('read:sync', ({ kind, target }) => {
      const key = `${kind}:${target}`;
      state.unread[key] = 0; state.mentions[key] = 0;
      renderSidebar(); refreshMembers(); updateTitle();
    });

    socket.on('typing', ({ userId, username, channelId, groupId, toUserId }) => {
      if (userId === state.me.id) return;
      let key = null;
      if (channelId != null) key = `c:${channelId}`;
      else if (groupId != null) key = `g:${groupId}`;
      else if (toUserId != null) key = `d:${userId}`;
      if (!key) return;
      state.typing[key] = state.typing[key] || {};
      clearTimeout(state.typing[key][userId]?.timer);
      state.typing[key][userId] = {
        name: state.users.get(userId)?.displayName || username,
        timer: setTimeout(() => { delete state.typing[key]?.[userId]; renderTyping(); }, 3000)
      };
      renderTyping();
    });

    socket.on('voice:state', (vs) => {
      state.voiceState = vs || {};
      if (voice.stageRequests.length) {
        const list = voiceMembers(voice.room);
        voice.stageRequests = voice.stageRequests.filter((r) => list.some((m) => m.userId === r.userId && m.audience));
      }
      renderSidebar(); renderVoicePanel(); renderCallStage();
    });
    socket.on('voice:signal', onVoiceSignal);
    socket.on('voice:peer-left', ({ socketId, room, closed }) => {
      if (closed && voice.room === room) { toast('This voice channel was closed'); leaveVoice(); return; }
      closePeer(socketId);
      renderCallStage();
    });
    socket.on('voice:peer-joined', ({ room, userId }) => {
      if (room === voice.room && userId !== state.me?.id && pluginOn('joinSounds')) softChime();
    });
    socket.on('watch:sync', applyWatchSync);
    socket.on('call:incoming', (ring) => ringIncoming(ring));
    socket.on('notify:updated', (payload) => {
      if (payload && typeof payload === 'object') { state.notify = payload; renderSidebar(); }
    });
    socket.on('voice:notice', ({ text } = {}) => { if (text) toast(String(text), 2600); });
    socket.on('soundboard:play', (payload) => { if (payload?.sound) { playSound(payload.sound); showSoundToast(payload.sound, payload.from); } });
    socket.on('stage:request', (req) => {
      if (!req || !voice.room) return;
      if (!voice.stageRequests.some((r) => r.socketId === req.socketId)) voice.stageRequests.push({ socketId: req.socketId, userId: req.userId });
      renderCallStage();
    });
    socket.on('stage:request-resolved', ({ socketId }) => {
      voice.stageRequests = voice.stageRequests.filter((r) => r.socketId !== socketId);
      renderCallStage();
    });
    socket.on('stage:requested', () => toast('Hand raised — a speaker will let you in shortly', 2400));
    socket.on('stage:promoted', () => {
      voice.audience = false; voice.speakingRequested = false; voice.muted = false;
      toast('You are now a speaker 🎤', 2400);
      syncAudio(); applyVoiceFlags(); renderCallStage();
    });
    socket.on('stage:denied', () => { voice.speakingRequested = false; toast('The speakers declined your request for now', 2400); });
    socket.on('stage:audience', () => { voice.audience = true; voice.muted = true; syncAudio(); applyVoiceFlags(); renderCallStage(); });
  }

  function updateMessageAuthor(m, u) {
    if (!m.author) return;
    if (m.fromId === u.id) {
      const serverMsg = m.channelId != null;
      m.author = {
        ...m.author,
        username: u.username,
        displayName: serverMsg ? m.author.displayName : (u.displayName || ''),
        color: serverMsg ? m.author.color : u.color,
        avatar: serverMsg ? m.author.avatar : (u.avatar || null),
        roles: m.author.roles || []
      };
    }
    if (m.replyTo?.author?.id === u.id) {
      m.replyTo.author = { ...m.replyTo.author, username: u.username, displayName: serverMsgName(m), avatar: m.replyTo.author.avatar };
    }
  }
  function serverMsgName(m) { return m.channelId != null ? m.author.displayName : (state.users.get(m.fromId)?.displayName || ''); }

  function onUserUpdated(u) {
    const prev = state.users.get(u.id);
    state.users.set(u.id, { ...prev, ...u });
    if (u.id === state.me.id) { state.me = state.users.get(u.id); renderMe(); renderStatus(); }
    for (const list of Object.values(state.cache)) {
      for (const m of list) updateMessageAuthor(m, u);
      for (const m of list) if (m.forwarded?.from?.id === u.id) m.forwarded.from = { ...m.forwarded.from, username: u.username, avatar: u.avatar || null };
    }
    for (const g of state.groups.values()) {
      if (g.lastMessage?.from_id === u.id) g.lastMessage = { ...g.lastMessage, displayName: u.displayName || u.username };
    }
    renderSidebar(); refreshMembers(); renderHeader();
    if (state.view?.type === 'f') renderMessages({ preserve: true });
    else if (state.view) renderMessages({ preserve: true });
    if (state.profileCard?.userId === u.id) drawProfileCard();
  }

  // ---------- messages: state ----------
  function onIncoming(msg, view) {
    const key = keyOf(view);
    const mine = msg.fromId === state.me.id;
    const viewing = state.view && keyOf(state.view) === key;
    if (state.typing[key]?.[msg.fromId]) { clearTimeout(state.typing[key][msg.fromId].timer); delete state.typing[key][msg.fromId]; }
    if (view.type === 'g') {
      const g = groupById(view.id);
      if (g) {
        state.groups.set(g.id, { ...g, lastMessage: { content: msg.content, created_at: msg.createdAt, from_id: msg.fromId } });
        if (!viewing) renderSidebar();
      }
    }
    if (viewing) {
      if (state.atEnd[key] === false) { updateBanner(); renderTyping(); }
      else {
        (state.cache[key] ||= []).push(msg);
        appendOne(msg);
        renderTyping();
        if (!mine) { if (!document.hasFocus()) countUnread(key, msg); maybeNotify(msg, view); }
        markRead();
      }
      return;
    }
    if (state.cache[key] && state.atEnd[key] !== false) state.cache[key].push(msg);
    if (!mine) { countUnread(key, msg); maybeNotify(msg, view); }
  }

  function countUnread(key, msg) {
    if (state.view && keyOf(state.view) === key && document.hasFocus()) return;
    if (key.startsWith('c:')) { const eff = effectiveNotify({ type: 'c', id: Number(key.slice(2)) }); if (eff.mode === 'none') return; }
    state.unread[key] = (state.unread[key] || 0) + 1;
    if (mentionsMe(msg.content) || key.startsWith('d:')) state.mentions[key] = (state.mentions[key] || 0) + 1;
    renderSidebar(); refreshMembers(); updateTitle();
  }

  function onMessageUpdate(msg) {
    const key = viewKeyOfMessage(msg);
    const list = state.cache[key];
    if (list) { const i = list.findIndex((m) => m.id === msg.id); if (i >= 0) list[i] = msg; }
    if (state.view && keyOf(state.view) === key) {
      replaceRow(msg);
      if (state.panel === 'pins') loadPins();
    }
  }

  function onMessageDelete({ id, channelId, groupId, fromId, toId }) {
    const key = channelId != null ? `c:${channelId}` : groupId != null ? `g:${groupId}` : `d:${fromId === state.me.id ? toId : fromId}`;
    const list = state.cache[key];
    if (list) state.cache[key] = list.filter((m) => m.id !== id);
    if (state.replyTo?.id === id) { state.replyTo = null; renderReplyBar(); }
    if (state.view && keyOf(state.view) === key) {
      renderMessages({ preserve: true });
      if (state.panel === 'pins') loadPins();
    }
  }

  let readTimer = null;
  function markRead() {
    clearTimeout(readTimer);
    readTimer = setTimeout(() => {
      const v = state.view;
      if (!v || !document.hasFocus() || !state.socket?.connected) return;
      if (v.type === 'f') return;
      const key = keyOf(v);
      const list = state.cache[key];
      if (!list?.length || state.atEnd[key] === false) return;
      const lastId = list[list.length - 1].id;
      const changed = (state.lastRead[key] || 0) < lastId || state.unread[key] || state.mentions[key];
      if (!changed) return;
      state.lastRead[key] = Math.max(state.lastRead[key] || 0, lastId);
      state.unread[key] = 0; state.mentions[key] = 0;
      state.socket.emit('read', { kind: v.type, target: v.id, lastId });
      renderSidebar(); refreshMembers(); updateTitle();
    }, 250);
  }

  function updateTitle() {
    const total = Object.values(state.unread).reduce((a, b) => a + b, 0);
    document.title = (total ? `(${total > 99 ? '99+' : total}) ` : '') + 'Meowcord';
  }

  // ---------- phone navigation drawer ----------
  function setMobileNav(open) {
    const on = !!open;
    document.body.classList.toggle('nav-open', on);
    $('#mobileNavBtn')?.setAttribute('aria-expanded', String(on));
    if (on) { hideMenu(); closePopover(); closeProfileCard(); }
  }
  function closeMobileNav() {
    if (document.body.classList.contains('nav-open')) setMobileNav(false);
  }

  // ---------- messages: views ----------
  async function openView(view, opts = {}) {
    closeMobileNav();
    const key = keyOf(view);
    const same = !!state.view && keyOf(state.view) === key;
    if (same && !opts.around) { if (!opts.noFocus && view.type !== 'f' && !isMobileLayout()) $('#composerInput').focus(); return; }
    if (state.view) state.drafts[keyOf(state.view)] = $('#composerInput').value;
    if (!same) {
      state.divider[key] = state.unread[key] > 0 && state.lastRead[key] !== undefined ? state.lastRead[key] : null;
      state.unread[key] = 0; state.mentions[key] = 0;
    }
    // the rail and sidebar always follow what is on screen
    if (view.type === 'c') {
      const ch = channelById(view.id);
      if (ch?.serverId != null) {
        state.activeServer = ch.serverId;
        state.lastChannelFor[ch.serverId] = ch.id;
      }
    } else {
      state.activeServer = null;
    }
    persistActiveServer();
    state.view = view;
    localStorage.setItem('meowcord.lastview', key);
    state.replyTo = null; state.editing = null;
    renderReplyBar();
    const input = $('#composerInput');
    input.value = state.drafts[key] || '';
    const vch = view.type === 'c' ? channelById(view.id) : null;
    const blocked = view.type === 'd' && isBlockedByMe(view.id);
    input.disabled = view.type === 'f' || blocked || !!(vch && isChannelLockedForMe(vch));
    autosize();
    renderSidebar(); refreshMembers(); renderHeader(); renderTyping(); updateTitle(); renderStatus(); renderCallStage();
    if (pluginRuntime.loaded.size) emitPluginEvent('view:open', view);
    if (state.panel === 'pins') loadPins();
    if (state.panel === 'members') refreshMembers();
    if (state.panel === 'search') renderSearchScope();
    if (!opts.noFocus && !input.disabled && !isMobileLayout()) input.focus();
    if (view.type === 'f') { renderMessages(); return; }
    try {
      if (opts.around) {
        const r = await api(`${urlFor(view)}?around=${opts.around}`);
        state.cache[key] = r.messages; state.noMore[key] = r.atStart; state.atEnd[key] = r.atEnd;
      } else {
        const list = await api(urlFor(view));
        state.cache[key] = list; state.noMore[key] = list.length < 50; state.atEnd[key] = true;
      }
    } catch (ex) {
      toast(ex.message);
      state.cache[key] = []; state.atEnd[key] = true;
    }
    if (state.view && keyOf(state.view) === key) {
      renderMessages({ forceBottom: !opts.around });
      if (opts.around) scrollToMessage(opts.around);
      updateBanner();
      markRead();
    }
  }

  // Switch between servers (id) or Home / direct messages (null)
  function switchServer(id, opts = {}) {
    if (state.activeServer === id) {
      if (id == null && state.view) setViewEmpty();
      return;
    }
    state.activeServer = id;
    persistActiveServer();
    if (id == null) {
      if (state.view?.type === 'd') {
        renderSidebar(); refreshMembers(); renderHeader(); renderTyping(); updateBanner(); renderStatus();
        return;
      }
      setViewEmpty();
      return;
    }
    if (state.view?.type === 'c' && channelById(state.view.id)?.serverId === id) {
      renderSidebar(); refreshMembers(); renderHeader(); renderStatus();
      return;
    }
    openDefaultView({ noFocus: opts.noFocus });
  }

  async function jumpTo(view, id) {
    const key = keyOf(view);
    if (state.view && keyOf(state.view) === key && state.cache[key]?.some((m) => m.id === id)) { scrollToMessage(id); return; }
    await openView(view, { around: id });
  }

  function scrollToMessage(id) {
    const row = $('#messages').querySelector(`.msg[data-id="${id}"]`);
    if (!row) return;
    row.scrollIntoView({ block: 'center' });
    row.classList.remove('flash');
    void row.offsetWidth;
    row.classList.add('flash');
    setTimeout(() => row.classList.remove('flash'), 1900);
  }

  async function jumpLatest() {
    const v = state.view;
    if (!v) return;
    const key = keyOf(v);
    try {
      const list = await api(urlFor(v));
      state.cache[key] = list; state.noMore[key] = list.length < 50; state.atEnd[key] = true;
      state.divider[key] = null;
      renderMessages({ forceBottom: true });
      updateBanner();
      markRead();
    } catch (ex) { toast(ex.message); }
  }

  function updateBanner() {
    const hide = !state.view || state.atEnd[keyOf(state.view)] !== false;
    $('#banner').classList.toggle('hidden', hide);
  }

  async function loadOlder() {
    const key = keyOf(state.view);
    const list = state.cache[key];
    if (!list || !list.length || state.noMore[key] || loadOlder.busy) return;
    loadOlder.busy = true;
    try {
      const older = await api(`${urlFor(state.view)}?before=${list[0].id}`);
      if (older.length < 50) state.noMore[key] = true;
      state.cache[key] = older.concat(list);
      renderMessages({ keepPosition: true });
    } catch (ex) { toast(ex.message); }
    finally { loadOlder.busy = false; }
  }

  async function loadNewer() {
    const key = keyOf(state.view);
    const list = state.cache[key];
    if (!list || !list.length || state.atEnd[key] !== false || loadNewer.busy) return;
    loadNewer.busy = true;
    try {
      const r = await api(`${urlFor(state.view)}?after=${list[list.length - 1].id}`);
      state.cache[key] = list.concat(r.messages);
      state.atEnd[key] = r.atEnd;
      renderMessages({ preserve: true });
      updateBanner();
      if (r.atEnd) markRead();
    } catch (ex) { toast(ex.message); }
    finally { loadNewer.busy = false; }
  }

  // ---------- messages: rendering ----------
  function renderHeader() {
    const crumb = $('#crumb');
    crumb.textContent = '';
    const v = state.view;
    const srv = activeServerObj();
    const vc = v?.type === 'c' ? channelById(v.id) : null;
    $('#tabVoice').classList.toggle('hidden', !(vc && vc.type === 'voice'));
    $('#tabCall').classList.toggle('hidden', !(v && (v.type === 'd' || v.type === 'g')));
    $('#tabGroup').classList.toggle('hidden', !(v && v.type === 'g'));
    if (vc && vc.type === 'voice') {
      $('#tabVoice').title = voice.room === channelRoomKey(vc.id) ? 'Leave voice' : 'Join voice';
      $('#tabVoice').classList.toggle('on', voice.room === channelRoomKey(vc.id));
    }
    applyVcLayout();
    crumb.append(el('span', 'root', srv ? srv.name : 'direct messages'), el('span', 'sep', '/'));
    const topic = $('#topic');
    const input = $('#composerInput');
    if (!v) {
      crumb.append(el('span', 'crumb-empty', srv ? 'channels' : 'home'));
      topic.textContent = srv ? 'Pick a channel on the left, or make a new one with +' : 'Pick a friend on the left to start a conversation';
      input.placeholder = srv ? 'Pick a channel to start chatting' : 'Pick a conversation to start chatting';
      input.disabled = true;
      return;
    }
    input.disabled = false;
    if (v.type === 'c') {
      const ch = vc;
      crumb.append(el('span', '', '#' + (ch?.name || '?')));
      const locked = !!ch && isChannelLockedForMe(ch);
      if (locked) {
        const until = srv?.members?.[state.me.id]?.timeoutUntil || 0;
        topic.textContent = 'You are timed out in this server' + (until ? ' until ' + new Date(until).toLocaleTimeString() : '');
        input.placeholder = 'You are timed out — you cannot send messages right now';
        input.disabled = true;
      } else {
        topic.textContent = ch?.topic || '';
        input.placeholder = 'Message #' + (ch?.name || '');
      }
    } else if (v.type === 'g') {
      const g = groupById(v.id);
      const ic = el('span', 'g-crumb-icon');
      if (g?.icon && /^\/uploads\//.test(g.icon)) { const img = document.createElement('img'); img.src = state.server + g.icon; img.alt = ''; ic.append(img); }
      else ic.textContent = g?.icon || '👥';
      crumb.append(ic, el('span', '', g?.name || 'Group'));
      const n = (g?.memberIds || []).length;
      topic.textContent = `${n} member${n === 1 ? '' : 's'} · group DM`;
      input.placeholder = 'Message ' + (g?.name || 'group');
    } else if (v.type === 'f') {
      crumb.append(el('span', '', 'Friends'));
      topic.textContent = 'Manage friends, requests and blocked users';
      input.placeholder = 'Pick a friend to start chatting';
      input.disabled = true;
    } else {
      const u = userById(v.id);
      const who = u ? displayName(u) : '?';
      const at = el('span', '', '@' + who);
      if (u?.displayName) at.title = '@' + u.username;
      crumb.append(at);
      const blocked = isBlockedByMe(v.id);
      topic.textContent = blocked ? 'blocked' : (u?.status || (u ? presenceLabel(presenceOf(u)) : 'offline'));
      if (blocked) {
        input.placeholder = `You blocked ${who} — unblock them to send messages`;
        input.disabled = true;
      } else input.placeholder = 'Message @' + who;
    }
  }

  function dayEl(ts) { return el('div', 'day', fmtDay(ts)); }
  function newLineEl() { return el('div', 'newline', 'new'); }

  function snippetOf(text) { return (text || '').replace(/```[\s\S]*?```/g, '[code]').replace(/```[\s\S]*$/, '[code]').replace(/\s+/g, ' ').trim(); }

  function replyRefEl(r) {
    const d = el('div', 'reply-ref');
    if (r.deleted) { d.append(el('span', 'snip', 'The original message was deleted')); d.style.cursor = 'default'; return d; }
    d.dataset.jump = r.id;
    const who = el('span', 'who uc', displayName(r.author));
    who.style.setProperty('--uc', r.author.color);
    who.title = '@' + r.author.username;
    d.append(who, el('span', 'snip', snippetOf(r.content) || (r.hasAttachment ? 'attachment' : '')));
    return d;
  }

  // voice-note attachments: a compact player with a play button, clickable waveform and time
  function vnFmt(sec) { sec = Math.max(0, Math.round(Number(sec) || 0)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function voiceNoteEl(att) {
    const wrap = el('div', 'voice-note');
    const url = state.server + att.url;
    const audio = new Audio(); audio.preload = 'metadata'; audio.src = url;
    try { applyAudioOutput(audio); } catch { /* optional */ }
    const btn = el('button', 'vn-play'); btn.type = 'button'; btn.title = 'Play voice message'; btn.setAttribute('aria-label', 'Play voice message'); btn.append(icon('play'));
    const body = el('div', 'vn-body');
    const bars = el('div', 'vn-bars');
    // deterministic pseudo-random heights from the file name so every voice note has its own shape
    let seed = 7;
    for (let i = 0; i < 32; i++) { seed = (seed * 9301 + 49297) % 233280; const h = 22 + Math.round((seed / 233280) * 78); const b = el('i'); b.style.height = h + '%'; bars.append(b); }
    const row = el('div', 'vn-meta');
    const knownDur = Number(att.duration) || 0;
    const time = el('span', 'vn-cur', '0:00');
    const dur = el('span', 'vn-dur', knownDur ? vnFmt(knownDur) : '');
    const dl = el('a', 'vn-dl', 'Download'); dl.href = url; dl.download = (att.name || 'voice-message') + '.webm'; dl.target = '_blank'; dl.rel = 'noopener';
    row.append(time, el('span', 'vn-sep', '/'), dur, el('span', 'vn-grow'), dl);
    body.append(bars, row);
    wrap.append(btn, body);
    const setPlaying = (on) => { wrap.classList.toggle('playing', on); btn.textContent = ''; btn.append(icon(on ? 'pause' : 'play')); btn.title = on ? 'Pause' : 'Play voice message'; };
    const totalDur = () => (isFinite(audio.duration) && audio.duration > 0 ? audio.duration : knownDur);
    const paint = () => {
      const d = totalDur();
      const p = d ? Math.min(1, audio.currentTime / d) : 0;
      const on = Math.round(p * 32);
      [...bars.children].forEach((b, i) => b.classList.toggle('on', i < on));
      time.textContent = vnFmt(audio.currentTime);
    };
    audio.addEventListener('loadedmetadata', () => { if (isFinite(audio.duration) && audio.duration > 0) dur.textContent = vnFmt(audio.duration); paint(); });
    audio.addEventListener('play', () => setPlaying(true));
    audio.addEventListener('pause', () => setPlaying(false));
    audio.addEventListener('ended', () => { setPlaying(false); audio.currentTime = 0; paint(); });
    audio.addEventListener('timeupdate', paint);
    audio.addEventListener('error', () => { wrap.classList.add('broken'); dur.textContent = 'unavailable'; });
    btn.onclick = () => {
      if (audio.paused) {
        // only one voice note plays at a time
        document.querySelectorAll('.voice-note audio').forEach((a) => { if (a !== audio) a.pause(); });
        audio.play().catch(() => toast('Could not play this voice message'));
      } else audio.pause();
    };
    bars.onclick = (e) => {
      const d = totalDur();
      if (!d) return;
      const r = bars.getBoundingClientRect();
      audio.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d;
      paint();
    };
    bars.title = 'Click to seek';
    return wrap;
  }

  function attachmentEl(att) {
    const wrap = el('div', 'attach');
    const url = state.server + att.url;
    if (att.type && att.type.startsWith('image/')) {
      const img = el('img');
      img.src = url; img.alt = att.name; img.loading = 'lazy';
      img.dataset.lightbox = url; img.dataset.name = att.name;
      wrap.append(img);
    } else if (att.type && att.type.startsWith('video/')) {
      const v = el('video'); v.src = url; v.controls = true; v.preload = 'metadata'; wrap.append(v);
    } else if (att.type && att.type.startsWith('audio/')) {
      wrap.append(voiceNoteEl(att));
    } else {
      const f = el('div', 'file');
      const link = el('a', '', att.name);
      link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      f.append(link, el('span', 'meta', fmtSize(att.size || 0)));
      wrap.append(f);
    }
    return wrap;
  }

  function reactionsEl(m) {
    const box = el('div', 'reactions');
    for (const r of m.reactions) {
      const mine = r.users.includes(state.me.id);
      const b = el('button', 'react' + (mine ? ' mine' : ''), `${r.emoji} ${r.users.length}`);
      b.type = 'button';
      b.dataset.react = r.emoji;
      b.title = r.users.map(userName).join(', ');
      box.append(b);
    }
    return box;
  }

  function stickerEl(m) {
    const wrap = el('div', 'sticker-msg');
    const s = m.sticker || {};
    if (s.url) {
      const img = document.createElement('img');
      img.src = state.server + s.url; img.alt = ':' + (s.name || 'sticker') + ':';
      img.dataset.lightbox = state.server + s.url; img.dataset.name = s.name || 'sticker';
      wrap.append(img);
    } else wrap.append(el('div', 'big-emoji', s.emoji || ''));
    return wrap;
  }
  function gifEl(m) {
    const g = m.gif || {};
    const url = absUrl(g.preview || g.url), full = absUrl(g.url);
    if (!url) return el('div');
    const wrap = el('div', 'gif-msg');
    const img = el('img'); img.src = url; img.alt = g.title || 'GIF'; img.loading = 'lazy';
    img.dataset.lightbox = full; img.dataset.name = g.title || 'GIF';
    wrap.append(img);
    if (g.title) wrap.append(el('div', 'gif-title', g.title));
    return wrap;
  }
  function pollEl(m) {
    const p = m.poll || {};
    const opts = p.options || [];
    const counts = opts.map((_, i) => (p.votes?.[i] || []).length);
    const total = counts.reduce((a, b) => a + b, 0) || 0;
    const myVote = (i) => (p.votes?.[i] || []).includes(state.me.id);
    const votedAny = (p.votes || []).some((v) => v.includes(state.me.id));
    const box = el('div', 'poll');
    const q = el('div', 'poll-q'); q.append(icon('poll'), el('span', '', p.question || 'Poll'));
    box.append(q);
    opts.forEach((label, i) => {
      const n = counts[i];
      const pct = total ? Math.round(n / total * 100) : 0;
      const b = el('button', 'poll-opt' + (myVote(i) ? ' voted' : ''));
      b.type = 'button';
      const fill = el('span', 'fill'); fill.style.width = pct + '%';
      b.append(fill, el('span', 'lbl', label), el('span', 'pct', `${pct}%`));
      if (myVote(i)) { const tk = el('span', 'tick'); tk.append(icon('check')); b.append(tk); }
      b.addEventListener('click', () => votePoll(m.id, i));
      box.append(b);
    });
    const foot = el('div', 'poll-foot');
    foot.append(el('span', '', `${total} vote${total === 1 ? '' : 's'}`));
    if (p.multiple) foot.append(el('span', '', 'multiple choice'));
    if (votedAny) foot.append(el('span', '', 'your vote is counted — click to change'));
    box.append(foot);
    return box;
  }
  function forwardHeadEl(m) {
    const f = m.forwarded || {};
    const d = el('div', 'fwd-head');
    d.title = 'Jump to the original message';
    d.append(icon('forward'), el('span', '', 'Forwarded from'), el('span', 'fwd-from', displayName(f.from || { username: '?' })));
    if (f.where) d.append(el('span', 'fwd-where', '· ' + f.where));
    d.dataset.jumpForward = String(m.id);
    return d;
  }
  function roleChipsFor(m, srv) {
    if (!srv || !srv.roles?.length || m.channelId == null) return null;
    const rs = memberRoles(srv, m.fromId);
    if (!rs.length) return null;
    const wrap = el('span', 'm-roles');
    for (const r of rs.slice(0, 2)) { const c = el('span', 'role-chip', r.name); c.style.setProperty('--uc', r.color || '#89b4fa'); wrap.append(c); }
    return wrap;
  }

  function toolsEl(m) {
    const mine = m.fromId === state.me.id;
    const t = el('div', 'tools');
    const add = (act, ic, title, cls) => {
      const b = el('button', cls); b.type = 'button'; b.dataset.act = act; b.title = title; b.setAttribute('aria-label', title); b.append(icon(ic)); t.append(b);
    };
    add('react', 'smile', 'Add reaction');
    add('reply', 'reply', 'Reply');
    if (mine) add('edit', 'edit', 'Edit');
    add('pin', 'pin', m.pinned ? 'Unpin' : 'Pin');
    if (m.content) add('copy', 'copy', 'Copy text');
    add('forward', 'forward', 'Forward');
    add('link', 'link', 'Copy message link');
    if (canModerateMessage(m)) add('delete', 'trash', 'Delete (hold Shift to skip the question)', 'danger');
    return t;
  }

  function editBoxEl(m) {
    const wrap = el('div');
    const ta = el('textarea', 'edit-box');
    ta.dir = 'auto'; ta.rows = 1;
    ta.value = state.editDraft ?? m.content;
    ta.addEventListener('input', () => { state.editDraft = ta.value; fit(ta); });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveEdit(m, ta.value); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelEdit(); }
    });
    wrap.append(ta, el('div', 'edit-hint', 'enter saves, esc cancels'));
    setTimeout(() => { fit(ta); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
    return wrap;
  }
  function fit(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 260) + 'px'; }

  function messageEl(m, grouped) {
    const mine = m.fromId === state.me.id;
    const row = el('div', 'msg' + (grouped ? ' grouped' : '') + (mine ? ' mine' : '') + (!mine && mentionsMe(m.content) ? ' mentioned' : ''));
    row.dataset.id = m.id;

    const srv = m.channelId != null ? serverOfChannel(channelById(m.channelId)) : null;

    const gut = el('div', 'gutter');
    const t = el('span', 't', fmtClock(m.createdAt));
    t.title = new Date(m.createdAt).toLocaleString();
    if (!grouped) gut.append(avatarEl(m.author, false));
    gut.append(t);

    const body = el('div', 'body');
    if (m.replyTo) body.append(replyRefEl(m.replyTo));
    if (m.forwarded) body.append(forwardHeadEl(m));
    if (!grouped) {
      const head = el('div', 'head');
      const name = el('span', 'author uc', displayName(m.author));
      name.style.setProperty('--uc', m.author.color);
      name.dataset.profile = m.author.id;
      name.title = '@' + m.author.username;
      head.append(name);
      const rc = roleChipsFor(m, srv); if (rc) head.append(rc);
      head.append(el('span', 'time', fmtTime(m.createdAt)));
      if (m.pinned) { const pm = el('span', 'pin-mark'); pm.title = 'Pinned'; pm.append(icon('pin')); head.append(pm); }
      body.append(head);
    } else if (m.pinned) {
      const pm = el('span', 'pin-mark'); pm.title = 'Pinned'; pm.append(icon('pin')); body.append(pm);
    }
    if (state.editing === m.id) body.append(editBoxEl(m));
    else if (m.content || m.editedAt) {
      const c = el('div', 'content');
      c.dir = 'auto';
      c.append(renderRich(m.content, srv));
      if (m.editedAt) { const ed = el('span', 'edited', ' (edited)'); ed.title = 'Edited ' + new Date(m.editedAt).toLocaleString(); c.append(ed); }
      body.append(c);
    }
    if (m.sticker) body.append(stickerEl(m));
    if (m.gif) body.append(gifEl(m));
    if (m.poll) body.append(pollEl(m));
    if (m.attachment) body.append(attachmentEl(m.attachment));
    if (m.reactions?.length) body.append(reactionsEl(m));

    row.append(gut, body);
    if (state.editing !== m.id) row.append(toolsEl(m));
    if (pluginRuntime.loaded.size) emitPluginEvent('message:render', m, row);
    return row;
  }

  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const canGroup = (prev, m) => state.settings.groupMessages !== false && !!prev && prev.fromId === m.fromId && m.createdAt - prev.createdAt < 5 * 60 * 1000 && !m.replyTo && sameDay(prev.createdAt, m.createdAt);

  function emptyEl() {
    const e = el('div', 'empty');
    e.append(el('pre', '', ' /\\_/\\\n( -.- )\n > ^ <'));
    if (!state.view) {
      if (state.activeServer == null) {
        e.append(el('div', 'empty-title', 'Your direct messages'));
        e.append(el('div', 'hint', 'Pick a friend on the left to start chatting. Join a server from the + button on the far left.'));
      } else {
        const srv = activeServerObj();
        e.append(el('div', 'empty-title', `${srv?.name || 'This server'} has no text channels yet`));
        e.append(el('div', 'hint', 'Use the + next to "text channels" in the sidebar to create the first one.'));
      }
      return e;
    }
    e.append(el('div', 'empty-title', 'No messages here yet.'));
    e.append(el('div', 'hint', 'Say hi, or send code with three backticks. Type /help for commands.'));
    return e;
  }

  function renderMessages({ stickBottom = false, forceBottom = false, keepPosition = false, preserve = false } = {}) {
    const box = $('#messages');
    const wasAtBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const prevHeight = box.scrollHeight, prevTop = box.scrollTop;
    box.textContent = '';
    if (!state.view) { box.append(emptyEl()); return; }
    if (state.view.type === 'f') { renderFriendsView(box); return; }
    const key = keyOf(state.view);
    const list = state.cache[key] || [];
    if (!list.length) { box.append(emptyEl()); return; }
    const frag = document.createDocumentFragment();
    const div = state.divider[key];
    let prev = null, dividerDone = false, afterDivider = false;
    for (const m of list) {
      const newDay = !prev || !sameDay(prev.createdAt, m.createdAt);
      if (newDay && state.settings.dateDividers !== false) frag.append(dayEl(m.createdAt));
      afterDivider = false;
      if (div != null && !dividerDone && m.id > div && m.fromId !== state.me.id) { frag.append(newLineEl()); dividerDone = true; afterDivider = true; }
      frag.append(messageEl(m, !afterDivider && !newDay && canGroup(prev, m)));
      prev = m;
    }
    box.append(frag);
    if (forceBottom || ((stickBottom || preserve) && wasAtBottom)) box.scrollTop = box.scrollHeight;
    else if (keepPosition) box.scrollTop = box.scrollHeight - prevHeight;
    else if (preserve) box.scrollTop = prevTop;
  }

  function appendOne(msg) {
    const box = $('#messages');
    const key = keyOf(state.view);
    const list = state.cache[key];
    const wasAtBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    box.querySelector('.empty')?.remove();
    const prev = list.length > 1 ? list[list.length - 2] : null;
    const newDay = !prev || !sameDay(prev.createdAt, msg.createdAt);
    if (newDay && state.settings.dateDividers !== false) box.append(dayEl(msg.createdAt));
    box.append(messageEl(msg, !newDay && canGroup(prev, msg)));
    if (wasAtBottom || msg.fromId === state.me.id) box.scrollTop = box.scrollHeight;
  }

  function replaceRow(msg) {
    const row = $('#messages').querySelector(`.msg[data-id="${msg.id}"]`);
    if (!row) return;
    row.replaceWith(messageEl(msg, row.classList.contains('grouped')));
  }

  function renderTyping() {
    const e = $('#typing');
    if (!state.view || state.settings.typing === false) { e.textContent = ''; return; }
    const names = Object.values(state.typing[keyOf(state.view)] || {}).map((t) => t.name);
    e.textContent = names.length === 0 ? '' : names.length === 1 ? `${names[0]} is typing…` : names.length === 2 ? `${names[0]} and ${names[1]} are typing…` : 'Several people are typing…';
  }

  function renderReplyBar() {
    const bar = $('#replyBar');
    bar.textContent = '';
    if (!state.replyTo) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    const b = el('b', 'uc', displayName(state.replyTo.author));
    b.style.setProperty('--uc', state.replyTo.author.color);
    b.title = '@' + state.replyTo.author.username;
    const x = el('button', 'icon-btn'); x.type = 'button'; x.title = 'Cancel reply'; x.setAttribute('aria-label', 'Cancel reply'); x.append(icon('x'));
    x.onclick = () => { state.replyTo = null; renderReplyBar(); $('#composerInput').focus(); };
    bar.append(el('span', '', 'replying to'), b, el('span', 'snip', state.replyTo.snippet), x);
  }

  // ---------- message actions ----------
  function startEdit(m) { state.editing = m.id; state.editDraft = undefined; replaceRow(m); }
  function cancelEdit() {
    const id = state.editing;
    state.editing = null; state.editDraft = undefined;
    const m = id && getMessage(id);
    if (m) replaceRow(m);
    $('#composerInput').focus();
  }
  function saveEdit(m, text) {
    if (text === m.content) { cancelEdit(); return; }
    if (!text.trim() && !m.attachment) { toast('A message cannot be empty. Use delete to remove it.'); return; }
    state.editing = null; state.editDraft = undefined;
    state.socket.timeout(8000).emit('message:edit', { id: m.id, content: text }, (err, res) => {
      if (err || res?.error) { toast('Could not edit: ' + (res?.error || 'timed out')); const cur = getMessage(m.id); if (cur) replaceRow(cur); }
    });
    replaceRow(m);
    $('#composerInput').focus();
  }
  function startReply(m) {
    state.replyTo = { id: m.id, author: m.author, snippet: snippetOf(m.content) || (m.attachment ? 'attachment' : '') };
    renderReplyBar();
    $('#composerInput').focus();
  }
  function toggleReaction(id, emoji) {
    state.socket.timeout(6000).emit('reaction:toggle', { id, emoji }, (err, res) => { if (err || res?.error) toast(res?.error || 'Could not react'); });
  }
  function togglePin(m) {
    state.socket.timeout(6000).emit('message:pin', { id: m.id, pinned: !m.pinned }, (err, res) => { if (err || res?.error) toast(res?.error || 'Could not pin'); });
  }
  async function deleteMessage(m, skipAsk) {
    if (!skipAsk && state.settings.confirmDelete !== false) {
      const ok = await askConfirm('Delete message', snippetOf(m.content).slice(0, 140) || 'This message has no text.');
      if (!ok) return;
    }
    state.socket.timeout(6000).emit('message:delete', { id: m.id }, (err, res) => { if (err || res?.error) toast(res?.error || 'Could not delete'); });
  }

  function handleAction(act, id, btn, ev) {
    const m = getMessage(id);
    if (!m) return;
    if (act === 'react') openEmojiPicker(btn.getBoundingClientRect(), (emoji) => toggleReaction(id, emoji));
    else if (act === 'reply') startReply(m);
    else if (act === 'edit') startEdit(m);
    else if (act === 'pin') togglePin(m);
    else if (act === 'copy') { copyText(m.content); toast('Copied', 1200); }
    else if (act === 'forward') openForwardDialog(m);
    else if (act === 'link') { copyText('meowcord://message/' + m.id); toast('Message link copied', 1600); }
    else if (act === 'delete') deleteMessage(m, ev?.shiftKey);
  }

  function messageMenu(ev, m) {
    const mine = m.fromId === state.me.id;
    const items = [
      { label: 'View profile', run: () => openProfileCard(m.author.id, { left: ev.clientX, top: ev.clientY, bottom: ev.clientY, right: ev.clientX }) },
      { label: 'Reply', run: () => startReply(m) },
      { label: 'Add reaction', run: () => openEmojiPicker({ left: ev.clientX, top: ev.clientY, bottom: ev.clientY, right: ev.clientX }, (e) => toggleReaction(m.id, e)) },
      { label: m.pinned ? 'Unpin message' : 'Pin message', run: () => togglePin(m) },
      { label: 'Forward message', run: () => openForwardDialog(m) },
      { label: 'Copy message link', run: () => { copyText('meowcord://message/' + m.id); toast('Message link copied', 1600); } }
    ];
    if (m.content) items.push({ label: 'Copy text', run: () => { copyText(m.content); toast('Copied', 1200); } });
    if (mine) items.push(null, { label: 'Edit message', run: () => startEdit(m) });
    if (canModerateMessage(m)) items.push({ label: 'Delete message', danger: true, run: () => deleteMessage(m, false) });
    showMenu(ev.clientX, ev.clientY, items);
  }

  function votePoll(id, optionIdx) {
    state.socket?.timeout(6000).emit('poll:vote', { id, optionIdx }, (err, res) => {
      if (err || res?.error) toast(res?.error || 'Could not vote');
    });
  }

  async function jumpToForwarded(m) {
    const orig = m?.forwarded?.originalId;
    if (orig == null) return;
    if (state.cache[keyOf(state.view)]?.some((x) => x.id === Number(orig))) { scrollToMessage(orig); return; }
    try {
      const { message, view } = await api('/api/messages/' + orig);
      await jumpTo(view, message.id);
    } catch (ex) { toast(ex.message); }
  }

  // ---------- sidebar ----------
  function badgeEl(key) {
    const n = state.unread[key];
    if (!n) return null;
    return el('span', 'badge' + (state.mentions[key] ? ' mention' : ''), n > 99 ? '99+' : String(n));
  }

  // server rail on the far left: Home (DMs) + one button per server + add button
  function renderRail() {
    const home = $('#railHome');
    home.classList.toggle('active', state.activeServer == null);
    const dmUnread = Object.keys(state.unread).reduce((n, k) => (k.startsWith('d:') || k.startsWith('g:') ? n + (state.unread[k] || 0) : n), 0);
    let hb = home.querySelector('.rail-badge');
    if (dmUnread > 0) {
      if (!hb) { hb = el('span', 'rail-badge'); home.append(hb); }
      hb.textContent = dmUnread > 99 ? '99+' : String(dmUnread);
    } else hb?.remove();
    // phone bottom tabs: unread badge on Messages + active section
    const mBadge = $('#mTabHomeBadge');
    if (mBadge) {
      mBadge.classList.toggle('hidden', !dmUnread);
      mBadge.textContent = dmUnread > 99 ? '99+' : String(dmUnread || '');
    }
    $('#mTabHome')?.classList.toggle('on', state.activeServer == null);
    $('#mTabServers')?.classList.toggle('on', state.activeServer != null);

    const list = $('#serverList');
    list.textContent = '';
    for (const s of state.servers) {
      const btn = el('button', 'rail-btn srv' + (state.activeServer === s.id ? ' active' : ''));
      btn.type = 'button';
      btn.title = s.name;
      btn.setAttribute('aria-label', s.name);
      btn.style.setProperty('--srv', s.color || '#89b4fa');
      btn.append(serverBadgeEl(s));
      const u = serverUnread(s);
      if (u.n > 0) btn.append(el('span', 'rail-badge' + (u.mention ? ' mention' : ''), u.n > 99 ? '99+' : String(u.n)));
      btn.onclick = () => switchServer(s.id);
      btn.oncontextmenu = (e) => { e.preventDefault(); serverMenu(e, s); };
      list.append(btn);
    }
  }

  function renderDmList() {
    const ul = $('#dmList');
    ul.textContent = '';
    const others = [...state.users.values()].filter((u) => u.id !== state.me.id);
    const weight = (u) => (state.unread[`d:${u.id}`] ? 2 : 0) + (state.online.has(u.id) ? 1 : 0) + (isFriend(u.id) ? 0.5 : 0);
    others.sort((a, b) => weight(b) - weight(a) || displayName(a).localeCompare(displayName(b)));
    $('#dmEmpty').classList.toggle('hidden', others.length > 0);
    for (const u of others) {
      const key = `d:${u.id}`;
      const p = presenceOf(u);
      const blocked = isBlockedByMe(u.id);
      const row = el('li', 'member dm' + (p === 'off' || p === 'invisible' ? ' offline' : '') + (blocked ? ' blocked' : '') + (state.view?.type === 'd' && state.view.id === u.id ? ' active' : ''));
      row.tabIndex = 0;
      row.append(avatarEl(u, true));
      const info = el('div', 'm-info');
      info.append(el('div', 'm-name', displayName(u) + (isFriend(u.id) ? ' ★' : '')));
      info.append(el('div', 'm-status', blocked ? 'blocked' : (u.status || (state.online.has(u.id) ? presenceLabel(p) : 'offline'))));
      row.append(info);
      const b = badgeEl(key); if (b) row.append(b);
      row.onclick = () => openView({ type: 'd', id: u.id });
      row.onkeydown = (e) => { if (e.key === 'Enter') row.click(); };
      row.oncontextmenu = (e) => { e.preventDefault(); dmMenu(e, u); };
      ul.append(row);
    }
  }

  function groupIconEl(g) {
    const ic = el('div', 'group-icon');
    ic.style.background = g.color || '#89b4fa';
    if (/^\/uploads\//.test(g.icon || '')) {
      const img = document.createElement('img');
      img.src = state.server + g.icon; img.alt = ''; img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
      ic.append(img);
    } else ic.textContent = g.icon || '👥';
    return ic;
  }

  function renderGroups() {
    const ul = $('#groupList');
    if (!ul) return;
    ul.textContent = '';
    const groups = [...state.groups.values()].sort((a, b) => (b.lastMessage?.created_at || 0) - (a.lastMessage?.created_at || 0) || a.id - b.id);
    for (const g of groups) {
      const key = `g:${g.id}`;
      const active = state.view?.type === 'g' && state.view.id === g.id;
      const row = el('li', 'member group' + (active ? ' active' : ''));
      row.tabIndex = 0;
      row.append(groupIconEl(g));
      const info = el('div', 'm-info');
      info.append(el('div', 'm-name', g.name || 'Group'));
      const lm = g.lastMessage;
      const sub = lm ? `${userName(lm.from_id)}: ${snippetOf(lm.content || '') || 'attachment'}` : `${(g.memberIds || []).length} members`;
      info.append(el('div', 'm-status', sub.slice(0, 48)));
      row.append(info);
      const b = badgeEl(key); if (b) row.append(b);
      row.onclick = () => openView({ type: 'g', id: g.id });
      row.onkeydown = (e) => { if (e.key === 'Enter') row.click(); };
      row.oncontextmenu = (e) => { e.preventDefault(); groupMenu(e, g); };
      ul.append(row);
    }
    if (!groups.length) ul.append(el('li', 'side-note', 'No group DMs yet. Use + to start one.'));
  }

  function renderSidebar() {
    if (!state.me) return;
    renderRail();
    const text = $('#textChannels'), vc = $('#voiceChannels'), catList = $('#categoryList');
    text.textContent = ''; vc.textContent = ''; catList.textContent = '';
    const srv = activeServerObj();
    const home = state.activeServer == null;
    const fb = $('#friendsBtn');
    fb.classList.toggle('active', state.view?.type === 'f');
    fb.title = 'Friends, pending requests and blocked users';
    const fbadge = $('#friendsBadge');
    fbadge.textContent = '';
    const incoming = state.friends?.incoming?.length || 0;
    if (incoming) fbadge.append(el('span', 'badge mention', incoming > 9 ? '9+' : String(incoming)));
    $('#homeDms').classList.toggle('hidden', !home);
    $('#serverChannels').classList.toggle('hidden', home);
    const headIcon = $('#serverHeaderIcon'), headName = $('#serverHeaderName'), headBtn = $('#serverHeaderBtn');
    if (home) {
      headIcon.textContent = '=^.^=';
      headIcon.style.background = '';
      headIcon.classList.add('brand-mark'); headIcon.classList.remove('brand-srv-icon');
      headName.textContent = 'meowcord';
      headBtn.classList.add('hidden');
      renderDmList();
      renderGroups();
      return;
    }
    headBtn.classList.remove('hidden');
    headIcon.textContent = srv?.icon || (srv?.name || '?').trim().slice(0, 2).toUpperCase();
    headIcon.classList.remove('brand-mark'); headIcon.classList.add('brand-srv-icon');
    headIcon.style.background = srv?.color || 'var(--accent)';
    headName.textContent = srv?.name || 'server';

    const sc = $('#serverChannels');
    if (sc.firstElementChild !== catList) sc.insertBefore(catList, sc.firstElementChild);

    for (const sec of document.querySelectorAll('#serverChannels > .section')) {
      if (sec.classList.contains('cat')) continue;
      const closed = !!state.settings.folded[sec.dataset.section];
      sec.classList.toggle('closed', closed);
      sec.querySelector('.fold').setAttribute('aria-expanded', String(!closed));
    }
    text.classList.toggle('hidden', !!state.settings.folded.text);
    vc.classList.toggle('hidden', !!state.settings.folded.voice);

    const canManage = hasPerm(srv, 'manageChannels');
    $('#addText').classList.toggle('hidden', !canManage);
    $('#addVoice').classList.toggle('hidden', !canManage);

    const channels = state.channels.filter((c) => c.serverId === state.activeServer);
    const cats = [...(srv?.categories || [])].sort((a, b) => (a.position || 0) - (b.position || 0) || a.id - b.id);
    const catIds = new Set(cats.map((c) => c.id));
    const uncat = channels.filter((c) => c.categoryId == null || !catIds.has(c.categoryId));
    for (const ch of uncat.filter((c) => c.type === 'text')) text.append(channelRowEl(ch, srv));
    for (const ch of uncat.filter((c) => c.type === 'voice')) vc.append(channelRowEl(ch, srv));
    if (!uncat.some((c) => c.type === 'text')) text.append(el('li', 'side-note', 'No uncategorized text channels.'));
    if (!uncat.some((c) => c.type === 'voice')) vc.append(el('li', 'side-note', 'No uncategorized voice channels.'));

    for (const cat of cats) {
      const foldKey = `cat:${cat.id}`;
      const closed = !!state.settings.folded[foldKey];
      const section = el('div', 'section cat' + (closed ? ' closed' : ''));
      const fold = el('button', 'fold');
      fold.type = 'button'; fold.setAttribute('aria-expanded', String(!closed));
      fold.append(el('span', 'caret'), el('span', '', cat.name));
      fold.onclick = () => { state.settings.folded[foldKey] = !state.settings.folded[foldKey]; saveSettings(); renderSidebar(); };
      section.append(fold);
      if (canManage) {
        const add = el('button', 'add cat-menu', '+'); add.type = 'button'; add.title = 'Add to category'; add.setAttribute('aria-label', 'Add to ' + cat.name);
        add.onclick = (e) => {
          e.stopPropagation();
          const r = add.getBoundingClientRect();
          showMenu(r.right + 4, r.bottom + 4, [
            { label: 'New text channel', run: () => createChannel('text', cat.id) },
            { label: 'New voice channel', run: () => createChannel('voice', cat.id) },
            { label: 'New stage channel', run: () => createChannel('stage', cat.id) },
            null,
            { label: 'Rename category', run: () => renameCategory(cat) },
            { label: 'Delete category', danger: true, run: () => deleteCategory(cat) }
          ]);
        };
        section.append(add);
      }
      section.oncontextmenu = (e) => { e.preventDefault(); categoryMenu(e, cat, srv); };
      const ul = el('ul', 'list cat-list' + (closed ? ' hidden' : ''));
      const list = channels.filter((c) => c.categoryId === cat.id).sort((a, b) => (a.position || 0) - (b.position || 0) || a.id - b.id);
      if (!list.length) ul.append(el('li', 'side-note', 'No channels in this category.'));
      for (const ch of list) ul.append(channelRowEl(ch, srv));
      catList.append(section, ul);
    }
    if (canManage) {
      const addCat = el('button', 'add-category', '+ new category'); addCat.type = 'button';
      addCat.onclick = () => createCategory(srv);
      catList.append(addCat);
    }
  }

  function channelNotifyIcon(ch) {
    const ov = channelNotifyOverride(ch.id) || serverNotifyOverride(ch.server_id);
    if (!ov) return null;
    const ind = el('span', 'ch-notify' + (ov.mode === 'none' ? ' muted' : ''));
    ind.append(icon(ov.mode === 'none' ? 'bellOff' : 'bell'));
    ind.title = ov.mode === 'none' ? 'Muted' + (ov.until ? ' for ' + muteLeft(ov.until) : '') : ov.mode === 'all' ? 'Notifies for all messages' : 'Notifies for @mentions only';
    return ind;
  }

  function channelRowEl(ch, srv) {
    const key = `c:${ch.id}`;
    if (ch.type === 'text') {
      const active = state.view?.type === 'c' && state.view.id === ch.id;
      const li = el('li', 'item' + (active ? ' active' : '') + (state.unread[key] ? ' unread' : ''));
      li.tabIndex = 0;
      li.append(icon('hash'), el('span', 'name', ch.name));
      const ni = channelNotifyIcon(ch); if (ni) li.append(ni);
      const b = badgeEl(key); if (b) li.append(b);
      const more = el('button', 'item-menu'); more.type = 'button'; more.title = 'Channel options'; more.setAttribute('aria-label', 'Channel options'); more.append(icon('more'));
      more.onclick = (e) => { e.stopPropagation(); channelMenu(e, ch); };
      li.append(more);
      li.onclick = () => openView({ type: 'c', id: ch.id });
      li.onkeydown = (e) => { if (e.key === 'Enter') li.click(); };
      li.oncontextmenu = (e) => { e.preventDefault(); channelMenu(e, ch); };
      return li;
    }
    const holder = el('li');
    const activeRoom = voice.room === `c:${ch.id}`;
    if (activeRoom) holder.className = 'voice-channel-active';
    const row = el('div', 'item item-voice' + (ch.stage ? ' item-stage' : '') + (activeRoom ? ' active' : '') + (state.unread[key] ? ' unread' : ''));
    row.tabIndex = 0;
    row.append(icon(ch.stage ? 'stage' : 'volume'), el('span', 'name', ch.name));
    if (ch.stage) { const tag = el('span', 'stage-tag', 'STAGE'); tag.title = 'Stage channel — listeners raise a hand to speak'; row.append(tag); }
    const ni = channelNotifyIcon(ch); if (ni) row.append(ni);
    const b = badgeEl(key); if (b) row.append(b);
    const vjoin = el('button', 'vjoin'); vjoin.type = 'button';
    vjoin.title = activeRoom ? 'Leave voice' : (ch.stage ? 'Join stage as listener' : 'Join voice'); vjoin.setAttribute('aria-label', vjoin.title);
    vjoin.append(icon(activeRoom ? 'phoneOff' : ch.stage ? 'hand' : 'phone'));
    vjoin.onclick = (e) => { e.stopPropagation(); if (voice.room === `c:${ch.id}`) leaveVoice(); else { openView({ type: 'c', id: ch.id }); joinVoice(ch.id); } };
    const more = el('button', 'item-menu'); more.type = 'button'; more.title = 'Channel options'; more.setAttribute('aria-label', 'Channel options'); more.append(icon('more'));
    more.onclick = (e) => { e.stopPropagation(); channelMenu(e, ch); };
    row.append(vjoin, more);
    row.onclick = () => openView({ type: 'c', id: ch.id });
    row.onkeydown = (e) => { if (e.key === 'Enter') row.click(); };
    row.oncontextmenu = (e) => { e.preventDefault(); channelMenu(e, ch); };
    holder.append(row);
    const members = state.voiceState[String(ch.id)] || [];
    if (members.length) {
      const ul = el('ul', 'voice-members');
      for (const info of members) {
        const u0 = userById(info.userId);
        if (!u0) continue;
        const mu = serverMemberUser(u0, srv);
        const mli = el('li', info.audience ? 'audience' : '');
        mli.dataset.uid = info.userId;
        mli.append(avatarEl(mu, false), el('span', 'n', displayName(mu)));
        if (info.audience) mli.append(el('span', 'vm-audience', 'listener'));
        if (info.screen) mli.append(el('span', 'vm-screen', '● LIVE'));
        if (info.deafened) mli.append(icon('headphonesOff'));
        else if (!info.audience && info.muted) mli.append(icon('micOff'));
        mli.onclick = () => openProfileCard(u0.id, mli.getBoundingClientRect());
        ul.append(mli);
      }
      holder.append(ul);
    }
    return holder;
  }

  function dmMenu(e, u) {
    const blocked = isBlockedByMe(u.id);
    const items = [];
    if (!blocked) {
      items.push({ label: 'Send message', run: () => openView({ type: 'd', id: u.id }) });
      items.push({ label: 'Start voice call', run: () => startDmCall(u.id) });
    }
    items.push({ label: 'View profile', run: () => openProfileCard(u.id, { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY, width: 0, height: 0 }) });
    items.push({ label: isMutedByMe(u.id) ? 'Unmute notifications' : 'Mute notifications', run: () => toggleMuteUser(u.id) });
    items.push({ label: localMuted(u.id) ? 'Unmute locally' : 'Mute locally', run: () => { toggleLocalMute(u.id); renderSidebar(); renderCallStage(); } });
    if (!blocked) {
      if (isFriend(u.id)) items.push({ label: 'Remove friend', run: () => unfriend(u.id) });
      else items.push({ label: 'Send friend request', run: () => sendFriendRequest(u.username) });
    }
    items.push(null, { label: blocked ? 'Unblock user' : 'Block user', danger: !blocked, run: () => toggleBlockUser(u.id) });
    items.push({ label: 'Copy username', run: () => { copyText(u.username); toast('Copied', 1200); } });
    showMenu(e.clientX, e.clientY, items);
  }

  // ---------- server actions ----------
  function applyServerUpdate(server) {
    if (!server) return;
    const i = state.servers.findIndex((s) => s.id === server.id);
    if (i >= 0) state.servers[i] = server;
    renderSidebar(); refreshMembers(); renderHeader();
    if (state.ss.serverId === server.id && !$('#serverSettings').classList.contains('hidden')) renderServerSettings();
    if (state.view?.type === 'c' && channelById(state.view.id)?.serverId === server.id) renderMessages({ preserve: true });
  }
  const serverFromRes = (res) => (res?.server || (res?.id && res?.inviteCode ? res : null));

  function serverMenu(e, srv) {
    const owner = isServerOwner(srv);
    const items = [
      { label: 'Invite people', run: () => openInviteDialog(srv.id) },
      { label: 'Copy invite code', run: () => { copyText(srv.inviteCode); toast('Invite code copied', 1600); } }
    ];
    if (hasAnyManage(srv)) items.push({ label: 'Server settings', run: () => openServerSettings(srv.id) });
    items.push({ label: 'Notifications', submenu: notifySubmenuItems('s', srv.id) });
    if (hasPerm(srv, 'manageChannels')) {
      items.push(null,
        { label: 'New text channel', run: () => createChannel('text', null) },
        { label: 'New voice channel', run: () => createChannel('voice', null) },
        { label: 'New stage channel', run: () => createChannel('stage', null) },
        { label: 'New category', run: () => createCategory(srv) });
    }
    items.push(null);
    if (owner) {
      items.push({ label: 'Rename server', run: () => renameServer(srv) });
      items.push({ label: 'Change icon', run: () => changeServerIcon(srv) });
    } else {
      items.push({ label: 'Leave server', danger: true, run: () => leaveServer(srv) });
    }
    showMenu(e.clientX, e.clientY, items);
  }

  // ---------- server settings ----------
  const SS_TABS = [
    ['overview', 'Overview', 'sliders'], ['roles', 'Roles', 'shield'], ['members', 'Members', 'users'],
    ['emojis', 'Emoji & stickers', 'smile'], ['invites', 'Invites', 'link']
  ];

  function openServerSettings(serverId, tab = 'overview') {
    const srv = serverById(serverId);
    if (!srv) return toast('That server is gone');
    if (!hasAnyManage(srv) && srv.ownerId !== state.me.id) return toast('You do not have permission to manage this server');
    state.ss.serverId = srv.id;
    state.ss.tab = tab;
    state.ss.editRole = null;
    renderServerSettings();
    $('#serverSettings').classList.remove('hidden');
  }
  function closeServerSettings() {
    state.ss.serverId = null;
    state.ss.editRole = null;
    $('#serverSettings').classList.add('hidden');
  }

  function ssCard(title, sub) {
    const c = el('div', 'ss-card');
    if (title) {
      const h = el('div', 'ss-card-head');
      h.append(el('b', 'grow', title));
      if (sub) h.append(el('span', 'pane-sub', sub));
      c.append(h);
    }
    return c;
  }
  function ssButton(label, iconName, onclick, cls = '') {
    const b = el('button', cls); b.type = 'button';
    if (iconName) b.append(icon(iconName));
    if (label) b.append(el('span', '', label));
    b.onclick = onclick;
    return b;
  }
  function ssColorRow(current, onPick) {
    const row = el('div', 'swatches');
    for (const col of SERVER_COLORS) {
      const b = el('button', 'swatch' + (col === current ? ' on' : ''));
      b.type = 'button'; b.style.background = col; b.title = col; b.setAttribute('aria-label', col);
      b.onclick = () => onPick(col);
      row.append(b);
    }
    return row;
  }
  async function ssSaveServer(srv, patch) {
    try { const res = await api('/api/servers/' + srv.id, { method: 'PATCH', json: patch }); if (res?.server) applyServerUpdate(res.server); return res; }
    catch (ex) { toast(ex.message); return null; }
  }
  function permGrid(selected, disabled) {
    const grid = el('div', 'perm-grid');
    const boxes = [];
    for (const p of PERMS) {
      const lab = el('label');
      const cb = el('input'); cb.type = 'checkbox'; cb.value = p; cb.checked = selected.includes(p); cb.disabled = !!disabled;
      lab.append(cb, el('span', '', PERM_LABELS[p] || p));
      grid.append(lab);
      boxes.push(cb);
    }
    grid.getValues = () => boxes.filter((b) => b.checked).map((b) => b.value);
    return grid;
  }

  function renderServerSettings() {
    const srv = serverById(state.ss.serverId);
    if (!srv) { closeServerSettings(); return; }
    $('#ssTitle').textContent = srv.name + ' — settings';
    const nav = $('#ssNav'), body = $('#ssBody');
    nav.textContent = ''; body.textContent = '';
    const canServer = srv.ownerId === state.me.id || hasPerm(srv, 'manageServer');
    const canRoles = srv.ownerId === state.me.id || hasPerm(srv, 'manageRoles');
    const canEmojis = srv.ownerId === state.me.id || hasPerm(srv, 'manageEmojis');
    const tabs = [];
    const show = (id) => {
      const changed = state.ss.tab !== id;
      state.ss.tab = id;
      if (changed) state.ss.editRole = null;
      for (const [tid, b] of tabs) b.classList.toggle('on', tid === id);
      body.textContent = '';
      if (id === 'overview') body.append(ssOverview(srv, canServer));
      else if (id === 'roles') body.append(ssRoles(srv, canRoles));
      else if (id === 'members') body.append(ssMembers(srv));
      else if (id === 'emojis') body.append(ssEmojis(srv, canEmojis));
      else if (id === 'invites') body.append(ssInvites(srv, canServer));
      body.scrollTop = 0;
    };
    for (const [id, label, ic] of SS_TABS) {
      const b = el('button'); b.type = 'button';
      b.append(icon(ic), el('span', '', label));
      b.onclick = () => show(id);
      tabs.push([id, b]); nav.append(b);
    }
    show(SS_TABS.some(([id]) => id === state.ss.tab) ? state.ss.tab : 'overview');
  }

  function ssOverview(srv, canServer) {
    const pane = el('section', 'set-pane');
    pane.append(paneHead('Overview', 'Name, look and description for this server.'));
    const readOnly = !canServer;

    const nameCard = ssCard('Name & icon');
    const name = el('input'); name.type = 'text'; name.maxLength = 40; name.value = srv.name; name.disabled = readOnly;
    const iconInput = el('input'); iconInput.type = 'text'; iconInput.maxLength = 4; iconInput.value = srv.icon || ''; iconInput.placeholder = '🐱'; iconInput.disabled = readOnly;
    const row = el('div', 'ss-card-head');
    row.append(el('span', '', 'Name'), name, el('span', '', 'Icon'), iconInput);
    if (!readOnly) row.append(ssButton('Save', 'check', async () => {
      const n = name.value.trim();
      if (!n) return toast('Name required');
      await ssSaveServer(srv, { name: n, icon: iconInput.value.trim() });
      toast('Server updated', 1400);
    }, 'primary'));
    nameCard.append(row);
    const colorRow = el('div', 'ss-card-head');
    colorRow.append(el('span', '', 'Color'));
    colorRow.append(ssColorRow(srv.color, (col) => { if (!readOnly) ssSaveServer(srv, { color: col }); }));
    nameCard.append(colorRow);
    pane.append(nameCard);

    const descCard = ssCard('Description');
    const desc = el('textarea'); desc.rows = 3; desc.maxLength = 190; desc.value = srv.description || ''; desc.placeholder = 'What is this server about?'; desc.disabled = readOnly;
    desc.style.width = '100%';
    descCard.append(desc);
    if (!readOnly) descCard.append(ssButton('Save description', 'check', async () => { await ssSaveServer(srv, { description: desc.value.trim() }); toast('Description saved', 1400); }));
    pane.append(descCard);

    const bannerCard = ssCard('Banner', 'Animated GIFs are supported.');
    const bannerBox = el('div', 'profile-preview');
    const banner = el('div', 'pp-banner');
    if (srv.banner) { const img = el('img'); img.src = state.server + srv.banner; img.alt = ''; applyImgPos(img, srv.bannerPos); banner.append(img); }
    bannerBox.append(banner);
    bannerCard.append(bannerBox);
    if (!readOnly) {
      const bannerRow = el('div', 'ss-card-head');
      const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.className = 'hidden';
      const up = ssButton(srv.banner ? 'Change banner' : 'Upload banner', 'image', () => file.click());
      up.disabled = false;
      const saveSrvBannerPos = async (p) => {
        const r = await api('/api/servers/' + srv.id, { method: 'PATCH', json: { bannerPos: p } });
        if (r?.server) applyServerUpdate(r.server);
        toast('Banner framing saved', 1500);
      };
      const frameSrvBanner = () => openImageAdjust({
        title: 'Frame server banner', src: state.server + srv.banner, aspect: '7 / 2', shape: 'banner', initial: normPos(srv.bannerPos),
        onSave: saveSrvBannerPos
      });
      file.onchange = async () => {
        const f = file.files?.[0]; if (!f) return;
        up.disabled = true; up.querySelector('span') && (up.querySelector('span').textContent = 'Uploading…');
        try {
          const data = await uploadOne(f, () => {});
          const res = await api('/api/servers/' + srv.id, { method: 'PATCH', json: { banner: data.url } });
          if (res?.server) applyServerUpdate(res.server);
          toast('Banner uploaded — choose what part shows', 2600);
          openImageAdjust({
            title: 'Frame server banner', src: state.server + data.url, aspect: '7 / 2', shape: 'banner', initial: normPos(res?.server?.bannerPos),
            onSave: saveSrvBannerPos
          });
        }
        catch (ex) { toast(ex.message); }
        finally { file.value = ''; up.disabled = false; }
      };
      bannerRow.append(up, file);
      if (srv.banner) {
        bannerRow.append(ssButton('Adjust framing', 'image', frameSrvBanner));
        bannerRow.append(ssButton('Remove', 'x', async () => { await ssSaveServer(srv, { banner: '' }); toast('Banner removed', 1400); }));
      }
      bannerCard.append(bannerRow);
    }
    pane.append(bannerCard);

    const info = ssCard('Details');
    info.append(el('div', 'pane-sub', `Owner: ${displayName(userById(srv.ownerId))} · ${srv.memberIds.length} members · created ${new Date(srv.createdAt).toLocaleDateString()}`));
    pane.append(info);

    if (srv.ownerId === state.me.id) {
      const danger = ssCard('Danger zone');
      danger.append(el('p', 'pane-sub', 'Deleting a server removes every channel, message and file for everyone.'));
      danger.append(ssButton('Delete server', 'trash', () => deleteServer(srv), 'danger'));
      pane.append(danger);
    }
    return pane;
  }

  function ssRoles(srv, canRoles) {
    const pane = el('section', 'set-pane');
    pane.append(paneHead('Roles', 'Roles group permissions and colors. Members get roles from their member menu.'));
    const roles = [...(srv.roles || [])].sort((a, b) => (b.position || 0) - (a.position || 0));
    if (!roles.length) pane.append(el('div', 'side-note', 'No roles yet. Create the first one below.'));
    for (const role of roles) {
      const card = ssCard();
      const editing = state.ss.editRole === role.id;
      const head = el('div', 'ss-card-head');
      const dot = el('span', 'role-dot'); dot.style.background = role.color || '#89b4fa';
      head.append(dot, el('b', 'grow', role.name), el('span', 'badge-soft', 'pos ' + (role.position || 0)));
      if (canRoles && !editing) {
        head.append(ssButton('Edit', 'edit', () => { state.ss.editRole = role.id; renderServerSettings(); }));
        head.append(ssButton('Delete', 'trash', async () => {
          const ok = await askConfirm('Delete role ' + role.name + '?', 'Members keep their other roles. This cannot be undone.', 'Delete role');
          if (!ok) return;
          try { const res = await api('/api/roles/' + role.id, { method: 'DELETE' }); if (res?.server) applyServerUpdate(res.server); toast('Role deleted', 1400); }
          catch (ex) { toast(ex.message); }
        }, 'danger'));
      }
      card.append(head);
      if (editing) {
        const name = el('input'); name.type = 'text'; name.maxLength = 32; name.value = role.name;
        const color = el('input'); color.type = 'color'; color.value = role.color || '#89b4fa';
        const line = el('div', 'ss-card-head');
        line.append(el('span', '', 'Name'), name, el('span', '', 'Color'), color);
        card.append(line);
        const grid = permGrid(role.permissions || []);
        card.append(grid);
        const actions = el('div', 'ss-card-head');
        actions.append(
          ssButton('Save role', 'check', async () => {
            try {
              const res = await api('/api/roles/' + role.id, { method: 'PATCH', json: { name: name.value.trim(), color: color.value, permissions: grid.getValues() } });
              if (res?.server) applyServerUpdate(res.server);
              state.ss.editRole = null; renderServerSettings();
              toast('Role saved', 1400);
            } catch (ex) { toast(ex.message); }
          }, 'primary'),
          ssButton('Cancel', 'x', () => { state.ss.editRole = null; renderServerSettings(); })
        );
        card.append(actions);
      } else {
        const perms = role.permissions || [];
        card.append(el('div', 'pane-sub', perms.length ? perms.map((p) => PERM_LABELS[p] || p).join(' · ') : 'No permissions'));
      }
      pane.append(card);
    }
    if (canRoles) {
      if (state.ss.editRole === 'new') {
        const card = ssCard('New role');
        const name = el('input'); name.type = 'text'; name.maxLength = 32; name.placeholder = 'Role name';
        const color = el('input'); color.type = 'color'; color.value = '#89b4fa';
        const line = el('div', 'ss-card-head');
        line.append(el('span', '', 'Name'), name, el('span', '', 'Color'), color);
        card.append(line);
        const grid = permGrid([]);
        card.append(grid);
        const actions = el('div', 'ss-card-head');
        actions.append(
          ssButton('Create role', 'plus', async () => {
            if (!name.value.trim()) return toast('Role name required');
            try {
              const res = await api(`/api/servers/${srv.id}/roles`, { method: 'POST', json: { name: name.value.trim(), color: color.value, permissions: grid.getValues() } });
              if (res?.server) applyServerUpdate(res.server);
              state.ss.editRole = null; renderServerSettings();
              toast('Role created', 1400);
            } catch (ex) { toast(ex.message); }
          }, 'primary'),
          ssButton('Cancel', 'x', () => { state.ss.editRole = null; renderServerSettings(); })
        );
        card.append(actions);
        pane.append(card);
        setTimeout(() => name.focus(), 0);
      } else {
        pane.append(ssButton('New role', 'plus', () => { state.ss.editRole = 'new'; renderServerSettings(); }, 'primary'));
      }
    }
    return pane;
  }

  function ssMembers(srv) {
    const pane = el('section', 'set-pane');
    pane.append(paneHead('Members', 'Roles, nicknames, timeouts, kicks and bans.'));
    const canManage = hasAnyManage(srv);
    for (const uid of srv.memberIds || []) {
      const base = userById(uid);
      if (!base) continue;
      const u = serverMemberUser(base, srv);
      const row = el('div', 'ss-row');
      const who = el('div', 'ss-who');
      who.append(avatarEl(u, true));
      const names = el('div', 'ss-names');
      names.append(el('div', 'ss-n', displayName(u)));
      names.append(el('div', 'ss-u', '@' + base.username));
      who.append(names);
      row.append(who);
      const rs = memberRoles(srv, uid);
      if (rs.length) {
        const chips = el('div', '');
        for (const r of rs) { const c = el('span', 'role-chip', r.name); c.style.setProperty('--uc', r.color || '#89b4fa'); chips.append(c); }
        row.append(chips);
      }
      if (srv.ownerId === uid) row.append(el('span', 'badge-soft accent', 'owner'));
      const until = srv.members?.[uid]?.timeoutUntil || 0;
      if (until > Date.now()) row.append(el('span', 'badge-soft warn', 'timed out'));
      if (canManage) {
        const actions = el('div', 'ss-actions');
        const more = ssButton('Manage', 'more', () => { const r = more.getBoundingClientRect(); memberMenu({ clientX: r.left, clientY: r.bottom + 2, preventDefault() {} }, srv, base); });
        actions.append(more);
        row.append(actions);
      }
      pane.append(row);
    }
    if (hasPerm(srv, 'banMembers') || srv.ownerId === state.me.id) {
      const bans = el('section', 'set-pane');
      bans.append(paneHead('Banned users', 'Unbanning lets someone join again with the invite code.'));
      const list = el('div', '', 'Loading…');
      bans.append(list);
      api(`/api/servers/${srv.id}/bans`).then((rows) => {
        list.textContent = '';
        if (!rows.length) { list.append(el('div', 'side-note', 'No one is banned.')); return; }
        for (const b of rows) {
          const row = el('div', 'ss-row');
          const who = el('div', 'ss-who');
          who.append(avatarEl(b.user, true));
          const names = el('div', 'ss-names');
          names.append(el('div', 'ss-n', displayName(b.user)));
          names.append(el('div', 'ss-u', '@' + b.user.username + (b.reason ? ' · ' + b.reason : '')));
          who.append(names);
          row.append(who);
          const actions = el('div', 'ss-actions');
          actions.append(ssButton('Unban', 'check', async () => {
            try { await api(`/api/servers/${srv.id}/bans/${b.user.id}`, { method: 'DELETE' }); row.remove(); toast('Unbanned', 1400); }
            catch (ex) { toast(ex.message); }
          }));
          row.append(actions);
          list.append(row);
        }
      }).catch((ex) => { list.textContent = ex.message; });
      pane.append(bans);
    }
    return pane;
  }

  function ssEmojis(srv, canEmojis) {
    const pane = el('section', 'set-pane');
    pane.append(paneHead('Emoji & stickers', 'Type :name: in a message, or send a sticker from the composer.'));
    const list = el('div', 'emoji-list');
    const emojis = srv.emojis || [];
    if (!emojis.length) pane.append(el('div', 'side-note', 'No custom emoji yet.'));
    for (const e of emojis) {
      const card = el('div', 'emoji-card');
      const img = el('img'); img.src = state.server + e.url; img.alt = ':' + e.name + ':';
      const info = el('div', 'ec-info');
      info.append(el('div', 'ec-name', ':' + e.name + ':'), el('div', 'pane-sub', e.kind));
      card.append(img, info);
      if (canEmojis) {
        card.append(ssButton('', 'trash', async () => {
          try { const res = await api(`/api/servers/${srv.id}/emojis/${e.id}`, { method: 'DELETE' }); if (res?.server) applyServerUpdate(res.server); toast('Removed', 1200); }
          catch (ex) { toast(ex.message); }
        }));
      }
      list.append(card);
    }
    pane.append(list);
    if (canEmojis) {
      const form = el('div', 'emoji-form');
      const name = el('input'); name.type = 'text'; name.placeholder = 'name'; name.maxLength = 20;
      const kind = el('select');
      for (const [v, l] of [['emoji', 'Emoji'], ['sticker', 'Sticker']]) { const o = el('option', '', l); o.value = v; kind.append(o); }
      const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.className = 'hidden';
      const pick = ssButton('Choose image', 'image', () => file.click());
      const add = ssButton('Add', 'plus', async () => {
        const f = file.files?.[0];
        if (!f) return toast('Pick an image first');
        if (!/^[a-z0-9_]{2,20}$/i.test(name.value.trim())) return toast('Name: 2-20 letters, numbers or _');
        add.disabled = true;
        try {
          const data = await uploadOne(f, () => {});
          const res = await api(`/api/servers/${srv.id}/emojis`, { method: 'POST', json: { name: name.value.trim().toLowerCase(), kind: kind.value, url: data.url } });
          if (res?.server) applyServerUpdate(res.server);
          toast('Added', 1200);
        } catch (ex) { toast(ex.message); }
        finally { add.disabled = false; }
      }, 'primary');
      form.append(name, kind, pick, file, add);
      pane.append(ssCard('Add emoji or sticker'), form);
    }

    // soundboard sounds for this server
    pane.append(paneHead('Soundboard', 'Custom sounds available in the call soundboard for this server (max 24, up to 5 MB each).'));
    const sounds = srv.sounds || [];
    if (!sounds.length) pane.append(el('div', 'side-note', 'No custom sounds yet. Built-in sounds (airhorn, applause, ding…) are always available.'));
    const sCard = ssCard('Server sounds');
    const sList = el('div', 'sound-list');
    for (const snd of sounds) {
      const row = el('div', 'sound-row');
      const prev = document.createElement('audio'); prev.src = state.server + snd.url; prev.preload = 'none'; prev.controls = true;
      prev.className = 'sound-prev';
      row.append(el('b', 'sound-name', snd.name), prev);
      if (canEmojis) row.append(ssButton('', 'trash', async () => {
        try { const res = await api(`/api/servers/${srv.id}/sounds/${snd.id}`, { method: 'DELETE' }); if (res?.server) applyServerUpdate(res.server); toast('Sound removed', 1400); }
        catch (ex) { toast(ex.message); }
      }));
      sList.append(row);
    }
    sCard.append(sList);
    if (canEmojis) {
      const sForm = el('div', 'emoji-form');
      const sName = el('input'); sName.type = 'text'; sName.placeholder = 'name (e.g. airhorn)'; sName.maxLength = 24;
      const sFile = el('input'); sFile.type = 'file'; sFile.accept = 'audio/*'; sFile.className = 'hidden';
      const sPick = ssButton('Choose audio', 'image', () => sFile.click());
      const sAdd = ssButton('Add sound', 'plus', async () => {
        const f = sFile.files?.[0]; if (!f) return toast('Pick an audio file first');
        const nm = sName.value.trim().toLowerCase().replace(/\s+/g, '-');
        if (!/^[a-z0-9_-]{2,24}$/.test(nm)) return toast('Name: 2-24 chars (a-z, 0-9, _ or -)');
        if (f.size > 5 * 1024 * 1024) return toast('Keep soundboard sounds under 5 MB', 2600);
        sAdd.disabled = true;
        try {
          const data = await uploadOne(f, () => {});
          const res = await api(`/api/servers/${srv.id}/sounds`, { method: 'POST', json: { name: nm, url: data.url } });
          if (res?.server) applyServerUpdate(res.server);
          toast('Sound added', 1400);
        } catch (ex) { toast(ex.message); }
        finally { sAdd.disabled = false; }
      }, 'primary');
      sForm.append(sName, sPick, sFile, sAdd);
      sCard.append(sForm);
    }
    pane.append(sCard);
    return pane;
  }

  function ssInvites(srv, canServer) {
    const pane = el('section', 'set-pane');
    pane.append(paneHead('Invites', 'Share a link or the short code. Invites can be reset at any time.'));
    const card = ssCard(srv.name, 'invite code');
    const code = el('div', 'invite-code', srv.inviteCode);
    card.append(code);
    const links = el('div', 'ss-card-head');
    links.append(
      ssButton('Copy code', 'copy', () => { copyText(srv.inviteCode); toast('Invite code copied', 1400); }, 'primary'),
      ssButton('Copy app link', 'link', () => { copyText('meowcord://invite/' + srv.inviteCode); toast('App link copied', 1400); }),
      ssButton('Copy browser link', 'copy', () => { copyText(state.server + '/invite/' + srv.inviteCode); toast('Link copied', 1400); }),
      ssButton('Share…', 'userPlus', () => openInviteDialog(srv.id))
    );
    card.append(links);
    if (canServer) {
      card.append(ssButton('Reset invite code', 'key', async () => {
        const ok = await askConfirm('Reset the invite code?', 'Old invite links and codes stop working immediately.', 'Reset code');
        if (!ok) return;
        await ssSaveServer(srv, { rotateInvite: true });
        toast('New invite code generated', 1600);
      }));
    }
    pane.append(card);
    return pane;
  }

  // ---------- invite sharing ----------
  function openInviteDialog(serverId) {
    const srv = serverById(serverId) || activeServerObj();
    if (!srv) return toast('Open a server first');
    drawInviteDialog(srv);
    $('#inviteDialog').classList.remove('hidden');
  }
  function closeInviteDialog() { $('#inviteDialog').classList.add('hidden'); }
  function drawInviteDialog(srv) {
    const host = $('#inviteDialog');
    host.textContent = '';
    const dlg = el('div', 'dialog invite-dialog');
    const head = el('header', 'dialog-head');
    head.append(el('h2', '', `Invite people to ${srv.name}`));
    const x = el('button', 'icon-btn'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.append(icon('x')); x.onclick = closeInviteDialog; head.append(x);
    dlg.append(head);
    const srvRow = el('div', 'invite-srv');
    const av = el('div', 'avatar'); av.style.background = srv.color || '#89b4fa';
    if (/^\/uploads\//.test(srv.icon || '')) { const img = document.createElement('img'); img.src = state.server + srv.icon; img.alt = ''; img.style.cssText = 'width:100%;height:100%;object-fit:cover'; av.append(img); }
    else av.textContent = srv.icon || (srv.name || '?').trim().slice(0, 2).toUpperCase();
    const info = el('div');
    info.append(el('div', 'is-name', srv.name), el('div', 'is-sub', `${srv.memberIds.length} member${srv.memberIds.length === 1 ? '' : 's'} · ${state.channels.filter((c) => c.serverId === srv.id).length} channels`));
    srvRow.append(av, info);
    const code = el('div', 'invite-code', srv.inviteCode);
    const link = `${state.server}/invite/${srv.inviteCode}`;
    const linkEl = el('div', 'invite-link', link);
    const actions = el('div', 'invite-actions');
    const mkBtn = (label, cls, fn) => { const b = el('button', cls || '', label); b.type = 'button'; b.onclick = fn; return b; };
    actions.append(
      mkBtn('Copy code', 'primary', () => { copyText(srv.inviteCode); toast('Invite code copied', 1600); }),
      mkBtn('Copy invite link', '', () => { copyText(link); toast('Invite link copied', 1600); }),
      mkBtn('Copy app link', '', () => { copyText('meowcord://invite/' + srv.inviteCode); toast('App link copied', 1600); }),
      mkBtn('Share to a friend', '', () => openInviteSharePicker(srv)),
      mkBtn('New code', '', () => rotateInvite(srv))
    );
    const hint = el('div', 'invite-hint', 'Friends can open the invite page in a browser, or use the code in Meowcord with + → Join a server with a code or /join. Invite pages also include a meowcord:// app link that opens Meowcord directly.');
    dlg.append(srvRow, code, linkEl, actions, hint);
    host.append(dlg);
  }
  async function rotateInvite(srv) {
    try {
      const server = await api('/api/servers/' + srv.id, { method: 'PATCH', json: { rotateInvite: true } });
      applyServerUpdate(server);
      drawInviteDialog(serverById(srv.id) || server);
      toast('New invite code created. The old one no longer works.', 2200);
    } catch (ex) { toast(ex.message); }
  }
  async function openInviteSharePicker(srv) {
    const ids = [...new Set([...(state.friends?.friends || []), ...state.users.keys()])].filter((id) => id !== state.me.id && !isBlockedByMe(id));
    if (!ids.length) return toast('No one to share with yet');
    const items = ids.map((id) => {
      const u = userById(id);
      return { kind: 'dm', label: displayName(u || { id }), hint: isFriend(id) ? '★ friend' : '@' + (u?.username || '?'), icon: 'user', run: () => sendInviteDm(id) };
    });
    function sendInviteDm(uid) {
      closeInviteDialog();
      if (state.view?.type === 'd' && state.view.id === uid) {
        pendingComposerText = `Join my server "${srv.name}" on Meowcord! Invite code: ${srv.inviteCode}\n${state.server}/invite/${srv.inviteCode}`;
        $('#composerInput').value = pendingComposerText; autosize(); onComposerInput(); $('#composerInput').focus();
        toast('Invite pasted — press Enter to send', 2200);
      } else {
        openView({ type: 'd', id: uid }).then(() => {
          $('#composerInput').value = `Join my server "${srv.name}" on Meowcord! Invite code: ${srv.inviteCode}\n${state.server}/invite/${srv.inviteCode}`;
          autosize(); onComposerInput(); $('#composerInput').focus();
          toast('Invite pasted — press Enter to send', 2200);
        });
      }
    }
    openPicker({ title: 'Share invite with…', items });
  }
  let pendingComposerText = '';

  async function renameServer(srv) {
    const name = await askText('Rename server', srv.name);
    if (!name) return;
    try { const server = await api('/api/servers/' + srv.id, { method: 'PATCH', json: { name } }); applyServerUpdate(server); } catch (x) { toast(x.message); }
  }
  async function changeServerIcon(srv) {
    const icon = await askText('Server icon', srv.icon || '', 'An emoji or 1-2 letters');
    if (icon === null) return;
    try { const server = await api('/api/servers/' + srv.id, { method: 'PATCH', json: { icon } }); applyServerUpdate(server); } catch (x) { toast(x.message); }
  }
  async function deleteServer(srv) {
    const ok = await askConfirm('Delete ' + srv.name, 'Every channel, message and file in this server will be removed for everyone. This cannot be undone.');
    if (!ok) return;
    try { await api('/api/servers/' + srv.id, { method: 'DELETE' }); } catch (x) { toast(x.message); }
  }
  async function leaveServer(srv) {
    const ok = await askConfirm('Leave ' + srv.name, 'You will need an invite code to come back.', 'Leave');
    if (!ok) return;
    try { await api(`/api/servers/${srv.id}/leave`, { method: 'POST' }); } catch (x) { toast(x.message); }
  }
  // ---------- server templates ----------
  const TEMPLATE_ICONS = { default: '💬', community: '🏘️', gaming: '🎮', study: '📚', stage: '🎙️' };
  async function fetchServerTemplates() {
    if (state.serverTemplates) return state.serverTemplates;
    let list;
    try { list = await api('/api/server-templates'); } catch { list = null; }
    if (!Array.isArray(list) || !list.length) list = [{ id: 'default', name: 'Default', description: 'A text channel and a voice lounge.', categories: [], channels: [{ name: 'general', type: 'text' }, { name: 'Lounge', type: 'voice' }] }];
    state.serverTemplates = list;
    return list;
  }
  async function createServer() {
    const templates = await fetchServerTemplates();
    document.querySelector('#templateDialog')?.remove();
    let chosen = templates[0]?.id || 'default';
    const ov = el('div', 'overlay'); ov.id = 'templateDialog';
    const dlg = el('form', 'dialog template-dialog'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-label', 'Create a server');
    dlg.append(el('h2', '', 'Create a server'));
    const top = el('div', 'tpl-top');
    const name = el('input'); name.type = 'text'; name.maxLength = 40; name.placeholder = 'Server name'; name.autocomplete = 'off';
    const icon = el('input'); icon.type = 'text'; icon.maxLength = 4; icon.placeholder = '🐱'; icon.autocomplete = 'off';
    icon.style.width = '64px';
    top.append(name, icon);
    dlg.append(top);
    dlg.append(el('div', 'hint', 'Start from a template — it creates the categories, text channels and voice rooms for you. You can rename or delete anything later.'));
    const list = el('div', 'tpl-list');
    const cards = [];
    for (const t of templates) {
      const card = el('button', 'tpl-card' + (t.id === chosen ? ' on' : '')); card.type = 'button'; card.dataset.tpl = t.id;
      const ic = el('span', 'tpl-icon', TEMPLATE_ICONS[t.id] || '🧩');
      const info = el('span', 'tpl-info');
      info.append(el('b', 'tpl-name', t.name), el('span', 'tpl-desc', t.description || ''));
      const chips = el('span', 'tpl-chips');
      for (const c of t.channels || []) chips.append(el('span', 'tpl-chip' + (c.type === 'voice' ? ' voice' : '') + (c.stage ? ' stage' : ''), (c.type === 'text' ? '#' : c.stage ? '🎙 ' : '🔊 ') + c.name));
      info.append(chips);
      card.append(ic, info);
      card.onclick = () => { chosen = t.id; cards.forEach((c) => c.classList.toggle('on', c === card)); };
      cards.push(card); list.append(card);
    }
    dlg.append(list);
    const row = el('div', 'row');
    const cancel = el('button', '', 'Cancel'); cancel.type = 'button';
    const ok = el('button', 'primary', 'Create server'); ok.type = 'submit';
    row.append(cancel, ok); dlg.append(row);
    const close = () => { ov.remove(); document.removeEventListener('keydown', onEsc, true); };
    const onEsc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
    cancel.onclick = close;
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', onEsc, true);
    dlg.onsubmit = async (e) => {
      e.preventDefault();
      const n = name.value.trim();
      if (!n) { toast('Give your server a name', 2000); name.focus(); return; }
      ok.disabled = true;
      try {
        const { server, channels } = await api('/api/servers', { method: 'POST', json: { name: n, icon: icon.value.trim(), template: chosen } });
        applyServerJoined(server, channels);
        switchServer(server.id, { noFocus: true });
        renderSidebar();
        toast(`Created ${server.name} from the ${(templates.find((t) => t.id === chosen)?.name || 'Default')} template`, 3200);
        close();
      } catch (ex) { toast(ex.message); ok.disabled = false; }
    };
    ov.append(dlg); document.body.append(ov);
    setTimeout(() => name.focus(), 0);
  }
  async function joinServer(codeArg) {
    const code = typeof codeArg === 'string' && codeArg ? codeArg : await askText('Join a server', '', 'Invite code or invite link');
    if (!code) return;
    try {
      const { server, channels } = await api('/api/servers/join', { method: 'POST', json: { code } });
      const known = !!serverById(server.id);
      applyServerJoined(server, channels);
      switchServer(server.id, { noFocus: true });
      renderSidebar();
      if (!known) toast(`Joined ${server.name}`, 2200);
    } catch (ex) { toast(ex.message); }
  }

  // ---------- channels & categories ----------
  async function createChannel(type, categoryId) {
    if (state.activeServer == null) { toast('Open a server first'); return; }
    const isStage = type === 'stage';
    const isVoice = type === 'voice' || isStage;
    const title = isStage ? 'New stage channel' : isVoice ? 'New voice channel' : 'New text channel';
    const name = await askText(title, '', isStage ? 'Main Stage' : isVoice ? 'Voice channel' : 'channel-name');
    if (!name) return;
    try {
      const body = { name: String(name).toLowerCase().replace(/\s+/g, '-').slice(0, 32), type: isVoice ? 'voice' : 'text', serverId: state.activeServer };
      if (isStage) body.stage = true;
      if (categoryId != null) body.categoryId = categoryId;
      const ch = await api('/api/channels', { method: 'POST', json: body });
      upsertChannel(ch); renderSidebar();
      if (!isVoice) openView({ type: 'c', id: ch.id });
      else toast(isStage ? 'Stage channel created — join to listen, then raise your hand to speak' : 'Voice channel created', 2600);
    } catch (ex) { toast(ex.message); }
  }
  async function toggleStageChannel(ch) {
    try {
      const updated = await api('/api/channels/' + ch.id, { method: 'PATCH', json: { stage: !ch.stage } });
      upsertChannel(updated); renderSidebar();
      if (state.view?.type === 'c' && state.view.id === ch.id) { renderHeader(); renderCallStage(); }
      toast(updated.stage ? 'Converted to a stage channel' : 'Converted to a normal voice channel', 2200);
    } catch (ex) { toast(ex.message); }
  }
  async function createCategory(srv) {
    const s = srv || activeServerObj();
    if (!s) return toast('Open a server first');
    const name = await askText('New category', '', 'Category name');
    if (!name) return;
    try { const server = await api(`/api/servers/${s.id}/categories`, { method: 'POST', json: { name } }); applyServerUpdate(server); } catch (ex) { toast(ex.message); }
  }
  async function renameCategory(cat) {
    const name = await askText('Rename category', cat.name);
    if (!name) return;
    try { const server = await api(`/api/categories/${cat.id}`, { method: 'PATCH', json: { name } }); applyServerUpdate(server); } catch (ex) { toast(ex.message); }
  }
  async function deleteCategory(cat) {
    const ok = await askConfirm(`Delete category "${cat.name}"?`, 'Channels inside it are kept and become uncategorized.');
    if (!ok) return;
    try { const server = await api(`/api/categories/${cat.id}`, { method: 'DELETE' }); applyServerUpdate(server); } catch (ex) { toast(ex.message); }
  }
  function categoryMenu(e, cat) {
    const srv = activeServerObj();
    const items = [];
    if (hasPerm(srv, 'manageChannels')) {
      items.push(
        { label: 'New text channel here', run: () => createChannel('text', cat.id) },
        { label: 'New voice channel here', run: () => createChannel('voice', cat.id) },
        { label: 'New stage channel here', run: () => createChannel('stage', cat.id) },
        null,
        { label: 'Rename category', run: () => renameCategory(cat) },
        { label: 'Delete category', danger: true, run: () => deleteCategory(cat) });
    } else items.push({ label: 'Category', run: () => {} });
    showMenu(e.clientX, e.clientY, items);
  }

  function canManageChannel(ch) {
    const srv = serverOfChannel(ch);
    return hasPerm(srv, 'manageChannels') || (!!state.me && ch.createdBy === state.me.id);
  }
  function channelMenu(e, ch) {
    const srv = serverOfChannel(ch);
    const items = [{ label: 'Mark as read', run: () => markChannelRead(ch) }];
    if (srv) items.push({ label: 'Notifications', submenu: notifySubmenuItems('c', ch.id) });
    if (ch.type === 'text') items.push({ label: 'Copy channel name', run: () => { copyText('#' + ch.name); toast('Copied', 1200); } });
    if (canManageChannel(ch)) {
      items.push(null,
        { label: 'Rename channel', run: () => renameChannel(ch) });
      if (ch.type === 'text') items.push({ label: 'Edit topic', run: () => editTopic(ch) });
      if (ch.type === 'voice') items.push({ label: ch.stage ? 'Convert to voice channel' : 'Convert to stage channel', run: () => toggleStageChannel(ch) });
      if (srv?.categories?.length) {
        items.push({ label: (ch.categoryId == null ? '✓ ' : '') + 'Category: none', run: () => moveChannelCategory(ch, null) });
        for (const cat of srv.categories) items.push({ label: (ch.categoryId === cat.id ? '✓ ' : '') + 'Category: ' + cat.name, run: () => moveChannelCategory(ch, cat.id) });
      }
      items.push(null, { label: 'Delete channel', danger: true, run: () => deleteChannel(ch) });
    }
    showMenu(e.clientX, e.clientY, items);
  }
  async function renameChannel(ch) {
    const name = await askText('Rename channel', ch.name);
    if (!name) return;
    try { const updated = await api('/api/channels/' + ch.id, { method: 'PATCH', json: { name } }); upsertChannel(updated); renderSidebar(); if (state.view?.type === 'c' && state.view.id === ch.id) renderHeader(); } catch (x) { toast(x.message); }
  }
  async function editTopic(ch) {
    const t = await askText('Topic for #' + ch.name, ch.topic || '', 'What is this channel for?');
    if (t === null) return;
    try { const updated = await api('/api/channels/' + ch.id, { method: 'PATCH', json: { topic: t } }); upsertChannel(updated); renderSidebar(); if (state.view?.type === 'c' && state.view.id === ch.id) renderHeader(); } catch (x) { toast(x.message); }
  }
  async function moveChannelCategory(ch, categoryId) {
    try { const updated = await api('/api/channels/' + ch.id, { method: 'PATCH', json: { categoryId } }); upsertChannel(updated); renderSidebar(); } catch (x) { toast(x.message); }
  }
  async function deleteChannel(ch) {
    if (!(await askConfirm('Delete #' + ch.name, `All messages and files in this ${ch.type === 'voice' ? 'voice channel' : 'channel'} will be removed for everyone.`))) return;
    try { await api('/api/channels/' + ch.id, { method: 'DELETE' }); } catch (x) { toast(x.message); }
  }
  async function markReadTarget(view) {
    try {
      const list = await api(urlFor(view));
      const last = list.length ? list[list.length - 1].id : 0;
      const key = keyOf(view);
      state.unread[key] = 0; state.mentions[key] = 0; state.lastRead[key] = last;
      state.socket?.emit('read', { kind: view.type, target: view.id, lastId: last });
      renderSidebar(); refreshMembers(); updateTitle();
    } catch (ex) { toast(ex.message); }
  }
  async function markChannelRead(ch) { return markReadTarget({ type: 'c', id: ch.id }); }

  // ---------- side panel: members, pins, search ----------
  const PANEL_TITLES = { members: 'members', pins: 'pinned messages', search: 'search' };
  const PANEL_BTNS = { members: '#tabMembers', pins: '#tabPins', search: '#tabSearch' };

  function setPanel(name, { persist = true } = {}) {
    state.panel = name;
    if (persist) {
      state.settings.showSide = !!name;
      if (name) state.settings.panel = name;
      saveSettings();
    }
    $('#side').classList.toggle('hidden', !name);
    for (const [k, sel] of Object.entries(PANEL_BTNS)) $(sel).classList.toggle('on', k === name);
    if (!name) return;
    closeMobileNav();
    $('#sideTitle').textContent = PANEL_TITLES[name];
    const body = $('#sideBody');
    body.textContent = '';
    if (name === 'members') renderMembersInto(body);
    else if (name === 'pins') loadPins();
    else buildSearch(body);
  }
  const togglePanel = (name) => setPanel(state.panel === name ? null : name);

  function refreshMembers() { if (state.panel === 'members') renderMembersInto($('#sideBody')); }

  // ---------- friends, relations, groups & sharing dialogs ----------
  const isFriend = (uid) => (state.friends?.friends || []).includes(uid);

  function refreshFriendsUI() {
    renderSidebar(); refreshMembers();
    if (state.view?.type === 'f') renderMessages({ preserve: true });
    if (state.view?.type === 'd') { renderHeader(); renderMessages({ preserve: true }); }
    renderHeader();
    if (state.profileCard) drawProfileCard();
  }

  async function unfriend(uid) {
    try {
      const res = await api(`/api/friends/${uid}`, { method: 'DELETE' });
      if (res?.friends) state.friends = res;
      refreshFriendsUI();
      toast('Removed from friends', 1600);
    } catch (ex) { toast(ex.message); }
  }
  async function sendFriendRequest(username) {
    const name = String(username || '').trim();
    if (!name) return;
    try {
      const res = await api('/api/friends/requests', { method: 'POST', json: { username: name } });
      if (res?.friends) state.friends = res;
      refreshFriendsUI();
      toast(`Friend request sent to @${name.replace(/^@/, '')}`, 2200);
    } catch (ex) { toast(ex.message); }
  }
  async function acceptFriendRequest(uid) {
    try {
      const res = await api(`/api/friends/requests/${uid}/accept`, { method: 'POST' });
      if (res?.friends) state.friends = res;
      refreshFriendsUI();
      toast(`You and ${displayName(userById(uid))} are now friends`, 2000);
    } catch (ex) { toast(ex.message); }
  }
  async function removeFriendRequest(uid) {
    try {
      const res = await api(`/api/friends/requests/${uid}`, { method: 'DELETE' });
      if (res?.friends) state.friends = res;
      refreshFriendsUI();
    } catch (ex) { toast(ex.message); }
  }
  async function toggleMuteUser(uid) {
    const muted = isMutedByMe(uid);
    try {
      const res = await api(`/api/relations/mute/${uid}`, { method: muted ? 'DELETE' : 'PUT' });
      if (res?.blocked) state.relations = res;
      refreshFriendsUI();
      const u = userById(uid);
      toast(muted ? `Unmuted ${displayName(u)}` : `Muted ${displayName(u)} — you won't be notified of their messages`, 2000);
    } catch (ex) { toast(ex.message); }
  }
  async function toggleBlockUser(uid) {
    const blocked = isBlockedByMe(uid);
    const u = userById(uid);
    if (!blocked) {
      const ok = await askConfirm(`Block ${displayName(u)}?`, 'Blocked users cannot message you or send you friend requests. They are removed from your friends list.', 'Block');
      if (!ok) return;
    }
    try {
      const res = await api(`/api/relations/block/${uid}`, { method: blocked ? 'DELETE' : 'PUT' });
      if (res?.blocked) state.relations = res;
      await fetchFriends();
      refreshFriendsUI();
      toast(blocked ? `Unblocked ${displayName(u)}` : `Blocked ${displayName(u)}`, 1800);
    } catch (ex) { toast(ex.message); }
  }
  async function startDmCall(uid) {
    await openView({ type: 'd', id: uid });
    joinVoiceRoom(dmRoomKey(state.me.id, uid));
  }
  async function startGroupCall(gid) {
    await openView({ type: 'g', id: gid });
    joinVoiceRoom(groupRoomKey(gid));
  }

  // generic list picker overlay
  function openPicker({ title, items, empty = 'Nothing here yet' }) {
    const old = $('#genPicker'); if (old) { old._close?.(); old.remove(); }
    const ov = el('div', 'overlay'); ov.id = 'genPicker';
    const dlg = el('div', 'dialog picker-dialog');
    const head = el('header', 'dialog-head'); head.append(el('h2', '', title));
    const x = el('button', 'icon-btn'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.append(icon('x'));
    const close = () => { ov.remove(); document.removeEventListener('keydown', onEsc, true); };
    const onEsc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    x.onclick = close; head.append(x);
    const search = el('input'); search.placeholder = 'Search'; search.autocomplete = 'off'; search.spellcheck = false;
    const ul = el('ul', 'picker-list');
    const draw = () => {
      ul.textContent = '';
      const q = search.value.trim().toLowerCase();
      const shown = items.filter((it) => !q || ((it.label || '') + ' ' + (it.sub || it.hint || '')).toLowerCase().includes(q));
      if (!shown.length) { ul.append(el('li', 'p-empty', items.length ? 'No matches' : empty)); return; }
      for (const it of shown) {
        const li = el('li');
        if (it.icon) { const ic = el('span', 'p-ic'); ic.append(icon(it.icon)); li.append(ic); }
        li.append(el('span', '', it.label || ''));
        if (it.sub || it.hint) li.append(el('span', 'p-kind', it.sub || it.hint));
        li.onclick = () => { close(); it.run(); };
        ul.append(li);
      }
    };
    search.addEventListener('input', draw);
    dlg.append(head, search, ul); ov.append(dlg);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', onEsc, true);
    ov._close = close;
    document.body.append(ov);
    draw();
    setTimeout(() => search.focus(), 0);
  }

  // forward message dialog
  function forwardTargets() {
    const items = [];
    for (const ch of state.channels) {
      if (ch.type !== 'text') continue;
      const srv = serverOfChannel(ch); if (!srv) continue;
      items.push({ kind: 'c', id: ch.id, label: '#' + ch.name, sub: srv.name, icon: 'hash', run: () => forwardMessageTo('c', ch.id, '#' + ch.name) });
    }
    for (const g of state.groups.values()) {
      items.push({ kind: 'g', id: g.id, label: g.name || 'Group', sub: `${(g.memberIds || []).length} members`, icon: 'users', run: () => forwardMessageTo('g', g.id, g.name || 'group') });
    }
    for (const u of state.users.values()) {
      if (u.id === state.me.id) continue;
      items.push({ kind: 'd', id: u.id, label: displayName(u), sub: '@' + u.username, icon: 'user', run: () => forwardMessageTo('d', u.id, displayName(u)) });
    }
    return items;
  }
  function openForwardDialog(m) {
    if (!m) return;
    state.forwardMsgId = m.id;
    state.forwardItems = forwardTargets();
    $('#fwdSearch').value = '';
    renderForwardList();
    $('#forwardDialog').classList.remove('hidden');
    setTimeout(() => $('#fwdSearch').focus(), 0);
  }
  function closeForwardDialog() {
    $('#forwardDialog').classList.add('hidden');
    state.forwardMsgId = null;
  }
  function renderForwardList() {
    const ul = $('#fwdList');
    if (!ul) return;
    ul.textContent = '';
    const q = ($('#fwdSearch').value || '').trim().toLowerCase();
    const items = (state.forwardItems || []).filter((it) => !q || (it.label + ' ' + it.kind + ' ' + it.sub).toLowerCase().includes(q));
    if (!items.length) { ul.append(el('li', 'p-empty', 'No channels, groups or people match')); return; }
    for (const it of items) {
      const li = el('li');
      const ic = el('span', 'p-ic'); ic.append(icon(it.icon));
      li.append(ic, el('span', '', it.label), el('span', 'p-kind', it.sub));
      li.onclick = () => { it.run(); closeForwardDialog(); };
      ul.append(li);
    }
  }
  async function forwardMessageTo(kind, id, label) {
    const mid = state.forwardMsgId;
    if (!mid) return;
    try {
      await api(`/api/messages/${mid}/forward`, { method: 'POST', json: { kind, id } });
      toast(`Forwarded to ${label}`, 1800);
    } catch (ex) { toast(ex.message); }
  }

  // friends view (Home → Friends)
  function renderFriendsView(box) {
    box.textContent = '';
    const view = el('div', 'friends-view');
    const friends = (state.friends.friends || []).map(userById).filter(Boolean);
    const incoming = (state.friends.incoming || []).map((r) => ({ req: r, u: userById(r.userId) })).filter((x) => x.u);
    const outgoing = (state.friends.outgoing || []).map((r) => ({ req: r, u: userById(r.userId) })).filter((x) => x.u);
    const blocked = (state.relations.blocked || []).map(userById).filter(Boolean);
    const onlineCount = friends.filter((u) => presenceOf(u) !== 'off').length;
    const tabsDef = [
      ['all', `All (${friends.length})`], ['online', `Online (${onlineCount})`],
      ['pending', `Pending (${incoming.length + outgoing.length})`], ['blocked', `Blocked (${blocked.length})`], ['add', 'Add friend']
    ];
    if (!tabsDef.some(([id]) => id === state.friendsTab)) state.friendsTab = 'all';
    const head = el('div', 'friends-head');
    head.append(el('h2', '', 'Friends'));
    const tabs = el('div', 'friends-tabs');
    for (const [id, label] of tabsDef) {
      const b = el('button', state.friendsTab === id ? 'on' : '', label); b.type = 'button';
      b.onclick = () => { state.friendsTab = id; renderMessages({ preserve: true }); };
      tabs.append(b);
    }
    view.append(head, tabs);

    const mkRow = (u, sub, actions) => {
      const row = el('div', 'friend-row');
      row.append(avatarEl(u, true));
      const info = el('div', 'f-info');
      info.append(el('div', 'f-name', displayName(u)), el('div', 'f-sub', sub));
      row.append(info);
      const act = el('div', 'f-actions');
      for (const [ic, title, cls, fn] of actions) {
        const b = el('button', cls || ''); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); b.append(icon(ic));
        b.onclick = (e) => { e.stopPropagation(); fn(); };
        act.append(b);
      }
      row.append(act);
      return row;
    };
    const subOf = (u) => {
      const p = presenceLabel(presenceOf(u));
      return [p, u.status, u.pronouns ? `(${u.pronouns})` : ''].filter(Boolean).join(' · ');
    };

    const list = el('div');
    if (state.friendsTab === 'add') {
      const wrap = el('div', 'friends-add');
      const inp = el('input'); inp.placeholder = 'Add friend by username'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = 32;
      const btn = el('button', 'primary'); btn.type = 'button'; btn.append(icon('userPlus'), el('span', '', 'Send request'));
      const send = async () => {
        const name = inp.value.trim();
        if (!name) return;
        btn.disabled = true;
        try { await sendFriendRequest(name); inp.value = ''; }
        finally { btn.disabled = false; }
      };
      btn.onclick = send;
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
      wrap.append(inp, btn);
      view.append(wrap, el('div', 'friends-empty', 'Type the username of someone on this server to send them a friend request. You can also add people from a server by right-clicking their name or opening their profile.'));
    } else if (state.friendsTab === 'all' || state.friendsTab === 'online') {
      const shown = state.friendsTab === 'online' ? friends.filter((u) => presenceOf(u) !== 'off') : friends;
      if (!shown.length) {
        view.append(el('div', 'friends-empty', state.friendsTab === 'online' ? 'No friends are online right now.' : 'No friends yet. Use the Add friend tab to send a request, or right-click a member in a server.'));
      } else {
        for (const u of shown.sort((a, b) => displayName(a).localeCompare(displayName(b)))) {
          list.append(mkRow(u, subOf(u), [
            ['message', 'Message', 'primary', () => openView({ type: 'd', id: u.id })],
            ['phone', 'Voice call', '', () => startDmCall(u.id)],
            [isMutedByMe(u.id) ? 'bell' : 'bell', isMutedByMe(u.id) ? 'Unmute notifications' : 'Mute notifications', isMutedByMe(u.id) ? 'on' : '', () => toggleMuteUser(u.id)],
            ['ban', 'Block', 'danger', () => toggleBlockUser(u.id)],
            ['x', 'Remove friend', '', () => unfriend(u.id)]
          ]));
        }
      }
    } else if (state.friendsTab === 'pending') {
      if (!incoming.length && !outgoing.length) view.append(el('div', 'friends-empty', 'No pending friend requests.'));
      if (incoming.length) {
        view.append(el('div', 'friend-group-title', `Incoming (${incoming.length})`));
        for (const { u } of incoming) {
          list.append(mkRow(u, `wants to be friends · @${u.username}`, [
            ['check', 'Accept', 'primary', () => acceptFriendRequest(u.id)],
            ['x', 'Decline', '', () => removeFriendRequest(u.id)],
            ['ban', 'Block', 'danger', () => toggleBlockUser(u.id)],
            ['user', 'View profile', '', () => openProfileCard(u.id, null)]
          ]));
        }
      }
      if (outgoing.length) {
        view.append(el('div', 'friend-group-title', `Outgoing (${outgoing.length})`));
        for (const { u } of outgoing) {
          list.append(mkRow(u, `request sent · @${u.username}`, [
            ['x', 'Cancel request', '', () => removeFriendRequest(u.id)],
            ['ban', 'Block', 'danger', () => toggleBlockUser(u.id)],
            ['user', 'View profile', '', () => openProfileCard(u.id, null)]
          ]));
        }
      }
    } else if (state.friendsTab === 'blocked') {
      if (!blocked.length) view.append(el('div', 'friends-empty', 'You have not blocked anyone.'));
      for (const u of blocked) {
        list.append(mkRow(u, `blocked · @${u.username}`, [
          ['check', 'Unblock', 'primary', () => toggleBlockUser(u.id)],
          ['user', 'View profile', '', () => openProfileCard(u.id, null)]
        ]));
      }
    }
    view.append(list);
    box.append(view);
    box.scrollTop = 0;
  }

  // groups
  function openGroupDialog(group) {
    state.editingGroup = group ? group.id : null;
    $('#groupDialogTitle').textContent = group ? 'Edit group' : 'New group DM';
    $('#groupName').value = group?.name || '';
    $('#groupIcon').value = group?.icon || '';
    $('#groupOk').textContent = group ? 'Save changes' : 'Create group';
    const ul = $('#groupMembers'); ul.textContent = '';
    ul.parentElement.style.display = group ? 'none' : '';
    if (!group) {
      const others = [...state.users.values()].filter((u) => u.id !== state.me.id).sort((a, b) => displayName(a).localeCompare(displayName(b)));
      if (!others.length) ul.append(el('li', 'side-note', 'No one else has an account yet.'));
      for (const u of others) {
        const li = el('li'); const lab = el('label'); const cb = el('input'); cb.type = 'checkbox'; cb.value = u.id;
        lab.append(cb, el('span', '', `${displayName(u)} (@${u.username})`)); li.append(lab); ul.append(li);
      }
    }
    $('#groupDialog').classList.remove('hidden');
    setTimeout(() => $('#groupName').focus(), 0);
  }
  function closeGroupDialog() { $('#groupDialog').classList.add('hidden'); state.editingGroup = null; }
  async function submitGroupForm(e) {
    e.preventDefault();
    const name = $('#groupName').value.trim(), icon = $('#groupIcon').value.trim();
    const ok = $('#groupOk'); ok.disabled = true;
    try {
      if (state.editingGroup) {
        const gid = state.editingGroup;
        const g = await api(`/api/groups/${gid}`, { method: 'PATCH', json: { name, icon: icon || '👥' } });
        await fetchGroups(); renderSidebar();
        if (state.view?.type === 'g' && state.view.id === g.id) { renderHeader(); renderMessages({ preserve: true }); }
        toast('Group updated', 1600);
      } else {
        const ids = [...$('#groupMembers').querySelectorAll('input:checked')].map((c) => Number(c.value));
        if (!ids.length) { toast('Pick at least one other person'); return; }
        const g = await api('/api/groups', { method: 'POST', json: { name, icon: icon || '👥', memberIds: ids } });
        await fetchGroups(); renderSidebar();
        closeGroupDialog();
        openView({ type: 'g', id: g.id });
        return;
      }
      closeGroupDialog();
    } catch (ex) { toast(ex.message); }
    finally { ok.disabled = false; }
  }
  function openAddMembersDialog(g) {
    if (!g) return;
    $('#addMembersDialog')?.remove();
    const inGroup = new Set(g.memberIds || []);
    const cands = [...state.users.values()].filter((u) => !inGroup.has(u.id)).sort((a, b) => displayName(a).localeCompare(displayName(b)));
    const ov = el('div', 'overlay'); ov.id = 'addMembersDialog';
    const dlg = el('form', 'dialog group-dialog'); dlg.append(el('h2', '', `Add people to ${g.name || 'group'}`));
    const hint = el('div', 'hint', 'Pick people to add to this group conversation.');
    const ul = el('ul', 'pick-list');
    if (!cands.length) ul.append(el('li', 'side-note', 'Everyone is already in this group.'));
    for (const u of cands) {
      const li = el('li'); const lab = el('label'); const cb = el('input'); cb.type = 'checkbox'; cb.value = u.id;
      lab.append(cb, el('span', '', `${displayName(u)} (@${u.username})`)); li.append(lab); ul.append(li);
    }
    const row = el('div', 'row'); const cancel = el('button', '', 'Cancel'); cancel.type = 'button'; const ok = el('button', 'primary', 'Add'); ok.type = 'submit';
    row.append(cancel, ok);
    dlg.append(hint, ul, row);
    const close = () => { ov.remove(); document.removeEventListener('keydown', onEsc, true); };
    const onEsc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    cancel.onclick = close;
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', onEsc, true);
    dlg.onsubmit = async (e) => {
      e.preventDefault();
      const userIds = [...ul.querySelectorAll('input:checked')].map((c) => Number(c.value));
      if (!userIds.length) { toast('Pick at least one person'); return; }
      ok.disabled = true;
      try {
        await api(`/api/groups/${g.id}/members`, { method: 'POST', json: { userIds } });
        await fetchGroups(); renderSidebar(); renderHeader();
        if (state.panel === 'members') refreshMembers();
        toast('Added to the group', 1600);
        close();
      } catch (ex) { toast(ex.message); }
      finally { ok.disabled = false; }
    };
    ov.append(dlg); document.body.append(ov);
  }
  async function leaveGroup(g) {
    const ok = await askConfirm(`Leave "${g.name || 'group'}"?`, 'You will stop receiving messages from this group.', 'Leave');
    if (!ok) return;
    try {
      await api(`/api/groups/${g.id}/members/${state.me.id}`, { method: 'DELETE' });
      state.groups.delete(g.id);
      delete state.cache[`g:${g.id}`]; delete state.unread[`g:${g.id}`]; delete state.mentions[`g:${g.id}`];
      if (voice.room === `g:${g.id}`) leaveVoice();
      if (state.view?.type === 'g' && state.view.id === g.id) openDefaultView({ noFocus: true });
      await fetchGroups(); renderSidebar(); toast(`Left ${g.name || 'the group'}`, 1800);
    } catch (ex) { toast(ex.message); }
  }
  async function deleteGroup(g) {
    const ok = await askConfirm(`Delete "${g.name || 'group'}"?`, 'The conversation will be removed for everyone in the group.', 'Delete');
    if (!ok) return;
    try {
      await api(`/api/groups/${g.id}`, { method: 'DELETE' });
      state.groups.delete(g.id);
      delete state.cache[`g:${g.id}`]; delete state.unread[`g:${g.id}`]; delete state.mentions[`g:${g.id}`];
      if (voice.room === `g:${g.id}`) leaveVoice();
      if (state.view?.type === 'g' && state.view.id === g.id) openDefaultView({ noFocus: true });
      await fetchGroups(); renderSidebar(); toast('Group deleted', 1800);
    } catch (ex) { toast(ex.message); }
  }
  function groupMenu(e, g) {
    const owner = isGroupOwner(g);
    const items = [
      { label: 'Open group', run: () => openView({ type: 'g', id: g.id }) },
      { label: 'Start group call', run: async () => { await openView({ type: 'g', id: g.id }); joinVoiceRoom(groupRoomKey(g.id)); } },
      null,
      { label: 'Rename & change icon', run: () => openGroupDialog(groupById(g.id) || g) },
      { label: 'Add members', run: () => openAddMembersDialog(groupById(g.id) || g) },
      null,
      { label: 'Leave group', danger: true, run: () => leaveGroup(g) }
    ];
    if (owner) items.push({ label: 'Delete group for everyone', danger: true, run: () => deleteGroup(g) });
    showMenu(e.clientX, e.clientY, items);
  }

  // ---------- member moderation & server profile ----------
  async function setMemberRole(srv, uid, roleId, add) {
    const current = new Set(srv.members?.[uid]?.roles || []);
    if (add) current.add(roleId); else current.delete(roleId);
    try {
      const res = await api(`/api/servers/${srv.id}/members/${uid}/roles`, { method: 'PUT', json: { roleIds: [...current] } });
      applyServerUpdate(res?.server || res);
    } catch (ex) { toast(ex.message); }
  }
  async function timeoutMember(srv, u) {
    const current = srv.members?.[u.id]?.timeoutUntil || 0;
    const left = current > Date.now() ? Math.ceil((current - Date.now()) / 60000) : 0;
    const raw = await askText(`Timeout ${displayName(u)}`, left ? String(left) : '10', 'Minutes (0 clears the timeout)');
    if (raw === null || raw === '') return;
    const minutes = Number(raw);
    if (!Number.isFinite(minutes) || minutes < 0) { toast('Enter a number of minutes'); return; }
    try {
      const res = await api(`/api/servers/${srv.id}/members/${u.id}/timeout`, { method: 'POST', json: { minutes } });
      applyServerUpdate(res?.server || res);
      toast(minutes > 0 ? `${displayName(u)} is timed out for ${minutes} minute${minutes === 1 ? '' : 's'}` : `Timeout cleared for ${displayName(u)}`, 2200);
    } catch (ex) { toast(ex.message); }
  }
  async function kickMember(srv, u) {
    if (!(await askConfirm(`Kick ${displayName(u)}?`, `${displayName(u)} can rejoin with a new invite.`, 'Kick'))) return;
    try { await api(`/api/servers/${srv.id}/members/${u.id}/kick`, { method: 'POST' }); toast(`${displayName(u)} was kicked`, 1800); } catch (ex) { toast(ex.message); }
  }
  async function banMember(srv, u) {
    const reason = await askText(`Ban ${displayName(u)} from ${srv.name}`, '', 'Reason (optional)');
    if (reason === null) return;
    try { await api(`/api/servers/${srv.id}/members/${u.id}/ban`, { method: 'POST', json: { reason } }); toast(`${displayName(u)} was banned`, 1800); } catch (ex) { toast(ex.message); }
  }

  function openMemberEditor(srv, uid) {
    const base = userById(uid);
    if (!base) return;
    const m = srv.members?.[uid] || {};
    $('#memberEditor')?.remove();
    const overlay = el('div', 'overlay'); overlay.id = 'memberEditor';
    const dlg = el('form', 'dialog group-dialog');
    dlg.append(el('h2', '', `Edit ${displayName(base)} in ${srv.name}`));
    const nickLabel = el('label', '', 'Server nickname');
    const nick = el('input'); nick.type = 'text'; nick.maxLength = 32; nick.value = m.nickname || ''; nick.placeholder = base.displayName || base.username; nick.autocomplete = 'off';
    nickLabel.append(nick);
    const avLabel = el('label', '', 'Server avatar');
    const avRow = el('div', 'emoji-form');
    const preview = el('div', 'avatar'); preview.style.background = base.color || '#89b4fa'; preview.style.width = '40px'; preview.style.height = '40px';
    let avatarUrl = m.avatar || '';
    const drawAv = () => {
      preview.textContent = '';
      if (avatarUrl) { const img = document.createElement('img'); img.src = absUrl(avatarUrl); img.alt = ''; img.style.cssText = 'width:100%;height:100%;object-fit:cover'; preview.append(img); }
      else preview.textContent = (displayName(base) || '?')[0].toUpperCase();
    };
    drawAv();
    const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.className = 'hidden';
    const up = el('button', '', 'Upload image'); up.type = 'button';
    const rm = el('button', '', 'Reset'); rm.type = 'button';
    up.onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files[0]; file.value = '';
      if (!f) return;
      if (!f.type.startsWith('image/')) return toast('Pick an image file');
      up.disabled = true;
      try { const data = await uploadOne(f, () => {}); avatarUrl = data.url; drawAv(); }
      catch (ex) { toast(ex.message); }
      finally { up.disabled = false; }
    };
    rm.onclick = () => { avatarUrl = ''; drawAv(); };
    avRow.append(preview, up, rm, file);
    avLabel.append(avRow);
    dlg.append(nickLabel, avLabel);
    const row = el('div', 'row');
    const cancel = el('button', '', 'Cancel'); cancel.type = 'button';
    const ok = el('button', 'primary', 'Save'); ok.type = 'submit';
    row.append(cancel, ok); dlg.append(row);
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onEsc, true); };
    const onEsc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    cancel.onclick = close;
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
    dlg.onsubmit = async (e) => {
      e.preventDefault(); ok.disabled = true;
      try {
        const res = await api(`/api/servers/${srv.id}/members/${uid}`, { method: 'PATCH', json: { nickname: nick.value.trim(), avatar: avatarUrl } });
        applyServerUpdate(res?.server || res);
        toast('Server profile updated', 1800);
        close();
      } catch (ex) { toast(ex.message); }
      finally { ok.disabled = false; }
    };
    document.addEventListener('keydown', onEsc, true);
    overlay.append(dlg); document.body.append(overlay);
    setTimeout(() => nick.focus(), 0);
  }

  function memberMenu(ev, srv, u) {
    const target = canActOnMember(srv, u.id);
    const items = [
      { label: 'Message', run: () => openView({ type: 'd', id: u.id }) },
      { label: 'Start voice call', run: () => startDmCall(u.id) },
      { label: 'View profile', run: () => openProfileCard(u.id, { left: ev.clientX, right: ev.clientX, top: ev.clientY, bottom: ev.clientY, width: 0, height: 0 }) },
      { label: 'Mention', run: () => { if (state.view && state.view.type !== 'f') { insertAtCursor('@' + u.username + ' '); } else toast('Open a channel or conversation first'); } },
      { label: 'Copy username', run: () => { copyText(u.username); toast('Copied', 1200); } },
      { label: localMuted(u.id) ? 'Unmute locally' : 'Mute locally', run: () => { toggleLocalMute(u.id); renderSidebar(); } }
    ];
    if (!srv) { showMenu(ev.clientX, ev.clientY, items); return; }
    const me = state.me.id;
    const canNick = u.id === me || (hasPerm(srv, 'manageNicknames') && target);
    if (canNick) items.push({ label: 'Edit nickname & avatar', run: () => openMemberEditor(srv, u.id) });
    if (hasPerm(srv, 'manageRoles') && (target || u.id === me)) {
      const myRoles = srv.members?.[u.id]?.roles || [];
      items.push(null);
      if (!(srv.roles || []).length) items.push({ label: 'No roles yet — create one in Server settings', run: () => openServerSettings(srv.id, 'roles') });
      for (const r of (srv.roles || [])) {
        const has = myRoles.includes(r.id);
        items.push({ label: `${has ? '✓ ' : '   '}${r.name}`, run: () => setMemberRole(srv, u.id, r.id, !has) });
      }
    }
    if (hasPerm(srv, 'timeoutMembers') && target) {
      const until = srv.members?.[u.id]?.timeoutUntil || 0;
      items.push(null, { label: until > Date.now() ? `Change timeout (${Math.ceil((until - Date.now()) / 60000)}m left)` : 'Timeout…', run: () => timeoutMember(srv, u) });
    }
    if (hasPerm(srv, 'kickMembers') && target) items.push({ label: 'Kick from server', danger: true, run: () => kickMember(srv, u) });
    if (hasPerm(srv, 'banMembers') && target) items.push({ label: 'Ban from server', danger: true, run: () => banMember(srv, u) });
    showMenu(ev.clientX, ev.clientY, items);
  }

  function renderMembersInto(body) {
    const keep = body.scrollTop;
    body.textContent = '';
    const srv = activeServerObj();
    let users;
    if (srv) users = (srv.memberIds || []).map((id) => userById(id)).filter(Boolean).map((u) => serverMemberUser(u, srv));
    else users = [...state.users.values()].filter((u) => u.id !== state.me.id);
    if (srv && !users.length) { body.append(el('div', 'side-note', 'No members yet.')); return; }
    const weight = (u) => { const p = presenceOf(u); return p === 'online' ? 0 : p === 'idle' ? 1 : p === 'dnd' ? 2 : 3; };
    users.sort((a, b) => weight(a) - weight(b) || (srv ? memberTopPos(srv, b.id) - memberTopPos(srv, a.id) : 0) || displayName(a).localeCompare(displayName(b)));
    const online = users.filter((u) => weight(u) < 3);
    const offline = users.filter((u) => weight(u) >= 3);
    if (!users.length) { body.append(el('div', 'side-note', 'No one else is here yet.')); return; }
    const group = (label, list) => {
      if (!list.length) return;
      body.append(el('div', 'group-label', `${label} (${list.length})`));
      for (const mu of list) {
        const base = userById(mu.id) || mu;
        const key = `d:${mu.id}`;
        const activeDm = state.view?.type === 'd' && state.view.id === mu.id;
        const row = el('div', 'member' + (weight(mu) >= 3 ? ' offline' : '') + (activeDm ? ' active' : ''));
        row.tabIndex = 0;
        row.append(avatarEl(mu, true));
        const info = el('div', 'm-info');
        const nm = el('div', 'm-name');
        nm.append(el('span', '', displayName(mu) + (mu.id === state.me.id ? ' (you)' : '')));
        if (srv && srv.ownerId === mu.id) nm.append(' ', el('span', 'badge-soft accent', 'owner'));
        if (srv) {
          const until = srv.members?.[mu.id]?.timeoutUntil || 0;
          if (until > Date.now()) {
            const tb = el('span', 'badge-soft warn', 'timed out');
            tb.title = 'Timed out until ' + new Date(until).toLocaleString();
            nm.append(' ', tb);
          }
        }
        if (localMuted(mu.id)) { const mb = el('span', 'badge-soft', 'muted'); mb.title = 'Muted locally'; nm.append(' ', mb); }
        info.append(nm);
        if (srv) {
          if (mu.username !== displayName(mu)) info.append(el('div', 'm-status', '@' + mu.username));
          const rs = memberRoles(srv, mu.id);
          if (rs.length) {
            const mr = el('div', 'm-roles');
            for (const r of rs) { const c = el('span', 'role-chip', r.name); c.style.setProperty('--uc', r.color || '#89b4fa'); mr.append(c); }
            info.append(mr);
          }
        } else {
          const sub = [mu.pronouns ? `(${mu.pronouns})` : '', base.status].filter(Boolean).join(' ');
          if (sub) info.append(el('div', 'm-status', sub));
        }
        row.append(info);
        const b = badgeEl(key); if (b) row.append(b);
        const more = el('button', 'icon-btn member-more'); more.type = 'button'; more.title = 'Member options'; more.setAttribute('aria-label', 'Member options'); more.append(icon('more'));
        more.onclick = (e) => { e.stopPropagation(); const r = more.getBoundingClientRect(); memberMenu({ clientX: r.left, clientY: r.bottom + 2 }, srv, base); };
        row.append(more);
        row.onclick = () => { if (mu.id !== state.me.id) openView({ type: 'd', id: mu.id }); };
        row.onkeydown = (e) => { if (e.key === 'Enter') row.click(); };
        row.oncontextmenu = (e) => { e.preventDefault(); memberMenu(e, srv, base); };
        body.append(row);
      }
    };
    group('online', online);
    group('offline', offline);
    body.scrollTop = keep;
  }

  // pins
  async function loadPins() {
    if (state.panel !== 'pins') return;
    const body = $('#sideBody');
    const v = state.view;
    if (!v) { body.textContent = ''; body.append(el('div', 'side-note', 'Open a channel to see its pins.')); return; }
    try {
      const list = await api(`/api/pins?kind=${v.type}&id=${v.id}`);
      if (state.panel !== 'pins' || keyOf(state.view) !== keyOf(v)) return;
      body.textContent = '';
      if (!list.length) { body.append(el('div', 'side-note', 'Nothing pinned here yet. Use the pin button on any message.')); return; }
      for (const m of list) body.append(resultEl(m, v, true));
    } catch (ex) { toast(ex.message); }
  }

  function resultEl(m, fallbackView, isPin) {
    const r = el('div', 'result');
    const head = el('div', 'r-head');
    const who = el('b', 'uc', displayName(m.author)); who.style.setProperty('--uc', m.author.color);
    head.append(who);
    if (!isPin) head.append(el('span', 'r-where', m.channelName ? '#' + m.channelName : 'direct message'));
    head.append(el('span', 'r-time', fmtTime(m.createdAt)));
    r.append(head);
    if (m.content) { const c = el('div', 'content'); c.dir = 'auto'; c.append(renderRich(m.content, serverOfChannel(channelById(m.channelId)))); r.append(c); }
    if (m.attachment) r.append(el('div', 'hint', 'file: ' + m.attachment.name));
    if (isPin) {
      const act = el('div', 'r-actions');
      const un = el('button', 'link', 'Unpin'); un.type = 'button';
      un.onclick = (e) => { e.stopPropagation(); togglePin(m); };
      act.append(un);
      r.append(act);
    }
    r.onclick = () => jumpTo(viewOfMessage(m) || fallbackView, m.id);
    return r;
  }

  // search
  let searchTimer = null;
  function buildSearch(body) {
    const box = el('div', 'search-box');
    const input = el('input');
    input.id = 'searchInput';
    input.placeholder = 'words, from:name, has:file';
    input.autocomplete = 'off'; input.spellcheck = false;
    input.value = state.searchQuery;
    const label = el('label');
    const cb = el('input'); cb.type = 'checkbox'; cb.id = 'searchScope'; cb.checked = state.searchScope;
    label.append(cb, el('span', '', 'only in this channel'));
    box.append(input, label, el('div', 'hint', 'Search covers every channel and your own direct messages.'));
    const results = el('div'); results.id = 'searchResults';
    body.append(box, results);
    input.addEventListener('input', () => { state.searchQuery = input.value; clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 300); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(searchTimer); runSearch(); } });
    cb.onchange = () => { state.searchScope = cb.checked; runSearch(); };
    renderSearchScope();
    if (state.searchQuery) runSearch();
    setTimeout(() => input.focus(), 0);
  }

  function renderSearchScope() {
    const cb = $('#searchScope');
    if (!cb) return;
    const isChannel = state.view?.type === 'c';
    cb.disabled = !isChannel;
    if (!isChannel) { cb.checked = false; state.searchScope = false; }
  }

  async function runSearch() {
    const out = $('#searchResults');
    if (!out) return;
    const q = state.searchQuery.trim();
    if (!q) { out.textContent = ''; return; }
    let url = '/api/search?q=' + encodeURIComponent(q);
    if (state.searchScope && state.view?.type === 'c') url += `&kind=c&id=${state.view.id}`;
    try {
      const list = await api(url);
      if (q !== state.searchQuery.trim()) return;
      out.textContent = '';
      if (!list.length) { out.append(el('div', 'side-note', 'No messages found.')); return; }
      for (const m of list) out.append(resultEl(m, null, false));
    } catch (ex) { toast(ex.message); }
  }

  function openSearch(query) {
    if (query !== undefined) state.searchQuery = query;
    setPanel('search');
  }

  // ---------- composer ----------
  function autosize() {
    const ta = $('#composerInput');
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 180) + 'px';
  }

  function insertAtCursor(text) {
    const ta = $('#composerInput');
    const s = ta.selectionStart, e = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
    ta.selectionStart = ta.selectionEnd = s + text.length;
    ta.focus(); autosize();
  }

  function emitMessageFor(v, content, attachment, replyTo, extra = {}) {
    return new Promise((resolve, reject) => {
      if (!v || v.type === 'f') return reject(new Error('Open a channel first'));
      if (!state.socket?.connected) return reject(new Error('Not connected'));
      const ev = v.type === 'c' ? 'message:send' : v.type === 'g' ? 'group:send' : 'dm:send';
      const base = v.type === 'c' ? { channelId: v.id } : v.type === 'g' ? { groupId: v.id } : { toUserId: v.id };
      const payload = { ...base, content, attachment, replyTo, ...extra };
      state.socket.timeout(12000).emit(ev, payload, (err, res) => {
        if (err) reject(new Error('Timed out'));
        else if (res?.error) reject(new Error(res.error));
        else resolve(res?.message);
      });
    });
  }
  function emitMessage(content, attachment, replyTo, extra = {}) { return emitMessageFor(state.view, content, attachment, replyTo, extra); }

  // ---------- voice messages (record in the composer, sent as an audio attachment) ----------
  const voiceNote = { rec: null, stream: null, chunks: [], startedAt: 0, timer: null, cancel: false, busy: false, view: null, reply: null };
  const vnSupported = () => !!(navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined');
  function vnPickMime() {
    try {
      for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']) if (MediaRecorder.isTypeSupported?.(m)) return m;
    } catch { /* fall through */ }
    return '';
  }
  function renderVnBar() {
    const bar = $('#vnBar'); if (!bar) return;
    const on = !!voiceNote.rec;
    bar.classList.toggle('hidden', !on);
    bar.textContent = '';
    if (!on) return;
    const dot = el('span', 'vn-rec-dot');
    const label = el('b', 'vn-label', 'Recording voice message');
    const time = el('span', 'vn-time'); time.id = 'vnTime'; time.textContent = vnFmt((Date.now() - voiceNote.startedAt) / 1000);
    const wave = el('span', 'vn-wave'); for (let i = 0; i < 5; i++) wave.append(el('i'));
    const hint = el('span', 'vn-hint', 'up to 2:00 · Esc cancels');
    const cancel = el('button', '', 'Cancel'); cancel.type = 'button'; cancel.onclick = () => stopVoiceNote(true);
    const stop = el('button', 'primary', 'Stop & send'); stop.type = 'button'; stop.onclick = () => stopVoiceNote(false);
    bar.append(dot, label, time, wave, hint, cancel, stop);
    setTimeout(() => stop.focus(), 20);
  }
  async function startVoiceNote() {
    if (voiceNote.rec) { stopVoiceNote(false); return; }
    if (voiceNote.busy) return;
    if (!state.view || state.view.type === 'f') { toast('Open a channel or conversation first'); return; }
    if (!vnSupported()) { toast('Voice messages are not supported in this browser', 2600); return; }
    let stream;
    try {
      const audio = micConstraints();
      if (state.settings.micId) audio.deviceId = { ideal: state.settings.micId };
      stream = await navigator.mediaDevices.getUserMedia({ audio });
    } catch (e) { toast('Could not access the microphone: ' + (e?.message || e), 3200); return; }
    const mime = vnPickMime();
    let rec;
    try { rec = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 64000 }) : new MediaRecorder(stream); }
    catch (e) { stream.getTracks().forEach((t) => t.stop()); toast('Could not start recording: ' + (e?.message || e), 3000); return; }
    voiceNote.rec = rec; voiceNote.stream = stream; voiceNote.chunks = []; voiceNote.startedAt = Date.now(); voiceNote.cancel = false;
    voiceNote.view = { ...state.view }; voiceNote.reply = state.replyTo?.id ?? null;
    rec.ondataavailable = (e) => { if (e.data && e.data.size) voiceNote.chunks.push(e.data); };
    rec.onstop = () => finishVoiceNote(rec);
    rec.start(250);
    clearInterval(voiceNote.timer);
    voiceNote.timer = setInterval(() => {
      const t = document.querySelector('#vnTime'); if (t) t.textContent = vnFmt((Date.now() - voiceNote.startedAt) / 1000);
      if (Date.now() - voiceNote.startedAt > 120000) stopVoiceNote(false);
    }, 200);
    renderVnBar();
    $('#btnVoice')?.classList.add('recording');
    $('#composer')?.classList.add('recording');
  }
  function stopVoiceNote(cancel) {
    if (!voiceNote.rec) return;
    voiceNote.cancel = !!cancel;
    try { voiceNote.rec.stop(); } catch { const r = voiceNote.rec; voiceNote.rec = null; finishVoiceNote(r); }
  }
  async function finishVoiceNote(rec) {
    clearInterval(voiceNote.timer); voiceNote.timer = null;
    const stream = voiceNote.stream; try { stream?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
    const chunks = voiceNote.chunks; voiceNote.chunks = [];
    const cancelled = voiceNote.cancel;
    const duration = (Date.now() - voiceNote.startedAt) / 1000;
    const targetView = voiceNote.view, reply = voiceNote.reply;
    const mime = (rec && rec.mimeType) || chunks[0]?.type || 'audio/webm';
    voiceNote.rec = null; voiceNote.stream = null; voiceNote.cancel = false; voiceNote.view = null; voiceNote.reply = null;
    renderVnBar();
    $('#btnVoice')?.classList.remove('recording');
    $('#composer')?.classList.remove('recording');
    if (cancelled) { toast('Voice message discarded', 1400); return; }
    if (duration < 0.5 || !chunks.length) { toast('Too short — record for at least half a second', 2200); return; }
    voiceNote.busy = true;
    const baseType = mime.split(';')[0] || 'audio/webm';
    const ext = baseType.includes('ogg') ? 'ogg' : baseType.includes('mp4') ? 'm4a' : baseType.includes('wav') ? 'wav' : 'webm';
    try {
      toast('Sending voice message…', 30000);
      const blob = new Blob(chunks, { type: baseType });
      const file = new File([blob], 'voice-message.' + ext, { type: baseType });
      const data = await uploadOne(file, () => {});
      $('#toast').classList.add('hidden');
      let caption = '', replyId = reply;
      if (state.view && targetView && keyOf(state.view) === keyOf(targetView)) {
        const input = $('#composerInput'); caption = input.value.trim();
        input.value = ''; autosize(); saveDraftNow(); closeAc();
        if (state.replyTo?.id === reply) { state.replyTo = null; renderReplyBar(); }
        replyId = reply;
      }
      const sent = await emitMessageFor(targetView, caption, { url: data.url, name: 'Voice message', type: baseType, size: blob.size, duration: Math.round(duration * 10) / 10 }, replyId);
      if (caption) toast('Voice message sent', 1500);
      return sent;
    } catch (ex) { toast('Voice message failed: ' + ex.message, 3400); }
    finally { voiceNote.busy = false; }
  }

  // an odd number of ``` means a code block is still open: Enter should add a line, Ctrl+Enter sends
  const insideFence = (text) => ((text.match(/```/g) || []).length % 2) === 1;

  function saveDraftNow() {
    if (!state.view) return;
    state.drafts[keyOf(state.view)] = $('#composerInput').value;
    saveDrafts();
  }

  async function submitComposer() {
    const input = $('#composerInput');
    let text = input.value;
    if (!text.trim() || !state.view || state.view.type === 'f') return;
    if (state.trivia) {
      const answer = resolveTrivia(text);
      if (answer) text = answer;
    }
    if (text.startsWith('/')) {
      // clear first: commands like /create, /join and /profile switch views or open dialogs,
      // and switching views saves whatever is in the box as the old channel's draft
      input.value = ''; autosize(); closeAc(); saveDraftNow();
      const r = await runCommand(text);
      if (r === 'handled' || r === 'keep') return;
      if (typeof r === 'string') text = r;
    }
    const reply = state.replyTo?.id;
    input.value = ''; autosize(); closeAc(); saveDraftNow();
    state.replyTo = null; renderReplyBar();
    try { await emitMessage(text, null, reply); }
    catch (ex) { toast('Could not send: ' + ex.message); input.value = text; autosize(); saveDraftNow(); }
  }

  let lastTyping = 0;
  function onComposerInput() {
    autosize();
    updateAc();
    if (state.view) {
      state.drafts[keyOf(state.view)] = $('#composerInput').value;
      clearTimeout(state.draftTimer);
      state.draftTimer = setTimeout(saveDrafts, 400);
    }
    if (state.settings.typing === false) return;
    const now = Date.now();
    if (!state.view || state.view.type === 'f' || now - lastTyping < 2000 || !$('#composerInput').value.trim()) return;
    lastTyping = now;
    const v = state.view;
    state.socket?.emit('typing', v.type === 'c' ? { channelId: v.id } : v.type === 'g' ? { groupId: v.id } : { toUserId: v.id });
  }

  function onComposerKey(e) {
    const ac = acState();
    if (ac) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveAc(1); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); moveAc(-1); return; }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey)) { e.preventDefault(); acceptAc(); return; }
      if (e.key === 'Escape') { e.preventDefault(); closeAc(); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      const ta = e.target;
      // Enter-to-send can be swapped for Ctrl+Enter; inside an open code block Enter always adds a line
      const send = state.settings.enterToSend !== false ? (e.ctrlKey || !insideFence(ta.value)) : e.ctrlKey;
      if (!send) return;
      e.preventDefault();
      submitComposer();
    } else if (e.key === 'Escape') {
      if (state.replyTo) { state.replyTo = null; renderReplyBar(); }
    } else if (e.key === 'ArrowUp' && !e.target.value && state.view) {
      const list = state.cache[keyOf(state.view)] || [];
      const mine = [...list].reverse().find((m) => m.fromId === state.me.id && m.content);
      if (mine) { e.preventDefault(); startEdit(mine); }
    }
  }

  // ---------- autocomplete: @mentions, /commands, :emoji: ----------
  const AC = { items: [], sel: 0, start: 0, end: 0 };
  const COMMANDS = [
    ['help', 'show shortcuts and commands'],
    ['me', 'send an action, like /me waves'],
    ['shrug', 'append a shrug'],
    ['tableflip', 'flip a table'],
    ['unflip', 'put the table back'],
    ['roll', 'roll dice, like /roll 2d6'],
    ['8ball', 'ask the magic 8-ball, like /8ball will it rain?'],
    ['coinflip', 'flip a coin, optionally guess /coinflip heads'],
    ['rps', 'rock-paper-scissors vs the bot: /rps rock'],
    ['trivia', 'answer a quick trivia question in chat'],
    ['code', 'start a code block, like /code js'],
    ['status', 'set your status text'],
    ['topic', 'set the topic of this channel'],
    ['invite', 'copy this server\'s invite code'],
    ['join', 'join a server with an invite code, like /join a1b2c3d4'],
    ['create', 'create a new server, like /create Movie night'],
    ['profile', 'edit your display name, bio, avatar and more'],
    ['theme', 'switch theme: mocha, latte, tokyo, terminal'],
    ['search', 'search messages'],
    ['pins', 'show pinned messages'],
    ['ping', 'show your latency to the server'],
    ['leave', 'disconnect from voice']
  ];

  const acState = () => (!$('#ac').classList.contains('hidden') && AC.items.length ? AC : null);
  function closeAc() { $('#ac').classList.add('hidden'); AC.items = []; }

  function updateAc() {
    const ta = $('#composerInput');
    const pos = ta.selectionStart;
    const before = ta.value.slice(0, pos);
    let m, items = [];
    if ((m = before.match(/(?:^|\s)@([\w.-]*)$/))) {
      const q = m[1].toLowerCase();
      AC.start = pos - m[1].length - 1; AC.end = pos;
      const names = [...state.users.values()].map((u) => ({ label: '@' + u.username, hint: u.id === state.me.id ? 'you' : state.online.has(u.id) ? 'online' : 'offline', insert: '@' + u.username + ' ', rank: state.online.has(u.id) ? 0 : 1 }));
      names.push({ label: '@everyone', hint: 'notify all members', insert: '@everyone ', rank: 2 });
      items = names.filter((n) => n.label.slice(1).toLowerCase().startsWith(q) || (q && n.label.toLowerCase().includes(q))).sort((a, b) => a.rank - b.rank).slice(0, 8);
    } else if ((m = before.match(/^\/([\w]*)$/))) {
      AC.start = 0; AC.end = pos;
      const q = m[1].toLowerCase();
      items = COMMANDS.filter(([n]) => n.startsWith(q)).map(([n, d]) => ({ label: '/' + n, hint: d, insert: '/' + n + ' ' }));
      const builtinNames = new Set(COMMANDS.map(([n]) => n));
      for (const [n, c] of pluginRuntime.commands) {
        if (builtinNames.has(n) || !n.startsWith(q)) continue;
        items.push({ label: '/' + n, hint: c.description || 'plugin command', insert: '/' + n + ' ' });
      }
    } else if ((m = before.match(/(?:^|\s):([a-z0-9_+-]{2,})$/i))) {
      const q = m[1].toLowerCase();
      AC.start = pos - m[1].length - 1; AC.end = pos;
      items = Object.entries(SHORTCODES).filter(([n]) => n.startsWith(q)).slice(0, 8).map(([n, e]) => ({ label: e + '  :' + n + ':', hint: '', insert: e + ' ' }));
    }
    if (!items.length) { closeAc(); return; }
    AC.items = items; AC.sel = 0;
    drawAc();
  }

  function drawAc() {
    const box = $('#ac');
    box.textContent = '';
    AC.items.forEach((it, i) => {
      const li = el('li', i === AC.sel ? 'sel' : '');
      li.append(el('span', '', it.label), el('span', 'a-hint', it.hint));
      li.onmousedown = (e) => { e.preventDefault(); AC.sel = i; acceptAc(); };
      box.append(li);
    });
    const r = $('#composer').getBoundingClientRect();
    box.classList.remove('hidden');
    box.style.left = r.left + 'px';
    box.style.bottom = (window.innerHeight - r.top + 6) + 'px';
    box.style.top = 'auto';
  }
  function moveAc(d) { AC.sel = (AC.sel + d + AC.items.length) % AC.items.length; drawAc(); }
  function acceptAc() {
    const it = AC.items[AC.sel];
    if (!it) return;
    const ta = $('#composerInput');
    ta.value = ta.value.slice(0, AC.start) + it.insert + ta.value.slice(AC.end);
    ta.selectionStart = ta.selectionEnd = AC.start + it.insert.length;
    closeAc(); autosize(); ta.focus();
  }

  // ---------- minigames ----------
  const EIGHT_BALL = [
    'It is certain.', 'Without a doubt.', 'Yes — definitely.', 'Most likely.', 'Signs point to yes.',
    'Reply hazy, try again.', 'Ask again later.', 'Cannot predict now.', 'Do not count on it.',
    'My sources say no.', 'Outlook not so good.', 'Very doubtful.'
  ];
  const TRIVIA = [
    { q: 'Which planet is known as the Red Planet?', a: 'mars' },
    { q: 'How many legs does a spider have?', a: '8', alt: ['eight'] },
    { q: 'What is the largest ocean on Earth?', a: 'pacific', alt: ['pacific ocean'] },
    { q: 'Which language runs in a web browser?', a: 'javascript', alt: ['js'] },
    { q: 'What is the chemical symbol for gold?', a: 'au' },
    { q: 'How many continents are there?', a: '7', alt: ['seven'] },
    { q: 'What animal is known as man\'s best friend?', a: 'dog', alt: ['dogs', 'a dog'] },
    { q: 'What is the square root of 144?', a: '12', alt: ['twelve'] },
    { q: 'Which country is famous for sushi?', a: 'japan' },
    { q: 'How many colors are in a rainbow?', a: '7', alt: ['seven'] },
    { q: 'What is the capital of France?', a: 'paris' },
    { q: 'Which gas do plants absorb from the air?', a: 'carbon dioxide', alt: ['co2'] }
  ];

  function recordGame(game, win) {
    if (!pluginOn('gameStats')) return;
    api('/api/games/stats', { method: 'POST', json: { game, win: !!win } }).catch(() => {});
  }
  const who = () => state.me.displayName || state.me.username;
  function playTrivia() {
    const item = TRIVIA[Math.floor(Math.random() * TRIVIA.length)];
    if (state.view) state.trivia = { key: keyOf(state.view), answer: item.a, alt: item.alt || [], expires: Date.now() + 45000 };
    return `🧠 **Trivia:** ${item.q}\nType your answer in chat within 45 seconds!`;
  }
  function resolveTrivia(text) {
    const t = state.trivia;
    if (!t) return null;
    if (Date.now() > t.expires) { state.trivia = null; return null; }
    if (!state.view || keyOf(state.view) !== t.key) return null;
    const guess = text.trim().toLowerCase().replace(/[.!?]+$/, '');
    const answers = [t.answer, ...t.alt];
    if (answers.includes(guess)) {
      state.trivia = null;
      setTimeout(() => recordGame('trivia', true), 0);
      return `✅ Correct, **${who()}**! The answer was **${t.answer}**.`;
    }
    if (text.trim().length < 24 && !text.startsWith('/')) {
      state.trivia = null;
      setTimeout(() => recordGame('trivia', false), 0);
      return `❌ Not quite, **${who()}** — the answer was **${t.answer}**.`;
    }
    return null;
  }

  // ---------- slash commands ----------
  async function runCommand(text) {
    const m = text.match(/^\/(\w+)(?:\s+([\s\S]*))?$/);
    if (!m) return null;
    const cmd = m[1].toLowerCase();
    const rest = (m[2] || '').trim();
    const isBuiltin = COMMANDS.some(([n]) => n === cmd);
    if (!isBuiltin) {
      const pluginResult = await runPluginCommand(cmd, rest);
      if (pluginResult !== null) return pluginResult;
      return null;   // not a command: send as a normal message (paths like /etc/hosts)
    }
    switch (cmd) {
      case 'help': openHelp(); return 'handled';
      case 'me': return rest ? `*${state.me.username} ${rest}*` : 'handled';
      case 'shrug': return (rest + ' ¯\\_(ツ)_/¯').trim();
      case 'tableflip': return (rest + ' (╯°□°)╯︵ ┻━┻').trim();
      case 'unflip': return (rest + ' ┬─┬ ノ( ゜-゜ノ)').trim();
      case 'roll': {
        const r = rest.match(/^(\d{0,2})d(\d{1,4})$/i) || ['', '1', '6'];
        const n = Math.max(1, Number(r[1] || 1)), sides = Math.max(2, Number(r[2]));
        const rolls = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides));
        const total = rolls.reduce((a, b) => a + b, 0);
        return `🎲 ${state.me.username} rolled ${n}d${sides}: ${n > 1 ? rolls.join(' + ') + ' = **' + total + '**' : '**' + total + '**'}`;
      }
      case '8ball': {
        if (!rest) { toast('Ask a question: /8ball will it rain?'); return 'handled'; }
        recordGame('8ball', false);
        const ans = EIGHT_BALL[Math.floor(Math.random() * EIGHT_BALL.length)];
        return `🎱 **${who()}** asks: *${rest}*\n> ${ans}`;
      }
      case 'coinflip': {
        const flip = Math.random() < 0.5 ? 'heads' : 'tails';
        const guess = rest.toLowerCase().replace(/[^a-z]/g, '');
        const icons = flip === 'heads' ? '🪙 Heads' : '🪙 Tails';
        if (guess === 'heads' || guess === 'tails') {
          const win = guess === flip;
          recordGame('coinflip', win);
          return `🪙 **${who()}** flipped **${flip}** and guessed ${guess} — ${win ? '🎉 You win!' : '💥 You lose!'}`;
        }
        return `🪙 **${who()}** flipped **${icons}**!`;
      }
      case 'rps': {
        const moves = ['rock', 'paper', 'scissors'];
        const mine = rest.toLowerCase().replace(/[^a-z]/g, '');
        if (!moves.includes(mine)) { toast('Usage: /rps rock | paper | scissors'); return 'handled'; }
        const bot = moves[Math.floor(Math.random() * 3)];
        const win = (mine === 'rock' && bot === 'scissors') || (mine === 'paper' && bot === 'rock') || (mine === 'scissors' && bot === 'paper');
        const draw = mine === bot;
        recordGame('rps', win);
        const em = { rock: '🪨', paper: '📄', scissors: '✂️' };
        return `${em[mine]} **${who()}** vs ${em[bot]} bot — ${draw ? '🤝 Draw!' : win ? '🎉 You win!' : '💥 You lose!'}`;
      }
      case 'trivia': return playTrivia();
      case 'code': {
        const ta = $('#composerInput');
        const lang = rest.split(/\s+/)[0] || '';
        ta.value = '```' + lang + '\n\n```';
        ta.selectionStart = ta.selectionEnd = 4 + lang.length;
        autosize(); ta.focus();
        return 'keep';
      }
      case 'status':
        try { await api('/api/me', { method: 'PATCH', json: { status: rest } }); toast(rest ? 'Status updated' : 'Status cleared', 1800); } catch (ex) { toast(ex.message); }
        return 'handled';
      case 'topic': {
        const ch = state.view?.type === 'c' ? channelById(state.view.id) : null;
        if (!ch) { toast('Topics only exist on channels'); return 'handled'; }
        try { await api('/api/channels/' + ch.id, { method: 'PATCH', json: { topic: rest } }); } catch (ex) { toast(ex.message); }
        return 'handled';
      }
      case 'invite': {
        const srv = activeServerObj();
        if (!srv) { toast('Open a server first'); return 'handled'; }
        copyText(srv.inviteCode); toast(`Invite code for ${srv.name} copied`, 2000);
        return 'handled';
      }
      case 'join': {
        if (!rest) { toast('Usage: /join <invite code>'); return 'handled'; }
        try {
          const { server, channels } = await api('/api/servers/join', { method: 'POST', json: { code: rest } });
          applyServerJoined(server, channels); switchServer(server.id, { noFocus: false }); renderSidebar();
        } catch (ex) { toast(ex.message); }
        return 'handled';
      }
      case 'create': {
        const name = rest || await askText('Create a server', '', 'My cool server');
        if (!name) return 'handled';
        try {
          const { server, channels } = await api('/api/servers', { method: 'POST', json: { name } });
          applyServerJoined(server, channels); switchServer(server.id, { noFocus: false }); renderSidebar();
          toast(`Created ${server.name}`, 2000);
        } catch (ex) { toast(ex.message); }
        return 'handled';
      }
      case 'profile': openSettings('profile'); return 'handled';
      case 'theme': {
        const t = THEMES.find((x) => x.id === rest.toLowerCase());
        if (!t) { toast('Themes: ' + THEMES.map((x) => x.id).join(', ')); return 'handled'; }
        state.settings.theme = t.id; saveSettings(); applySettings();
        return 'handled';
      }
      case 'search': openSearch(rest); return 'handled';
      case 'pins': setPanel('pins'); return 'handled';
      case 'ping': pingNow(); toast(state.ping != null ? `pong, ${state.ping} ms` : 'measuring…', 2000); return 'handled';
      case 'leave': if (voice.channelId != null) leaveVoice(); else toast('You are not in a voice channel'); return 'handled';
      default: return null;
    }
  }

  // ---------- uploads ----------
  function uploadOne(file, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', state.server + '/api/upload');
      xhr.setRequestHeader('Authorization', 'Bearer ' + state.token);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total * 100); };
      xhr.onload = () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText); } catch { /* ignore */ }
        if (xhr.status >= 200 && xhr.status < 300) resolve(data); else reject(new Error(data.error || 'Upload failed'));
      };
      xhr.onerror = () => reject(new Error('Network error'));
      const fd = new FormData();
      fd.append('file', file, file.name || 'file');
      xhr.send(fd);
    });
  }

  async function sendFiles(files) {
    if (!state.view) return toast('Open a channel or a conversation first');
    const input = $('#composerInput');
    let first = true;
    for (const file of files) {
      try {
        toast(`Uploading ${file.name || 'file'}…`, 60000, 0);
        const data = await uploadOne(file, (pct) => toast(`Uploading ${file.name || 'file'}… ${Math.round(pct)}%`, 60000, pct));
        let caption = '', reply;
        if (first) { caption = input.value.trim(); input.value = ''; autosize(); reply = state.replyTo?.id; state.replyTo = null; renderReplyBar(); first = false; }
        await emitMessage(caption, data, reply);
        $('#toast').classList.add('hidden');
      } catch (ex) {
        toast('Upload failed: ' + ex.message);
        break;
      }
    }
  }

  // ---------- voice, calls, screen share & watch together (WebRTC mesh) ----------
  const userVolume = (uid) => { const v = Number(state.settings.userVolumes?.[uid]); return Number.isFinite(v) ? v : 100; };
  const localMuted = (uid) => !!state.settings.localMuted?.[uid];
  function setUserVolume(uid, val) {
    state.settings.userVolumes = { ...(state.settings.userVolumes || {}), [uid]: Math.max(0, Math.min(200, Math.round(Number(val) || 0))) };
    saveSettings(); syncAudio(); renderStatus();
  }
  function toggleLocalMute(uid) {
    const on = !localMuted(uid);
    const next = { ...(state.settings.localMuted || {}) };
    if (on) next[uid] = true; else delete next[uid];
    state.settings.localMuted = next; saveSettings(); syncAudio();
    toast(on ? `Muted ${displayName(userById(uid))} for yourself` : `Unmuted ${displayName(userById(uid))} for yourself`, 1600);
  }

  async function joinVoice(channelId) { return joinVoiceRoom(channelRoomKey(channelId)); }
  async function joinVoiceRoom(room, opts = {}) {
    if (voice.room === room) return;
    if (voice.room) leaveVoice();
    if (!room) return;
    let stream;
    try {
      const audio = micConstraints();
      if (state.settings.micId) audio.deviceId = { ideal: state.settings.micId };
      stream = await navigator.mediaDevices.getUserMedia({ audio });
    } catch (e) {
      toast('Could not access the microphone: ' + e.message);
      return;
    }
    voice.stream = stream;
    voice.room = room;
    const vcStage = room.startsWith('c:') && !!channelById(Number(room.slice(2)))?.stage;
    voice.audience = vcStage; // provisional until the server answers; stage listeners start muted
    voice.muted = vcStage ? true : !!state.settings.muteOnJoin;
    voice.deafened = false;
    voice.screenSharing = false; voice.screenStream = null;
    voice.watchOpen = false; voice.watch = null; voice.watchInput = ''; voice.watchApplying = false;
    voice.pttHeld = false;
    voice.stageRequests = []; voice.speakingRequested = false; voice.soundboardOpen = false;
    watchLevel(state.me.id, stream);
    syncAudio();
    renderVoicePanel(); renderSidebar(); renderCallStage();
    state.socket.emit('voice:join', { room }, async (res) => {
      if (!res || res.error) { toast(res?.error || 'Could not join voice'); leaveVoice(); return; }
      if (voice.room !== room) return;
      voice.audience = !!res.audience;
      if (voice.audience) voice.muted = true; else if (vcStage) voice.muted = !!state.settings.muteOnJoin;
      syncAudio(); renderVoicePanel(); renderCallStage();
      applyVoiceFlags();
      for (const p of res.peers || []) {
        try { await createPeer(p.socketId, p.userId, true); } catch (e) { console.error('voice peer error', e); }
      }
    });
    if (!opts.silent) toast(vcStage ? `Joined stage ${roomLabel(room)}` : `Joined ${roomLabel(room)}`, 1700);
  }

  function micConstraints() {
    const clean = state.settings.micCleanup !== false;
    return { echoCancellation: clean, noiseSuppression: clean, autoGainControl: clean };
  }

  async function makeOffer(socketId, peer) {
    try {
      const offer = await peer.pc.createOffer();
      await peer.pc.setLocalDescription(offer);
      state.socket?.emit('voice:signal', { to: socketId, data: { description: peer.pc.localDescription } });
    } catch (e) { console.error('voice offer error', e); }
  }

  async function createPeer(socketId, userId, initiator) {
    const existing = voice.peers.get(socketId);
    if (existing) return existing;
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const peer = { socketId, pc, userId, audio: null, screenAudio: null, remoteScreenStream: null, videoTrack: null, pending: [], screenSenders: [] };
    voice.peers.set(socketId, peer);
    voice.stream?.getTracks().forEach((t) => pc.addTrack(t, voice.stream));
    if (voice.screenSharing && voice.screenStream) {
      for (const t of voice.screenStream.getTracks()) {
        try { peer.screenSenders.push(pc.addTrack(t, voice.screenStream)); } catch { /* skip this track */ }
      }
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) state.socket?.emit('voice:signal', { to: socketId, data: { candidate: e.candidate } });
    };
    pc.ontrack = (e) => {
      const stream = e.streams[0] || new MediaStream([e.track]);
      if (e.track.kind === 'video') {
        peer.videoTrack = e.track;
        peer.remoteScreenStream = stream;
        e.track.addEventListener('ended', () => {
          if (peer.videoTrack === e.track) { peer.videoTrack = null; peer.remoteScreenStream = null; }
          const stage = $('#callStage'); if (stage) { stage.dataset.sig = ''; renderCallStage(); }
        });
        const stage = $('#callStage'); if (stage) { stage.dataset.sig = ''; renderCallStage(); }
        return;
      }
      // a second audio track belongs to the sharer's screen audio (their mic track arrives on its own stream)
      if (e.track.kind === 'audio' && e.streams[0] && e.streams[0].getVideoTracks().length) {
        const sa = new Audio(); sa.srcObject = stream;
        applyAudioOutput(sa); sa.play().catch(() => {});
        if (peer.screenAudio) { try { peer.screenAudio.pause(); } catch { /* ignore */ } }
        peer.screenAudio = sa;
        syncAudio();
        return;
      }
      const a = new Audio();
      a.srcObject = stream;
      applyAudioOutput(a);
      a.play().catch(() => {});
      peer.audio = a;
      syncAudio();
      watchLevel(userId, stream);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') toast('Voice connection to ' + userName(userId) + ' failed (network or firewall?)');
    };
    if (initiator) await makeOffer(socketId, peer);
    return peer;
  }

  async function onVoiceSignal({ from, userId, data }) {
    if (!voice.room) return;
    let peer = voice.peers.get(from);
    try {
      if (data?.description) {
        if (data.description.type === 'offer') {
          if (!peer) peer = await createPeer(from, userId, false);
          const collision = peer.pc.signalingState !== 'stable';
          const polite = String(state.socket?.id || '') < String(from);
          if (collision && !polite) return; // the other side's offer wins; ours will be answered by them
          if (collision) await Promise.all([peer.pc.setLocalDescription({ type: 'rollback' }), peer.pc.setRemoteDescription(data.description)]);
          else await peer.pc.setRemoteDescription(data.description);
          for (const c of peer.pending.splice(0)) await peer.pc.addIceCandidate(c).catch(() => {});
          const answer = await peer.pc.createAnswer();
          await peer.pc.setLocalDescription(answer);
          state.socket.emit('voice:signal', { to: from, data: { description: peer.pc.localDescription } });
        } else if (data.description.type === 'answer' && peer) {
          if (peer.pc.signalingState !== 'have-local-offer') return;
          await peer.pc.setRemoteDescription(data.description);
          for (const c of peer.pending.splice(0)) await peer.pc.addIceCandidate(c).catch(() => {});
        }
      } else if (data?.candidate && peer) {
        if (peer.pc.remoteDescription) await peer.pc.addIceCandidate(data.candidate).catch(() => {});
        else peer.pending.push(data.candidate);
      }
    } catch (e) {
      console.error('voice signal error', e);
    }
  }

  function closePeer(socketId) {
    const peer = voice.peers.get(socketId);
    if (!peer) return;
    try { peer.pc.close(); } catch { /* already closed */ }
    if (peer.audio) peer.audio.srcObject = null;
    if (peer.screenAudio) { try { peer.screenAudio.pause(); } catch { /* ignore */ } peer.screenAudio.srcObject = null; }
    voice.analysers.delete(peer.userId);
    voice.peers.delete(socketId);
  }

  function stopScreenShareLocal() {
    voice.screenSharing = false;
    voice.screenStream?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    voice.screenStream = null;
  }

  function syncScreenTrackOnPeers() {
    for (const [sid, p] of voice.peers) {
      for (const s of p.screenSenders || []) { try { p.pc.removeTrack(s); } catch { /* ignore */ } }
      p.screenSenders = [];
      if (voice.screenSharing && voice.screenStream) {
        for (const t of voice.screenStream.getTracks()) { try { p.screenSenders.push(p.pc.addTrack(t, voice.screenStream)); } catch { /* skip */ } }
      }
      makeOffer(sid, p);
    }
  }

  // ---------- screen share options ----------
  const SHARE_QUALITIES = {
    '480p': { label: '480p · 30 fps (low bandwidth)', width: 854, height: 480, fps: 30 },
    '720p': { label: '720p · 30 fps', width: 1280, height: 720, fps: 30 },
    '1080p30': { label: '1080p · 30 fps (recommended)', width: 1920, height: 1080, fps: 30 },
    '1080p60': { label: '1080p · 60 fps (smooth motion)', width: 1920, height: 1080, fps: 60 },
    '1440p30': { label: '1440p · 30 fps (sharp text)', width: 2560, height: 1440, fps: 30 },
    'source': { label: 'Source · 30 fps (native resolution)', width: 0, height: 0, fps: 30 }
  };
  function openShareDialog() {
    if (!voice.room) { toast('Join a voice call first'); return; }
    if (voice.screenSharing) { stopScreenShare(); return; }
    if (!navigator.mediaDevices?.getDisplayMedia) { toast('Screen sharing is not available here'); return; }
    document.querySelector('#shareDialog')?.remove();
    const ov = el('div', 'overlay'); ov.id = 'shareDialog';
    const dlg = el('div', 'dialog share-dialog'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-label', 'Share your screen');
    dlg.append(el('h2', '', 'Share your screen'));
    const bridge = !!window.meow?.screens?.list && !!window.meow?.screens?.select;
    let selectedSource = '';
    let surfaceSel = null;
    if (bridge) {
      const status = el('div', 'hint', 'Pick a screen or window to share:');
      const gridWrap = el('div', 'share-sources');
      dlg.append(status, gridWrap);
      window.meow.screens.list().then((list) => {
        const sources = Array.isArray(list) ? list : [];
        gridWrap.textContent = '';
        if (!sources.length) { gridWrap.append(el('div', 'hint', 'No screens or windows were found.')); return; }
        const addGroup = (title, items) => {
          if (!items.length) return;
          gridWrap.append(el('div', 'share-group-title', title));
          for (const src of items) {
            const card = el('button', 'share-src'); card.type = 'button'; card.dataset.id = src.id; card.title = src.name;
            if (src.thumbnail) { const img = document.createElement('img'); img.src = src.thumbnail; img.alt = ''; card.append(img); } else card.append(el('div', 'share-src-noimg'));
            card.append(el('span', 'share-src-name', src.name));
            card.onclick = () => { selectedSource = src.id; gridWrap.querySelectorAll('.share-src').forEach((c) => c.classList.toggle('on', c === card)); };
            gridWrap.append(card);
          }
        };
        addGroup('Screens', sources.filter((s) => s.type === 'screen'));
        addGroup('Windows', sources.filter((s) => s.type === 'window'));
        const first = sources.find((s) => s.type === 'screen') || sources[0];
        if (first) { selectedSource = first.id; const c = [...gridWrap.querySelectorAll('.share-src')].find((x) => x.dataset.id === first.id); if (c) c.classList.add('on'); }
      }).catch(() => { gridWrap.append(el('div', 'hint', 'Could not list screens — the primary screen will be shared.')); });
    } else {
      dlg.append(el('div', 'hint', 'Your browser will ask you to pick a screen, window or tab.'));
      surfaceSel = el('select');
      for (const [v, l] of [['', 'Let the browser choose'], ['monitor', 'Entire screen'], ['window', 'Application window'], ['browser', 'Browser tab']]) { const o = el('option', '', l); o.value = v; surfaceSel.append(o); }
      const sr = el('div', 'share-row'); sr.append(el('span', 'lbl', 'What to share'), surfaceSel); dlg.append(sr);
    }
    const qSel = el('select');
    for (const [id, q] of Object.entries(SHARE_QUALITIES)) { const o = el('option', '', q.label); o.value = id; if ((state.settings.shareQuality || '1080p30') === id) o.selected = true; qSel.append(o); }
    const qRow = el('div', 'share-row'); qRow.append(el('span', 'lbl', 'Quality'), qSel); dlg.append(qRow);
    const audioCb = el('input'); audioCb.type = 'checkbox'; audioCb.checked = bridge ? false : !!state.settings.shareAudio; audioCb.disabled = bridge;
    const audioLab = el('label', 'check-line'); audioLab.append(audioCb, el('span', '', bridge ? 'Share system audio (available in the browser version — the desktop app captures video only)' : 'Share system audio (only when the selected source allows it)'));
    dlg.append(audioLab);
    dlg.append(el('div', 'hint small', 'Lower quality uses less bandwidth. While sharing you can stop from the Share button, the sidebar voice panel, or your browser\'s sharing bar.'));
    const row = el('div', 'row');
    const cancel = el('button', '', 'Cancel'); cancel.type = 'button';
    const go = el('button', 'primary', 'Start sharing'); go.type = 'button';
    row.append(cancel, go); dlg.append(row);
    ov.append(dlg); document.body.append(ov);
    const close = () => ov.remove();
    cancel.onclick = close;
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    go.onclick = async () => {
      state.settings.shareQuality = qSel.value; if (!bridge) state.settings.shareAudio = audioCb.checked; saveSettings();
      close();
      await beginScreenShare({ quality: qSel.value, audio: audioCb.checked, sourceId: selectedSource, surface: surfaceSel ? surfaceSel.value : '' });
    };
  }
  async function beginScreenShare({ quality, audio, sourceId, surface }) {
    if (!voice.room) { toast('Join a voice call first'); return; }
    const q = SHARE_QUALITIES[quality] || SHARE_QUALITIES['1080p30'];
    const video = { frameRate: { ideal: q.fps, max: q.fps } };
    if (q.width) { video.width = { ideal: q.width, max: q.width }; video.height = { ideal: q.height, max: q.height }; }
    const bridge = !!window.meow?.screens?.select;
    if (!bridge && surface) video.displaySurface = surface;
    const constraints = { video, audio: bridge ? false : !!audio };
    if (!bridge) { constraints.preferCurrentTab = false; constraints.selfBrowserSurface = 'exclude'; constraints.surfaceSwitching = 'include'; constraints.systemAudio = audio ? 'include' : 'exclude'; constraints.monitorTypeSurfaces = 'include'; }
    try {
      if (bridge) {
        if (!sourceId) { toast('Pick a screen or window to share'); return; }
        await window.meow.screens.select(sourceId);
      }
      let stream;
      try { stream = await navigator.mediaDevices.getDisplayMedia(constraints); }
      catch (e) { if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') toast('Screen share failed: ' + (e?.message || e), 3200); return; }
      if (!voice.room) { stream.getTracks().forEach((t) => t.stop()); return; }
      voice.screenStream = stream; voice.screenSharing = true;
      const track = stream.getVideoTracks()[0];
      if (track && 'contentHint' in track) { try { track.contentHint = quality === '1080p60' ? 'motion' : 'detail'; } catch { /* optional */ } }
      track?.addEventListener('ended', () => { if (voice.screenStream === stream) stopScreenShare(); });
      const hasAudio = stream.getAudioTracks().length > 0;
      syncScreenTrackOnPeers();
      applyVoiceFlags();
      toast(hasAudio ? 'Sharing your screen with audio' : (audio ? 'Sharing your screen (this source did not provide audio)' : 'Sharing your screen'), 2300);
    } catch (e) { toast('Screen share failed: ' + (e?.message || e), 3200); }
  }
  function toggleScreenShare() {
    if (!voice.room) { toast('Join a voice call first'); return; }
    if (voice.screenSharing) { stopScreenShare(); return; }
    openShareDialog();
  }

  function stopScreenShare() {
    if (!voice.screenSharing && !voice.screenStream) return;
    stopScreenShareLocal();
    syncScreenTrackOnPeers();
    if (voice.room) applyVoiceFlags(); else renderCallStage();
  }

  function leaveVoice() {
    if (!voice.room && !voice.stream) return;
    const hadRoom = voice.room;
    stopScreenShareLocal();
    for (const id of [...voice.peers.keys()]) closePeer(id);
    voice.stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    voice.stream = null;
    if (hadRoom) state.socket?.emit('voice:leave');
    voice.room = null;
    voice.muted = false; voice.deafened = false; voice.pttHeld = false;
    voice.watchOpen = false; voice.watch = null; voice.watchInput = ''; voice.watchApplying = false;
    voice.audience = false; voice.stageRequests = []; voice.speakingRequested = false; voice.soundboardOpen = false;
    voice.analysers.clear();
    clearInterval(voice.timer); voice.timer = null;
    voice.ctx?.close().catch(() => {}); voice.ctx = null;
    renderVoicePanel(); renderSidebar(); renderCallStage();
  }

  // local mic gating (mute, deafen, push-to-talk) and per-user volume / local mute
  function syncAudio() {
    const micOn = !(voice.muted || voice.deafened || voice.audience || (state.settings.ptt && !voice.pttHeld));
    voice.stream?.getAudioTracks().forEach((t) => (t.enabled = micOn));
    for (const p of voice.peers.values()) {
      if (!p.audio) continue;
      p.audio.muted = voice.deafened || localMuted(p.userId);
      p.audio.volume = Math.max(0, Math.min(2, userVolume(p.userId) / 100));
      if (p.screenAudio) {
        p.screenAudio.muted = voice.deafened || localMuted(p.userId);
        p.screenAudio.volume = Math.max(0, Math.min(1, userVolume(p.userId) / 100));
      }
    }
  }
  function applyVoiceFlags() {
    syncAudio();
    state.socket?.emit('voice:self', { muted: voice.muted, deafened: voice.deafened, screen: voice.screenSharing });
    renderVoicePanel(); renderSidebar(); renderCallStage();
  }
  function toggleMute() { if (!voice.room) return; voice.muted = !voice.muted; applyVoiceFlags(); }
  function toggleDeafen() { if (!voice.room) return; voice.deafened = !voice.deafened; applyVoiceFlags(); }
  function setPtt(held) {
    if (!state.settings.ptt || !voice.room || voice.audience) return;
    if (voice.pttHeld === held) return;
    voice.pttHeld = held;
    syncAudio();
    renderVoicePanel();
    updateCallStageFlags();
  }

  function renderVoicePanel() {
    const panel = $('#voicePanel');
    renderStatus();
    if (!voice.room) { panel.classList.add('hidden'); $('#btnScreen').classList.remove('on'); $('#btnWatch').classList.remove('on'); return; }
    panel.classList.remove('hidden');
    $('#vpChannel').textContent = roomLabel(voice.room);
    const off = voice.muted || voice.deafened;
    $('#btnMute').classList.toggle('off', off);
    $('#btnMute').title = (off ? 'Unmute' : 'Mute') + ' microphone (Ctrl+Shift+M)';
    setIcon('#btnMute', off ? 'micOff' : 'mic');
    $('#btnDeafen').classList.toggle('off', voice.deafened);
    $('#btnDeafen').title = (voice.deafened ? 'Undeafen' : 'Deafen') + ' (Ctrl+Shift+D)';
    setIcon('#btnDeafen', voice.deafened ? 'headphonesOff' : 'headphones');
    $('#btnScreen').classList.toggle('on', voice.screenSharing);
    $('#btnScreen').title = voice.screenSharing ? 'Stop sharing screen' : 'Share your screen';
    $('#btnWatch').classList.toggle('on', voice.watchOpen);
    $('#btnWatch').title = voice.watchOpen ? 'Hide watch together' : 'Watch together';
  }

  // --- watch together ---
  function parseWatchUrl(raw) {
    const url = String(raw || '').trim();
    if (!url) return null;
    const yt = youtubeId(url);
    if (yt) return { url, kind: 'yt', yt, playing: false, time: 0, loadSeq: (voice.watch?.loadSeq || 0) + 1, renderSeq: 0 };
    if (/^https?:\/\//i.test(url) && /\.(mp4|webm|ogv|ogg|mov|m4v)(\?|#|$)/i.test(url)) return { url, kind: 'video', yt: '', playing: false, time: 0, loadSeq: (voice.watch?.loadSeq || 0) + 1, renderSeq: 0 };
    return null;
  }
  function startWatch(raw) {
    if (!voice.room) { toast('Join a voice call first'); return; }
    const url = String(raw ?? voice.watchInput ?? '').trim();
    if (!url) { toast('Paste a YouTube link or a video URL'); return; }
    const w = parseWatchUrl(url);
    if (!w) { toast('Only YouTube links and direct video files (.mp4, .webm) can be watched together', 4200); return; }
    w.playing = true;
    voice.watch = w; voice.watchInput = url; voice.watchOpen = true;
    state.socket?.emit('watch:sync', { action: 'load', url, time: 0, playing: true });
    renderCallStage();
  }
  function toggleWatch() {
    if (!voice.room) { toast('Join a voice call first'); return; }
    voice.watchOpen = !voice.watchOpen;
    renderCallStage(); renderVoicePanel();
  }
  function emitWatch(action, time) {
    const w = voice.watch;
    if (!w || !state.socket) return;
    state.socket.emit('watch:sync', { action, url: w.url, time: Math.max(0, Number(time) || 0), playing: action === 'play' ? true : action === 'pause' ? false : !!w.playing });
  }
  function applyWatchLocal(action) {
    const w = voice.watch;
    if (!w) return;
    const frame = document.querySelector('#callStage .watch-frame');
    if (!frame) return;
    if (w.kind === 'video') {
      const v = frame.querySelector('video');
      if (!v) return;
      if (action === 'play') v.play().catch(() => {});
      else if (action === 'pause') v.pause();
      else if (action === 'seek') { try { v.currentTime = Math.max(0, w.time || 0); } catch { /* not ready */ } v.play().catch(() => {}); }
    } else if (w.kind === 'yt') {
      const f = frame.querySelector('iframe');
      const start = Math.max(0, Math.floor(w.time || 0));
      const auto = action === 'pause' ? 0 : 1;
      if (f) f.src = `https://www.youtube-nocookie.com/embed/${w.yt}?rel=0&start=${start}&autoplay=${auto}`;
    }
  }
  function updateWatchNow() {
    const w = voice.watch;
    document.querySelectorAll('#callStage .watch-now').forEach((n) => {
      if (!w) { n.textContent = 'Start a video to watch together'; return; }
      const name = w.kind === 'yt' ? 'YouTube video' : w.url.replace(/^https?:\/\//, '').slice(0, 48);
      n.textContent = `${name} · ${w.playing ? 'playing' : 'paused'}`;
    });
  }
  function applyWatchSync(payload) {
    if (!voice.room || !payload) return;
    const { action, url, time } = payload;
    if (action === 'load') {
      const w = parseWatchUrl(url);
      if (!w) return;
      w.playing = payload.playing !== false;
      w.time = Number(time) || 0;
      voice.watch = w; voice.watchInput = url; voice.watchOpen = true;
      renderCallStage();
      return;
    }
    if (!voice.watch) return;
    if (url && url !== voice.watch.url) { applyWatchSync({ ...payload, action: 'load', url }); return; }
    voice.watchApplying = true;
    if (action === 'play' || action === 'pause') {
      voice.watch.playing = action === 'play';
      voice.watch.time = Number(time) || voice.watch.time;
      applyWatchLocal(action);
    } else if (action === 'seek') {
      voice.watch.time = Number(time) || 0;
      applyWatchLocal('seek');
    } else if (action === 'state') {
      voice.watch.playing = !!payload.playing;
      voice.watch.time = Number(time) || 0;
    }
    setTimeout(() => { voice.watchApplying = false; updateWatchNow(); }, 220);
    updateWatchNow();
  }
  function buildWatchBox() {
    const wb = el('div', 'watch-box');
    const bar = el('div', 'watch-bar');
    const inp = el('input');
    inp.placeholder = 'Paste a YouTube link or a video URL (.mp4, .webm)';
    inp.value = voice.watchInput || voice.watch?.url || '';
    inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.setAttribute('aria-label', 'Watch together URL');
    inp.addEventListener('input', () => { voice.watchInput = inp.value; });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); startWatch(inp.value); } });
    const go = el('button'); go.type = 'button'; go.append(icon('play'), el('span', '', 'Watch'));
    go.onclick = () => startWatch(inp.value);
    bar.append(inp, go, el('span', 'watch-now'));
    wb.append(bar);
    const w = voice.watch;
    if (w) {
      const frame = el('div', 'watch-frame');
      if (w.kind === 'yt') {
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${w.yt}?rel=0&start=${Math.max(0, Math.floor(w.time || 0))}&autoplay=${w.playing ? 1 : 0}`;
        f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        f.title = 'Watch together';
        frame.append(f);
      } else {
        const v = document.createElement('video');
        v.src = w.url; v.controls = true; v.autoplay = !!w.playing; v.playsInline = true;
        voice.watchApplying = true;
        v.addEventListener('loadeddata', () => { if (w.time > 0.5) { try { v.currentTime = w.time; } catch { /* ignore */ } } if (w.playing) v.play().catch(() => {}); });
        v.addEventListener('play', () => { if (voice.watchApplying || voice.watch !== w) return; w.playing = true; emitWatch('play', v.currentTime); updateWatchNow(); });
        v.addEventListener('pause', () => { if (voice.watchApplying || voice.watch !== w || v.ended) return; w.playing = false; emitWatch('pause', v.currentTime); updateWatchNow(); });
        v.addEventListener('seeked', () => { if (voice.watchApplying || voice.watch !== w) return; emitWatch('seek', v.currentTime); });
        frame.append(v);
        setTimeout(() => { voice.watchApplying = false; }, 600);
      }
      wb.append(frame);
      const ctrls = el('div', 'watch-bar');
      const watchTime = () => {
        if (w.kind === 'video') { const v = frame.querySelector('video'); if (v && Number.isFinite(v.currentTime)) return v.currentTime; }
        return w.time || 0;
      };
      const mk = (ic, label, action) => {
        const b = el('button'); b.type = 'button'; b.append(icon(ic), el('span', '', label));
        b.onclick = () => {
          if (voice.watch !== w) return;
          const t = action === 'seek' ? 0 : watchTime();
          voice.watchApplying = true;
          w.playing = action !== 'pause'; w.time = t;
          emitWatch(action, t); applyWatchLocal(action); updateWatchNow();
          setTimeout(() => { voice.watchApplying = false; }, 300);
        };
        return b;
      };
      ctrls.append(mk('play', 'Sync play', 'play'), mk('pause', 'Sync pause', 'pause'), mk('forward', 'Restart for everyone', 'seek'));
      wb.append(ctrls);
    }
    return wb;
  }

  // ---------- Discord-like call view: participant tiles, docked controls, chat/stage toggles ----------
  const callSrv = (room) => (room?.startsWith('c:') ? serverOfChannel(channelById(Number(room.slice(2)))) : null);
  const callSrvUserFactory = (srv) => (id) => { const u = userById(id); return u ? serverMemberUser(u, srv) : { id, username: '?', displayName: '?' }; };

  function applyVcLayout() {
    const main = $('#main');
    if (!main) return false;
    const inCall = !!voice.room && voice.room === roomForView(state.view);
    main.classList.toggle('vc-call', inCall);
    main.classList.toggle('vc-chat-off', inCall && !state.vcView.chat);
    main.classList.toggle('vc-stage-off', inCall && !state.vcView.stage);
    const cb = $('#tabVcChat'), sb = $('#tabVcStage');
    if (cb) {
      cb.classList.toggle('hidden', !inCall);
      cb.classList.toggle('on', inCall && state.vcView.chat);
      cb.title = inCall && state.vcView.chat ? 'Hide voice chat' : 'Show voice chat';
      cb.setAttribute('aria-pressed', String(!inCall || state.vcView.chat));
    }
    if (sb) {
      sb.classList.toggle('hidden', !inCall);
      sb.classList.toggle('on', inCall && state.vcView.stage);
      sb.title = inCall && state.vcView.stage ? 'Hide call view' : 'Show call view';
      sb.setAttribute('aria-pressed', String(!inCall || state.vcView.stage));
    }
    const tv = $('#tabVoice');
    const vch = state.view?.type === 'c' ? channelById(state.view.id) : null;
    if (tv && vch?.type === 'voice') {
      const joined = voice.room === channelRoomKey(vch.id);
      tv.title = joined ? 'Leave voice' : 'Join voice';
      tv.classList.toggle('on', joined);
    }
    return inCall;
  }
  function toggleVcChat() {
    if (!voice.room) return;
    state.vcView.chat = !state.vcView.chat;
    if (!state.vcView.chat && !state.vcView.stage) state.vcView.stage = true;
    saveVcView(); renderCallStage();
  }
  function toggleVcStage() {
    if (!voice.room) return;
    state.vcView.stage = !state.vcView.stage;
    if (!state.vcView.stage && !state.vcView.chat) state.vcView.chat = true;
    saveVcView(); renderCallStage();
  }

  function setCtl(bar, key, ic, label, cls, title) {
    const b = bar.querySelector('[data-vc="' + key + '"]');
    if (!b) return;
    b.classList.toggle('off', cls === 'off');
    b.classList.toggle('on', cls === 'on');
    if (title) b.title = title;
    if (b.dataset.ic !== ic) { b.dataset.ic = ic; const old = b.querySelector('svg'); if (old) old.replaceWith(icon(ic)); }
    const sp = b.querySelector('span');
    if (sp && sp.textContent !== label) sp.textContent = label;
  }
  // ---------- soundboard ----------
  const BUILTIN_SOUNDS = [
    { key: 'airhorn', label: 'Airhorn', emoji: '📢' }, { key: 'applause', label: 'Applause', emoji: '👏' },
    { key: 'ding', label: 'Ding', emoji: '🔔' }, { key: 'boing', label: 'Boing', emoji: '🫠' },
    { key: 'drumroll', label: 'Drumroll', emoji: '🥁' }, { key: 'rimshot', label: 'Rimshot', emoji: '🎷' },
    { key: 'crickets', label: 'Crickets', emoji: '🦗' }, { key: 'trombone', label: 'Sad trombone', emoji: '🎺' },
    { key: 'vineboom', label: 'Vine boom', emoji: '💥' }, { key: 'bruh', label: 'Bruh', emoji: '😑' },
    { key: 'woohoo', label: 'Woohoo', emoji: '🎉' }, { key: 'error', label: 'Error', emoji: '⛔' }
  ];
  let sbAudio = null;
  function sbCtx() { const AC = window.AudioContext || window.webkitAudioContext; if (!sbAudio) sbAudio = new AC(); if (sbAudio.state === 'suspended') sbAudio.resume().catch(() => {}); return sbAudio; }
  const sbVol = () => Math.max(0, Math.min(100, Number(state.settings.volume ?? 100))) / 100;
  function sbOsc(ctx, dest, { type = 'sine', f0 = 440, f1 = f0, at = 0, dur = 0.25, peak = 0.2, attack = 0.01, vib = 0, vibRate = 6, curve = 'exp' }) {
    const o = ctx.createOscillator(); o.type = type;
    const t0 = ctx.currentTime + at;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) { if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur); else o.frequency.linearRampToValueAtTime(f1, t0 + dur); }
    if (vib) { const l = ctx.createOscillator(); l.frequency.value = vibRate; const lg = ctx.createGain(); lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0003, peak), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function sbNoise(ctx, dest, { at = 0, dur = 0.2, peak = 0.2, filter = 'bandpass', freq = 1500, q = 1, attack = 0.005 }) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = filter; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); const t0 = ctx.currentTime + at;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0003, peak), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(dest); src.start(t0); src.stop(t0 + dur + 0.02);
  }
  function playBuiltinSound(key) {
    const ctx = sbCtx();
    const master = ctx.createGain(); master.gain.value = Math.max(0.0001, 0.7 * sbVol()); master.connect(ctx.destination);
    const d = master;
    switch (key) {
      case 'airhorn':
        for (let i = 0; i < 3; i++) {
          const at = i * 0.28, dur = i === 2 ? 0.5 : 0.2;
          sbOsc(ctx, d, { type: 'sawtooth', f0: 466, f1: 480, at, dur, peak: 0.25 });
          sbOsc(ctx, d, { type: 'sawtooth', f0: 587, f1: 600, at, dur, peak: 0.2 });
          sbOsc(ctx, d, { type: 'square', f0: 233, f1: 240, at, dur, peak: 0.12 });
        }
        break;
      case 'applause':
        sbNoise(ctx, d, { at: 0, dur: 1.3, peak: 0.5, filter: 'bandpass', freq: 1800, q: 0.6, attack: 0.15 });
        for (let i = 0; i < 18; i++) sbNoise(ctx, d, { at: 0.05 + Math.random() * 1.15, dur: 0.05, peak: 0.25, filter: 'highpass', freq: 900 + Math.random() * 1500, attack: 0.002 });
        break;
      case 'ding':
        sbOsc(ctx, d, { f0: 1318.5, dur: 0.7, peak: 0.35 }); sbOsc(ctx, d, { f0: 1760, at: 0.02, dur: 0.8, peak: 0.25 });
        break;
      case 'boing': sbOsc(ctx, d, { f0: 520, f1: 150, dur: 0.6, peak: 0.4, vib: 45, vibRate: 14 }); break;
      case 'drumroll':
        for (let i = 0; i < 36; i++) sbNoise(ctx, d, { at: i * 0.032 + Math.random() * 0.01, dur: 0.05, peak: 0.22 + (i / 36) * 0.15, filter: 'lowpass', freq: 500 + Math.random() * 300, attack: 0.003 });
        break;
      case 'crickets':
        for (let i = 0; i < 7; i++) sbOsc(ctx, d, { f0: 4200, f1: 4000, at: 0.1 + i * 0.16, dur: 0.09, peak: 0.12, vib: 600, vibRate: 40 });
        break;
      case 'rimshot':
        sbNoise(ctx, d, { at: 0, dur: 0.07, peak: 0.35, filter: 'bandpass', freq: 2200, q: 2 });
        sbNoise(ctx, d, { at: 0.12, dur: 0.07, peak: 0.35, filter: 'bandpass', freq: 1500, q: 2 });
        sbNoise(ctx, d, { at: 0.24, dur: 0.55, peak: 0.45, filter: 'highpass', freq: 5000, attack: 0.003 });
        break;
      case 'trombone': {
        const notes = [311, 294, 277, 262, 233];
        notes.forEach((f, i) => sbOsc(ctx, d, { type: 'sawtooth', f0: f, f1: f * 0.99, at: i * 0.3, dur: i === notes.length - 1 ? 0.9 : 0.28, peak: 0.25, attack: 0.04, vib: i === notes.length - 1 ? 9 : 3, vibRate: 5.5 }));
        break;
      }
      case 'vineboom':
        sbOsc(ctx, d, { f0: 150, f1: 38, dur: 0.85, peak: 0.6, attack: 0.008 }); sbNoise(ctx, d, { at: 0.02, dur: 0.25, peak: 0.35, filter: 'lowpass', freq: 220 });
        break;
      case 'bruh':
        sbOsc(ctx, d, { type: 'square', f0: 190, f1: 170, dur: 0.17, peak: 0.18 }); sbOsc(ctx, d, { type: 'square', f0: 150, f1: 110, at: 0.19, dur: 0.32, peak: 0.2 });
        break;
      case 'woohoo':
        sbOsc(ctx, d, { type: 'triangle', f0: 420, f1: 880, dur: 0.5, peak: 0.32, vib: 18, vibRate: 7 }); sbOsc(ctx, d, { type: 'triangle', f0: 520, f1: 1100, at: 0.08, dur: 0.55, peak: 0.2, vib: 22, vibRate: 8 });
        break;
      case 'error':
        sbOsc(ctx, d, { type: 'square', f0: 220, dur: 0.14, peak: 0.22, attack: 0.004 }); sbOsc(ctx, d, { type: 'square', f0: 174, at: 0.17, dur: 0.22, peak: 0.22, attack: 0.004 });
        break;
      default: sbOsc(ctx, d, { f0: 660, dur: 0.2, peak: 0.3 });
    }
    setTimeout(() => { try { master.disconnect(); } catch { /* ignore */ } }, 3600);
  }
  function playSound(sound) {
    if (!sound) return;
    try {
      if (sound.type === 'builtin') playBuiltinSound(String(sound.key || ''));
      else if (sound.type === 'custom' && sound.url) { const a = new Audio(absUrl(sound.url)); a.volume = Math.min(1, sbVol()); a.play().catch(() => {}); }
    } catch (e) { console.warn('soundboard sound failed', e); }
  }
  let sbToastTimer = null;
  function showSoundToast(sound, from) {
    const name = sound.type === 'builtin' ? (BUILTIN_SOUNDS.find((s) => s.key === sound.key)?.label || sound.key) : (sound.name || 'sound');
    const text = '🔊 ' + name + (from?.username ? ' — ' + from.username : '');
    const stage = document.querySelector('#callStage .vc-stage-wrap');
    if (!stage || document.querySelector('#callStage').classList.contains('hidden')) { toast(text, 1700); return; }
    let n = stage.querySelector('.sb-now');
    if (!n) { n = el('div', 'sb-now'); stage.append(n); }
    n.textContent = text; n.classList.remove('fade');
    clearTimeout(sbToastTimer);
    sbToastTimer = setTimeout(() => { const x = stage.querySelector('.sb-now'); if (x) { x.classList.add('fade'); setTimeout(() => x.remove(), 350); } }, 1700);
  }
  function raiseHand() {
    if (!voice.room || !voice.audience || voice.speakingRequested) return;
    voice.speakingRequested = true;
    state.socket?.emit('voice:request-speak');
    renderCallStage();
  }
  function respondStageRequest(req, accept) {
    voice.stageRequests = voice.stageRequests.filter((r) => r.socketId !== req.socketId);
    state.socket?.emit('stage:respond', { socketId: req.socketId, accept: !!accept });
    renderCallStage();
  }
  function moveToAudience() {
    if (!voice.room || voice.audience) return;
    state.socket?.emit('stage:leave-speak');
  }
  async function addServerSound(srv) {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'audio/*';
    input.onchange = async () => {
      const f = input.files?.[0]; if (!f) return;
      if (f.size > 5 * 1024 * 1024) { toast('Keep soundboard sounds under 5 MB', 2600); return; }
      try {
        toast('Uploading sound…', 30000);
        const data = await uploadOne(f, () => {});
        $('#toast').classList.add('hidden');
        const suggested = (f.name || 'sound').replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 24) || 'sound';
        const name = await askText('Sound name', suggested, 'airhorn');
        if (!name) return;
        const res = await api(`/api/servers/${srv.id}/sounds`, { method: 'POST', json: { name: name.trim().toLowerCase().replace(/\s+/g, '-'), url: data.url } });
        if (res?.server) applyServerUpdate(res.server);
        toast('Sound added to the soundboard', 2000);
      } catch (ex) { toast('Could not add sound: ' + ex.message, 3200); }
    };
    input.click();
  }
  function soundboardPanel(srv) {
    const panel = el('div', 'vc-soundboard');
    const head = el('div', 'sb-head');
    head.append(el('b', '', 'Soundboard'), el('span', 'hint', 'Everyone in the call hears it'));
    panel.append(head);
    const grid = el('div', 'sb-grid');
    const play = (soundPayload, local, label) => {
      if (!voice.room) return;
      if (voice.audience) { toast('Only speakers can play sounds in a stage', 2200); return; }
      playSound(local); showSoundToast(local, { username: state.me.username });
      state.socket?.emit('soundboard:play', { sound: soundPayload });
    };
    for (const s of BUILTIN_SOUNDS) {
      const b = el('button', 'sb-btn'); b.type = 'button'; b.title = 'Play ' + s.label;
      b.append(el('span', 'sb-emoji', s.emoji), el('span', 'sb-name', s.label));
      b.onclick = () => play({ type: 'builtin', key: s.key }, { type: 'builtin', key: s.key }, s.label);
      grid.append(b);
    }
    for (const s of (srv?.sounds || [])) {
      const b = el('button', 'sb-btn custom'); b.type = 'button'; b.title = 'Play ' + s.name;
      b.append(el('span', 'sb-emoji', '🎵'), el('span', 'sb-name', s.name));
      b.onclick = () => play({ type: 'custom', id: s.id }, { type: 'custom', name: s.name, url: s.url }, s.name);
      grid.append(b);
    }
    if (srv && (srv.ownerId === state.me.id || hasPerm(srv, 'manageEmojis') || hasPerm(srv, 'manageServer'))) {
      const add = el('button', 'sb-btn add'); add.type = 'button'; add.title = 'Upload a sound for this server';
      add.append(el('span', 'sb-emoji', '＋'), el('span', 'sb-name', 'Add sound'));
      add.onclick = () => addServerSound(srv);
      grid.append(add);
    }
    panel.append(grid);
    if (srv && !(srv.sounds || []).length) panel.append(el('div', 'hint sb-foot', 'Server admins can upload custom sounds with "Add sound".'));
    return panel;
  }

  function updateVcControls() {
    const bar = document.querySelector('#callStage .vc-controls');
    if (!bar) return;
    const mut = voice.muted || voice.deafened || voice.audience;
    setCtl(bar, 'mute', (voice.muted || voice.audience) ? 'micOff' : 'mic', voice.audience ? 'Listen only' : voice.muted ? 'Unmute' : 'Mute', (voice.muted || voice.audience) ? 'off' : '', voice.audience ? 'You are in the audience — raise your hand to speak' : (mut ? 'Unmute' : 'Mute') + ' microphone (Ctrl+Shift+M)');
    setCtl(bar, 'deafen', voice.deafened ? 'headphonesOff' : 'headphones', voice.deafened ? 'Undeafen' : 'Deafen', voice.deafened ? 'off' : '', (voice.deafened ? 'Undeafen' : 'Deafen') + ' (Ctrl+Shift+D)');
    setCtl(bar, 'share', 'monitor', voice.screenSharing ? 'Stop share' : 'Share', voice.screenSharing ? 'on' : '', voice.screenSharing ? 'Stop sharing your screen' : 'Share your screen');
    setCtl(bar, 'watch', 'play', voice.watchOpen ? 'Hide watch' : 'Watch', voice.watchOpen ? 'on' : '', voice.watchOpen ? 'Hide watch together' : 'Watch together');
    setCtl(bar, 'sounds', 'volume', voice.soundboardOpen ? 'Hide sounds' : 'Sounds', voice.soundboardOpen ? 'on' : '', voice.soundboardOpen ? 'Hide the soundboard' : 'Open the soundboard');
    setCtl(bar, 'hand', 'hand', voice.speakingRequested ? 'Hand raised' : 'Raise hand', voice.speakingRequested ? 'on' : '', voice.speakingRequested ? 'Waiting for a speaker to let you in…' : 'Ask to speak on stage');
  }
  function buildVcControls() {
    const bar = el('div', 'vc-controls');
    const mk = (ic, label, title, key, cls, fn) => {
      const b = el('button', 'vc-ctl' + (cls ? ' ' + cls : '')); b.type = 'button';
      b.dataset.vc = key; b.dataset.ic = ic; b.title = title;
      b.append(icon(ic), el('span', '', label));
      b.onclick = fn;
      bar.append(b);
      return b;
    };
    const stageCh = voice.channelId != null ? channelById(voice.channelId) : null;
    const audience = !!(stageCh?.stage && voice.audience);
    if (audience) {
      mk('hand', 'Raise hand', 'Ask the speakers for permission to talk', 'hand', voice.speakingRequested ? 'on' : '', raiseHand);
      mk('headphones', 'Deafen', 'Deafen (Ctrl+Shift+D)', 'deafen', '', toggleDeafen);
      mk('phoneOff', 'Leave', 'Leave the stage', 'leave', 'vc-leave', leaveVoice);
      return bar;
    }
    mk('mic', 'Mute', 'Mute microphone (Ctrl+Shift+M)', 'mute', '', toggleMute);
    mk('headphones', 'Deafen', 'Deafen (Ctrl+Shift+D)', 'deafen', '', toggleDeafen);
    mk('monitor', 'Share', 'Share your screen', 'share', '', toggleScreenShare);
    mk('play', 'Watch', 'Watch together', 'watch', '', toggleWatch);
    mk('volume', 'Sounds', 'Open the soundboard', 'sounds', '', () => { voice.soundboardOpen = !voice.soundboardOpen; renderCallStage(); });
    mk('phoneOff', 'Leave', 'Leave call', 'leave', 'vc-leave', leaveVoice);
    return bar;
  }
  function buildVcTiles(members, su) {
    const count = members.length;
    const wrap = el('div', 'vc-tiles' + (count <= 1 ? ' single' : count <= 4 ? ' few' : ''));
    for (const m of members) {
      const u = su(m.userId);
      const mine = m.userId === state.me.id;
      const tile = el('div', 'vc-tile' + (mine ? ' vc-local' : ''));
      tile.dataset.uid = m.userId;
      tile.style.setProperty('--uc', u.color || '#5865f2');
      const av = avatarEl(u, false);
      av.classList.add('vc-avatar');
      tile.append(av);
      const foot = el('div', 'vc-tile-foot');
      const name = el('span', 'vc-tile-name');
      name.append(el('span', 'nm', displayName(u) + (mine ? ' (you)' : '')));
      const badges = el('span', 'vc-badges');
      const selfMuted = mine && (voice.muted || voice.deafened || (state.settings.ptt && !voice.pttHeld));
      const selfDeaf = mine && voice.deafened;
      if (m.muted || selfMuted) badges.append(icon('micOff'));
      if (m.deafened || selfDeaf) badges.append(icon('headphonesOff'));
      if (m.screen) { const live = icon('monitor'); live.classList.add('live'); badges.append(live); }
      if (badges.childNodes.length) name.append(badges);
      foot.append(name);
      tile.append(foot);
      wrap.append(tile);
    }
    return wrap;
  }
  function buildVcScreens(members, su) {
    const wrap = el('div', 'vc-screens');
    for (const m of members.filter((x) => x.screen)) {
      const u = su(m.userId);
      const box = el('div', 'vc-screen');
      box.dataset.uid = m.userId;
      const vid = document.createElement('video');
      vid.autoplay = true; vid.playsInline = true; vid.muted = m.userId === state.me.id;
      let stream = null;
      if (m.userId === state.me.id) stream = voice.screenStream;
      else { const p = [...voice.peers.values()].find((x) => x.userId === m.userId && x.remoteScreenStream); stream = p?.remoteScreenStream || null; }
      if (stream) vid.srcObject = stream;
      if (stream) vid.play?.().catch(() => {});
      box.append(vid, el('span', 'vlabel', m.userId === state.me.id ? 'Your screen' : displayName(u) + "'s screen"));
      wrap.append(box);
    }
    return wrap;
  }
  function updateCallStageFlags() {
    const stage = $('#callStage');
    if (!stage || stage.classList.contains('hidden') || !voice.room) return;
    const members = voiceMembers(voice.room);
    const su = callSrvUserFactory(callSrv(voice.room));
    const ch = voice.room.startsWith('c:') ? channelById(Number(voice.room.slice(2))) : null;
    const speakers = ch?.stage ? members.filter((m) => !m.audience) : members;
    updateVcControls();
    const tiles = buildVcTiles(speakers, su);
    const oldTiles = stage.querySelector('.vc-tiles');
    if (oldTiles) oldTiles.replaceWith(tiles);
    const extra = stage.querySelector('.vc-extra');
    if (extra) {
      const oldMixer = extra.querySelector('.mixer');
      const newMixer = buildMixer(members, su);
      if (oldMixer) oldMixer.replaceWith(newMixer);
      else if (!newMixer.classList.contains('hidden')) extra.append(newMixer);
      if (!extra.childNodes.length) extra.remove();
    }
    updateWatchNow();
  }
  function buildStageAudience(members, su) {
    const listeners = members.filter((m) => m.audience);
    const wrap = el('div', 'stage-audience');
    const head = el('div', 'sa-head');
    head.append(icon('headphones'), el('b', '', 'Audience'), el('span', 'hint', listeners.length + ' listening'));
    wrap.append(head);
    if (listeners.length) {
      const row = el('div', 'sa-list');
      for (const m of listeners) {
        const u = su(m.userId);
        const chip = el('span', 'sa-chip' + (m.userId === state.me.id ? ' me' : ''));
        chip.dataset.uid = m.userId; chip.title = displayName(u);
        chip.append(avatarEl(u, false), el('span', 'sa-name', displayName(u) + (m.userId === state.me.id ? ' (you)' : '')));
        row.append(chip);
      }
      wrap.append(row);
    }
    return wrap;
  }
  function buildStageSelf() {
    const wrap = el('div', 'stage-self');
    if (voice.audience) {
      const hand = el('button', 'primary stage-hand' + (voice.speakingRequested ? ' on' : '')); hand.type = 'button'; hand.disabled = voice.speakingRequested;
      hand.append(icon('hand'), el('span', '', voice.speakingRequested ? 'Hand raised · waiting for a speaker' : 'Raise hand to speak'));
      hand.onclick = raiseHand;
      wrap.append(hand, el('span', 'hint', voice.speakingRequested ? 'A speaker will accept or decline your request.' : 'Listeners are muted until a speaker invites them.'));
      return wrap;
    }
    const mv = el('button', 'stage-step-down'); mv.type = 'button'; mv.append(icon('headphones'), el('span', '', 'Move to audience')); mv.onclick = moveToAudience;
    wrap.append(el('span', 'hint', '🎙 You are on stage — everyone in the channel hears you.'), mv);
    return wrap;
  }
  function buildStageRequests(members, su) {
    if (voice.audience) return null;
    const pending = voice.stageRequests.filter((r) => members.some((m) => m.userId === r.userId && m.audience));
    if (!pending.length) return null;
    const wrap = el('div', 'stage-requests');
    wrap.append(el('div', 'sr-title', 'Wants to speak'));
    for (const r of pending) {
      const u = su(r.userId);
      const row = el('div', 'sr-row'); row.dataset.uid = r.userId;
      const who = el('span', 'sr-who'); who.append(avatarEl(u, false), el('span', 'sr-name', displayName(u)));
      const ok = el('button', 'primary', 'Invite'); ok.type = 'button'; ok.onclick = () => respondStageRequest(r, true);
      const no = el('button', '', 'Decline'); no.type = 'button'; no.onclick = () => respondStageRequest(r, false);
      row.append(who, ok, no); wrap.append(row);
    }
    return wrap;
  }
  function renderCallStage() {
    const stage = $('#callStage');
    if (!stage) return;
    applyVcLayout();
    const room = voice.room;
    const show = !!room && room === roomForView(state.view);
    if (!show || !state.vcView.stage) {
      if (!stage.classList.contains('hidden')) { stage.classList.add('hidden'); stage.textContent = ''; stage.dataset.sig = ''; }
      return;
    }
    stage.classList.remove('hidden');
    const members = voiceMembers(room);
    const srv = callSrv(room);
    const ch = room.startsWith('c:') ? channelById(Number(room.slice(2))) : null;
    const isStage = !!ch?.stage;
    const speakers = isStage ? members.filter((m) => !m.audience) : members;
    const pendingCount = voice.audience ? 0 : voice.stageRequests.filter((r) => members.some((m) => m.userId === r.userId && m.audience)).length;
    const sig = JSON.stringify([
      room, isStage ? 1 : 0, voice.audience ? 1 : 0, voice.speakingRequested ? 1 : 0, pendingCount, voice.soundboardOpen ? 1 : 0,
      members.map((m) => m.userId + ':' + (m.screen ? 1 : 0) + ':' + (m.audience ? 1 : 0)).join(','),
      voice.watchOpen,
      voice.watch ? voice.watch.url + '|' + voice.watch.loadSeq : ''
    ]);
    if (stage.dataset.sig === sig) { updateCallStageFlags(); return; }
    stage.dataset.sig = sig;
    stage.textContent = '';
    const su = callSrvUserFactory(srv);

    const wrap = el('div', 'vc-stage-wrap');
    const body = el('div', 'vc-body');
    if (isStage) {
      body.append(buildStageSelf());
      const req = buildStageRequests(members, su); if (req) body.append(req);
    }
    const screens = buildVcScreens(speakers, su);
    if (screens.childNodes.length) body.append(screens);
    if (isStage && !speakers.length) {
      const none = el('div', 'stage-empty');
      none.append(icon('stage'), el('b', '', 'No speakers on stage yet'), el('span', 'hint', voice.audience ? 'Raise your hand and you can take the stage.' : 'Raise a hand from the audience to start speaking.'));
      body.append(none);
    } else {
      body.append(buildVcTiles(speakers, su));
    }
    if (isStage) body.append(buildStageAudience(members, su));
    if (voice.soundboardOpen) body.append(soundboardPanel(srv));
    const extra = el('div', 'vc-extra');
    if (voice.watchOpen) extra.append(buildWatchBox());
    const mixer = buildMixer(speakers, su);
    if (!mixer.classList.contains('hidden')) extra.append(mixer);
    if (extra.childNodes.length) body.append(extra);
    wrap.append(body, buildVcControls());
    stage.append(wrap);
    updateVcControls();
    updateWatchNow();
  }
  function buildMixer(members, su) {
    const others = members.filter((m) => m.userId !== state.me.id);
    if (!others.length) { const empty = el('div', 'mixer hidden'); return empty; }
    const mixer = el('div', 'mixer');
    mixer.append(el('span', 'mixer-title', 'user volume'));
    for (const m of others) {
      const u = su(m.userId);
      const row = el('div', 'mixer-user');
      const nm = el('span', 'mx-name', displayName(u)); nm.title = displayName(u);
      const slider = el('input'); slider.type = 'range'; slider.min = 0; slider.max = 200; slider.step = 5; slider.value = userVolume(m.userId);
      const pct = el('span', 'mx-pct', userVolume(m.userId) + '%');
      slider.setAttribute('aria-label', 'Volume for ' + displayName(u));
      slider.oninput = () => { setUserVolume(m.userId, Number(slider.value)); pct.textContent = slider.value + '%'; };
      const mb = el('button', localMuted(m.userId) ? 'on' : ''); mb.type = 'button';
      mb.title = localMuted(m.userId) ? 'Unmute locally' : 'Mute locally for yourself';
      mb.setAttribute('aria-label', mb.title); mb.append(icon('volumeX'));
      mb.onclick = () => { toggleLocalMute(m.userId); mb.classList.toggle('on', localMuted(m.userId)); mb.title = localMuted(m.userId) ? 'Unmute locally' : 'Mute locally for yourself'; };
      row.append(nm, slider, pct, mb);
      mixer.append(row);
    }
    return mixer;
  }

  // --- incoming calls ---
  function ringIncoming(ring) {
    if (!ring?.room || !ring.from) return;
    if (voice.room === ring.room) return;
    if (ring.kind === 'dm' && isBlockedByMe(ring.id)) return;
    if (state.callRing?.room === ring.room && state.callRing?.from?.id === ring.from.id) return;
    state.callRing = ring;
    clearTimeout(state.callRingTimer);
    drawCallRing();
    if (pluginOn('joinSounds') && !isDnd()) softChime();
    state.callRingTimer = setTimeout(dismissCallRing, 25000);
  }
  function dismissCallRing() {
    clearTimeout(state.callRingTimer);
    state.callRing = null;
    const box = $('#callRing');
    if (box) { box.classList.add('hidden'); box.textContent = ''; }
  }
  function drawCallRing() {
    const box = $('#callRing');
    const r = state.callRing;
    if (!r) { box.classList.add('hidden'); box.textContent = ''; return; }
    box.textContent = '';
    const u = r.from;
    const av = el('div', 'cr-avatar');
    av.style.background = u.color || '#89b4fa';
    if (u.avatar) { const img = document.createElement('img'); img.src = absUrl(u.avatar); img.alt = ''; applyImgPos(img, u.avatarPos); av.append(img); }
    else av.textContent = (displayName(u) || '?')[0].toUpperCase();
    const who = displayName(u) || u.username || 'Someone';
    const txt = el('div', 'cr-text');
    txt.append(el('div', 'cr-title', r.kind === 'dm' ? `${who} is calling you` : `${who} started a group call`), el('div', 'cr-sub', r.kind === 'g' ? (roomLabel(r.room) || 'Group call') : 'Voice call'));
    const actions = el('div', 'cr-actions');
    const acc = el('button', 'primary', 'Accept'); acc.type = 'button';
    const dec = el('button', 'danger', 'Decline'); dec.type = 'button';
    acc.onclick = () => {
      const ring = state.callRing; dismissCallRing();
      if (!ring) return;
      if (ring.kind === 'dm') openView({ type: 'd', id: ring.from.id });
      else if (ring.kind === 'g') openView({ type: 'g', id: ring.id });
      joinVoiceRoom(ring.room);
    };
    dec.onclick = () => { dismissCallRing(); toast('Call declined', 1500); };
    actions.append(acc, dec);
    box.append(av, txt, actions);
    box.classList.remove('hidden');
  }

  async function switchMic(deviceId) {
    state.settings.micId = deviceId; saveSettings();
    if (!voice.room || !voice.stream) return;
    try {
      const audio = micConstraints();
      if (deviceId) audio.deviceId = { exact: deviceId };
      const fresh = await navigator.mediaDevices.getUserMedia({ audio });
      const track = fresh.getAudioTracks()[0];
      for (const p of voice.peers.values()) {
        const sender = p.pc.getSenders().find((s) => s.track && s.track.kind === 'audio');
        if (sender) await sender.replaceTrack(track);
      }
      voice.stream.getTracks().forEach((t) => t.stop());
      voice.stream = fresh;
      voice.analysers.delete(state.me.id);
      watchLevel(state.me.id, fresh);
      syncAudio();
    } catch (e) { toast('Could not switch microphone: ' + e.message); }
  }

  function applyAudioOutput(a) {
    const id = state.settings.outputId;
    if (!id || typeof a.setSinkId !== 'function') return;
    a.setSinkId(id).catch(() => { /* the device may have been unplugged */ });
  }

  async function switchOutput(deviceId) {
    state.settings.outputId = deviceId; saveSettings();
    for (const p of voice.peers.values()) {
      if (!p.audio) continue;
      if (typeof p.audio.setSinkId !== 'function') { toast('This system cannot switch speakers'); return; }
      try { await p.audio.setSinkId(deviceId || ''); }
      catch { toast('Could not switch speaker'); return; }
    }
  }

  // speaking indicator: green ring around the avatar of whoever is talking
  function watchLevel(userId, stream) {
    try {
      if (!voice.ctx) voice.ctx = new AudioContext();
      const src = voice.ctx.createMediaStreamSource(stream);
      const an = voice.ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      voice.analysers.set(userId, { an, buf: new Uint8Array(an.fftSize) });
      if (!voice.timer) {
        voice.timer = setInterval(() => {
          for (const [uid, a] of voice.analysers) {
            a.an.getByteTimeDomainData(a.buf);
            let sum = 0;
            for (const v of a.buf) { const x = (v - 128) / 128; sum += x * x; }
            const speaking = Math.sqrt(sum / a.buf.length) > 0.04 && !(uid === state.me.id && (voice.muted || voice.deafened || (state.settings.ptt && !voice.pttHeld)));
            document.querySelectorAll(`.voice-members li[data-uid="${uid}"], .part-chip[data-uid="${uid}"], .vc-tile[data-uid="${uid}"]`).forEach((li) => li.classList.toggle('speaking', speaking));
          }
        }, 120);
      }
    } catch { /* speaking indicator is optional */ }
  }

  // a softer two-note chime for calls and joins (respects the Call Chimes plugin and DND)
  function softChime() {
    if (isDnd() || state.settings.sound === false) return;
    try {
      const vol = Math.max(0, Math.min(100, Number(state.settings.volume ?? 100))) / 100;
      if (!vol) return;
      if (!softChime.ctx) softChime.ctx = new AudioContext();
      const ctx = softChime.ctx, t = ctx.currentTime;
      [[523.25, 0], [659.25, 0.12], [783.99, 0.24]].forEach(([freq, off]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.exponentialRampToValueAtTime(0.07 * vol, t + off + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.3);
        o.connect(g).connect(ctx.destination);
        o.start(t + off); o.stop(t + off + 0.32);
      });
    } catch { /* sound is optional */ }
  }

  // ---------- context menu, emoji picker, lightbox ----------
  // touch long-press → context menu (the desktop right-click equivalent)
  function installLongPress(root, resolveTarget, onLongPress) {
    let timer = null, sx = 0, sy = 0, target = null;
    const cancel = () => { clearTimeout(timer); timer = null; target = null; };
    root.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || e.button > 0) return;
      const t = resolveTarget(e.target, e);
      if (!t) return;
      cancel();
      sx = e.clientX; sy = e.clientY; target = t;
      timer = setTimeout(() => {
        timer = null;
        if (!target || !target.isConnected) return;
        const t0 = target, x = sx, y = sy;
        target = null;
        try { navigator.vibrate?.(10); } catch { /* optional */ }
        onLongPress(t0, { clientX: x, clientY: y, target: t0 });
      }, 480);
    }, { passive: true });
    root.addEventListener('pointermove', (e) => {
      if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel();
    }, { passive: true });
    root.addEventListener('pointerup', cancel);
    root.addEventListener('pointercancel', cancel);
    root.addEventListener('pointerleave', cancel);
    root.addEventListener('scroll', cancel, true);
  }
  function fireContextMenu(target, ev) {
    target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: ev.clientX, clientY: ev.clientY, button: 2 }));
  }

  function showMenu(x, y, items, back) {
    const menu = $('#menu');
    menu.textContent = '';
    const list = back ? [{ label: '‹ Back', run: () => showMenu(x, y, back) }, null, ...items] : items;
    for (const it of list) {
      if (!it) { menu.append(el('li', 'sep')); continue; }
      const li = el('li', (it.danger ? 'danger' : '') + (it.submenu ? ' has-sub' : ''));
      const label = el('span', 'm-label', it.label);
      li.append(label);
      if (it.submenu) li.append(el('span', 'm-arrow', '▸'));
      li.setAttribute('role', 'menuitem');
      li.onclick = () => {
        if (it.submenu) { showMenu(x, y, it.submenu, items); return; }
        hideMenu(); it.run();
      };
      menu.append(li);
    }
    menu.classList.remove('hidden');
    const w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(4, Math.min(x, window.innerWidth - w - 4)) + 'px';
    menu.style.top = Math.max(4, Math.min(y, window.innerHeight - h - 4)) + 'px';
  }
  const hideMenu = () => $('#menu').classList.add('hidden');

  function preparePopover(pop) {
    pop.textContent = '';
    pop.className = 'hidden';
    pop.style.left = ''; pop.style.top = ''; pop.style.maxHeight = '';
    pop._anchor = null; pop._anchorEl = null;
  }

  function openEmojiPicker(rect, onPick) {
    const pop = $('#popover');
    preparePopover(pop);
    const pick = (e) => { closePopover(); onPick(e); };
    const quick = el('div', 'quick');
    for (const e of QUICK_EMOJI) { const b = el('button', '', e); b.type = 'button'; b.onclick = () => pick(e); quick.append(b); }
    const grid = el('div', 'grid');
    for (const e of EMOJI) { const b = el('button', '', e); b.type = 'button'; b.onclick = () => pick(e); grid.append(b); }
    pop.append(quick, grid);
    pop.classList.remove('hidden');
    const w = pop.offsetWidth, h = pop.offsetHeight;
    let top = rect.bottom + 6;
    if (top + h > window.innerHeight - 8) top = Math.max(8, rect.top - h - 6);
    pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - w - 8)) + 'px';
    pop.style.top = top + 'px';
  }
  const closePopover = () => { const pop = $('#popover'); pop.classList.add('hidden'); pop._anchor = null; pop._anchorEl = null; };

  // Keep a popover inside the window: pick the roomier side, cap its height to that room,
  // and place it using its real (post-layout) height. Re-run whenever its content grows.
  function placePopover(pop, rect, offset = 6) {
    if (pop._anchorEl && pop._anchorEl.isConnected) rect = pop._anchorEl.getBoundingClientRect();
    pop._anchor = rect;
    const margin = 8, maxH = 440;
    const vw = window.innerWidth, vh = window.innerHeight;
    pop.style.maxHeight = 'none';
    const spaceBelow = vh - rect.bottom - offset - margin;
    const spaceAbove = rect.top - offset - margin;
    const below = spaceBelow >= spaceAbove;
    const avail = Math.max(96, Math.min(maxH, below ? spaceBelow : spaceAbove, vh - margin * 2));
    pop.style.maxHeight = avail + 'px';
    pop.style.left = Math.max(margin, Math.min(rect.left, vw - pop.offsetWidth - margin)) + 'px';
    const h = pop.offsetHeight;
    let top = below ? rect.bottom + offset : rect.top - offset - h;
    top = Math.max(margin, Math.min(top, vh - h - margin));
    pop.style.top = top + 'px';
  }
  window.addEventListener('resize', () => {
    const pop = $('#popover');
    if (!pop.classList.contains('hidden') && pop._anchor && pop.classList.contains('popover-wide')) placePopover(pop, pop._anchor);
  });

  async function sendExtra(extra) {
    if (!state.view || state.view.type === 'f') { toast('Open a channel first'); return; }
    const reply = state.replyTo?.id;
    state.replyTo = null; renderReplyBar();
    try { await emitMessage('', null, reply, extra); }
    catch (ex) { toast(ex.message); }
  }

  // ---------- GIF picker (GIPHY / Tenor through the server, with saved favorites) ----------
  const GIF_CATS = [
    { id: 'trending', label: 'Trending', q: '' }, { id: 'memes', label: 'Memes', q: 'memes' }, { id: 'cats', label: 'Cats', q: 'cat' },
    { id: 'dogs', label: 'Dogs', q: 'dog' }, { id: 'reactions', label: 'Reactions', q: 'reaction' }, { id: 'anime', label: 'Anime', q: 'anime' },
    { id: 'gaming', label: 'Gaming', q: 'gaming' }, { id: 'food', label: 'Food', q: 'food' }, { id: 'party', label: 'Party', q: 'party' },
    { id: 'love', label: 'Love', q: 'love' }, { id: 'sad', label: 'Sad', q: 'sad' }, { id: 'sports', label: 'Sports', q: 'sports' }
  ];
  function gifFavs() { try { const a = JSON.parse(localStorage.getItem('meowcord.gifFavs') || '[]'); return Array.isArray(a) ? a.filter((g) => g && g.url) : []; } catch { return []; } }
  function saveGifFavs(list) { try { localStorage.setItem('meowcord.gifFavs', JSON.stringify(list.slice(0, 120))); } catch { /* storage full */ } }
  const gifIsFav = (url) => gifFavs().some((g) => g.url === url);

  async function openGifPicker(rect, anchorEl) {
    const pop = $('#popover');
    preparePopover(pop);
    pop.classList.add('popover-wide', 'gif-pop');
    pop._anchorEl = anchorEl || null;
    const head = el('div', 'gif-head');
    const search = el('input', 'picker-search');
    search.placeholder = 'Search GIPHY…'; search.autocomplete = 'off'; search.spellcheck = false; search.setAttribute('aria-label', 'Search GIFs');
    head.append(search);
    const chips = el('div', 'gif-chips');
    const grid = el('div', 'gif-grid');
    const status = el('div', 'side-note gif-status', 'Loading GIFs…');
    const foot = el('div', 'gif-foot', '');
    pop.append(head, chips, grid, status, foot);
    pop.classList.remove('hidden');
    placePopover(pop, rect);

    let cat = 'trending';
    let seq = 0;
    const chipEls = new Map();
    const setActiveChip = (id) => { for (const [k, b] of chipEls) b.classList.toggle('on', k === id); };
    const addChip = (id, label, cls = '') => {
      const b = el('button', 'gif-chip' + cls, label); b.type = 'button'; b.dataset.cat = id;
      b.onclick = () => {
        if (id === 'favorites') { cat = 'favorites'; search.value = ''; setActiveChip('favorites'); load('favorites'); return; }
        cat = id; search.value = ''; setActiveChip(id); load(cat);
      };
      chipEls.set(id, b); chips.append(b);
    };
    addChip('trending', 'Trending');
    for (const c of GIF_CATS) if (c.id !== 'trending') addChip(c.id, c.label);
    addChip('favorites', '★ Favorites', ' fav');
    setActiveChip('trending');

    const renderList = (list) => {
      grid.textContent = '';
      if (!list.length) { status.textContent = cat === 'favorites' ? 'No favorites yet — tap the star on a GIF to save it here.' : 'No GIFs found.'; status.classList.remove('hidden'); placePopover(pop, rect); return; }
      status.classList.add('hidden');
      for (const g of list.slice(0, 30)) {
        const item = el('div', 'gif-item');
        const cell = el('button', 'gif-cell'); cell.type = 'button'; cell.title = g.title || 'GIF';
        const img = el('img'); img.src = absUrl(g.preview || g.url); img.alt = g.title || 'GIF'; img.loading = 'lazy';
        cell.append(img);
        cell.onclick = () => { closePopover(); sendExtra({ gif: { url: g.url, preview: g.preview || g.url, title: g.title || 'GIF' } }); };
        const fav = el('button', 'gif-fav' + (gifIsFav(g.url) ? ' on' : ''), gifIsFav(g.url) ? '★' : '☆'); fav.type = 'button';
        fav.title = gifIsFav(g.url) ? 'Remove from favorites' : 'Save to favorites'; fav.setAttribute('aria-label', fav.title);
        fav.onclick = (e) => {
          e.stopPropagation();
          const list0 = gifFavs();
          const has = list0.some((x) => x.url === g.url);
          const next = has ? list0.filter((x) => x.url !== g.url) : [{ url: g.url, preview: g.preview || g.url, title: g.title || 'GIF' }, ...list0];
          saveGifFavs(next);
          fav.textContent = has ? '☆' : '★'; fav.classList.toggle('on', !has); fav.title = has ? 'Save to favorites' : 'Remove from favorites';
          if (cat === 'favorites' && search.value.trim() === '') renderList(next);
        };
        item.append(cell, fav);
        grid.append(item);
      }
      placePopover(pop, rect);
    };

    const load = async (target) => {
      const my = ++seq;
      if (target === 'favorites') { foot.textContent = ''; renderList(gifFavs()); return; }
      const q = target === 'favorites' ? '' : search.value.trim();
      const cacheKey = q ? 'q:' + q.toLowerCase() : 'cat:' + target;
      status.textContent = 'Loading GIFs…'; status.classList.remove('hidden');
      grid.textContent = '';
      placePopover(pop, rect);
      let data = state.gifCache[cacheKey];
      if (!data) {
        const params = q ? 'q=' + encodeURIComponent(q) : 'category=' + encodeURIComponent(target);
        try { data = await api('/api/gifs?' + params); state.gifCache[cacheKey] = data; }
        catch (ex) { if (my === seq) { status.textContent = 'Could not load GIFs: ' + ex.message; placePopover(pop, rect); } return; }
      }
      if (my !== seq || pop.classList.contains('hidden')) return;
      const list = data.gifs?.length ? data.gifs : (data.fallback || []);
      foot.textContent = data.gifs?.length ? (data.source === 'giphy' ? 'via GIPHY' : data.source === 'tenor' ? 'via Tenor' : '') : 'Offline GIFs — connect to the internet for GIPHY results';
      renderList(list);
    };
    let timer = null;
    search.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const q = search.value.trim();
        if (!q) { setActiveChip(cat === 'favorites' ? 'trending' : cat); if (cat === 'favorites') cat = 'trending'; load(cat); return; }
        setActiveChip('');
        load('search');
      }, 280);
    };
    search.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); const q = search.value.trim(); if (q) { setActiveChip(''); load('search'); } } };
    load('trending');
    setTimeout(() => search.focus(), 30);
  }

  function openStickerPicker(rect, anchorEl) {
    const pop = $('#popover');
    preparePopover(pop);
    pop.classList.add('popover-wide');
    pop._anchorEl = anchorEl || null;
    const srv = activeServerObj();
    const stickers = (srv?.emojis || []).filter((e) => e.kind === 'sticker');
    const emojiStickers = ['🐱', '🐾', '❤️', '🎉', '⭐', '🔥', '👀', '💯', '🤖', '🌈', '🍕', '☕'];
    const grid = el('div', 'sticker-grid');
    for (const s of stickers) {
      const b = el('button', 'sticker-cell'); b.type = 'button'; b.title = ':' + s.name + ':';
      const img = el('img'); img.src = state.server + s.url; img.alt = ':' + s.name + ':'; img.loading = 'lazy';
      b.append(img);
      b.onclick = () => { closePopover(); sendExtra({ sticker: { id: s.id } }); };
      grid.append(b);
    }
    const eg = el('div', 'sticker-grid');
    for (const e of emojiStickers) {
      const b = el('button', 'sticker-cell emoji', e); b.type = 'button';
      b.onclick = () => { closePopover(); sendExtra({ sticker: { emoji: e } }); };
      eg.append(b);
    }
    pop.append(el('div', 'picker-label', stickers.length ? 'Server stickers' : 'Stickers'), grid, el('div', 'picker-label', 'Big emoji'), eg);
    if (!stickers.length) pop.insertBefore(el('div', 'side-note', 'A server admin can add custom stickers in Server settings → Emoji & stickers.'), grid);
    pop.classList.remove('hidden');
    placePopover(pop, rect);
  }

  function openPollDialog() {
    if (!state.view || state.view.type === 'f') { toast('Open a channel first'); return; }
    $('#pollQuestion').value = '';
    $('#pollOptions').value = '';
    $('#pollMultiple').checked = false;
    $('#pollDialog').classList.remove('hidden');
    setTimeout(() => $('#pollQuestion').focus(), 30);
  }
  function closePollDialog() { $('#pollDialog').classList.add('hidden'); }
  async function submitPollForm(e) {
    e.preventDefault();
    const question = $('#pollQuestion').value.trim();
    const options = $('#pollOptions').value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10);
    if (!question) return toast('Write a question first');
    if (options.length < 2) return toast('Add at least two options');
    closePollDialog();
    await sendExtra({ poll: { question, options, multiple: $('#pollMultiple').checked } });
  }

  function openLightbox(url, name) {
    $('#lightboxImg').src = url;
    $('#lightboxImg').alt = name || '';
    $('#lightboxLink').href = url;
    $('#lightbox').classList.remove('hidden');
  }

  // ---------- profile card ----------
  function openProfileCard(userId, rect) {
    if (!state.users.has(userId)) return;
    state.profileCard = {
      userId,
      rect: rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height } : null
    };
    drawProfileCard();
  }
  function closeProfileCard() {
    state.profileCard = null;
    $('#profileCard').classList.add('hidden');
  }
  function drawProfileCard() {
    const st = state.profileCard;
    const card = $('#profileCard');
    if (!st) { card.classList.add('hidden'); return; }
    const u = state.users.get(st.userId);
    if (!u) { closeProfileCard(); return; }
    card.textContent = '';
    card.style.setProperty('--pc', u.color || '#89b4fa');
    if (u.banner) {
      const banner = el('div', 'pc-banner');
      const bimg = document.createElement('img'); bimg.src = state.server + u.banner; bimg.alt = ''; applyImgPos(bimg, u.bannerPos); banner.append(bimg);
      card.append(banner);
    }
    const body = el('div', 'pc-body');
    const av = avatarEl(u, false); av.classList.add('pc-avatar');
    const name = el('div', 'pc-name', displayName(u));
    body.append(av, name, el('div', 'pc-handle', '@' + u.username));
    const chips = el('div', 'pc-chips');
    if (u.id === state.me.id) chips.append(el('span', 'chip', 'you'));
    if (u.pronouns) chips.append(el('span', 'chip pronouns', u.pronouns));
    if (u.owner) chips.append(el('span', 'chip owner', 'owner'));
    else {
      const srv = activeServerObj();
      if (srv && srv.ownerId === u.id) chips.append(el('span', 'chip owner', 'owner of ' + srv.name));
    }
    if (chips.children.length) body.append(chips);
    if (u.status) {
      const sec = el('div', 'pc-section');
      sec.append(el('h4', '', 'Status'), el('div', 'pc-status', u.status));
      body.append(sec);
    }
    if (u.bio) {
      const sec = el('div', 'pc-section');
      sec.append(el('h4', '', 'About'), el('div', 'pc-bio', u.bio));
      body.append(sec);
    }
    const actions = el('div', 'pc-actions');
    if (u.id === state.me.id) {
      const edit = el('button', 'primary', 'Edit profile'); edit.type = 'button';
      edit.onclick = () => { closeProfileCard(); openSettings('profile'); };
      actions.append(edit);
    } else {
      const msg = el('button', 'primary'); msg.type = 'button';
      msg.append(icon('message'), el('span', '', 'Message'));
      msg.onclick = () => { closeProfileCard(); openView({ type: 'd', id: u.id }); };
      const mention = el('button'); mention.type = 'button';
      mention.append(icon('at'), el('span', '', 'Mention'));
      mention.onclick = () => { closeProfileCard(); if (state.view) insertAtCursor('@' + u.username + ' '); else toast('Open a channel to mention someone first'); };
      actions.append(msg, mention);
    }
    body.append(actions);
    card.append(el('div', 'pc-banner'), body);
    card.classList.remove('hidden');
    const r = st.rect;
    const w = card.offsetWidth, h = card.offsetHeight;
    let left = r ? r.left : window.innerWidth / 2 - w / 2;
    let top = r ? r.bottom + 8 : window.innerHeight / 2 - h / 2;
    if (r && r.width) {
      left = Math.min(left, window.innerWidth - w - 8);
      if (left < 8) left = 8;
      if (top + h > window.innerHeight - 8) top = r.top - h - 8;
    }
    card.style.left = Math.max(8, Math.min(left, window.innerWidth - w - 8)) + 'px';
    card.style.top = Math.max(8, Math.min(top, window.innerHeight - h - 8)) + 'px';
  }

  function closeOverlays() {
    $('#modalCancel').onclick?.();
    for (const id of ['#palette', '#settings', '#help', '#lightbox', '#serverSettings', '#inviteDialog', '#forwardDialog', '#groupDialog', '#pollDialog', '#accountsDialog']) $(id).classList.add('hidden');
    document.querySelectorAll('#memberEditor, #addMembersDialog, #genPicker, #templateDialog, #shareDialog').forEach((n) => n.remove());
    hideMenu(); closePopover(); closeAc(); closeProfileCard();
  }
  const anyOverlayOpen = () => ['#modal', '#palette', '#settings', '#help', '#lightbox', '#serverSettings', '#inviteDialog', '#forwardDialog', '#groupDialog', '#pollDialog', '#accountsDialog', '#popover', '#menu', '#profileCard'].some((id) => !$(id).classList.contains('hidden'))
    || !!document.querySelector('#memberEditor, #addMembersDialog, #genPicker, #templateDialog, #shareDialog');

  // ---------- command palette ----------
  const pal = { items: [], shown: [], sel: 0 };

  function paletteItems() {
    const items = [];
    items.push({ kind: '>', label: 'Direct messages (home)', hint: 'DMs', ic: 'message', run: () => switchServer(null) });
    for (const s of state.servers) items.push({ kind: '>', label: 'Server: ' + s.name, hint: 'switch', ic: 'server', run: () => switchServer(s.id) });
    items.push({ kind: '>', label: 'Create a server', hint: '', ic: 'plus', run: createServer });
    items.push({ kind: '>', label: 'Join a server with an invite code', hint: '', ic: 'key', run: joinServer });
    items.push({ kind: '>', label: 'Edit my profile', hint: '', ic: 'user', run: () => openSettings('profile') });
    for (const ch of state.channels) {
      const sName = serverById(ch.serverId)?.name || '';
      if (ch.type === 'text') items.push({ kind: '#', label: '#' + ch.name, hint: sName || 'channel', ic: 'hash', run: () => openView({ type: 'c', id: ch.id }) });
      else items.push({ kind: '#', label: ch.name, hint: 'join voice' + (sName ? ' · ' + sName : ''), ic: 'volume', run: () => joinVoice(ch.id) });
    }
    for (const u of state.users.values()) {
      if (u.id !== state.me.id) items.push({ kind: '@', label: '@' + u.username, hint: state.online.has(u.id) ? 'online' : 'offline', ic: 'users', run: () => openView({ type: 'd', id: u.id }) });
    }
    items.push({ kind: '>', label: 'Open settings', hint: 'Ctrl ,', ic: 'sliders', run: () => openSettings() });
    items.push({ kind: '>', label: 'Search messages', hint: 'Ctrl Shift F', ic: 'search', run: () => openSearch() });
    items.push({ kind: '>', label: 'Show pinned messages', hint: '', ic: 'pin', run: () => setPanel('pins') });
    items.push({ kind: '>', label: 'Toggle members panel', hint: '', ic: 'users', run: () => togglePanel('members') });
    items.push({ kind: '>', label: 'Shortcuts and commands', hint: 'Ctrl /', ic: 'terminal', run: openHelp });
    for (const t of THEMES) items.push({ kind: '>', label: 'Theme: ' + t.name, hint: '', ic: 'sliders', run: () => { state.settings.theme = t.id; saveSettings(); applySettings(); } });
    if (voice.channelId != null) {
      items.push({ kind: '>', label: 'Voice: toggle mute', hint: 'Ctrl Shift M', ic: 'mic', run: toggleMute });
      items.push({ kind: '>', label: 'Voice: disconnect', hint: '', ic: 'logout', run: leaveVoice });
    }
    if (state.admin) items.push({ kind: '>', label: state.actor ? 'Switch account' : 'Use another account', hint: 'admin', ic: 'users', run: openAccountsDialog });
    items.push({ kind: '>', label: 'Log out', hint: '', ic: 'logout', run: logout });
    return items;
  }

  function fuzzy(q, s) {
    if (!q) return 1;
    s = s.toLowerCase();
    let i = 0, score = 0, streak = 0;
    for (const ch of q) {
      const j = s.indexOf(ch, i);
      if (j < 0) return 0;
      streak = j === i ? streak + 1 : 0;
      score += 1 + streak * 2 + (j === 0 ? 3 : 0);
      i = j + 1;
    }
    return score;
  }

  function filterPalette() {
    let q = $('#paletteInput').value.trim().toLowerCase();
    let kind = null;
    if (/^[#@>]/.test(q)) { kind = q[0]; q = q.slice(1).trim(); }
    pal.shown = pal.items
      .filter((it) => !kind || it.kind === kind)
      .map((it) => ({ it, s: fuzzy(q, it.label.replace(/^[#@]/, '')) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 30)
      .map((x) => x.it);
    pal.sel = 0;
    drawPalette();
  }

  function drawPalette() {
    const ul = $('#paletteList');
    ul.textContent = '';
    if (!pal.shown.length) { ul.append(el('li', 'p-empty', 'No matches')); return; }
    pal.shown.forEach((it, i) => {
      const li = el('li', i === pal.sel ? 'sel' : '');
      li.setAttribute('role', 'option');
      li.append(icon(it.ic), el('span', '', it.label), el('span', 'p-hint', it.hint));
      li.onclick = () => runPalette(i);
      ul.append(li);
    });
    ul.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  }

  function runPalette(i) {
    const it = pal.shown[i];
    $('#palette').classList.add('hidden');
    if (it) it.run();
  }

  function openPalette(prefix = '') {
    pal.items = paletteItems();
    const input = $('#paletteInput');
    input.value = prefix;
    $('#palette').classList.remove('hidden');
    filterPalette();
    input.focus();
  }

  // ---------- settings ----------
  function setRow(label, control) {
    const r = el('div', 'set-row');
    r.append(el('span', 'lbl', label));
    const c = el('div', 'ctl'); c.append(control); r.append(c);
    return r;
  }
  function segment(options, current, onPick) {
    const seg = el('div', 'seg');
    for (const [val, label] of options) {
      const b = el('button', val === current ? 'on' : '', label); b.type = 'button';
      b.onclick = () => { onPick(val); for (const x of seg.children) x.classList.toggle('on', x === b); };
      seg.append(b);
    }
    return seg;
  }
  function check(checked, onToggle) {
    const c = el('input'); c.type = 'checkbox'; c.checked = checked !== false; c.style.width = 'auto';
    c.onchange = () => onToggle(c.checked);
    return c;
  }

  const SETTINGS_TABS = [
    ['profile', 'Profile', 'user'], ['appearance', 'Appearance', 'image'], ['messages', 'Messages', 'message'],
    ['notifications', 'Notifications', 'bell'], ['voice', 'Voice', 'mic'], ['plugins', 'Plugins', 'puzzle'],
    ['stats', 'Minigames', 'gamepad'], ['account', 'Account', 'key'], ['about', 'About', 'terminal']
  ];
  let settingsTab = 'profile';

  function stackRow(label, control) {
    const r = el('div', 'set-row stack');
    r.append(el('span', 'lbl', label));
    const c = el('div', 'ctl'); c.append(control); r.append(c);
    return r;
  }
  function paneHead(title, sub) {
    const frag = document.createDocumentFragment();
    frag.append(el('h3', 'pane-title', title));
    if (sub) frag.append(el('p', 'pane-sub', sub));
    return frag;
  }

  async function openSettings(tab) {
    if (typeof tab === 'string') settingsTab = tab;
    const nav = $('#settingsNav'), body = $('#settingsBody');
    const s = state.settings;
    const me = state.me;

    // ----- profile -----
    const pr = el('section', 'set-pane');
    pr.append(paneHead('Profile', 'This is how you appear to everyone in your servers and direct messages.'));

    let chosenColor = me.color;
    let avatarUrl = me.avatar || '';
    let bannerUrl = me.banner || '';
    let avatarPos = normPos(me.avatarPos);
    let bannerPos = normPos(me.bannerPos);
    const preview = el('div', 'profile-preview');

    const dname = el('input'); dname.type = 'text'; dname.maxLength = 32; dname.value = me.displayName || ''; dname.placeholder = me.username;
    const pronouns = el('input'); pronouns.type = 'text'; pronouns.maxLength = 20; pronouns.value = me.pronouns || ''; pronouns.placeholder = 'they/them';
    const status = el('input'); status.type = 'text'; status.maxLength = 60; status.value = me.status || ''; status.placeholder = 'What are you up to?';
    const bio = el('textarea'); bio.rows = 3; bio.maxLength = 190; bio.value = me.bio || ''; bio.placeholder = 'Tell people a little about yourself';
    bio.className = 'bio-input';

    const drawPreview = () => {
      preview.textContent = '';
      preview.style.setProperty('--pc', chosenColor);
      const ppBody = el('div', 'pp-body');
      const av = el('div', 'avatar pp-avatar');
      av.style.background = chosenColor;
      if (avatarUrl) {
        av.classList.add('has-img');
        av.append(avatarImgEl(state.server + avatarUrl, avatarPos));
      } else av.textContent = dname.value.trim()[0]?.toUpperCase() || me.username[0].toUpperCase();
      const info = el('div', 'pp-info');
      info.append(el('div', 'pp-name', dname.value.trim() || me.username));
      info.append(el('div', 'pp-handle', '@' + me.username + (pronouns.value.trim() ? '  ·  ' + pronouns.value.trim() : '')));
      if (status.value.trim()) info.append(el('div', 'pp-status', status.value.trim()));
      if (bio.value.trim()) info.append(el('div', 'pp-bio', bio.value.trim()));
      ppBody.append(av, info);
      const ppBanner = el('div', 'pp-banner');
      if (bannerUrl) { const bimg = el('img'); bimg.src = state.server + bannerUrl; bimg.alt = ''; applyImgPos(bimg, bannerPos); ppBanner.append(bimg); }
      preview.append(ppBanner, ppBody);
      avatarFrameBtn.classList.toggle('hidden', !avatarUrl);
      bannerFrameBtn.classList.toggle('hidden', !bannerUrl);
      removeBtn.disabled = !avatarUrl;
      bannerRm.disabled = !bannerUrl;
    };
    const syncMe = (user) => {
      state.me = { ...state.me, ...user };
      state.users.set(user.id, { ...state.users.get(user.id), ...user });
      renderMe(); drawPreview();
      if (state.profileCard?.userId === me.id) drawProfileCard();
    };
    const saveFraming = (key, pos, setter) => async (p) => {
      const res = await api('/api/me', { method: 'PATCH', json: { [key]: p } });
      setter(normPos(res.user[key]));
      syncMe(res.user);
      toast('Framing saved', 1500);
    };
    const avatarFrameBtn = el('button', '', 'Adjust framing'); avatarFrameBtn.type = 'button';
    const bannerFrameBtn = el('button', '', 'Adjust framing'); bannerFrameBtn.type = 'button';
    avatarFrameBtn.onclick = () => openImageAdjust({
      title: 'Frame your avatar', src: state.server + avatarUrl, aspect: '1 / 1', shape: 'avatar', initial: avatarPos,
      onSave: saveFraming('avatarPos', avatarPos, (p) => { avatarPos = p; })
    });
    bannerFrameBtn.onclick = () => openImageAdjust({
      title: 'Frame your banner', src: state.server + bannerUrl, aspect: '7 / 2', shape: 'banner', initial: bannerPos,
      onSave: saveFraming('bannerPos', bannerPos, (p) => { bannerPos = p; })
    });
    dname.addEventListener('input', drawPreview);
    pronouns.addEventListener('input', drawPreview);
    status.addEventListener('input', drawPreview);
    bio.addEventListener('input', drawPreview);

    const avatarFile = document.createElement('input');
    avatarFile.type = 'file'; avatarFile.accept = 'image/*'; avatarFile.className = 'hidden';
    const uploadBtn = el('button', '', 'Upload image'); uploadBtn.type = 'button';
    const removeBtn = el('button', 'danger', 'Remove'); removeBtn.type = 'button';
    uploadBtn.onclick = () => avatarFile.click();
    const afterAvatarUpload = async (data) => {
      const res = await api('/api/me', { method: 'PATCH', json: { avatar: data.url } });
      avatarUrl = res.user.avatar || '';
      avatarPos = normPos(res.user.avatarPos);
      syncMe(res.user);
      toast('Avatar uploaded — choose what part shows', 2600);
      openImageAdjust({
        title: 'Frame your avatar', src: state.server + avatarUrl, aspect: '1 / 1', shape: 'avatar', initial: avatarPos,
        onSave: saveFraming('avatarPos', avatarPos, (p) => { avatarPos = p; })
      });
    };
    avatarFile.onchange = async () => {
      const file = avatarFile.files[0]; avatarFile.value = '';
      if (!file) return;
      if (!file.type.startsWith('image/')) return toast('Pick an image file');
      uploadBtn.disabled = true;
      try {
        toast('Uploading avatar…', 30000);
        const data = await uploadOne(file, () => {});
        $('#toast').classList.add('hidden');
        await afterAvatarUpload(data);
      } catch (ex) { toast('Avatar upload failed: ' + ex.message); }
      finally { uploadBtn.disabled = false; }
    };
    removeBtn.onclick = async () => {
      if (!avatarUrl) return;
      try {
        const res = await api('/api/me', { method: 'PATCH', json: { avatar: '' } });
        avatarUrl = ''; avatarPos = DEFAULT_POS; syncMe(res.user);
      } catch (ex) { toast(ex.message); }
    };
    const bannerFile = document.createElement('input');
    bannerFile.type = 'file'; bannerFile.accept = 'image/*'; bannerFile.className = 'hidden';
    const bannerUp = el('button', '', me.banner ? 'Change banner' : 'Upload banner'); bannerUp.type = 'button';
    const bannerRm = el('button', 'danger', 'Remove banner'); bannerRm.type = 'button';
    bannerUp.onclick = () => bannerFile.click();
    bannerFile.onchange = async () => {
      const file = bannerFile.files[0]; bannerFile.value = '';
      if (!file) return;
      if (!file.type.startsWith('image/')) return toast('Pick an image or animated GIF');
      bannerUp.disabled = true;
      try {
        toast('Uploading banner…', 30000);
        const data = await uploadOne(file, () => {});
        $('#toast').classList.add('hidden');
        const res = await api('/api/me', { method: 'PATCH', json: { banner: data.url } });
        bannerUrl = res.user.banner || '';
        bannerPos = normPos(res.user.bannerPos);
        syncMe(res.user);
        toast('Banner uploaded — choose what part shows', 2600);
        openImageAdjust({
          title: 'Frame your banner', src: state.server + bannerUrl, aspect: '7 / 2', shape: 'banner', initial: bannerPos,
          onSave: saveFraming('bannerPos', bannerPos, (p) => { bannerPos = p; })
        });
      } catch (ex) { toast('Banner upload failed: ' + ex.message); }
      finally { bannerUp.disabled = false; }
    };
    bannerRm.onclick = async () => {
      if (!bannerUrl) return;
      try {
        const res = await api('/api/me', { method: 'PATCH', json: { banner: '' } });
        bannerUrl = ''; bannerPos = DEFAULT_POS; syncMe(res.user);
      } catch (ex) { toast(ex.message); }
    };
    const bannerActions = el('div', 'ctl');
    bannerActions.append(bannerUp, bannerFrameBtn, bannerRm, bannerFile);

    const avatarActions = el('div', 'ctl');
    avatarActions.append(uploadBtn, avatarFrameBtn, removeBtn, avatarFile);

    pr.append(preview);
    pr.append(setRow('Avatar', avatarActions));
    pr.append(setRow('Banner', bannerActions));
    pr.append(stackRow('Display name', dname));
    pr.append(stackRow('Pronouns', pronouns));
    pr.append(stackRow('Status', status));
    pr.append(stackRow('Bio', bio));
    const sw = el('div', 'swatches');
    for (const c of USER_COLORS) {
      const b = el('button', 'swatch' + (c === chosenColor ? ' on' : '')); b.type = 'button'; b.style.background = c; b.title = c; b.setAttribute('aria-label', 'Color ' + c);
      b.onclick = () => { chosenColor = c; for (const x of sw.children) x.classList.toggle('on', x === b); drawPreview(); };
      sw.append(b);
    }
    const sr2 = el('div', 'set-row'); sr2.append(el('span', 'lbl', 'Name color'), sw);
    pr.append(sr2);
    const saveHint = el('span', 'hint', 'Changes show up for everyone right away.');
    const save = el('button', 'primary', 'Save profile'); save.type = 'button';
    save.onclick = async () => {
      save.disabled = true;
      try {
        const res = await api('/api/me', { method: 'PATCH', json: { displayName: dname.value, pronouns: pronouns.value, status: status.value, bio: bio.value, color: chosenColor, avatar: avatarUrl, banner: bannerUrl, avatarPos, bannerPos } });
        state.me = { ...state.me, ...res.user };
        state.users.set(res.user.id, { ...state.users.get(res.user.id), ...res.user });
        renderMe();
        if (state.profileCard?.userId === me.id) drawProfileCard();
        drawPreview();
        toast('Profile saved', 1800);
      } catch (ex) { toast(ex.message); }
      finally { save.disabled = false; }
    };
    const saveRow = el('div', 'pane-actions'); saveRow.append(saveHint, save);
    pr.append(saveRow);
    drawPreview();

    // ----- appearance -----
    const ap = el('section', 'set-pane');
    ap.append(paneHead('Appearance', 'Themes, fonts and layout for this device.'));
    const chips = el('div', 'theme-chips');
    const chipBtns = [];
    for (const t of THEMES) {
      const b = el('button', 'theme-chip' + (s.theme === t.id ? ' on' : '')); b.type = 'button';
      const sw2 = el('i'); sw2.style.background = t.color;
      b.append(sw2, el('span', '', t.name));
      b.onclick = () => { s.theme = t.id; saveSettings(); applySettings(); chipBtns.forEach((x) => x.classList.toggle('on', x === b)); };
      chipBtns.push(b); chips.append(b);
    }
    ap.append(stackRow('Theme', chips));
    ap.append(setRow('Message layout', segment([['compact', 'Compact'], ['cozy', 'With avatars']], s.layout, (v) => { s.layout = v; saveSettings(); applySettings(); renderMessages({ preserve: true }); })));
    ap.append(setRow('Message font', segment([['sans', 'Sans'], ['mono', 'Mono']], s.msgFont, (v) => { s.msgFont = v; saveSettings(); applySettings(); })));
    const size = el('input'); size.type = 'range'; size.min = 12; size.max = 20; size.step = 1; size.value = s.fontSize; size.style.width = '160px';
    const sizeLabel = el('span', 'hint', s.fontSize + ' px');
    size.oninput = () => { s.fontSize = Number(size.value); sizeLabel.textContent = s.fontSize + ' px'; saveSettings(); applySettings(); };
    const sizeWrap = el('div', 'ctl'); sizeWrap.append(size, sizeLabel);
    const sr = el('div', 'set-row'); sr.append(el('span', 'lbl', 'Message size'), sizeWrap);
    ap.append(sr);
    ap.append(setRow('Timestamps', segment([['always', 'Always'], ['hover', 'On hover'], ['never', 'Never']], s.timestamps, (v) => { s.timestamps = v; saveSettings(); applySettings(); })));
    ap.append(setRow('Clock', segment([['24', '24-hour'], ['12', '12-hour']], s.clock24 === false ? '12' : '24', (v) => { s.clock24 = v === '24'; saveSettings(); renderMessages({ preserve: true }); })));
    ap.append(setRow('Date dividers', check(s.dateDividers, (v) => { s.dateDividers = v; saveSettings(); renderMessages({ preserve: true }); })));
    ap.append(setRow('Wrap long code lines', check(s.codeWrap, (v) => { s.codeWrap = v; saveSettings(); applySettings(); })));
    ap.append(setRow('Reduce motion', check(s.reduceMotion, (v) => { s.reduceMotion = v; saveSettings(); applySettings(); })));

    // accent color
    const accentInput = el('input'); accentInput.type = 'color'; accentInput.className = 'accent-color';
    accentInput.value = /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent : ((THEMES.find((t) => t.id === s.theme) || THEMES[0]).color || '#cba6f7');
    const accentHex = el('span', 'hint accent-hex', /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent : 'theme default');
    const accentReset = el('button', '', 'Reset'); accentReset.type = 'button';
    const accentApply = (val) => { s.accent = val; saveSettings(); applySettings(); accentHex.textContent = val || 'theme default'; };
    accentInput.oninput = () => accentApply(accentInput.value.toLowerCase());
    accentReset.onclick = () => { accentInput.value = (THEMES.find((t) => t.id === s.theme) || THEMES[0]).color || '#cba6f7'; accentApply(''); toast('Accent color reset to the theme default', 1600); };
    const accentWrap = el('div', 'ctl'); accentWrap.append(accentInput, accentHex, accentReset);
    ap.append(setRow('Accent color', accentWrap));

    // custom CSS (sanitized) + share as a plugin theme
    const cssBox = el('div', 'css-editor');
    const cssInput = el('textarea', 'css-input'); cssInput.rows = 5; cssInput.spellcheck = false; cssInput.value = s.customCss || '';
    cssInput.placeholder = '/* Custom CSS for this device, e.g. */\n.msg { border-radius: 6px; }\n.mention { font-weight: 700; }';
    const cssWarn = el('div', 'css-warn'); cssWarn.classList.add('hidden');
    const refreshWarn = () => {
      const list = cssWarnings(cssInput.value);
      cssWarn.textContent = '';
      if (!list.length) { cssWarn.classList.add('hidden'); return; }
      cssWarn.classList.remove('hidden');
      cssWarn.append(el('b', '', '⚠ Unsafe parts will be removed when applied: '), el('span', '', list.join(' · ')));
    };
    cssInput.addEventListener('input', refreshWarn);
    refreshWarn();
    const cssNote = el('div', 'hint', 'Your own CSS, applied only on this device (not sent to other people). @import, url(javascript:), expression(), behavior and <style> tags are stripped automatically — but CSS can still hide parts of the interface, so only paste code you trust.');
    const cssBtns = el('div', 'plugin-toolbar');
    const cssApply = el('button', 'primary', 'Apply & save'); cssApply.type = 'button';
    cssApply.onclick = () => { s.customCss = cssInput.value; saveSettings(); applySettings(); toast('Custom CSS applied', 1600); };
    const cssClear = el('button', '', 'Clear'); cssClear.type = 'button';
    cssClear.onclick = () => { cssInput.value = ''; s.customCss = ''; saveSettings(); applySettings(); refreshWarn(); toast('Custom CSS cleared', 1500); };
    const cssAsPlugin = el('button', '', 'Install as plugin'); cssAsPlugin.type = 'button'; cssAsPlugin.title = 'Save your CSS + accent as a theme plugin you can toggle in Settings → Plugins and share with friends';
    cssAsPlugin.onclick = async () => {
      const css = sanitizeCustomCss(cssInput.value);
      const acc = /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent : '';
      if (!css && !acc) { toast('Add some CSS or pick an accent color first', 2200); return; }
      const full = (acc ? `html[data-theme] { --accent: ${acc}; --accent-fg: ${accentFg(acc)}; }\n` : '') + css;
      const pid = 'custom-' + (acc ? acc.slice(1).toLowerCase() : 'css');
      const file = pid + '.js';
      const source = '// Meowcord plugin — custom theme exported from Settings > Appearance\n' +
        'module.exports = {\n' +
        "  name: 'Custom Theme',\n" +
        `  description: 'Custom CSS${acc ? ' and accent ' + acc : ''} exported from Appearance. Edit the css below to change it.',\n` +
        `  author: ${JSON.stringify(state.me?.username || 'me')},\n` +
        "  version: '1.0.0',\n" +
        '  start(api) {\n' +
        `    api.themes.register({ id: ${JSON.stringify(pid)}, name: 'Custom Theme', color: ${JSON.stringify(acc || '#cba6f7')}, css: ${JSON.stringify(full)} });\n` +
        '  }\n};\n';
      try {
        if (pluginIsDesktop()) { const r = await window.meow.plugins.write(file, source); if (!r?.ok) throw new Error('Could not write the plugin file'); }
        else { const list = browserPlugins().filter((p) => p.id !== 'user/' + file); list.push({ id: 'user/' + file, file, builtin: false, source }); if (!saveBrowserPlugins(list)) throw new Error('Browser storage is full'); }
        setPluginEnabled('user/' + file, true);
        await loadUserPlugins(); applySettings();
        toast('Theme plugin installed — pick "Custom Theme" in Themes above', 3200);
      } catch (ex) { toast('Could not install plugin: ' + ex.message, 3000); }
    };
    const cssCopy = el('button', '', 'Copy plugin code'); cssCopy.type = 'button';
    cssCopy.onclick = () => {
      const acc = /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent : '';
      const full = (acc ? `html[data-theme] { --accent: ${acc}; --accent-fg: ${accentFg(acc)}; }\n` : '') + sanitizeCustomCss(cssInput.value);
      copyText('module.exports = { name: "Custom Theme", description: "Custom theme", author: ' + JSON.stringify(state.me?.username || 'me') + ', version: "1.0.0", start(api) { api.themes.register({ id: "custom-' + (acc ? acc.slice(1).toLowerCase() : 'css') + '", name: "Custom Theme", color: "' + (acc || '#cba6f7') + '", css: ' + JSON.stringify(full) + ' }); } };');
      toast('Plugin code copied — save it as a .js file in your plugins folder to share it', 2800);
    };
    cssBtns.append(cssApply, cssClear, cssAsPlugin, cssCopy);
    cssBox.append(cssInput, cssWarn, cssNote, cssBtns);
    ap.append(stackRow('Custom CSS', cssBox));

    // ----- messages -----
    const ms = el('section', 'set-pane');
    ms.append(paneHead('Messages', 'How the message box and message list behave.'));
    ms.append(setRow('Send with', segment([['enter', 'Enter'], ['ctrl', 'Ctrl + Enter']], s.enterToSend !== false ? 'enter' : 'ctrl', (v) => { s.enterToSend = v === 'enter'; saveSettings(); })));
    ms.append(setRow('Group consecutive messages', check(s.groupMessages, (v) => { s.groupMessages = v; saveSettings(); renderMessages({ preserve: true }); })));
    ms.append(setRow('Typing indicators', check(s.typing, (v) => { s.typing = v; saveSettings(); renderTyping(); })));
    ms.append(setRow('Ask before deleting', check(s.confirmDelete, (v) => { s.confirmDelete = v; saveSettings(); })));

    // ----- notifications -----
    const nt = el('section', 'set-pane');
    nt.append(paneHead('Notifications', 'When and how Meowcord gets your attention.'));
    const sel = el('select');
    for (const [v, l] of [['mentions', 'Mentions and direct messages'], ['all', 'Every message'], ['none', 'Nothing']]) { const o = el('option', '', l); o.value = v; if (s.notify === v) o.selected = true; sel.append(o); }
    sel.onchange = () => { s.notify = sel.value; saveSettings(); if (s.notify !== 'none' && Notification.permission === 'default') Notification.requestPermission(); };
    nt.append(setRow('Notify me about', sel));
    nt.append(setRow('Play a sound', check(s.sound, (v) => { s.sound = v; saveSettings(); if (s.sound) beep(); })));
    const vol = el('input'); vol.type = 'range'; vol.min = 0; vol.max = 100; vol.step = 5; vol.value = s.volume; vol.style.width = '160px';
    const volLabel = el('span', 'hint', s.volume + '%');
    vol.oninput = () => { s.volume = Number(vol.value); volLabel.textContent = s.volume + '%'; saveSettings(); };
    vol.onchange = () => { if (s.sound) beep(); };
    const volWrap = el('div', 'ctl'); volWrap.append(vol, volLabel);
    nt.append(setRow('Sound volume', volWrap));
    nt.append(setRow('Show message text', check(s.preview, (v) => { s.preview = v; saveSettings(); })));
    nt.append(setRow('Flash the taskbar', check(s.flash, (v) => { s.flash = v; saveSettings(); })));
    const idle = el('select');
    for (const [v, l] of [['0', 'Never'], ['5', 'After 5 minutes'], ['10', 'After 10 minutes'], ['30', 'After 30 minutes'], ['60', 'After 1 hour']]) {
      const o = el('option', '', l); o.value = v; if (String(s.autoIdle ?? 5) === v) o.selected = true; idle.append(o);
    }
    idle.onchange = () => { s.autoIdle = Number(idle.value); saveSettings(); if (!s.autoIdle) state.autoIdled = false; state.lastActivity = Date.now(); };
    nt.append(setRow('Auto-idle status', idle));

    // ----- voice -----
    const vo = el('section', 'set-pane');
    vo.append(paneHead('Voice', 'Microphone and speaker for voice channels.'));
    let devices = [];
    try { devices = await navigator.mediaDevices.enumerateDevices(); } catch { /* no devices listed */ }
    const mic = el('select');
    const def = el('option', '', 'System default'); def.value = ''; mic.append(def);
    for (const d of devices.filter((x) => x.kind === 'audioinput' && x.deviceId !== 'default' && x.deviceId !== 'communications')) {
      const o = el('option', '', d.label || 'Microphone ' + (mic.length)); o.value = d.deviceId; if (s.micId === d.deviceId) o.selected = true; mic.append(o);
    }
    mic.onchange = () => switchMic(mic.value);
    vo.append(setRow('Microphone', mic));
    const out = el('select');
    const outDef = el('option', '', 'System default'); outDef.value = ''; out.append(outDef);
    for (const d of devices.filter((x) => x.kind === 'audiooutput' && x.deviceId !== 'default' && x.deviceId !== 'communications')) {
      const o = el('option', '', d.label || 'Speaker ' + (out.length)); o.value = d.deviceId; if (s.outputId === d.deviceId) o.selected = true; out.append(o);
    }
    out.onchange = () => switchOutput(out.value);
    vo.append(setRow('Speaker', out));
    vo.append(setRow('Clean up my microphone', check(s.micCleanup, (v) => { s.micCleanup = v; saveSettings(); toast('Applies next time you join voice', 2200); })));
    vo.append(setRow('Join voice muted', check(s.muteOnJoin, (v) => { s.muteOnJoin = v; saveSettings(); })));
    vo.append(setRow('Push-to-talk', check(s.ptt, (v) => { s.ptt = v; saveSettings(); if (voice.room) applyVoiceFlags(); renderVoicePanel(); updateCallStageFlags(); })));
    const pttKey = el('input'); pttKey.type = 'text'; pttKey.maxLength = 1; pttKey.value = s.pttKey || 'v'; pttKey.style.width = '60px'; pttKey.style.textAlign = 'center';
    pttKey.onkeydown = (e) => { e.preventDefault(); const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === ' ') s.pttKey = 'Space'; else if (k.length === 1 || k.startsWith('F') && k.length <= 3) s.pttKey = k; else return; pttKey.value = s.pttKey === 'Space' ? '␣' : s.pttKey.toUpperCase(); saveSettings(); };
    vo.append(setRow('Push-to-talk key', pttKey));
    vo.append(setRow('Mic test', (() => {
      const wrap = el('div', 'ctl');
      const b = el('button', '', 'Test microphone'); b.type = 'button';
      const meter = el('span', 'hint', '');
      b.onclick = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: micConstraints() });
          const ctx = new AudioContext();
          const src = ctx.createMediaStreamSource(stream);
          const an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
          const buf = new Uint8Array(an.fftSize);
          b.disabled = true; b.textContent = 'Listening…'; meter.textContent = 'say something';
          const timer = setInterval(() => {
            an.getByteTimeDomainData(buf);
            let sum = 0; for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
            const lvl = Math.min(100, Math.round(Math.sqrt(sum / buf.length) * 400));
            meter.textContent = 'level ' + lvl + '%' + (lvl > 8 ? ' 🔊' : '');
          }, 100);
          setTimeout(() => {
            clearInterval(timer); stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {});
            b.disabled = false; b.textContent = 'Test microphone'; meter.textContent = '';
          }, 4000);
        } catch (ex) { toast('Microphone unavailable: ' + ex.message); }
      };
      wrap.append(b, meter);
      return wrap;
    })()));

    // ----- account -----
    const se = el('section', 'set-pane');
    se.append(paneHead('Account', 'Change your password or sign out of this device.'));
    const cur = el('input'); cur.type = 'password'; cur.autocomplete = 'current-password';
    const nxt = el('input'); nxt.type = 'password'; nxt.autocomplete = 'new-password';
    se.append(setRow('Current password', cur), setRow('New password', nxt));
    const chg = el('button', '', 'Change password'); chg.type = 'button';
    chg.onclick = async () => {
      try { await api('/api/me/password', { method: 'POST', json: { current: cur.value, next: nxt.value } }); cur.value = ''; nxt.value = ''; toast('Password changed', 2000); } catch (ex) { toast(ex.message); }
    };
    const chgRow = el('div', 'pane-actions'); chgRow.append(chg);
    se.append(chgRow);
    const lo = el('button', 'danger', 'Log out'); lo.type = 'button'; lo.onclick = () => { $('#settings').classList.add('hidden'); logout(); };
    const loRow = el('div', 'pane-actions'); loRow.append(lo);
    se.append(loRow);

    // ----- about -----
    const ab = el('section', 'set-pane');
    ab.append(paneHead('About', ''));
    const infoCard = el('div', 'about-card');
    infoCard.append(el('div', 'about-logo', '=^.^='));
    infoCard.append(el('div', 'about-name', 'Meowcord'), el('div', 'about-line', `Client ${VERSION}  ·  Server ${state.serverVersion || 'unknown'}`), el('div', 'about-line', state.server));
    ab.append(infoCard);
    const links = el('div', 'ctls');
    const hb = el('button', '', 'Shortcuts and commands'); hb.type = 'button'; hb.onclick = () => { $('#settings').classList.add('hidden'); openHelp(); };
    const updBtn = el('button', '', 'Check for updates'); updBtn.type = 'button';
    const updStatus = el('span', 'hint', ''); updStatus.id = 'updateStatus';
    if (!window.meow?.checkForUpdates) updStatus.textContent = 'Auto-update runs in the desktop app.';
    updBtn.onclick = async () => {
      if (!window.meow?.checkForUpdates) { toast('Auto-update is only available in the desktop app', 2000); return; }
      updStatus.textContent = 'Checking for updates…';
      const r = await window.meow.checkForUpdates().catch(() => ({ state: 'error' }));
      if (r?.state === 'unsupported') { updStatus.textContent = 'Auto-update is only active in packaged builds.'; updBtn.disabled = true; }
      else if (r?.state === 'error') { updStatus.textContent = 'Could not check for updates.'; updBtn.disabled = false; }
    };
    links.append(hb, updBtn, updStatus);
    ab.append(links);

    // ----- plugins -----
    const pl = el('section', 'set-pane');
    pl.append(paneHead('Plugins', 'Optional extras for messages and calls, plus your own Vencord-style plugins. Toggle them for this device.'));
    pl.append(el('div', 'plugin-section-title', 'Built-in plugins'));
    for (const p of PLUGINS) {
      const card = el('div', 'plugin-card');
      const info = el('div', 'p-info');
      const name = el('div', 'p-name');
      name.append(el('span', '', p.name), el('span', 'p-tag', p.tag));
      info.append(name, el('div', 'p-desc', p.desc));
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = pluginOn(p.id); cb.title = 'Enable ' + p.name;
      cb.setAttribute('aria-label', p.name);
      const sync = () => {
        state.settings.plugins = { ...(state.settings.plugins || {}), [p.id]: cb.checked };
        saveSettings();
        if (p.id !== 'joinSounds' && p.id !== 'gameStats') renderMessages({ preserve: true });
        toast(`${p.name} ${cb.checked ? 'enabled' : 'disabled'}`, 1400);
      };
      cb.onchange = sync;
      // clicking anywhere on the card flips it too (except the checkbox itself)
      card.onclick = (e) => { if (e.target === cb) return; cb.checked = !cb.checked; sync(); };
      card.append(info, cb);
      pl.append(card);
    }

    pl.append(el('div', 'plugin-section-title', 'User plugins — Vencord-style'));
    const toolbar = el('div', 'plugin-toolbar');
    const mkBtn = (label, cls, kind) => { const b = el('button', cls, label); b.type = 'button'; b.onclick = () => pluginAction(kind); return b; };
    if (pluginIsDesktop()) {
      toolbar.append(mkBtn('Install from file…', 'primary', 'install'), mkBtn('Create example plugin', '', 'example'), mkBtn('Open plugins folder', '', 'open'), mkBtn('Reload', '', 'reload'));
      pl.append(toolbar);
      pl.append(el('div', 'plugin-note',
        `Plugins are plain .js files in your plugins folder${pluginRuntime.dir ? ' (' + pluginRuntime.dir + ')' : ''}. Edit or drop a file in, then press Reload. They run locally inside this app — only install plugins you trust. The example plugin shows the API: slash commands, themes, custom CSS, message hooks and storage.`));
    } else {
      toolbar.append(mkBtn('Install from file…', 'primary', 'install'), mkBtn('Create example plugin', '', 'example'), mkBtn('Reload', '', 'reload'));
      pl.append(toolbar);
      pl.append(el('div', 'plugin-note',
        'In the browser build plugins are plain .js files saved in this browser\'s storage (the desktop app keeps them in a plugins folder). Install one or create the example, toggle it here, and press Reload after editing. They run locally in this tab — only install plugins you trust. The example shows the API: slash commands, themes, custom CSS, message hooks and storage.'));
    }
    if (!pluginRuntime.files.length) pl.append(el('div', 'side-note', 'No user plugins found yet. Press "Create example plugin" to make one.'));
    for (const file of pluginRuntime.files) {
      const loaded = pluginRuntime.loaded.get(file.id);
      const def = loaded?.def || pluginMeta(file.id) || {};
      const err = pluginRuntime.errors[file.id];
      const enabled = pluginEnabledById(file.id);
      const card = el('div', 'plugin-card user-plugin');
      const info = el('div', 'p-info');
      const name = el('div', 'p-name');
      name.append(el('span', '', def.name || file.file.replace(/\.js$/i, '')));
      if (def.version) name.append(el('span', 'p-tag', 'v' + def.version));
      info.append(name);
      info.append(el('div', 'p-id', file.id + (def.author ? ' · by ' + def.author : '')));
      info.append(el('div', 'p-desc', def.description || (loaded ? 'No description.' : (enabled ? 'Could not be loaded.' : 'Disabled.'))));
      const badges = el('div', 'p-badges');
      badges.append(el('span', 'p-badge' + (file.builtin ? ' builtin' : ''), file.builtin ? 'bundled' : 'user'));
      if (err) badges.append(el('span', 'p-badge err', 'error'));
      else if (loaded) badges.append(el('span', 'p-badge', 'active'));
      info.append(badges);
      if (err) info.append(el('div', 'p-error', err));
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = enabled; cb.title = 'Enable ' + (def.name || file.file);
      cb.setAttribute('aria-label', 'Enable ' + (def.name || file.file));
      cb.onchange = () => toggleUserPlugin(file, cb.checked);
      card.onclick = (e) => {
        if (e.target === cb || e.target.closest('button')) return;
        cb.checked = !cb.checked; toggleUserPlugin(file, cb.checked);
      };
      card.append(info, cb);
      if (!file.builtin) {
        const rm = el('button', 'p-remove', 'Remove'); rm.type = 'button'; rm.title = 'Delete this plugin file';
        rm.onclick = (e) => { e.stopPropagation(); removeUserPlugin(file); };
        card.append(rm);
      }
      pl.append(card);
    }

    // ----- minigame stats -----
    const st = el('section', 'set-pane');
    st.append(paneHead('Minigames', 'Your stats across /8ball, /coinflip, /rps and /trivia.'));
    const statsNote = el('div', 'side-note', 'Loading your stats…');
    const statsTable = el('div', 'stats-list');
    st.append(statsTable, statsNote);
    (async () => {
      try {
        const rows = await api('/api/games/stats');
        if (!rows?.length) { statsNote.textContent = 'No games played yet. Try /8ball, /coinflip, /rps or /trivia in any chat.'; return; }
        statsNote.classList.add('hidden');
        const fmt = { '8ball': '🎱 8-ball', coinflip: '🪙 Coinflip', rps: '✊ RPS', trivia: '🧠 Trivia' };
        for (const r of rows) {
          const row = el('div', 'stats-row');
          row.append(el('b', '', fmt[r.game] || r.game), el('span', 'stats-nums', `${r.wins} wins · ${r.played} played`), el('span', 'hint', r.played ? Math.round(r.wins / r.played * 100) + '% win rate' : '—'));
          statsTable.append(row);
        }
      } catch (ex) { statsNote.textContent = ex.message; }
    })();
    st.append(el('div', 'side-note', 'Stats are only tracked while the Minigame Stats plugin is enabled.'));

    const panes = { profile: pr, appearance: ap, messages: ms, notifications: nt, voice: vo, plugins: pl, stats: st, account: se, about: ab };
    nav.textContent = '';
    const tabs = [];
    const show = (id) => {
      settingsTab = id;
      for (const [key, b] of tabs) b.classList.toggle('on', key === id);
      body.textContent = '';
      body.scrollTop = 0;
      body.append(panes[id]);
    };
    for (const [id, label, ic] of SETTINGS_TABS) {
      const b = el('button'); b.type = 'button';
      b.append(icon(ic), el('span', '', label));
      b.onclick = () => show(id);
      tabs.push([id, b]); nav.append(b);
    }
    if (!panes[settingsTab]) settingsTab = 'profile';
    show(settingsTab);
    $('#settings').classList.remove('hidden');
  }

  // ---------- help ----------
  function openHelp() {
    const body = $('#helpBody');
    body.textContent = '';
    const block = (title, rows) => {
      body.append(el('h3', 'help-title', title));
      const g = el('div', 'help-grid');
      for (const [k, d] of rows) { const kd = el('span', 'k'); for (const part of k.split(' + ')) kd.append(el('kbd', '', part), ' '); g.append(kd, el('span', 'd', d)); }
      body.append(g);
    };
    block('Shortcuts', [
      ['Ctrl + K', 'Jump to a channel or person. Start with # @ or > to narrow it down'],
      ['Ctrl + Shift + F', 'Search messages'],
      ['Ctrl + ,', 'Settings'],
      ['Ctrl + /', 'This window'],
      ['Alt + Up', 'Previous channel'],
      ['Alt + Down', 'Next channel'],
      ['Up', 'Edit your last message (when the box is empty)'],
      ['Esc', 'Close a window, cancel a reply or an edit'],
      ['Shift + Enter', 'New line. Inside an open code block Enter also adds a line and Ctrl + Enter sends'],
      ['Ctrl + Shift + M', 'Mute microphone in voice'],
      ['Ctrl + Shift + D', 'Deafen in voice'],
      [String(state.settings.pttKey || 'V').toUpperCase(), 'Hold to talk while Push-to-talk is on (Settings → Voice)']
    ]);
    block('Commands', COMMANDS.map(([n, d]) => ['/' + n, d]).concat([...pluginRuntime.commands.entries()].map(([n, c]) => ['/' + n, c.description || 'plugin command'])));
    block('Formatting', [
      ['**bold**', 'bold'], ['*italic*', 'italic'], ['~~strike~~', 'strikethrough'], ['`code`', 'inline code'],
      ['```js', 'code block with highlighting (js, py, sh, c, sql, json, css, html, yaml, lua)'],
      ['> quote', 'quote'], ['||secret||', 'spoiler'], ['@name', 'mention someone, or @everyone'], [':cat:', 'emoji shortcodes, plus server emoji like :party_cat:']
    ]);
    $('#help').classList.remove('hidden');
  }

  // ---------- notifications and status bar ----------
  function beep() {
    try {
      const vol = Math.max(0, Math.min(100, Number(state.settings.volume ?? 100))) / 100;
      if (!vol) return;
      const ctx = (beep.ctx ||= new AudioContext());
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(880, t + 0.08);
      g.gain.setValueAtTime(0.08 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 0.26);
    } catch { /* sound is optional */ }
  }

  // ---------- per-server / per-channel notification settings ----------
  const notifyIsActive = (o) => !!o && !!o.mode && o.mode !== 'inherit' && (!o.until || o.until > Date.now());
  const serverNotifyOverride = (srvId) => { const o = state.notify?.server?.[srvId]; return notifyIsActive(o) ? o : null; };
  const channelNotifyOverride = (chId) => { const o = state.notify?.channel?.[chId]; return notifyIsActive(o) ? o : null; };
  function effectiveNotify(view) {
    if (view?.type === 'c') {
      const ch = channelById(view.id);
      if (ch) {
        const c = channelNotifyOverride(ch.id);
        if (c) return { mode: c.mode, source: 'channel', until: c.until || 0 };
        const s = serverNotifyOverride(ch.serverId);
        if (s) return { mode: s.mode, source: 'server', until: s.until || 0 };
      }
    }
    return { mode: null, source: 'global', until: 0 };
  }
  const NOTIFY_MODE_LABEL = { all: 'all messages', mentions: 'only @mentions', none: 'muted', inherit: 'inherit' };
  function muteLeft(until) {
    if (!until) return '';
    const ms = until - Date.now(); if (ms <= 0) return '';
    const mins = Math.ceil(ms / 60000);
    if (mins < 60) return mins + 'm';
    const h = Math.floor(mins / 60), m = mins % 60;
    if (h < 24) return h + 'h' + (m ? ' ' + m + 'm' : '');
    return Math.floor(h / 24) + 'd ' + (h % 24) + 'h';
  }
  function notifyOverrideLabel(o) {
    if (!notifyIsActive(o)) return '';
    if (o.mode === 'none') return 'muted' + (o.until ? ' ' + muteLeft(o.until) : '');
    return NOTIFY_MODE_LABEL[o.mode] || o.mode;
  }
  async function setNotify(kind, target, body, label) {
    try {
      const payload = await api(`/api/notify/${kind}/${target}`, { method: 'PUT', json: body });
      state.notify = payload; renderSidebar(); if (state.view) renderHeader();
      toast(label, 1900);
    } catch (ex) { toast(ex.message); }
  }
  function notifySubmenuItems(kind, target) {
    const store = kind === 'c' ? channelNotifyOverride(target) : serverNotifyOverride(target);
    const ch = kind === 'c' ? channelById(target) : null;
    const srv = kind === 'c' ? serverOfChannel(ch) : serverById(target);
    let fallback;
    if (kind === 'c') fallback = 'server default (' + (notifyOverrideLabel(serverNotifyOverride(srv?.id)) || NOTIFY_MODE_LABEL[state.settings.notify] || 'mentions & DMs') + ')';
    else fallback = 'default (' + (NOTIFY_MODE_LABEL[state.settings.notify] || 'mentions & DMs') + ')';
    const cur = store || null;
    const pick = (label, body, active) => ({ label: (active ? '✓ ' : '   ') + label, run: () => setNotify(kind, target, body, (kind === 'c' ? '#' + (ch?.name || 'channel') : srv?.name || 'Server') + ': ' + label) });
    return [
      { label: 'Inherit — ' + fallback, run: () => setNotify(kind, target, { mode: 'inherit' }, 'Notifications reset to ' + fallback) },
      null,
      pick('All messages', { mode: 'all' }, cur?.mode === 'all'),
      pick('Only @mentions', { mode: 'mentions' }, cur?.mode === 'mentions'),
      null,
      pick('Mute 15 minutes', { mode: 'none', minutes: 15 }, false),
      pick('Mute 1 hour', { mode: 'none', minutes: 60 }, false),
      pick('Mute 8 hours', { mode: 'none', minutes: 480 }, false),
      pick('Mute 24 hours', { mode: 'none', minutes: 1440 }, false),
      pick('Mute until I turn it back on', { mode: 'none' }, cur?.mode === 'none' && !cur.until),
      ...(cur ? [null, { label: 'Turn notifications back on', run: () => setNotify(kind, target, { mode: 'inherit' }, 'Notifications turned back on') }] : [])
    ];
  }

  function maybeNotify(msg, view) {
    if (msg.fromId === state.me.id) return;
    const eff = effectiveNotify(view);
    const mode = eff.mode || state.settings.notify;
    if (mode === 'none') return;
    const key = keyOf(view);
    const isDm = view.type === 'd';
    const wanted = mode === 'all' || isDm || mentionsMe(msg.content);
    const viewing = state.view && keyOf(state.view) === key && document.hasFocus();
    if (!wanted || viewing) return;
    if (state.settings.sound) beep();
    if (state.settings.flash !== false) window.meow?.flash();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const title = isDm ? displayName(msg.author) : `${displayName(msg.author)} in #${channelName(view.id)}`;
      const body = state.settings.preview === false
        ? (isDm ? 'New direct message' : 'New message')
        : snippetOf(msg.content).slice(0, 140) || (msg.attachment ? 'sent a file' : '');
      const n = new Notification(title, { body, silent: true });
      n.onclick = () => { window.focus(); openView(view); };
    }
  }

  function renderStatus() {
    const srv = $('#stServer');
    srv.textContent = '';
    let host = '';
    try { host = new URL(state.server).host; } catch { host = state.server; }
    srv.append(icon('terminal'));
    srv.firstChild.style.cssText = 'width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2.2;vertical-align:-2px;margin-right:6px';
    srv.append(host || 'meowcord');
    srv.title = state.server;

    const conn = $('#stConn');
    conn.textContent = '';
    const cls = state.conn === 'connected' ? 'ok' : state.conn === 'offline' ? 'bad' : 'warn';
    conn.append(el('span', 'st-dot ' + cls), state.conn);
    $('#stPing').textContent = state.conn === 'connected' && state.ping != null ? `${state.ping} ms` : '';

    const v = $('#stVoice');
    if (voice.channelId == null) v.classList.add('hidden');
    else {
      v.classList.remove('hidden');
      const n = (state.voiceState[voice.channelId] || []).length;
      v.textContent = `voice: ${channelName(voice.channelId)} (${n})` + (voice.deafened ? ' deafened' : voice.muted ? ' muted' : '');
      v.title = 'Click to toggle mute';
    }
    $('#stUser').textContent = state.me ? '@' + state.me.username : '';
    $('#stVersion').textContent = 'v' + VERSION;
  }

  // ---------- keyboard ----------
  function switchChannel(dir) {
    const texts = state.channels.filter((c) => c.type === 'text' && c.serverId === state.activeServer);
    if (!texts.length) return;
    const i = state.view?.type === 'c' ? texts.findIndex((c) => c.id === state.view.id) : -1;
    const next = texts[(i + dir + texts.length) % texts.length];
    openView({ type: 'c', id: next.id });
  }

  function pttKeyMatches(e) {
    const k = state.settings.pttKey || 'v';
    if (k === 'Space') return e.key === ' ' || e.code === 'Space';
    if (/^F\d{1,2}$/i.test(k)) return e.key === k.toUpperCase();
    return e.key.length === 1 && e.key.toLowerCase() === k.toLowerCase();
  }
  function onKeydown(e) {
    const ctrl = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape' && voiceNote.rec) { e.preventDefault(); stopVoiceNote(true); return; }
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { e.preventDefault(); closeMobileNav(); return; }
    if (state.settings.ptt && voice.room && pttKeyMatches(e)) {
      const el = document.activeElement;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (!typing) { e.preventDefault(); setPtt(true); return; }
    }
    if (e.key === 'Escape') {
      if (anyOverlayOpen()) { e.preventDefault(); closeOverlays(); }
      return;
    }
    if (!state.me) return;
    if (ctrl && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
    else if (ctrl && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); openSearch(); }
    else if (ctrl && e.key === ',') { e.preventDefault(); openSettings(); }
    else if (ctrl && e.key === '/') { e.preventDefault(); openHelp(); }
    else if (ctrl && e.shiftKey && e.key.toLowerCase() === 'm') { e.preventDefault(); toggleMute(); }
    else if (ctrl && e.shiftKey && e.key.toLowerCase() === 'd') { e.preventDefault(); toggleDeafen(); }
    else if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); switchChannel(-1); }
    else if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); switchChannel(1); }
  }

  // ---------- boot ----------
  async function boot() {
    try { await loadUserPlugins(); } catch (err) { console.error('plugins failed to load', err); }
    applySettings();
    fillIcons();
    $('#stVersion').textContent = 'v' + VERSION;

    // login
    $('#loginForm').onsubmit = submitLogin;
    $('#loginToggle').onclick = () => setRegistering(!registering);

    // sidebar
    $('#addText').onclick = async () => {
      if (state.activeServer == null) return toast('Open a server first');
      const name = await askText('New text channel', '', 'channel-name');
      if (name) api('/api/channels', { method: 'POST', json: { name, type: 'text', serverId: state.activeServer } }).then((ch) => openView({ type: 'c', id: ch.id })).catch((e) => toast(e.message));
    };
    $('#addVoice').onclick = async () => {
      if (state.activeServer == null) return toast('Open a server first');
      const name = await askText('New voice channel', '', 'Channel name');
      if (name) api('/api/channels', { method: 'POST', json: { name, type: 'voice', serverId: state.activeServer } }).catch((e) => toast(e.message));
    };
    for (const f of document.querySelectorAll('.section .fold')) {
      f.onclick = () => { const k = f.parentElement.dataset.section; state.settings.folded[k] = !state.settings.folded[k]; saveSettings(); renderSidebar(); };
    }

    // server rail + server header
    $('#railHome').onclick = () => switchServer(null);
    $('#railAdd').onclick = (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      showMenu(r.right + 8, r.top - 4, [
        { label: 'Create a server', run: createServer },
        { label: 'Join a server with a code', run: joinServer }
      ]);
    };
    $('#serverHeaderBtn').onclick = (e) => { const srv = activeServerObj(); if (srv) serverMenu(e, srv); };
    $('#btnMute').onclick = toggleMute;
    $('#btnDeafen').onclick = toggleDeafen;
    $('#btnLeave').onclick = leaveVoice;
    $('#btnScreen').onclick = () => toggleScreenShare();
    $('#btnWatch').onclick = () => toggleWatch();
    $('#tabVcChat').onclick = toggleVcChat;
    $('#tabVcStage').onclick = toggleVcStage;
    $('#tabVoice').onclick = () => {
      const v = state.view; if (v?.type !== 'c') return;
      const ch = channelById(v.id); if (!ch || ch.type !== 'voice') return;
      if (voice.room === channelRoomKey(ch.id)) leaveVoice(); else joinVoice(ch.id);
    };
    $('#tabCall').onclick = () => {
      const v = state.view; if (!v) return;
      if (v.type === 'd') startDmCall(v.id);
      else if (v.type === 'g') startGroupCall(v.id);
    };
    $('#tabGroup').onclick = (e) => { const g = state.view?.type === 'g' ? groupById(state.view.id) : null; if (g) groupMenu(e, g); };
    $('#friendsBtn').onclick = () => openView({ type: 'f' });
    $('#meInfo').onclick = (e) => openStatusMenu(e.currentTarget.getBoundingClientRect());
    $('#meAvatar').onclick = (e) => openStatusMenu(e.currentTarget.getBoundingClientRect());
    $('#btnSettings').onclick = openSettings;
    renderVoicePanel();

    // phone navigation: drawer, scrim and bottom tabs
    $('#mobileNavBtn').onclick = () => setMobileNav(!document.body.classList.contains('nav-open'));
    $('#navScrim').onclick = closeMobileNav;
    $('#mTabHome').onclick = () => { closeMobileNav(); if (isMobileLayout()) setPanel(null, { persist: false }); switchServer(null); };
    $('#mTabServers').onclick = () => setMobileNav(true);
    $('#mTabSearch').onclick = () => {
      if (state.view && state.view.type !== 'f') openSearch();
      else openPalette();
    };
    $('#mTabYou').onclick = (e) => openStatusMenu(e.currentTarget.getBoundingClientRect());
    const onMobileChange = () => { if (!isMobileLayout()) setMobileNav(false); };
    if (MOBILE_MQ.addEventListener) MOBILE_MQ.addEventListener('change', onMobileChange);
    else MOBILE_MQ.addListener?.(onMobileChange);

    // header, panels, status bar
    $('#btnPalette').onclick = () => openPalette();
    $('#tabMembers').onclick = () => togglePanel('members');
    $('#tabPins').onclick = () => togglePanel('pins');
    $('#tabSearch').onclick = () => togglePanel('search');
    $('#sideClose').onclick = () => setPanel(null);
    $('#bannerJump').onclick = jumpLatest;
    $('#stUser').onclick = openSettings;
    $('#stVoice').onclick = toggleMute;
    $('#stServer').onclick = () => { copyText(state.server); toast('Server address copied', 1500); };

    // composer
    $('#composer').onsubmit = (e) => { e.preventDefault(); submitComposer(); };
    const input = $('#composerInput');
    input.addEventListener('input', onComposerInput);
    input.addEventListener('keydown', onComposerKey);
    input.addEventListener('blur', () => setTimeout(closeAc, 120));
    input.addEventListener('click', updateAc);
    input.addEventListener('paste', (e) => {
      const files = [...(e.clipboardData?.files || [])];
      if (files.length) { e.preventDefault(); sendFiles(files); }
    });
    $('#btnAttach').onclick = () => $('#fileInput').click();
    // phone composer: one "+" button opens the extra actions so the input stays roomy
    $('#btnMore').onclick = (e) => {
      e.stopPropagation();
      const btn = e.currentTarget, r = btn.getBoundingClientRect();
      showMenu(r.left, r.top - 236, [
        { label: 'Attach file', run: () => $('#fileInput').click() },
        { label: 'Voice message', run: startVoiceNote },
        { label: 'GIF', run: () => openGifPicker(btn.getBoundingClientRect(), btn) },
        { label: 'Sticker', run: () => openStickerPicker(btn.getBoundingClientRect(), btn) },
        { label: 'Create a poll', run: openPollDialog }
      ]);
    };
    $('#fileInput').onchange = (e) => { const files = [...e.target.files]; e.target.value = ''; if (files.length) sendFiles(files); };
    $('#btnEmoji').onclick = (e) => openEmojiPicker(e.currentTarget.getBoundingClientRect(), (em) => insertAtCursor(em));
    $('#btnVoice').onclick = startVoiceNote;
    $('#btnGif').onclick = (e) => openGifPicker(e.currentTarget.getBoundingClientRect(), e.currentTarget);
    $('#btnSticker').onclick = (e) => openStickerPicker(e.currentTarget.getBoundingClientRect(), e.currentTarget);
    $('#btnPoll').onclick = openPollDialog;
    $('#pollForm').onsubmit = submitPollForm;
    $('#pollCancel').onclick = closePollDialog;
    $('#pollDialog').addEventListener('mousedown', (e) => { if (e.target.id === 'pollDialog') closePollDialog(); });
    $('#newGroupBtn').onclick = () => openGroupDialog();
    $('#groupForm').onsubmit = submitGroupForm;
    $('#groupCancel').onclick = closeGroupDialog;
    $('#groupDialog').addEventListener('mousedown', (e) => { if (e.target.id === 'groupDialog') closeGroupDialog(); });

    // drag and drop
    const main = $('#main');
    let depth = 0;
    main.addEventListener('dragenter', (e) => { e.preventDefault(); depth++; $('#dropHint').classList.remove('hidden'); });
    main.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; $('#dropHint').classList.add('hidden'); } });
    main.addEventListener('dragover', (e) => e.preventDefault());
    main.addEventListener('drop', (e) => {
      e.preventDefault(); depth = 0; $('#dropHint').classList.add('hidden');
      const files = [...(e.dataTransfer?.files || [])];
      if (files.length) sendFiles(files);
    });

    // message list: one delegated handler for everything clickable inside it
    const box = $('#messages');
    box.addEventListener('scroll', () => {
      if (!state.view) return;
      if (box.scrollTop < 40) loadOlder();
      if (state.atEnd[keyOf(state.view)] === false && box.scrollHeight - box.scrollTop - box.clientHeight < 120) loadNewer();
    });
    box.addEventListener('click', (e) => {
      const t = e.target;
      let n;
      if ((n = t.closest('[data-act]'))) { handleAction(n.dataset.act, Number(n.closest('.msg').dataset.id), n, e); return; }
      if ((n = t.closest('[data-react]'))) { toggleReaction(Number(n.closest('.msg').dataset.id), n.dataset.react); return; }
      if ((n = t.closest('[data-jump]'))) { if (state.view) jumpTo(state.view, Number(n.dataset.jump)); return; }
      if ((n = t.closest('[data-jump-forward]'))) { const fm = getMessage(Number(n.dataset.jumpForward)); if (fm) jumpToForwarded(fm); return; }
      if ((n = t.closest('[data-copy]'))) { copyText(n.closest('.code').querySelector('pre').textContent); toast('Code copied', 1200); return; }
      if ((n = t.closest('[data-lightbox]'))) { openLightbox(n.dataset.lightbox, n.dataset.name); return; }
      if ((n = t.closest('.spoiler'))) { n.classList.toggle('shown'); return; }
      if ((n = t.closest('[data-user]'))) { const id = Number(n.dataset.user); if (id !== state.me.id) openView({ type: 'd', id }); return; }
    });
    box.addEventListener('contextmenu', (e) => {
      const row = e.target.closest('.msg');
      if (!row || e.target.closest('textarea')) return;
      const m = getMessage(Number(row.dataset.id));
      if (!m) return;
      e.preventDefault();
      messageMenu(e, m);
    });
    // long-press on a message opens the same action menu on phones
    installLongPress(box, (t) => {
      if (t.closest('a, button, input, textarea, select, img, video, audio, .react, .poll-opt, .voice-note, .spoiler, [data-act], [data-react], [data-jump], [data-jump-forward], [data-copy], [data-lightbox], [data-user]')) return null;
      return t.closest('.msg');
    }, (row, ev) => {
      if (state.editing) return;
      const m = getMessage(Number(row.dataset.id));
      if (m) messageMenu(ev, m);
    });
    // long-press in the channel list and member list behaves like right-click
    installLongPress($('#navDrawer'), (t) => t.closest('.rail-btn.srv, .member, .list .item, .section.cat, .voice-members li'), fireContextMenu);
    installLongPress($('#sideBody'), (t) => t.closest('.member'), fireContextMenu);

    // overlays
    $('#ssClose').onclick = closeServerSettings;
    $('#serverSettings').addEventListener('mousedown', (e) => { if (e.target.id === 'serverSettings') closeServerSettings(); });
    $('#accountsClose').onclick = closeAccountsDialog;
    $('#accountsSearch').addEventListener('input', renderAccountsList);
    $('#accountsDialog').addEventListener('mousedown', (e) => { if (e.target.id === 'accountsDialog') closeAccountsDialog(); });
    $('#fwdClose').onclick = closeForwardDialog;
    $('#fwdSearch').addEventListener('input', renderForwardList);
    $('#forwardDialog').addEventListener('mousedown', (e) => { if (e.target.id === 'forwardDialog') closeForwardDialog(); });
    $('#inviteDialog').addEventListener('mousedown', (e) => { if (e.target.id === 'inviteDialog') closeInviteDialog(); });
    $('#settingsClose').onclick = () => $('#settings').classList.add('hidden');
    $('#helpClose').onclick = () => $('#help').classList.add('hidden');
    $('#lightbox').onclick = (e) => { if (e.target.id !== 'lightboxLink') $('#lightbox').classList.add('hidden'); };
    for (const id of ['#palette', '#settings', '#help']) $(id).addEventListener('mousedown', (e) => { if (e.target === $(id)) $(id).classList.add('hidden'); });
    $('#paletteInput').addEventListener('input', filterPalette);
    $('#paletteInput').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); pal.sel = Math.min(pal.sel + 1, pal.shown.length - 1); drawPalette(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); pal.sel = Math.max(pal.sel - 1, 0); drawPalette(); }
      else if (e.key === 'Enter') { e.preventDefault(); runPalette(pal.sel); }
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest?.('[data-profile]');
      if (!t || t.closest('#profileCard') || t.closest('#settings')) return;
      e.preventDefault(); e.stopPropagation();
      openProfileCard(Number(t.dataset.profile), t.getBoundingClientRect());
    }, true);
    document.addEventListener('mousedown', (e) => {
      if (!e.target.closest('#menu')) hideMenu();
      if (!e.target.closest('#popover') && !e.target.closest('[data-act="react"]') && !e.target.closest('#btnEmoji')) closePopover();
      if (!e.target.closest('#profileCard') && !e.target.closest('[data-profile]')) closeProfileCard();
    });
    window.addEventListener('blur', () => { hideMenu(); setPtt(false); });
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('keyup', (e) => { if (state.settings.ptt && voice.room && pttKeyMatches(e)) setPtt(false); });

    window.addEventListener('focus', () => { markRead(); if (state.view && !isMobileLayout()) $('#composerInput').focus(); });
    window.addEventListener('beforeunload', () => { if (voiceNote.rec) { voiceNote.cancel = true; try { voiceNote.rec.stop(); } catch { /* ignore */ } } leaveVoice(); });
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission().catch(() => {});

    window.meow?.onUpdateStatus?.((info) => {
      if (!info) return;
      const txt = info.state === 'checking' ? 'Checking for updates…'
        : info.state === 'available' ? `Update ${info.version || ''} found — downloading…`
        : info.state === 'downloading' ? `Downloading update… ${info.percent ?? 0}%`
        : info.state === 'ready' ? `Update ${info.version || ''} is ready — restart Meowcord to install.`
        : info.state === 'none' ? 'Meowcord is up to date.'
        : info.state === 'error' ? 'Update check failed.' : '';
      const node = document.querySelector('#updateStatus');
      if (node) node.textContent = txt;
      if (txt && info.state !== 'checking') toast(txt, 3000);
    });

    tryAutoLogin();
  }

  boot().catch((err) => console.error('boot failed', err));
})();
