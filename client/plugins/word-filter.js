// Meowcord bundled plugin — Word Filter
// Messages containing words you choose are blurred until you hover over them.
module.exports = {
  name: 'Word Filter',
  description: 'Soft-blur messages that contain words you would rather not read: /filter add <word>, /filter remove <word>, /filter list. Hover to reveal.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const load = () => {
      const v = api.storage.get('words', []);
      return Array.isArray(v) ? v.filter((w) => typeof w === 'string' && w.trim()) : [];
    };
    const save = (list) => api.storage.set('words', list);
    const help = 'Filtered words: ' + (load().join(', ') || 'none') + ' — /filter add <word>, /filter remove <word>, /filter list';

    api.css([
      '.msg[data-filtered="1"] .content, .msg[data-filtered="1"] .attach, .msg[data-filtered="1"] .gif-msg, .msg[data-filtered="1"] .sticker-msg { filter: blur(6px); opacity: .6; transition: filter .15s, opacity .15s; }',
      '.msg[data-filtered="1"]:hover .content, .msg[data-filtered="1"]:hover .attach, .msg[data-filtered="1"]:hover .gif-msg, .msg[data-filtered="1"]:hover .sticker-msg { filter: none; opacity: 1; }',
      '.msg[data-filtered="1"] .body { position: relative; }',
      '.msg[data-filtered="1"] .body::after { content: attr(data-filter-note); display: inline-block; margin-top: 4px; font: 600 10.5px/1.4 var(--font-text); color: var(--muted); background: var(--mantle); border: 1px dashed var(--surface1); padding: 1px 7px; border-radius: 5px; }'
    ].join('\n'));

    api.commands.register('filter', {
      description: 'filter messages with a word: /filter add <word> · /filter remove <word> · /filter list',
      run(rest) {
        const text = (rest || '').trim();
        const m = text.match(/^(\S+)(?:\s+([\s\S]*))?$/);
        if (!m) { api.toast(help, 3000); return 'handled'; }
        const action = m[1].toLowerCase();
        const word = (m[2] || '').trim().replace(/\s+/g, ' ');
        const list = load();
        if (action === 'list') {
          api.toast(list.length ? 'Filtered words (' + list.length + '): ' + list.join(', ') : 'No filtered words yet. /filter add <word>', 3200);
          return 'handled';
        }
        if (action === 'add' || action === 'remove' || action === 'rm' || action === 'delete') {
          if (word.length < 2 || word.length > 40) { api.toast('Word must be 2-40 characters', 2200); return 'handled'; }
          const low = word.toLowerCase();
          const has = list.some((w) => w.toLowerCase() === low);
          if (action === 'add') {
            if (has) { api.toast('"' + word + '" is already filtered', 1600); return 'handled'; }
            list.push(word); save(list);
            api.toast('Now filtering "' + word + '" (' + list.length + ' total)', 1800);
          } else {
            if (!has) { api.toast('"' + word + '" is not in your list', 1600); return 'handled'; }
            save(list.filter((w) => w.toLowerCase() !== low));
            api.toast('Stopped filtering "' + word + '"', 1800);
          }
          return 'handled';
        }
        return help;
      }
    });

    api.on('message:render', (m, row) => {
      if (row.classList.contains('mine')) return;   // never blur your own messages
      const content = (m.content || '').toLowerCase();
      if (!content) return;
      const words = load();
      for (const w of words) {
        if (w.length >= 2 && content.includes(w.toLowerCase())) {
          row.dataset.filtered = '1';
          const body = row.querySelector('.body');
          if (body) body.dataset.filterNote = 'hidden by Word Filter (' + w + ') — hover to reveal';
          return;
        }
      }
    });
  }
};
