// Meowcord bundled plugin — Discord Theme
// A full Discord-style look for Meowcord: colours, typography, rail, sidebar, chat,
// composer, menus, modals, call tiles and the phone layout. Pick "Discord" in Settings → Appearance.
module.exports = {
  name: 'Discord Theme',
  description: 'A complete Discord-style theme (colours, layout details, chat, composer, menus and phone UI). Pick "Discord" in Settings → Appearance.',
  author: 'Meowcord',
  version: '1.0.0',
  start(api) {
    const css = `
/* ================= Discord palette + typography ================= */
html[data-theme='discord'] {
  --crust: #1e1f22;
  --mantle: #2b2d31;
  --base: #313338;
  --surface0: #383a40;
  --surface1: #4e5058;
  --surface2: #6d6f78;
  --text: #dbdee1;
  --muted: #949ba4;
  --muted-2: #80848e;
  --accent: #5865f2;
  --accent-fg: #ffffff;
  --green: #23a55a;
  --red: #f23f43;
  --yellow: #f0b232;
  --blue: #00a8fc;
  --peach: #f5a623;
  --teal: #23a55a;
  --pink: #eb459e;
  --syn-kw: #ff7ac6; --syn-str: #a6e3a1; --syn-num: #f8c555;
  --syn-com: #6d6f78; --syn-fn: #8ea1ff; --syn-type: #f0b232;
  --font-ui: 'gg sans', 'Noto Sans', 'Segoe UI', 'Noto Sans Arabic', Tahoma, sans-serif;
  --font-text: 'gg sans', 'Noto Sans', 'Segoe UI', 'Noto Sans Arabic', Tahoma, sans-serif;
  --d-rail: #1e1f22; --d-side: #2b2d31; --d-chat: #313338; --d-deep: #111214;
  --d-hover: #35373c; --d-active: #404249; --d-input: #383a40; --d-line: #3f4147;
  --d-header: #f2f3f5; --d-icon: #b5bac1; --d-blurple: #5865f2; --d-link: #00a8fc;
  --d-green: #23a55a; --d-red: #f23f43; --d-yellow: #f0b232;
  color-scheme: dark;
}

html[data-theme='discord'] body {
  font-family: var(--font-ui);
  font-size: 15px;
  letter-spacing: 0;
  background: var(--d-rail);
  color: var(--text);
}
html[data-theme='discord'] button, html[data-theme='discord'] input, html[data-theme='discord'] textarea, html[data-theme='discord'] select { font-family: var(--font-ui); }
html[data-theme='discord'] .uc { color: var(--uc); }
html[data-theme='discord'] a { color: var(--d-link); }
html[data-theme='discord'] kbd { background: #1e1f22; border: 0; border-bottom: 0; color: #b5bac1; border-radius: 3px; font-family: var(--font-ui); }
html[data-theme='discord'] :focus-visible { outline-color: #5865f2; }

/* buttons */
html[data-theme='discord'] button.primary {
  background: #5865f2; border-color: transparent; color: #fff; font-weight: 500;
  box-shadow: none; border-radius: 4px;
}
html[data-theme='discord'] button.primary:hover { background: #4752c4; filter: none; }
html[data-theme='discord'] button.danger:hover { background: #da373c; border-color: transparent; color: #fff; }
html[data-theme='discord'] button.link { color: var(--d-link); background: none; border: 0; }
html[data-theme='discord'] .icon-btn { background: transparent; border: 0; color: var(--d-icon); border-radius: 4px; }
html[data-theme='discord'] .icon-btn:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] .icon-btn.on { background: #404249; color: #fff; }

/* form fields */
html[data-theme='discord'] input:not([type='checkbox']):not([type='range']):not([type='color']),
html[data-theme='discord'] textarea, html[data-theme='discord'] select {
  background: #1e1f22; border: 1px solid #1e1f22; color: #dbdee1; border-radius: 4px;
}
html[data-theme='discord'] input:not([type='checkbox']):not([type='range']):not([type='color']):focus,
html[data-theme='discord'] textarea:focus, html[data-theme='discord'] select:focus { border-color: #5865f2; box-shadow: none; }
html[data-theme='discord'] input::placeholder, html[data-theme='discord'] textarea::placeholder { color: #6d6f78; }
html[data-theme='discord'] input[type='checkbox'] { accent-color: #5865f2; }
html[data-theme='discord'] input[type='range'] { accent-color: #5865f2; }

/* ================= login ================= */
html[data-theme='discord'] #login {
  background-color: #1e1f22;
  background-image:
    radial-gradient(900px 480px at 50% -12%, rgba(88, 101, 242, .38), transparent 70%),
    radial-gradient(640px 380px at 0% 112%, rgba(235, 69, 158, .16), transparent 70%),
    radial-gradient(640px 380px at 100% 112%, rgba(35, 165, 90, .13), transparent 70%);
}
html[data-theme='discord'] .term {
  width: 480px; max-width: 100%; min-width: 0; background: #313338; border: 0; border-radius: 8px; padding: 32px; gap: 14px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, .45);
}
html[data-theme='discord'] .term .logo { display: none; }
html[data-theme='discord'] .term h1 {
  background: none; -webkit-text-fill-color: currentColor; color: #f2f3f5;
  font-size: 24px; font-weight: 700; letter-spacing: -.02em; text-align: center; width: auto; margin: 0;
}
html[data-theme='discord'] .term .sub { text-align: center; color: #b5bac1; font-size: 15px; margin: 0 0 4px; line-height: 1.4; }
html[data-theme='discord'] .term label { text-transform: uppercase; font-size: 12px; font-weight: 700; letter-spacing: .02em; color: #b5bac1; gap: 8px; }
html[data-theme='discord'] .term input { background: #1e1f22; border: 1px solid #1e1f22; border-radius: 3px; padding: 10px; font-size: 16px; text-transform: none; font-weight: 400; letter-spacing: 0; color: #dbdee1; }
html[data-theme='discord'] .term .primary { min-height: 44px; border-radius: 3px; font-size: 16px; font-weight: 500; background: #5865f2; }
html[data-theme='discord'] .term .primary:hover { background: #4752c4; }
html[data-theme='discord'] .term .link { color: var(--d-link); font-size: 14px; background: none; }
html[data-theme='discord'] .error { color: #fa777c; }
html[data-theme='discord'] .error:not(:empty)::before { content: ''; }

/* ================= shell ================= */
html[data-theme='discord'] #app { grid-template-rows: minmax(0, 1fr); }
html[data-theme='discord'] #statusbar { display: none !important; }
html[data-theme='discord'] #workspace { background: var(--d-rail); }
html[data-theme='discord'] #main { background: var(--d-chat); }

/* ================= server rail ================= */
html[data-theme='discord'] #rail { width: 72px; background: var(--d-rail); border-right: 0; padding: 12px 0 14px; gap: 8px; }
html[data-theme='discord'] .rail-sep { width: 32px; height: 2px; margin: 2px 0; background: #35373c; flex: none; }
html[data-theme='discord'] .rail-btn {
  width: 48px; height: 48px; border-radius: 16px; background: #313338; color: #dbdee1;
  transition: border-radius .15s ease, background .15s, color .15s;
}
html[data-theme='discord'] .rail-btn::before {
  left: -12px; width: 4px; height: 0; border-radius: 0 4px 4px 0; background: #f2f3f5;
  opacity: 1; transform: translateY(-50%); transition: height .15s ease;
}
html[data-theme='discord'] .rail-btn:hover { border-radius: 16px; background: #5865f2; color: #fff; }
html[data-theme='discord'] .rail-btn:hover::before { height: 20px; }
html[data-theme='discord'] .rail-btn.active { border-radius: 16px; box-shadow: none; background: #313338; color: #fff; }
html[data-theme='discord'] .rail-btn.active::before { height: 40px; }
html[data-theme='discord'] .rail-btn.home {
  background: #5865f2; color: #fff; border-radius: 16px; font-size: 10px; letter-spacing: -.3px;
}
html[data-theme='discord'] .rail-btn.home:hover, html[data-theme='discord'] .rail-btn.home.active { background: #5865f2; border-radius: 16px; box-shadow: none; color: #fff; }
html[data-theme='discord'] .rail-btn.home.active::before, html[data-theme='discord'] .rail-btn.home:hover::before { height: 40px; }
html[data-theme='discord'] .rail-btn.srv {
  background: var(--srv, #5865f2); color: #fff; font-size: 17px; overflow: visible;
  text-shadow: 0 1px 2px rgba(0, 0, 0, .25);
}
html[data-theme='discord'] .rail-btn.srv:hover { border-radius: 16px; filter: brightness(1.07); background: var(--srv, #5865f2); }
html[data-theme='discord'] .rail-btn.srv.active { border-radius: 16px; box-shadow: none; background: var(--srv, #5865f2); color: #fff; }
html[data-theme='discord'] .rail-btn.add { background: #313338; border: 0; color: var(--d-green); border-radius: 16px; }
html[data-theme='discord'] .rail-btn.add:hover { background: var(--d-green); color: #fff; border-radius: 16px; }
html[data-theme='discord'] .rail-badge { background: var(--d-red); color: #fff; border: 3px solid var(--d-rail); min-width: 21px; height: 21px; padding: 0 4px; border-radius: 11px; font: 700 10px/15px var(--font-ui); }
html[data-theme='discord'] .rail-btn.srv .rail-badge { color: #fff; background: var(--d-red); border-color: var(--d-rail); }
html[data-theme='discord'] .rail-btn .rail-badge.mention { background: var(--d-red); color: #fff; }

/* ================= channel sidebar ================= */
html[data-theme='discord'] #sidebar { width: 240px; background: var(--d-side); border-right: 0; }
html[data-theme='discord'] #sidebar .brand {
  height: 48px; padding: 0 10px 0 16px; gap: 8px; border-bottom: 0; position: relative; z-index: 1;
  box-shadow: 0 1px 0 rgba(4, 4, 5, .2), 0 1.5px 0 rgba(6, 6, 7, .05), 0 2px 0 rgba(4, 4, 5, .1);
}
html[data-theme='discord'] .brand-mark { color: var(--d-header); font-weight: 700; font-size: 13px; }
html[data-theme='discord'] .brand-srv-icon { width: 28px; height: 28px; border-radius: 8px; font-size: 12px; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, .25); }
html[data-theme='discord'] .brand-name { color: var(--d-header); font-size: 15px; font-weight: 600; letter-spacing: 0; }
html[data-theme='discord'] .brand-menu { color: var(--d-icon); width: 32px; height: 32px; }
html[data-theme='discord'] .brand-menu:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] .scroll { padding: 8px 8px 10px; }
html[data-theme='discord'] .side-heading { color: var(--d-muted); font-size: 12px; font-weight: 600; letter-spacing: .02em; text-transform: uppercase; padding: 14px 8px 4px; }
html[data-theme='discord'] .side-heading-row { padding-right: 4px; }
html[data-theme='discord'] .side-nav {
  background: transparent; border: 0; color: var(--d-muted); font-size: 15px; font-weight: 500;
  padding: 6px 8px 6px 8px; border-radius: 4px; margin-bottom: 2px; min-height: 34px; gap: 12px;
}
html[data-theme='discord'] .side-nav:hover { background: var(--d-hover); color: #dbdee1; }
html[data-theme='discord'] .side-nav.active { background: var(--d-active); color: #fff; font-weight: 500; }
html[data-theme='discord'] .side-nav svg { width: 20px; height: 20px; }
html[data-theme='discord'] .side-note { color: var(--d-muted); padding: 8px 10px; font-family: var(--font-text); font-size: 13px; line-height: 1.45; }
html[data-theme='discord'] .mini-add { color: var(--d-muted); font-size: 20px; line-height: 24px; padding: 0 6px; border-radius: 4px; }
html[data-theme='discord'] .mini-add:hover { background: var(--d-hover); color: #dbdee1; }
html[data-theme='discord'] .dm-list { gap: 2px; }
html[data-theme='discord'] .dm-list .member { padding: 5px 8px; gap: 12px; border-radius: 4px; min-height: 42px; color: var(--d-muted); }
html[data-theme='discord'] .dm-list .member:hover { background: var(--d-hover); color: #dbdee1; }
html[data-theme='discord'] .dm-list .member.active { background: var(--d-active); color: #fff; }
html[data-theme='discord'] .dm-list .member .avatar { width: 32px; height: 32px; font-size: 13px; }
html[data-theme='discord'] .dm-list .group-icon { width: 32px; height: 32px; font-size: 15px; }
html[data-theme='discord'] .member .m-name { font-size: 15px; font-weight: 500; }
html[data-theme='discord'] .member .m-status { color: var(--d-muted); font-size: 12px; }
html[data-theme='discord'] .member .avatar .dot, html[data-theme='discord'] .avatar .dot { width: 12px; height: 12px; right: -3px; bottom: -3px; border: 3px solid var(--d-side); }
html[data-theme='discord'] #rail .dot { border-color: var(--d-rail); }

html[data-theme='discord'] .section { margin-top: 14px; }
html[data-theme='discord'] .section .fold { color: var(--d-muted); font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .02em; padding: 4px 6px; gap: 4px; }
html[data-theme='discord'] .section .fold:hover { color: #dbdee1; background: transparent; }
html[data-theme='discord'] .caret { border-left-width: 4px; border-right-width: 4px; border-top-width: 5px; }
html[data-theme='discord'] .section .add { color: var(--d-muted); font-size: 20px; line-height: 24px; padding: 0 6px; }
html[data-theme='discord'] .section .add:hover { color: #dbdee1; background: var(--d-hover); }
html[data-theme='discord'] .add-category { color: var(--d-muted); border: 1px dashed #4e5058; border-radius: 4px; padding: 6px 8px; font-size: 12px; }
html[data-theme='discord'] .add-category:hover { color: #dbdee1; border-color: #80848e; background: transparent; }

html[data-theme='discord'] .list { gap: 2px; }
html[data-theme='discord'] .list .item {
  min-height: 34px; padding: 6px 8px 6px 8px; gap: 8px; border-radius: 4px; border-left: 0;
  color: var(--d-muted); font-size: 15px; font-weight: 500; margin: 1px 0; position: relative;
}
html[data-theme='discord'] .list .item:hover { background: var(--d-hover); color: #dbdee1; }
html[data-theme='discord'] .list .item.active { background: var(--d-active); color: #fff; border-left: 0; }
html[data-theme='discord'] .list .item.active svg { color: #fff; opacity: 1; }
html[data-theme='discord'] .list .item svg { width: 20px; height: 20px; color: #80848e; opacity: 1; }
html[data-theme='discord'] .list .item:hover svg { color: #b5bac1; }
html[data-theme='discord'] .list .item.unread { color: var(--d-header); font-weight: 600; }
html[data-theme='discord'] .list .item.unread:not(.active)::before {
  content: ''; position: absolute; left: -8px; top: 50%; width: 8px; height: 8px; margin-top: -4px;
  border-radius: 50%; background: #f2f3f5;
}
html[data-theme='discord'] .list .item.unread svg { color: #f2f3f5; }
html[data-theme='discord'] .list .item .name { line-height: 1.25; }
html[data-theme='discord'] .badge { background: var(--d-red); color: #fff; border-radius: 8px; padding: 1px 6px; min-width: 16px; font: 700 12px/16px var(--font-ui); }
html[data-theme='discord'] .badge.mention { background: var(--d-red); color: #fff; }
html[data-theme='discord'] .ch-notify svg { width: 14px; height: 14px; }
html[data-theme='discord'] .stage-tag { color: var(--d-blurple); border-color: rgba(88, 101, 242, .55); }
html[data-theme='discord'] .item .vjoin { color: inherit; border-radius: 4px; padding: 4px; }
html[data-theme='discord'] .item .vjoin:hover { background: var(--d-active); color: var(--d-green); }
html[data-theme='discord'] .item .item-menu { color: var(--d-muted); padding: 3px 4px; }
html[data-theme='discord'] .item .item-menu:hover { background: var(--d-active); color: #dbdee1; }
html[data-theme='discord'] .voice-members { margin: 0 0 6px 26px; }
html[data-theme='discord'] .voice-members li { color: var(--d-muted); padding: 4px 6px; font-size: 14px; gap: 8px; border-radius: 4px; }
html[data-theme='discord'] .voice-members li:hover { background: var(--d-hover); }
html[data-theme='discord'] .voice-members li .avatar { width: 22px; height: 22px; font-size: 11px; }
html[data-theme='discord'] .voice-members li.speaking .avatar { box-shadow: 0 0 0 2px var(--d-green); }

/* voice connected panel + user bar */
html[data-theme='discord'] #voicePanel { background: #232428; border-top: 0; padding: 8px 8px 0; }
html[data-theme='discord'] .vp-info { margin-bottom: 6px; gap: 8px; padding: 2px 4px; }
html[data-theme='discord'] .vp-dot { background: var(--d-green); width: 8px; height: 8px; }
html[data-theme='discord'] .vp-title { color: #f2f3f5; font-size: 13px; font-weight: 600; }
html[data-theme='discord'] .vp-channel { color: var(--d-muted); font-size: 12px; }
html[data-theme='discord'] .vp-buttons { gap: 0; }
html[data-theme='discord'] .vp-buttons button { background: transparent; border: 0; border-radius: 4px; color: var(--d-icon); min-height: 34px; padding: 6px; }
html[data-theme='discord'] .vp-buttons button:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] .vp-buttons button.off { background: transparent; border: 0; color: var(--d-red); }
html[data-theme='discord'] .vp-buttons button.off:hover { background: #404249; }
html[data-theme='discord'] #userBar { background: #232428; border-top: 0; padding: 8px 8px 8px 10px; gap: 8px; min-height: 52px; }
html[data-theme='discord'] #meAvatar { width: 32px; height: 32px; border-radius: 50%; font-size: 13px; }
html[data-theme='discord'] .me-info { padding: 2px 4px; border-radius: 4px; }
html[data-theme='discord'] .me-info:hover { background: #35373c; }
html[data-theme='discord'] .me-name { font-size: 14px; font-weight: 600; color: #f2f3f5; line-height: 1.25; }
html[data-theme='discord'] .me-status { font-size: 12px; color: var(--d-muted); line-height: 1.3; }
html[data-theme='discord'] #btnSettings { width: 32px; height: 32px; color: var(--d-icon); }
html[data-theme='discord'] #btnSettings:hover { background: #404249; color: #dbdee1; }

/* ================= avatars ================= */
html[data-theme='discord'] .avatar { border-radius: 50%; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, .25); }
html[data-theme='discord'] .avatar .dot { border-color: var(--d-chat); }
html[data-theme='discord'] #rail .avatar .dot { border-color: var(--d-rail); }
html[data-theme='discord'] #sidebar .avatar .dot { border-color: var(--d-side); }
html[data-theme='discord'] #side .avatar .dot { border-color: var(--d-side); }
html[data-theme='discord'] #profileCard .avatar .dot { border-color: #232428; }

/* ================= chat header ================= */
html[data-theme='discord'] #chatHeader {
  height: 48px; padding: 0 12px 0 16px; gap: 12px; background: var(--d-chat); border-bottom: 0;
  box-shadow: 0 1px 0 rgba(4, 4, 5, .2), 0 1.5px 0 rgba(6, 6, 7, .05), 0 2px 0 rgba(4, 4, 5, .1);
  position: relative; z-index: 2;
}
html[data-theme='discord'] #crumb { color: var(--d-header); font-size: 15.5px; font-weight: 600; gap: 6px; }
html[data-theme='discord'] #crumb .root { color: var(--d-muted); font-weight: 500; }
html[data-theme='discord'] #crumb .sep { color: #6d6f78; }
html[data-theme='discord'] #crumb .crumb-empty { color: var(--d-muted); font-weight: 500; }
html[data-theme='discord'] #topic { color: var(--d-muted); font-family: var(--font-text); font-size: 14px; border-left: 1px solid #3f4147; padding-left: 12px; }
html[data-theme='discord'] .palette-hint { background: #1e1f22; border: 0; color: var(--d-muted); border-radius: 4px; padding: 5px 8px; font-size: 13px; }
html[data-theme='discord'] .palette-hint:hover { background: #1e1f22; border: 0; color: #dbdee1; }
html[data-theme='discord'] .header-actions { gap: 2px; }
html[data-theme='discord'] .header-actions .icon-btn { width: 34px; height: 34px; color: var(--d-icon); }
html[data-theme='discord'] .header-actions .icon-btn:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] .header-actions .icon-btn svg { width: 22px; height: 22px; }
html[data-theme='discord'] .header-actions .icon-btn.on { background: #404249; color: #fff; }
html[data-theme='discord'] #banner { background: #3b2d2e; color: #f2f3f5; border-bottom: 0; padding: 7px; }

/* ================= messages ================= */
html[data-theme='discord'] #messages { padding: 12px 0 10px; }
html[data-theme='discord'] .msg {
  grid-template-columns: 48px minmax(0, 1fr); gap: 0 12px; padding: 2px 32px 2px 16px;
  border-left: 0; margin-left: 0;
}
html[data-theme='discord'] .msg:not(.grouped) { margin-top: 14px; }
html[data-theme='discord'] .msg:hover { background: #2e3035; }
html[data-theme='discord'] .msg.mentioned { background: rgba(88, 101, 242, .1); border-left: 2px solid #5865f2; padding-left: 14px; }
html[data-theme='discord'] .msg.mentioned:hover { background: rgba(88, 101, 242, .14); }
html[data-theme='discord'] .gutter { padding-top: 2px; color: var(--d-muted); font-size: 11px; }
html[data-theme='discord'] .gutter .avatar, html[data-theme='discord'] .msg .gutter .avatar { width: 40px; height: 40px; font-size: 15px; border-radius: 50%; margin: 1px 0 0 4px; display: block; }
html[data-theme='discord'] [data-layout='compact'] .gutter .avatar { display: none; }
html[data-theme='discord'] .body { font-family: var(--font-text); font-size: calc(var(--fs) + 2px); line-height: 1.375; color: #dbdee1; }
html[data-theme='discord'] .head { gap: 0 8px; align-items: baseline; font-family: var(--font-ui); font-size: calc(var(--fs) + 1.5px); }
html[data-theme='discord'] .author { font-weight: 500; letter-spacing: 0; }
html[data-theme='discord'] .author:hover { text-decoration: underline; }
html[data-theme='discord'] .head .time { color: var(--d-muted); font-size: 12px; font-weight: 400; margin-left: 0; }
html[data-theme='discord'] [data-layout='compact'] .head .time { display: none; }
html[data-theme='discord'] .edited { color: var(--d-muted); font-size: 10px; font-family: var(--font-ui); }
html[data-theme='discord'] .content { line-height: 1.375; }
html[data-theme='discord'] .content code { background: #2b2d31; color: #dbdee1; border-radius: 3px; padding: 1px 4px; font: 85% var(--font-ui); }
html[data-theme='discord'] .content blockquote { border-left: 4px solid #4e5058; color: #dbdee1; padding-left: 10px; margin: 4px 0; }
html[data-theme='discord'] .spoiler { background: #202225; border-radius: 4px; }
html[data-theme='discord'] .spoiler.shown { background: #3f4147; }
html[data-theme='discord'] .mention { background: rgba(88, 101, 242, .3); color: #c9cdfb; border-radius: 3px; padding: 0 3px; font-weight: 500; }
html[data-theme='discord'] .mention:hover { background: #5865f2; color: #fff; }
html[data-theme='discord'] .mention.me { background: rgba(240, 178, 50, .24); color: #f8d477; }
html[data-theme='discord'] .mention.me:hover { background: #f0b232; color: #1e1f22; }
html[data-theme='discord'] .code { background: #2b2d31; border: 1px solid #1e1f22; border-radius: 4px; max-width: min(820px, 100%); }
html[data-theme='discord'] .code-head { border-bottom: 1px solid #1e1f22; color: var(--d-muted); font: 12px var(--font-ui); padding: 5px 6px 5px 10px; }
html[data-theme='discord'] .code pre { font: 13.5px/1.45 var(--font-ui); padding: 8px 12px; }
html[data-theme='discord'] .code-head button { color: var(--d-muted); }
html[data-theme='discord'] .code-head button:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] .reply-ref { color: var(--d-muted); font-size: 13px; font-family: var(--font-ui); }
html[data-theme='discord'] .reply-ref::before { border-color: #4e5058; }
html[data-theme='discord'] .reply-ref .who { color: #dbdee1; font-weight: 500; }
html[data-theme='discord'] .reply-ref:hover { color: #dbdee1; }
html[data-theme='discord'] .attach img, html[data-theme='discord'] .md-img-embed img, html[data-theme='discord'] .gif-msg img { border-radius: 8px; border: 0; max-width: min(480px, 100%); }
html[data-theme='discord'] .attach video { border-radius: 8px; }
html[data-theme='discord'] .file { background: #2b2d31; border: 1px solid #1e1f22; border-radius: 8px; padding: 10px 14px; }
html[data-theme='discord'] .file .meta { color: var(--d-muted); }
html[data-theme='discord'] .react {
  background: #2b2d31; border: 1px solid transparent; border-radius: 8px; padding: 2px 8px; min-height: 26px;
  color: #dbdee1; font: 500 13px var(--font-ui); gap: 5px;
}
html[data-theme='discord'] .react:hover { background: #35373c; border-color: #4e5058; }
html[data-theme='discord'] .react.mine { background: rgba(88, 101, 242, .22); border-color: #5865f2; }
html[data-theme='discord'] .tools {
  right: 18px; top: -16px; background: #313338; border: 1px solid #1e1f22; border-radius: 8px; padding: 3px;
  box-shadow: 0 8px 16px rgba(0, 0, 0, .24); gap: 0;
}
html[data-theme='discord'] .tools button { background: transparent; border: 0; color: var(--d-icon); padding: 5px; border-radius: 4px; }
html[data-theme='discord'] .tools button:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] .tools button.danger:hover { background: #da373c; color: #fff; }
html[data-theme='discord'] .tools svg { width: 18px; height: 18px; }
html[data-theme='discord'] .edit-box { background: #383a40; border: 1px solid #5865f2; border-radius: 8px; color: #dbdee1; }
html[data-theme='discord'] .edit-hint { color: var(--d-muted); font-size: 12px; }
html[data-theme='discord'] .day { color: var(--d-muted); font-size: 12px; font-weight: 600; margin: 18px 16px 6px; }
html[data-theme='discord'] .day::before, html[data-theme='discord'] .day::after { border-top-color: #3f4147; }
html[data-theme='discord'] .newline { color: #f23f43; font-size: 12px; font-weight: 600; margin: 12px 16px 4px; }
html[data-theme='discord'] .newline::after { border-top-color: #f23f43; }
html[data-theme='discord'] .pin-mark { color: var(--d-icon); }
html[data-theme='discord'] .role-chip { background: #2b2d31; color: var(--uc, var(--d-muted)); font: 500 11.5px var(--font-ui); padding: 1px 6px; border-radius: 4px; }
html[data-theme='discord'] .fwd-head { color: var(--d-muted); font: 500 12.5px var(--font-ui); }
html[data-theme='discord'] .fwd-head .fwd-from { color: #dbdee1; }
html[data-theme='discord'] .poll { background: #2b2d31; border: 1px solid #1e1f22; border-radius: 8px; padding: 14px 16px; font-family: var(--font-ui); max-width: 500px; }
html[data-theme='discord'] .poll-q { font-size: 15px; font-weight: 600; color: #f2f3f5; margin-bottom: 10px; }
html[data-theme='discord'] .poll-opt { background: #383a40; border: 1px solid transparent; border-radius: 4px; color: #dbdee1; padding: 9px 12px; min-height: 40px; margin-bottom: 8px; font-size: 14px; font-weight: 500; }
html[data-theme='discord'] .poll-opt:hover { background: #404249; border-color: transparent; }
html[data-theme='discord'] .poll-opt .fill { background: rgba(88, 101, 242, .35); }
html[data-theme='discord'] .poll-opt.voted { border-color: #5865f2; }
html[data-theme='discord'] .voice-note { background: #2b2d31; border: 1px solid #1e1f22; border-radius: 8px; padding: 6px 12px 6px 6px; }
html[data-theme='discord'] .voice-note .vn-play { background: #5865f2; color: #fff; width: 34px; height: 34px; }
html[data-theme='discord'] .voice-note .vn-bars i { background: #4e5058; }
html[data-theme='discord'] .voice-note .vn-bars i.on { background: #dbdee1; }
html[data-theme='discord'] .voice-note .vn-meta { color: var(--d-muted); }
html[data-theme='discord'] .voice-note .vn-meta .vn-cur { color: #dbdee1; }
html[data-theme='discord'] .sticker-msg img { max-width: 140px; max-height: 140px; }
html[data-theme='discord'] .favorite-check { color: var(--d-yellow); }
html[data-theme='discord'] .empty { color: var(--d-muted); }
html[data-theme='discord'] .empty pre { color: #f2f3f5; font-family: var(--font-ui); font-weight: 700; }
html[data-theme='discord'] .empty-title { color: #f2f3f5; font-family: var(--font-ui); font-size: 17px; font-weight: 700; }
html[data-theme='discord'] .empty .hint { color: var(--d-muted); font-family: var(--font-text); font-size: 14px; line-height: 1.45; }

/* typing, reply bar, voice note bar */
html[data-theme='discord'] #typing { color: var(--d-muted); font-size: 13px; }
html[data-theme='discord'] #replyBar { background: #2b2d31; border: 0; border-radius: 8px 8px 0 0; color: var(--d-muted); margin: 0 16px; padding: 7px 12px; font-size: 13px; }
html[data-theme='discord'] #replyBar b { color: #dbdee1; }
html[data-theme='discord'] .vn-bar { background: #2b2d31; border: 0; border-radius: 8px 8px 0 0; margin: 0 16px; }

/* ================= composer ================= */
html[data-theme='discord'] #composer {
  margin: 0 16px 24px; padding: 10px 14px; gap: 10px; align-items: flex-end;
  background: #383a40; border: 0; border-radius: 8px;
}
html[data-theme='discord'] #composer:focus-within { border: 0; }
html[data-theme='discord'] #replyBar:not(.hidden) + #composer { border-top-left-radius: 0; border-top-right-radius: 0; margin-top: 0; }
html[data-theme='discord'] #composer .prompt { display: none; }
html[data-theme='discord'] #composerInput {
  background: transparent; border: 0; box-shadow: none; color: #dbdee1; padding: 3px 2px;
  font-family: var(--font-text); font-size: 16px; line-height: 1.4; max-height: 180px;
}
html[data-theme='discord'] #composerInput::placeholder { color: #6d6f78; }
html[data-theme='discord'] #composer .icon-btn { width: 32px; height: 32px; padding: 5px; color: var(--d-icon); border-radius: 4px; }
html[data-theme='discord'] #composer .icon-btn:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] #composer .icon-btn svg { width: 21px; height: 21px; }
html[data-theme='discord'] #btnGif.gif-btn { width: 32px; font-size: 10px; letter-spacing: .02em; }
html[data-theme='discord'] #composer .primary {
  align-self: flex-end; background: #5865f2; color: #fff; border: 0; border-radius: 8px;
  padding: 7px 14px; min-height: 34px; font-size: 14px; font-weight: 500; box-shadow: none;
}
html[data-theme='discord'] #composer .primary:hover { background: #4752c4; filter: none; }
html[data-theme='discord'] #composer.recording { border: 0; background: #3c2b2e; }
html[data-theme='discord'] #btnVoice.recording { color: #f23f43; background: rgba(242, 63, 67, .15); }
html[data-theme='discord'] #dropHint { background: rgba(49, 51, 56, .92); border: 2px dashed #5865f2; color: #f2f3f5; font-size: 18px; font-weight: 600; }

/* ================= side panels (members, pins, search) ================= */
html[data-theme='discord'] #side { background: var(--d-side); border-left: 0; width: 272px; }
html[data-theme='discord'] #sideHead { height: 48px; padding: 0 8px 0 16px; color: var(--d-header); font-size: 15px; font-weight: 600; border-bottom: 0; box-shadow: 0 1px 0 rgba(4, 4, 5, .2), 0 1.5px 0 rgba(6, 6, 7, .05); position: relative; z-index: 1; }
html[data-theme='discord'] #sideBody { padding: 10px 8px 16px; }
html[data-theme='discord'] .member { padding: 6px 8px; gap: 12px; border-radius: 4px; min-height: 42px; }
html[data-theme='discord'] .member:hover { background: var(--d-hover); }
html[data-theme='discord'] .member.active { background: var(--d-active); }
html[data-theme='discord'] .member .avatar { width: 32px; height: 32px; font-size: 13px; }
html[data-theme='discord'] .member .m-name { font-size: 15px; font-weight: 500; }
html[data-theme='discord'] .member .m-status { font-size: 12px; color: var(--d-muted); }
html[data-theme='discord'] .group-label { color: var(--d-muted); font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .02em; padding: 14px 8px 4px; }
html[data-theme='discord'] .side-note { color: var(--d-muted); }
html[data-theme='discord'] .search-box label { color: var(--d-muted); font-size: 13px; }
html[data-theme='discord'] .search-box input { font-size: 14px; }
html[data-theme='discord'] .search-box .hint { color: var(--d-muted); }
html[data-theme='discord'] .result { background: transparent; border: 1px solid transparent; border-radius: 6px; padding: 8px 10px; }
html[data-theme='discord'] .result:hover { background: var(--d-hover); border-color: transparent; }
html[data-theme='discord'] .result .r-where, html[data-theme='discord'] .result .r-time { color: var(--d-muted); }
html[data-theme='discord'] .result .r-actions button { border-radius: 4px; }

/* ================= call view ================= */
html[data-theme='discord'] #callStage { background: #2b2d31; border-bottom: 0; }
html[data-theme='discord'] .vc-tile { background: #232428; border-radius: 8px; border: 2px solid transparent; }
html[data-theme='discord'] .vc-tile.speaking { border-color: var(--d-green); box-shadow: 0 0 0 2px rgba(35, 165, 90, .28); }
html[data-theme='discord'] .vc-tile-name { background: rgba(0, 0, 0, .6); border-radius: 4px; font: 500 13px var(--font-ui); padding: 3px 7px; }
html[data-theme='discord'] .vc-controls { background: transparent; gap: 8px; padding: 10px 12px 14px; }
html[data-theme='discord'] .vc-ctl { background: #4e5058; border: 0; border-radius: 8px; color: #fff; font: 500 13px var(--font-ui); padding: 10px 14px; }
html[data-theme='discord'] .vc-ctl:hover { background: #6d6f78; }
html[data-theme='discord'] .vc-ctl.off, html[data-theme='discord'] .vc-ctl.vc-leave { background: #da373c; border: 0; color: #fff; }
html[data-theme='discord'] .vc-ctl.off:hover, html[data-theme='discord'] .vc-ctl.vc-leave:hover { background: #a12828; filter: none; }
html[data-theme='discord'] .vc-ctl.on { background: #5865f2; border: 0; color: #fff; }
html[data-theme='discord'] .vc-screen { border-radius: 8px; border: 0; }
html[data-theme='discord'] .part-chip { background: #232428; border: 1px solid #1e1f22; color: var(--d-muted); }
html[data-theme='discord'] .call-head b { color: #f2f3f5; }
html[data-theme='discord'] .stage-self, html[data-theme='discord'] .stage-requests, html[data-theme='discord'] .stage-audience, html[data-theme='discord'] .vc-soundboard { background: #232428; border: 0; border-radius: 8px; }
html[data-theme='discord'] .sb-btn { background: #383a40; border: 0; border-radius: 4px; color: #dbdee1; }
html[data-theme='discord'] .sb-btn:hover { background: #4e5058; border-color: transparent; }
html[data-theme='discord'] .sa-chip { background: #313338; border-color: #1e1f22; }

/* ================= menus, popovers, profile card, toasts ================= */
html[data-theme='discord'] #menu {
  background: var(--d-deep); border: 0; border-radius: 4px; padding: 6px; min-width: 196px;
  box-shadow: 0 8px 16px rgba(0, 0, 0, .24);
}
html[data-theme='discord'] #menu li { color: var(--d-icon); padding: 6px 8px; border-radius: 2px; font-size: 14px; font-weight: 500; min-height: 32px; align-items: center; gap: 8px; }
html[data-theme='discord'] #menu li:hover { background: #5865f2; color: #fff; }
html[data-theme='discord'] #menu li.danger { color: #f23f43; }
html[data-theme='discord'] #menu li.danger:hover { background: #da373c; color: #fff; }
html[data-theme='discord'] #menu li.sep { background: transparent; border-top: 1px solid #2e2f34; margin: 4px 2px; padding: 0; min-height: 0; }
html[data-theme='discord'] #menu li.sep:hover { background: transparent; }
html[data-theme='discord'] #menu li .m-arrow { color: inherit; opacity: .7; }

html[data-theme='discord'] #popover { background: #313338; border: 0; border-radius: 8px; padding: 10px; box-shadow: 0 8px 24px rgba(0, 0, 0, .35); }
html[data-theme='discord'] #popover .quick { border-bottom: 1px solid #3f4147; padding-bottom: 8px; margin-bottom: 8px; gap: 2px; }
html[data-theme='discord'] #popover button { background: transparent; border: 0; border-radius: 4px; }
html[data-theme='discord'] #popover button:hover { background: #404249; }
html[data-theme='discord'] .picker-tabs button { background: transparent; color: var(--d-muted); border: 0; border-radius: 4px; padding: 5px 10px; }
html[data-theme='discord'] .picker-tabs button:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] .picker-tabs button.on { background: #5865f2; color: #fff; font-weight: 500; }
html[data-theme='discord'] .gif-chip { background: #2b2d31; color: var(--d-muted); border-radius: 4px; font: 500 12px var(--font-ui); padding: 5px 10px; }
html[data-theme='discord'] .gif-chip:hover { background: #404249; color: #dbdee1; }
html[data-theme='discord'] .gif-chip.on { background: #5865f2; color: #fff; border-color: transparent; }
html[data-theme='discord'] .gif-chip.fav { color: #f0b232; }
html[data-theme='discord'] #popover.gif-pop, html[data-theme='discord'] #popover.popover-wide { background: #313338; }
html[data-theme='discord'] .picker-search { background: #1e1f22; border: 0; border-radius: 4px; color: #dbdee1; }

html[data-theme='discord'] #ac { background: var(--d-deep); border: 0; border-radius: 4px; padding: 6px; box-shadow: 0 8px 16px rgba(0, 0, 0, .24); }
html[data-theme='discord'] #ac li { border-radius: 2px; color: var(--d-icon); padding: 6px 8px; }
html[data-theme='discord'] #ac li:hover, html[data-theme='discord'] #ac li.sel { background: #5865f2; color: #fff; }
html[data-theme='discord'] #ac li .a-hint { color: inherit; opacity: .7; }

html[data-theme='discord'] #profileCard { background: #232428; border: 0; border-radius: 8px; box-shadow: 0 16px 40px rgba(0, 0, 0, .45); }
html[data-theme='discord'] .pc-body { padding: 0 16px 16px; }
html[data-theme='discord'] .pc-avatar { width: 80px; height: 80px; margin-top: -46px; font-size: 28px; border: 7px solid #232428; box-shadow: none; border-radius: 50%; }
html[data-theme='discord'] .pc-name { color: #f2f3f5; font: 700 20px/1.3 var(--font-ui); margin-top: 8px; }
html[data-theme='discord'] .pc-handle { color: #dbdee1; font: 400 14px/1.3 var(--font-ui); }
html[data-theme='discord'] .chip { background: #5865f2; color: #fff; border-radius: 4px; font: 600 11px/1 var(--font-ui); padding: 5px 7px; text-transform: none; letter-spacing: 0; }
html[data-theme='discord'] .chip.pronouns { background: #4e5058; color: #fff; }
html[data-theme='discord'] .chip.owner { background: rgba(240, 178, 50, .2); color: #f0b232; }
html[data-theme='discord'] .pc-section { border-top: 1px solid #3f4147; margin-top: 14px; padding-top: 12px; }
html[data-theme='discord'] .pc-section h4 { color: var(--d-muted); font: 700 12px/1.2 var(--font-ui); text-transform: uppercase; letter-spacing: .02em; }
html[data-theme='discord'] .pc-status, html[data-theme='discord'] .pc-bio { font-family: var(--font-text); font-size: 14px; line-height: 1.4; color: #dbdee1; }
html[data-theme='discord'] .pc-actions button { background: #4e5058; color: #fff; border: 0; border-radius: 4px; font-weight: 500; padding: 8px 10px; }
html[data-theme='discord'] .pc-actions button:hover { background: #6d6f78; }
html[data-theme='discord'] .pc-actions button.primary { background: #5865f2; }
html[data-theme='discord'] .pc-actions button.primary:hover { background: #4752c4; }
html[data-theme='discord'] .pc-banner { background: #5865f2; }

html[data-theme='discord'] #toast { background: #111214; border: 0; color: #f2f3f5; border-radius: 8px; padding: 10px 16px; font-size: 14px; font-weight: 500; box-shadow: 0 8px 24px rgba(0, 0, 0, .35); }
html[data-theme='discord'] #toast .bar { background: #2b2d31; }
html[data-theme='discord'] #toast .bar i { background: #5865f2; }

html[data-theme='discord'] #callRing { background: #232428; border: 0; border-radius: 8px; box-shadow: 0 12px 32px rgba(0, 0, 0, .45); }
html[data-theme='discord'] #callRing .cr-avatar { border-radius: 50%; color: #fff; }
html[data-theme='discord'] #callRing .cr-sub { color: var(--d-muted); }
html[data-theme='discord'] #callRing button { border-radius: 4px; }

html[data-theme='discord'] #actingBar { background: #111214; border: 0; color: #f2f3f5; }
html[data-theme='discord'] #lightbox a { color: #00a8fc; }

/* ================= dialogs ================= */
html[data-theme='discord'] .overlay { background: rgba(0, 0, 0, .7); }
html[data-theme='discord'] .dialog { background: #313338; border: 0; border-radius: 8px; padding: 24px; gap: 16px; box-shadow: 0 12px 40px rgba(0, 0, 0, .4); }
html[data-theme='discord'] .dialog h2 { color: #f2f3f5; font-size: 20px; font-weight: 700; letter-spacing: -.01em; line-height: 1.25; }
html[data-theme='discord'] .dialog p { color: #b5bac1; font-family: var(--font-text); font-size: 15px; line-height: 1.4; }
html[data-theme='discord'] .dialog .row { gap: 10px; }
html[data-theme='discord'] .dialog .row button, html[data-theme='discord'] .input-actions button, html[data-theme='discord'] .dialog > button:not(.primary):not(.link):not(.icon-btn):not(.danger):not(.theme-chip):not(.poll-opt):not(.swatch):not(.tpl-card):not(.share-src) {
  background: #4e5058; color: #fff; border: 0; border-radius: 4px; font-weight: 500; padding: 9px 16px; min-height: 38px;
}
html[data-theme='discord'] .dialog .row button:hover, html[data-theme='discord'] .input-actions button:hover, html[data-theme='discord'] .dialog > button:not(.primary):not(.link):not(.icon-btn):not(.danger):not(.theme-chip):not(.poll-opt):not(.swatch):not(.tpl-card):not(.share-src):hover { background: #6d6f78; }
html[data-theme='discord'] .dialog .row button.primary, html[data-theme='discord'] .dialog > button.primary { background: #5865f2; color: #fff; }
html[data-theme='discord'] .dialog .row button.primary:hover, html[data-theme='discord'] .dialog > button.primary:hover { background: #4752c4; }
html[data-theme='discord'] .dialog .row button.danger { background: #da373c; color: #fff; border: 0; }
html[data-theme='discord'] .dialog .row button.danger:hover { background: #a12828; }
html[data-theme='discord'] .dialog-head { align-items: center; }
html[data-theme='discord'] .dialog-head h2 { flex: 1; }
html[data-theme='discord'] .dialog-head .icon-btn { width: 34px; height: 34px; }
html[data-theme='discord'] .dialog label { color: #b5bac1; font-family: var(--font-ui); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; }
html[data-theme='discord'] .dialog label.check-line, html[data-theme='discord'] .dialog .check-line { text-transform: none; letter-spacing: 0; font-weight: 400; font-size: 14px; color: #dbdee1; font-family: var(--font-text); }
html[data-theme='discord'] .palette-box { background: #313338; border-radius: 8px; padding: 0; gap: 0; box-shadow: 0 12px 40px rgba(0, 0, 0, .4); }
html[data-theme='discord'] .palette-box input { background: #313338; border: 0; border-bottom: 1px solid #3f4147; border-radius: 0; color: #f2f3f5; padding: 16px; font-size: 17px; }
html[data-theme='discord'] #paletteList { padding: 8px; }
html[data-theme='discord'] #paletteList li { color: var(--d-icon); border-radius: 4px; padding: 8px 10px; font-size: 14px; }
html[data-theme='discord'] #paletteList li:hover, html[data-theme='discord'] #paletteList li.sel { background: #404249; color: #fff; }
html[data-theme='discord'] #paletteList li .p-hint { color: var(--d-muted); }
html[data-theme='discord'] .picker-dialog { background: #313338; border-radius: 8px; padding: 0; gap: 0; }
html[data-theme='discord'] .picker-dialog .dialog-head { padding: 14px 12px 12px 18px; border-bottom: 1px solid #3f4147; }
html[data-theme='discord'] .picker-dialog > input { background: #1e1f22; border: 0; border-radius: 0; color: #dbdee1; padding: 11px 16px; font-size: 15px; }
html[data-theme='discord'] .picker-list li { color: #dbdee1; border-radius: 4px; padding: 8px 10px; gap: 10px; font-size: 14.5px; }
html[data-theme='discord'] .picker-list li:hover { background: #404249; }
html[data-theme='discord'] .picker-list .p-kind { color: var(--d-muted); }
html[data-theme='discord'] .dialog:not(.share-dialog):not(.template-dialog):not(.img-adjust-dialog):not(.picker-dialog) textarea,
html[data-theme='discord'] .dialog:not(.share-dialog):not(.template-dialog):not(.img-adjust-dialog):not(.picker-dialog) input[type='text'],
html[data-theme='discord'] .dialog:not(.share-dialog):not(.template-dialog):not(.img-adjust-dialog):not(.picker-dialog) input:not([type]) { width: 100%; }
html[data-theme='discord'] .invite-code { background: #1e1f22; border: 0; border-radius: 4px; color: #f2f3f5; font: 700 24px var(--font-ui); letter-spacing: .14em; padding: 12px; }
html[data-theme='discord'] .invite-link { background: #1e1f22; color: var(--d-muted); border-radius: 4px; }
html[data-theme='discord'] .invite-srv .is-sub, html[data-theme='discord'] .invite-hint { color: #b5bac1; font-family: var(--font-text); }
html[data-theme='discord'] .invite-actions button { background: #4e5058; color: #fff; border: 0; border-radius: 4px; padding: 9px 12px; }
html[data-theme='discord'] .invite-actions button:hover { background: #6d6f78; }
html[data-theme='discord'] .invite-actions button.primary { background: #5865f2; }
html[data-theme='discord'] .invite-actions button.primary:hover { background: #4752c4; }
html[data-theme='discord'] .pick-list { background: #1e1f22; border: 0; border-radius: 4px; }
html[data-theme='discord'] .pick-list label, html[data-theme='discord'] .poll-dialog label, html[data-theme='discord'] .group-dialog label { text-transform: none; letter-spacing: 0; font-size: 13px; font-weight: 500; color: #b5bac1; }
html[data-theme='discord'] .share-src { background: #2b2d31; border-color: transparent; border-radius: 8px; }
html[data-theme='discord'] .share-src:hover { border-color: #4e5058; }
html[data-theme='discord'] .share-src.on { border-color: #5865f2; background: rgba(88, 101, 242, .12); }
html[data-theme='discord'] .share-sources { background: #1e1f22; border: 0; border-radius: 8px; }
html[data-theme='discord'] .share-row .lbl { color: #dbdee1; font-family: var(--font-text); font-size: 14px; }
html[data-theme='discord'] .tpl-card { background: #2b2d31; border: 2px solid transparent; border-radius: 8px; color: #dbdee1; }
html[data-theme='discord'] .tpl-card:hover { border-color: #4e5058; }
html[data-theme='discord'] .tpl-card.on { border-color: #5865f2; background: rgba(88, 101, 242, .14); }
html[data-theme='discord'] .tpl-desc { color: var(--d-muted); font-family: var(--font-text); }
html[data-theme='discord'] .tpl-chip { background: #1e1f22; color: var(--d-muted); }
html[data-theme='discord'] .img-adjust-dialog .hint { color: #b5bac1; font-family: var(--font-text); }
html[data-theme='discord'] .ia-stage { background: #1e1f22; border-color: #1e1f22; border-radius: 8px; }
html[data-theme='discord'] .ia-zoom button { background: #4e5058; border: 0; color: #fff; border-radius: 4px; }

/* ================= settings ================= */
html[data-theme='discord'] .dialog.settings-dialog, html[data-theme='discord'] .server-settings-dialog { background: #313338; border: 0; border-radius: 8px; padding: 0; gap: 0; overflow: hidden; box-shadow: 0 16px 48px rgba(0, 0, 0, .5); }
html[data-theme='discord'] .settings-dialog .dialog-head { padding: 18px 20px; border-bottom: 0; background: #313338; box-shadow: 0 1px 0 rgba(4, 4, 5, .2), 0 1.5px 0 rgba(6, 6, 7, .05); position: relative; z-index: 1; }
html[data-theme='discord'] .settings-dialog .dialog-head h2 { font-size: 20px; font-weight: 700; color: #f2f3f5; }
html[data-theme='discord'] .settings-nav { background: #2b2d31; border-right: 0; padding: 14px 8px; gap: 2px; }
html[data-theme='discord'] .settings-nav button { color: var(--d-muted); background: transparent; border: 0; border-radius: 4px; padding: 8px 10px; font-size: 15px; font-weight: 500; gap: 12px; }
html[data-theme='discord'] .settings-nav button:hover { background: #35373c; color: #dbdee1; }
html[data-theme='discord'] .settings-nav button.on { background: #404249; color: #fff; font-weight: 500; }
html[data-theme='discord'] .settings-nav button.on svg { color: #fff; }
html[data-theme='discord'] .settings-nav svg { width: 18px; height: 18px; color: var(--d-muted); }
html[data-theme='discord'] .settings-pane { background: #313338; padding: 28px 32px 32px; }
html[data-theme='discord'] .pane-title { color: #f2f3f5; font-size: 20px; font-weight: 700; letter-spacing: -.01em; }
html[data-theme='discord'] .pane-sub { color: var(--d-muted); font-family: var(--font-text); font-size: 14px; line-height: 1.4; }
html[data-theme='discord'] .set-group { border-top: 1px solid #3f4147; }
html[data-theme='discord'] .set-group h3 { color: var(--d-muted); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; }
html[data-theme='discord'] .set-row > label, html[data-theme='discord'] .set-row > span.lbl { color: #dbdee1; font-family: var(--font-text); font-size: 15px; }
html[data-theme='discord'] .set-row.stack .lbl { color: var(--d-muted); font: 700 12px var(--font-ui); letter-spacing: .02em; }
html[data-theme='discord'] .seg { border: 0; border-radius: 4px; background: #1e1f22; padding: 3px; gap: 2px; overflow: visible; }
html[data-theme='discord'] .seg button { background: transparent; border: 0; border-radius: 3px; color: var(--d-muted); padding: 6px 12px; font-size: 14px; font-weight: 500; }
html[data-theme='discord'] .seg button:hover { background: #35373c; color: #dbdee1; }
html[data-theme='discord'] .seg button.on { background: #5865f2; color: #fff; }
html[data-theme='discord'] .theme-chips { gap: 8px; }
html[data-theme='discord'] .theme-chip { background: #383a40; border: 1px solid transparent; border-radius: 4px; color: #dbdee1; padding: 7px 12px; font-size: 14px; min-height: 36px; }
html[data-theme='discord'] .theme-chip:hover { background: #4e5058; }
html[data-theme='discord'] .theme-chip.on { border-color: #5865f2; background: rgba(88, 101, 242, .2); color: #fff; font-weight: 600; }
html[data-theme='discord'] .theme-chip i { width: 14px; height: 14px; border-radius: 50%; }
html[data-theme='discord'] .set-row .ctl button.danger, html[data-theme='discord'] .pane-actions button.danger { background: #da373c; color: #fff; border: 0; border-radius: 4px; font-weight: 500; padding: 8px 14px; }
html[data-theme='discord'] .profile-preview { background: #232428; border: 0; border-radius: 8px; }
html[data-theme='discord'] .pp-info { color: #dbdee1; }
html[data-theme='discord'] .pp-name { color: #f2f3f5; font-family: var(--font-ui); }
html[data-theme='discord'] .pp-handle, html[data-theme='discord'] .pp-bio { color: var(--d-muted); font-family: var(--font-text); }
html[data-theme='discord'] .pp-status { color: #dbdee1; font-family: var(--font-text); }
html[data-theme='discord'] .about-card { background: #2b2d31; border: 0; border-radius: 8px; }
html[data-theme='discord'] .about-name { color: #f2f3f5; font-family: var(--font-ui); }
html[data-theme='discord'] .about-line { color: var(--d-muted); }
html[data-theme='discord'] .plugin-card, html[data-theme='discord'] .ss-card { background: #2b2d31; border: 0; border-radius: 8px; }
html[data-theme='discord'] .plugin-card .p-desc, html[data-theme='discord'] .plugin-note, html[data-theme='discord'] .css-editor .hint { color: var(--d-muted); font-family: var(--font-text); }
html[data-theme='discord'] .plugin-card .p-tag { color: #c9cdfb; border-color: rgba(88, 101, 242, .6); background: rgba(88, 101, 242, .15); }
html[data-theme='discord'] .plugin-toolbar button, html[data-theme='discord'] .pane-actions button, html[data-theme='discord'] .css-editor button { background: #4e5058; color: #fff; border: 0; border-radius: 4px; font-weight: 500; padding: 8px 14px; min-height: 36px; }
html[data-theme='discord'] .plugin-toolbar button:hover, html[data-theme='discord'] .pane-actions button:hover, html[data-theme='discord'] .css-editor button:hover { background: #6d6f78; }
html[data-theme='discord'] .plugin-toolbar button.primary, html[data-theme='discord'] .pane-actions button.primary, html[data-theme='discord'] .css-editor button.primary { background: #5865f2; color: #fff; }
html[data-theme='discord'] .pane-actions button.primary:hover, html[data-theme='discord'] .plugin-toolbar button.primary:hover { background: #4752c4; }
html[data-theme='discord'] .stats-row { background: #2b2d31; border: 0; border-radius: 8px; }
html[data-theme='discord'] .emoji-card { background: #2b2d31; border: 0; border-radius: 8px; }
html[data-theme='discord'] .ss-row { border-bottom-color: #3f4147; }
html[data-theme='discord'] .ss-row .ss-actions button { background: #4e5058; color: #fff; border: 0; border-radius: 4px; font-weight: 500; padding: 6px 9px; }
html[data-theme='discord'] .ss-row .ss-actions button:hover { background: #6d6f78; }
html[data-theme='discord'] .ss-row .ss-actions button.danger { background: transparent; color: #f23f43; }
html[data-theme='discord'] .ss-row .ss-actions button.danger:hover { background: #da373c; color: #fff; }
html[data-theme='discord'] .set-row .ctl button:not(.danger):not(.primary):not(.icon-btn):not(.theme-chip):not(.swatch):not(.seg button) { background: #4e5058; color: #fff; border: 0; border-radius: 4px; padding: 8px 12px; font-weight: 500; }
html[data-theme='discord'] .set-row .ctl button:not(.danger):not(.primary):not(.icon-btn):not(.theme-chip):not(.swatch):not(.seg button):hover { background: #6d6f78; }
html[data-theme='discord'] .set-row .ctl button.primary { background: #5865f2; color: #fff; border: 0; border-radius: 4px; padding: 8px 14px; }

/* ================= friends ================= */
html[data-theme='discord'] .friends-view { max-width: 820px; }
html[data-theme='discord'] .friends-head h2 { color: #f2f3f5; font-size: 20px; font-weight: 700; }
html[data-theme='discord'] .friends-tabs { gap: 8px; }
html[data-theme='discord'] .friends-tabs button { background: #4e5058; color: #fff; border: 0; border-radius: 4px; padding: 6px 12px; font-size: 14px; font-weight: 500; }
html[data-theme='discord'] .friends-tabs button:hover { background: #6d6f78; }
html[data-theme='discord'] .friends-tabs button.on { background: #5865f2; color: #fff; }
html[data-theme='discord'] .friends-add input { background: #1e1f22; border: 0; border-radius: 4px; padding: 10px 12px; font-size: 15px; }
html[data-theme='discord'] .friends-add button { background: #5865f2; color: #fff; border: 0; border-radius: 4px; padding: 9px 14px; font-weight: 500; }
html[data-theme='discord'] .friends-add button:hover { background: #4752c4; }
html[data-theme='discord'] .friend-row { background: transparent; border: 0; border-top: 1px solid #3f4147; border-radius: 0; padding: 12px 6px; margin: 0; }
html[data-theme='discord'] .friend-row:hover { background: #2e3035; border-radius: 8px; border-top-color: transparent; }
html[data-theme='discord'] .friend-row .f-name { color: #f2f3f5; font-size: 15px; font-weight: 600; }
html[data-theme='discord'] .friend-row .f-sub { color: var(--d-muted); font-size: 13px; }
html[data-theme='discord'] .friend-row .f-actions button { background: #4e5058; color: var(--d-icon); border: 0; border-radius: 50%; width: 36px; height: 36px; padding: 0; }
html[data-theme='discord'] .friend-row .f-actions button:hover { background: #6d6f78; color: #fff; }
html[data-theme='discord'] .friend-group-title { color: var(--d-muted); font-size: 12px; font-weight: 600; letter-spacing: .02em; padding: 10px 6px 6px; }
html[data-theme='discord'] .friends-empty { color: var(--d-muted); font-family: var(--font-text); font-size: 14px; }

/* ================= responsive details that must beat the base layout ================= */
@media (max-width: 768px), (max-height: 500px) and (pointer: coarse) {
  html[data-theme='discord'] #rail { width: 62px; padding: 10px 0 14px; }
  html[data-theme='discord'] #sidebar { width: auto; }
  html[data-theme='discord'] .list .item { color: #949ba4; font-size: 15px; padding: 8px 6px 8px 10px; min-height: 42px; }
  html[data-theme='discord'] #chatHeader { height: 52px; padding: 0 calc(4px + env(safe-area-inset-right, 0px)) 0 calc(2px + env(safe-area-inset-left, 0px)); gap: 2px; }
  html[data-theme='discord'] #topic, html[data-theme='discord'] #btnPalette { display: none !important; }
  html[data-theme='discord'] .msg { grid-template-columns: 42px minmax(0, 1fr); gap: 0 8px; padding: 2px calc(10px + env(safe-area-inset-right, 0px)) 2px calc(6px + env(safe-area-inset-left, 0px)); }
  html[data-theme='discord'] .msg.mentioned { padding-left: calc(6px + env(safe-area-inset-left, 0px)); }
  html[data-theme='discord'] .msg .gutter .avatar, html[data-theme='discord'] .gutter .avatar { display: block; width: 36px; height: 36px; margin: 0 auto; font-size: 14px; }
  html[data-theme='discord'] .body { font-size: 15.5px; line-height: 1.42; }
  html[data-theme='discord'] .head { font-size: 14.5px; flex-wrap: wrap; }
  html[data-theme='discord'] .head .time { display: inline; font-size: 10.5px; }
  html[data-theme='discord'] #composer { margin: 0 calc(8px + env(safe-area-inset-right, 0px)) 8px calc(8px + env(safe-area-inset-left, 0px)); padding: 5px 6px 5px 7px; gap: 1px; border-radius: 16px; align-items: flex-end; }
  html[data-theme='discord'] #composer .prompt, html[data-theme='discord'] #btnAttach, html[data-theme='discord'] #btnGif, html[data-theme='discord'] #btnSticker, html[data-theme='discord'] #btnPoll, html[data-theme='discord'] #btnVoice { display: none !important; }
  html[data-theme='discord'] #composer #btnMore { display: inline-grid !important; }
  html[data-theme='discord'] #composer .icon-btn { width: 38px; height: 38px; padding: 0; }
  html[data-theme='discord'] #composerInput { font-size: 16px; padding: 8px 5px; }
  html[data-theme='discord'] #composer .primary { min-width: 46px; height: 38px; padding: 0 13px; border-radius: 19px; font-size: 13px; }
  html[data-theme='discord'] #side { width: 100%; }
  html[data-theme='discord'] .dialog { padding: 18px 16px; border-radius: 18px 18px 0 0; }
  html[data-theme='discord'] .palette-box { padding: 0; border-radius: 14px; }
  html[data-theme='discord'] .palette-box input { padding: 13px 14px; font-size: 16px; }
  html[data-theme='discord'] .picker-dialog { padding: 0; border-radius: 18px 18px 0 0; }
  html[data-theme='discord'] .picker-dialog > input { padding: 11px 16px; }
  html[data-theme='discord'] .dialog.settings-dialog, html[data-theme='discord'] .server-settings-dialog { padding: 0; border-radius: 0; }
  html[data-theme='discord'] .settings-dialog .dialog-head { padding: calc(10px + env(safe-area-inset-top, 0px)) 8px 10px 16px; }
  html[data-theme='discord'] .settings-nav { flex-direction: row; padding: 8px; overflow-x: auto; overflow-y: hidden; }
  html[data-theme='discord'] .settings-nav button { width: auto; padding: 8px 12px; font-size: 13px; gap: 6px; }
  html[data-theme='discord'] .settings-pane { padding: 16px 14px calc(26px + env(safe-area-inset-bottom, 0px)); }
  html[data-theme='discord'] .set-row select, html[data-theme='discord'] .set-row input[type='text'], html[data-theme='discord'] .set-row input[type='password'], html[data-theme='discord'] .set-row .ctl input[type='text'], html[data-theme='discord'] .set-row .ctl input[type='password'] { width: 100%; }
  html[data-theme='discord'] .profile-preview { max-width: 100%; }
  html[data-theme='discord'] #menu { min-width: 212px; padding: 6px; border-radius: 10px; }
  html[data-theme='discord'] #menu li { min-height: 40px; padding: 9px 12px; align-items: center; font-size: 14px; }
  html[data-theme='discord'] #popover { padding: 10px; }
  html[data-theme='discord'] #toast { font-size: 13px; }
  html[data-theme='discord'] .themed-term, html[data-theme='discord'] .term { padding: 24px 20px 20px; border-radius: 16px; }
  html[data-theme='discord'] .term h1 { font-size: 24px; }
}

/* keep Discord message text readable if the user enabled the monospace message font outside the theme */
html[data-theme='discord'][data-msgfont='mono'] { --font-text: 'gg sans', 'Noto Sans', 'Segoe UI', 'Noto Sans Arabic', Tahoma, sans-serif; }
`;
    api.themes.register({ id: 'discord', name: 'Discord', color: '#5865f2', css });
  }
};
