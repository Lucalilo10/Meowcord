// Meowcord bundled plugin — Keyword Highlights
// Messages that contain one of your keywords get a colored strip and a small label.
module.exports = {
  name: 'Keyword Highlights',
  description: 'Highlight messages containing words you care about: /hl add <word>, /hl remove <word>, /hl list.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const load = () => {
      const v = api.storage.get('words', []);
      return Array.isArray(v) ? v.filter((w) => typeof w === 'string' && w.trim()) : [];
    };
    const save = (list) => api.storage.set('words', list);
    const help = 'Highlighted words: ' + (load().join(', ') || 'none') + ' — /hl add <word>, /hl remove <word>, /hl list';

    api.css([
      '.msg[data-hl="1"] { background: color-mix(in srgb, var(--yellow) 9%, transparent); box-shadow: inset 2px 0 0 var(--yellow); }',
      '.msg[data-hl="1"]::after { content: attr(data-hl-label); position: absolute; top: 3px; right: 48px; pointer-events: none; font: 700 9.5px/1 var(--font-ui); letter-spacing: .06em; text-transform: uppercase; color: var(--yellow); background: color-mix(in srgb, var(--yellow) 16%, var(--base)); border: 1px solid color-mix(in srgb, var(--yellow) 35%, transparent); padding: 2px 6px; border-radius: 999px; opacity: .9; }',
      '.msg[data-hl="1"]:hover::after { opacity: 1; }'
    ].join('\n'));

    api.commands.register('hl', {
      description: 'highlight messages with a word: /hl add <word> · /hl remove <word> · /hl list',
      run(rest) {
        const text = (rest || '').trim();
        const m = text.match(/^(\S+)(?:\s+([\s\S]*))?$/);
        if (!m) { api.toast(help, 3000); return 'handled'; }
        const action = m[1].toLowerCase();
        const word = (m[2] || '').trim().replace(/\s+/g, ' ');
        const list = load();
        if (action === 'list') { api.toast(list.length ? 'Highlighted words (' + list.length + '): ' + list.join(', ') : 'No highlighted words yet. /hl add <word>', 3200); return 'handled'; }
        if (action === 'add' || action === 'remove' || action === 'rm' || action === 'delete') {
          if (word.length < 2 || word.length > 40) { api.toast('Word must be 2-40 characters', 2200); return 'handled'; }
          const low = word.toLowerCase();
          const has = list.some((w) => w.toLowerCase() === low);
          if (action === 'add') {
            if (has) { api.toast('"' + word + '" is already highlighted', 1600); return 'handled'; }
            list.push(word); save(list);
            api.toast('Now highlighting "' + word + '" (' + list.length + ' total)', 1800);
          } else {
            if (!has) { api.toast('"' + word + '" is not in your list', 1600); return 'handled'; }
            save(list.filter((w) => w.toLowerCase() !== low));
            api.toast('Stopped highlighting "' + word + '"', 1800);
          }
          return 'handled';
        }
        return help;
      }
    });

    api.on('message:render', (m, row) => {
      const content = (m.content || '').toLowerCase();
      if (!content) return;
      const words = load();
      for (const w of words) {
        if (w.length >= 2 && content.includes(w.toLowerCase())) {
          row.dataset.hl = '1';
          row.dataset.hlLabel = 'keyword · ' + w;
          return;
        }
      }
    });
  }
};
