// Meowcord bundled plugin — Chat Exporter
// Copies the conversation you are looking at as plain text, or saves it as a .txt file.
module.exports = {
  name: 'Chat Exporter',
  description: 'Export the conversation on screen: /export copies it to the clipboard, /export file downloads a .txt.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const cleanName = (s) => String(s || 'meowcord-chat').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'meowcord-chat';
    const build = () => {
      const box = document.querySelector('#messages');
      if (!box) return null;
      const rows = [...box.querySelectorAll('.msg')];
      if (!rows.length) return null;
      const crumb = [...document.querySelectorAll('#crumb > *')]
        .filter((n) => !n.classList.contains('sep') && n.textContent.trim() && n.textContent.trim() !== '/')
        .map((n) => n.textContent.trim()).join(' / ').replace(/\s+/g, ' ');
      const title = crumb || 'Meowcord conversation';
      const lines = ['Meowcord export', title, 'Exported ' + new Date().toLocaleString(), 'Messages: ' + rows.length, ''];
      for (const row of rows) {
        const author = row.querySelector('.head .author')?.textContent.trim() || '';
        const time = row.querySelector('.head .time')?.textContent.trim() || row.querySelector('.gutter .t')?.textContent.trim() || '';
        const contentEl = row.querySelector('.content');
        const text = (contentEl ? contentEl.textContent : '').replace(/\s+$/g, '');
        const extras = [];
        const att = row.querySelector('.attach');
        if (att) extras.push('[attachment] ' + (att.querySelector('.file a, a')?.textContent || att.querySelector('img')?.getAttribute('alt') || '').trim());
        if (row.querySelector('.gif-msg')) extras.push('[gif]');
        if (row.querySelector('.sticker-msg')) extras.push('[sticker] ' + (row.querySelector('.sticker-msg')?.textContent || '').trim());
        if (row.querySelector('.poll')) extras.push('[poll] ' + (row.querySelector('.poll-q')?.textContent || '').trim());
        if (row.querySelector('.reply-ref')) extras.push('[reply]');
        const parts = [];
        if (text) parts.push(text);
        parts.push(...extras.filter(Boolean));
        if (!parts.length) continue;
        const head = [time, author].filter(Boolean).join('  ');
        if (head && author) lines.push(head);
        lines.push(parts.join('\n'));
        lines.push('');
      }
      return { title, text: lines.join('\n') };
    };

    // copying without a user gesture (or when the clipboard is blocked) can hang forever, so never await it blindly
    const copyText = async (text) => {
      try {
        if (navigator.clipboard?.writeText) {
          const p = navigator.clipboard.writeText(text);
          if (p && typeof p.then === 'function') {
            const ok = await Promise.race([p.then(() => true), new Promise((r) => setTimeout(() => r(false), 800))]);
            if (ok) return true;
          }
        }
      } catch { /* fall through to the textarea trick */ }
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.append(ta);
      let ok = false;
      try { ta.focus(); ta.select(); ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    };

    api.commands.register('export', {
      description: 'export the conversation on screen: /export (clipboard) or /export file (download .txt)',
      run: async (rest) => {
        const data = build();
        if (!data) { api.toast('Open a conversation with some messages first', 2200); return 'handled'; }
        const mode = (rest || '').trim().toLowerCase();
        if (mode === 'file' || mode === 'download' || mode === 'save') {
          try {
            const blob = new Blob([data.text], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = cleanName(data.title) + '.txt';
            document.body.append(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            api.toast('Exported ' + data.title + ' as a .txt file', 2400);
          } catch (err) { api.toast('Export failed: ' + err.message, 2600); }
          return 'handled';
        }
        const ok = await copyText(data.text);
        api.toast(ok
          ? 'Copied ' + data.title + ' to the clipboard (' + data.text.length + ' characters)'
          : 'Could not copy — try /export file instead', 2400);
        return 'handled';
      }
    });
  }
};
