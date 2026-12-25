// Meowcord bundled plugin — Text Snippets
// Save often-used messages and send them with /snip <name>. Stored locally for this device.
module.exports = {
  name: 'Text Snippets',
  description: 'Save reusable messages: /snip save <name> <text>, /snip <name> to send, /snip list, /snip delete <name>.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const load = () => {
      const v = api.storage.get('snippets', {});
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    };
    const save = (all) => api.storage.set('snippets', all);
    const validName = (n) => /^[\w-]{1,24}$/.test(n || '');
    const help = () => 'Snippets: /snip save <name> <text> · /snip <name> · /snip list · /snip delete <name>';

    api.commands.register('snip', {
      description: 'send a saved snippet, or manage them (save, list, delete)',
      run(rest) {
        const all = load();
        const text = (rest || '').trim();
        if (!text) return help();
        const m = text.match(/^(\S+)(?:\s+([\s\S]*))?$/);
        const first = m[1].toLowerCase();
        const tail = (m[2] || '').trim();
        const names = Object.keys(all);

        if (first === 'list') {
          api.toast(names.length ? 'Snippets (' + names.length + '): ' + names.join(', ') : 'No snippets yet. Add one with /snip save <name> <text>', 3200);
          return 'handled';
        }
        if (first === 'save' || first === 'add') {
          const sm = tail.match(/^(\S+)\s+([\s\S]+)$/);
          if (!sm || !validName(sm[1])) { api.toast('Usage: /snip save <name> <text>', 2400); return 'handled'; }
          const name = sm[1].toLowerCase();
          all[name] = sm[2].trim();
          save(all);
          api.toast('Snippet "' + name + '" saved', 1600);
          return 'handled';
        }
        if (first === 'delete' || first === 'remove' || first === 'rm') {
          const name = tail.toLowerCase();
          if (!name || !(name in all)) { api.toast('No snippet called "' + (name || '?') + '"', 2000); return 'handled'; }
          delete all[name]; save(all);
          api.toast('Snippet "' + name + '" deleted', 1600);
          return 'handled';
        }
        if (first in all) return all[first];
        return 'No snippet called "' + first + '". ' + help();
      }
    });
  }
};
