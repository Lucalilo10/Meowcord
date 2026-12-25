// Meowcord bundled plugin — Decision Maker
// Tiny helpers for picking between options: /pick, /shuffle and /random.
module.exports = {
  name: 'Decision Maker',
  description: 'Can\'t decide? /pick pizza, sushi, tacos · /shuffle one two three · /random 1-100 or /random 6.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const rnd = (n) => Math.floor(Math.random() * n);
    const usage = (text) => { api.toast('Usage: ' + text, 2400); return 'handled'; };

    api.commands.register('pick', {
      description: 'pick one option: /pick pizza, sushi, tacos',
      run(rest) {
        const raw = (rest || '').trim();
        if (!raw) return usage('/pick option 1, option 2, option 3');
        // split on commas first; if there are none, fall back to "|" or " or "
        let options = raw.split(/\s*,\s*|\s*\|\s*|\s+or\s+/i).map((s) => s.trim()).filter(Boolean);
        if (options.length < 2) { api.toast('Give me at least two options separated by commas', 2200); return 'handled'; }
        if (options.length > 30) options = options.slice(0, 30);
        const choice = options[rnd(options.length)];
        return '🎯 I choose **' + choice + '** (out of ' + options.length + ' options)';
      }
    });
    api.commands.register('shuffle', {
      description: 'shuffle words in a random order: /shuffle one two three four',
      run(rest) {
        const items = (rest || '').trim().split(/\s+/).filter(Boolean);
        if (items.length < 2) return usage('/shuffle word1 word2 word3 …');
        for (let i = items.length - 1; i > 0; i--) { const j = rnd(i + 1); [items[i], items[j]] = [items[j], items[i]]; }
        return '🔀 ' + items.join(' ');
      }
    });
    api.commands.register('random', {
      description: 'random number: /random 6, /random 1-100 or /random 5 10',
      run(rest) {
        const raw = (rest || '').trim();
        if (!raw) return usage('/random 6 · /random 1-100 · /random 5 10');
        let lo = 1, hi = 0;
        let m;
        if ((m = raw.match(/^(-?\d+)\s*-\s*(-?\d+)$/))) { lo = Number(m[1]); hi = Number(m[2]); }
        else if ((m = raw.match(/^(-?\d+)\s+(-?\d+)$/))) { lo = Number(m[1]); hi = Number(m[2]); }
        else if (/^-?\d+$/.test(raw)) { lo = 1; hi = Number(raw); }
        else return usage('/random 6 · /random 1-100 · /random 5 10');
        if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || hi < lo) return usage('Use numbers where the second is larger, like /random 1-100');
        if (lo < -1e12 || hi > 1e12) return usage('Numbers are too large');
        return '🎲 Random number between ' + lo + ' and ' + hi + ': **' + (lo + rnd(hi - lo + 1)) + '**';
      }
    });
  }
};
