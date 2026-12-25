// Meowcord bundled plugin — GitHub Dark Theme
// Adds a GitHub Dark inspired theme to Settings → Appearance. Disable the plugin to remove it.
module.exports = {
  name: 'GitHub Dark Theme',
  description: 'Adds a GitHub Dark inspired theme to Settings → Appearance (pick "GitHub Dark").',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    api.themes.register({
      id: 'githubdark',
      name: 'GitHub Dark',
      color: '#58a6ff',
      css: [
        "[data-theme='githubdark'] {",
        '  --crust: #010409; --mantle: #0d1117; --base: #161b22;',
        '  --surface0: #21262d; --surface1: #30363d; --surface2: #484f58;',
        '  --text: #e6edf3; --muted: #8b949e; --muted-2: #6e7681;',
        '  --accent: #58a6ff; --accent-fg: #0d1117;',
        '  --green: #3fb950; --red: #f85149; --yellow: #d29922; --blue: #58a6ff; --peach: #db6d28; --teal: #39c5cf; --pink: #db61a2;',
        '  --syn-kw: #ff7b72; --syn-str: #a5d6ff; --syn-num: #79c0ff; --syn-com: #8b949e; --syn-fn: #d2a8ff; --syn-type: #ffa657;',
        '  color-scheme: dark;',
        '}',
        "[data-theme='githubdark'] .msg.mine { background: color-mix(in srgb, var(--accent) 6%, transparent); }",
        "[data-theme='githubdark'] .btn, [data-theme='githubdark'] .side-nav, [data-theme='githubdark'] .item { border-radius: 6px; }"
      ].join('\n')
    });
  }
};
