// Meowcord bundled plugin — Jumbo Emoji
// Messages that contain only 1–3 emoji (and nothing else) are drawn much larger.
module.exports = {
  name: 'Jumbo Emoji',
  description: 'Makes messages that are only a few emoji display as big, sticker-like emoji.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    api.css([
      '.msg[data-jumbo="1"] .content { font-size: 46px; line-height: 1.15; margin-top: 2px; }',
      '.msg[data-jumbo="1"] .content .tb { margin: 0; }',
      '.msg[data-jumbo="1"] .content .edited { font-size: 11px; }'
    ].join('\n'));

    // one grapheme that consists only of emoji pieces (pictographs, flags, skin tones, ZWJ sequences)
    const EMOJI_PIECES = /^(?:\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Regional_Indicator}|[\u200d\ufe0f\u20e3\u{1F3FB}-\u{1F3FF}])+$/u;
    const HAS_PICTO = /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u;
    const segment = (text) => {
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        try { return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((s) => s.segment); } catch { /* fall through */ }
      }
      return [...text];
    };
    api.on('message:render', (m, row) => {
      const content = (m.content || '').trim();
      if (!content || content.length > 64) return;
      if (/[`*_~|>\\/#@:\w]/.test(content.replace(/\p{Extended_Pictographic}/gu, ''))) return;
      const parts = segment(content).filter((g) => !/^\s+$/.test(g));
      if (!parts.length || parts.length > 3) return;
      const allEmoji = parts.every((g) => EMOJI_PIECES.test(g) && HAS_PICTO.test(g));
      if (allEmoji) row.dataset.jumbo = '1';
    });
  }
};
