// Meowcord bundled plugin — Countdowns
// Keep track of dates: /countdown add New Year 2027-01-01 · /countdown list · /countdown remove New Year
module.exports = {
  name: 'Countdowns',
  description: 'Track days until events: /countdown add <name> <YYYY-MM-DD> [HH:MM] · /countdown list · /countdown remove <name>.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const load = () => {
      const v = api.storage.get('items', {});
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    };
    const save = (all) => api.storage.set('items', all);
    const usage = () => { api.toast('Usage: /countdown add <name> <YYYY-MM-DD [HH:MM]> · /countdown list · /countdown remove <name>', 3400); return 'handled'; };
    const left = (at) => {
      const diff = at - Date.now();
      const abs = Math.abs(diff);
      const d = Math.floor(abs / 86400000), h = Math.floor((abs % 86400000) / 3600000), m = Math.floor((abs % 3600000) / 60000);
      const parts = [];
      if (d) parts.push(d + ' day' + (d === 1 ? '' : 's'));
      if (h) parts.push(h + ' hour' + (h === 1 ? '' : 's'));
      if (!d && m) parts.push(m + ' minute' + (m === 1 ? '' : 's'));
      return { past: diff < 0, text: parts.join(' ') || 'less than a minute' };
    };

    api.commands.register('countdown', {
      description: 'track days until an event: /countdown add <name> <date> · list · remove <name>',
      run(rest) {
        const all = load();
        const text = (rest || '').trim();
        const m = text.match(/^(\S+)(?:\s+([\s\S]*))?$/);
        if (!m) return usage();
        const action = m[1].toLowerCase();
        const tail = (m[2] || '').trim();

        if (action === 'list' || action === 'all') {
          const names = Object.keys(all).sort((a, b) => all[a] - all[b]);
          if (!names.length) { api.toast('No countdowns yet. /countdown add New Year 2027-01-01', 2400); return 'handled'; }
          return names.map((n) => {
            const l = left(all[n]);
            const when = new Date(all[n]).toLocaleString();
            return '⏳ **' + n + '** — ' + (l.past ? l.text + ' ago' : 'in ' + l.text) + ' (' + when + ')';
          }).join('\n');
        }
        if (action === 'remove' || action === 'delete' || action === 'rm') {
          const name = tail.replace(/\s+/g, ' ').trim();
          const key = Object.keys(all).find((k) => k.toLowerCase() === name.toLowerCase());
          if (!key) { api.toast('No countdown called "' + (name || '?') + '"', 2000); return 'handled'; }
          delete all[key]; save(all);
          api.toast('Removed countdown "' + key + '"', 1600);
          return 'handled';
        }
        if (action === 'add' || action === 'set') {
          if (!tail) return usage();
          let name = '', dateStr = '';
          if (tail.includes('|')) { [name, dateStr] = tail.split('|').map((s) => s.trim()); }
          else {
            // the date is the first token that starts like a date, or the last token
            const tokens = tail.split(/\s+/);
            let idx = tokens.findIndex((t) => /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2})?$/.test(t));
            if (idx < 0) idx = tokens.length - 1;
            dateStr = tokens[idx];
            name = tokens.slice(0, idx).join(' ').trim();
            // allow "2027-01-01 18:00" (date + time as separate tokens) when the time follows
            if (idx === tokens.length - 2 && /^\d{2}:\d{2}$/.test(tokens[idx + 1])) dateStr += 'T' + tokens[idx + 1];
          }
          name = name.replace(/\s+/g, ' ').trim();
          if (!name || !dateStr) return usage();
          if (name.length > 40) { api.toast('Name must be 40 characters or fewer', 2000); return 'handled'; }
          let iso = dateStr;
          if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) iso += 'T00:00:00';
          const at = new Date(iso).getTime();
          if (!Number.isFinite(at)) { api.toast('Date must look like 2027-01-01 or 2027-01-01 18:30', 2600); return 'handled'; }
          const key = Object.keys(all).find((k) => k.toLowerCase() === name.toLowerCase()) || name;
          all[key] = at; save(all);
          const l = left(at);
          api.toast('Countdown "' + key + '": ' + (l.past ? l.text + ' ago' : 'in ' + l.text), 2600);
          return 'handled';
        }
        return usage();
      }
    });
  }
};
