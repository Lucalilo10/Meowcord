// Meowcord bundled plugin — Reminders
// Local timers that notify you in this app: /remind 10m stretch, /reminders, /remind clear.
module.exports = {
  name: 'Reminders',
  description: 'Set quick reminders: /remind 10m stretch your legs · /reminders lists them · /remind clear removes them. Notifies you in the app (and as a desktop notification when allowed).',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const timers = new Map();
    let seq = Date.now();
    const load = () => {
      const v = api.storage.get('list', []);
      return Array.isArray(v) ? v.filter((r) => r && typeof r.text === 'string' && Number.isFinite(r.dueAt)) : [];
    };
    const save = (list) => api.storage.set('list', list);
    const human = (ms) => {
      const s = Math.max(0, Math.round(ms / 1000));
      if (s < 60) return s + 's';
      const m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
      if (d) return d + 'd ' + (h % 24) + 'h';
      if (h) return h + 'h ' + (m % 60) + 'm';
      return m + 'm ' + (s % 60) + 's';
    };
    const parseDelay = (raw) => {
      const m = String(raw || '').trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(s|sec|secs|seconds?|m|min|mins|minutes?|h|hr|hrs|hours?|d|days?)$/);
      if (!m) return 0;
      const n = parseFloat(m[1]);
      const unit = m[2][0];
      const mult = unit === 's' ? 1000 : unit === 'm' ? 60000 : unit === 'h' ? 3600000 : 86400000;
      return n * mult;
    };
    const notify = (text) => {
      api.toast('⏰ Reminder: ' + text, 8000);
      try {
        if (typeof Notification !== 'undefined') {
          const show = () => { try { new Notification('Meowcord reminder', { body: text, silent: false }); } catch { /* ignore */ } };
          if (Notification.permission === 'granted') show();
          else if (Notification.permission === 'default') Notification.requestPermission().then((p) => { if (p === 'granted') show(); }).catch(() => {});
        }
      } catch { /* notifications are optional */ }
    };
    const fire = (id) => {
      timers.delete(id);
      const list = load();
      const item = list.find((r) => r.id === id);
      if (!item) return;
      save(list.filter((r) => r.id !== id));
      notify(item.text);
    };
    const schedule = (item) => {
      const left = item.dueAt - Date.now();
      if (left <= 0) { fire(item.id); return; }
      if (left > 2147483000) return; // more than ~24 days: will be picked up on a later start
      const t = setTimeout(() => fire(item.id), left);
      timers.set(item.id, t);
    };

    // pick up reminders saved from a previous session
    for (const item of load()) schedule(item);

    api.commands.register('remind', {
      description: 'remind me: /remind 10m stretch · /reminders · /remind clear',
      run(rest) {
        const text = (rest || '').trim();
        const m = text.match(/^(\S+)(?:\s+([\s\S]+))?$/);
        if (m && m[1].toLowerCase() === 'clear') {
          const list = load();
          for (const t of timers.values()) clearTimeout(t);
          timers.clear(); save([]);
          api.toast(list.length ? 'Cleared ' + list.length + ' reminder' + (list.length === 1 ? '' : 's') : 'No reminders to clear', 1800);
          return 'handled';
        }
        if (m && m[1].toLowerCase() === 'cancel') {
          const id = (m[2] || '').trim();
          if (!id) { api.toast('Usage: /remind cancel <id> — use /reminders to see ids', 2600); return 'handled'; }
          const list = load();
          const item = list.find((r) => String(r.id) === id);
          if (!item) { api.toast('No reminder #' + id + ' — use /reminders to see ids', 2200); return 'handled'; }
          clearTimeout(timers.get(item.id)); timers.delete(item.id);
          save(list.filter((r) => r.id !== item.id));
          api.toast('Cancelled reminder #' + id, 1600);
          return 'handled';
        }
        if (!m) { api.toast('Usage: /remind <10m | 2h | 1d> <what to remember>  ·  /reminders  ·  /remind clear', 3200); return 'handled'; }
        const delay = parseDelay(m[1]);
        if (!delay) { api.toast('Time must look like 30s, 10m, 2h or 1d', 2200); return 'handled'; }
        if (delay > 30 * 86400000) { api.toast('Reminders can be up to 30 days ahead', 2200); return 'handled'; }
        const item = { id: ++seq, text: m[2].trim().slice(0, 200), dueAt: Date.now() + delay };
        const list = load(); list.push(item); save(list);
        schedule(item);
        api.toast('⏰ Reminder set for ' + human(delay) + ' from now: ' + item.text, 2400);
        return 'handled';
      }
    });

    api.commands.register('reminders', {
      description: 'list your pending reminders',
      run() {
        const list = load().sort((a, b) => a.dueAt - b.dueAt);
        if (!list.length) { api.toast('No reminders. Set one with /remind 10m stretch', 2200); return 'handled'; }
        api.toast('Reminders: ' + list.map((r) => '#' + r.id + ' in ' + human(r.dueAt - Date.now()) + ' — ' + r.text).join(' · '), 4000);
        return 'handled';
      }
    });

    return () => { for (const t of timers.values()) clearTimeout(t); timers.clear(); };
  }
};
