// Meowcord bundled plugin (example) — read-only, ships with the app.
// Enable or disable it in Settings → Plugins. Copy it to your plugins folder to modify it.
module.exports = {
  name: 'Cat Facts',
  description: 'Adds a /catfact command and a /meow command to any chat.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const facts = [
      'Cats sleep for around 13 to 16 hours a day.',
      'A group of cats is called a clowder.',
      'Cats have five toes on their front paws and four on their back paws.',
      'A cat\'s nose print is unique, like a human fingerprint.',
      'Cats can rotate their ears 180 degrees.',
      'Purring can help cats heal and reduce stress.',
      'Cats cannot taste sweetness.',
      'The oldest known pet cat lived over 9,500 years ago in Cyprus.',
      'A cat can jump up to six times its length in one leap.',
      'Cats have a reflective layer in their eyes called the tapetum lucidum.'
    ];
    api.commands.register('catfact', {
      description: 'send a random cat fact',
      run() {
        const f = facts[Math.floor(Math.random() * facts.length)];
        return '🐱 **Cat fact:** ' + f;
      }
    });
    api.commands.register('meow', {
      description: 'meow at everyone',
      run(rest) {
        const text = (rest || '').trim();
        return '=^.^= ' + (text ? text + ' — ' : '') + 'meow!';
      }
    });
  }
};
