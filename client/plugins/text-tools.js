// Meowcord bundled plugin — Text Tools
// Quick text transforms as slash commands. They send a new message; nothing leaves your device.
module.exports = {
  name: 'Text Tools',
  description: 'Transform text with /upper, /lower, /title, /reverse, /leet, /spoiler, /quote, /calc and /len.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const usage = (text) => { api.toast('Usage: ' + text, 2400); return 'handled'; };
    const map = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7', g: '9', b: '8' };

    api.commands.register('upper', {
      description: 'SHOUT: /upper hello there',
      run(rest) { return rest ? rest.toUpperCase() : usage('/upper <text>'); }
    });
    api.commands.register('lower', {
      description: 'lowercase text: /lower HELLO',
      run(rest) { return rest ? rest.toLowerCase() : usage('/lower <text>'); }
    });
    api.commands.register('title', {
      description: 'Title Case text: /title hello world',
      run(rest) {
        if (!rest) return usage('/title <text>');
        return rest.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
      }
    });
    api.commands.register('reverse', {
      description: 'reverse text: /reverse hello',
      run(rest) { return rest ? [...rest].reverse().join('') : usage('/reverse <text>'); }
    });
    api.commands.register('leet', {
      description: '1337 speak: /leet hello',
      run(rest) {
        if (!rest) return usage('/leet <text>');
        return rest.replace(/[a-z]/gi, (c) => map[c.toLowerCase()] || c);
      }
    });
    api.commands.register('spoiler', {
      description: 'wrap text in a spoiler: /spoiler the ending',
      run(rest) { return rest ? '||' + rest + '||' : usage('/spoiler <text>'); }
    });
    api.commands.register('quote', {
      description: 'send text as a quote block: /quote something',
      run(rest) {
        if (!rest) return usage('/quote <text>');
        return rest.split('\n').map((l) => '> ' + l).join('\n');
      }
    });
    api.commands.register('calc', {
      description: 'do math: /calc (12 + 8) * 3',
      run(rest) {
        if (!rest) return usage('/calc <expression>');
        const expr = rest.replace(/[×x]/gi, '*').replace(/÷/g, '/').replace(/\^/g, '**').replace(/,/g, '');
        if (!/^[\d\s+\-*/().%]+$/.test(expr) || expr.length > 120) return usage('/calc <numbers and + - * / ( )>');
        try {
          // eslint-disable-next-line no-new-func
          const value = Function('"use strict"; return (' + expr + ');')();
          if (typeof value !== 'number' || !Number.isFinite(value)) return usage('That calculation has no finite answer');
          const rounded = Math.round(value * 1e10) / 1e10;
          return '🧮 `' + rest.trim() + '` = **' + rounded + '**';
        } catch {
          return usage('That expression could not be calculated');
        }
      }
    });
    api.commands.register('len', {
      description: 'count characters and words in text',
      run(rest) {
        if (!rest) return usage('/len <text>');
        const words = rest.trim().split(/\s+/).filter(Boolean).length;
        api.toast(`${[...rest].length} characters · ${words} word${words === 1 ? '' : 's'}`, 2600);
        return 'handled';
      }
    });
  }
};
