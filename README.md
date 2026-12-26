# Meowcord 3.2

> **Made by AI:** this project is AI-made — the code, interface, documentation and builds in this repository were created by AI (an AI coding assistant), not by a human developer.

Private chat for you and your friends: servers, text and voice channels (including stages and a soundboard), direct messages, group DMs, screenshare with options and watch-together, profiles with banners, roles and moderation, polls, custom emoji and stickers, voice messages, per-channel notifications, server templates, minigames, user plugins and more.

## Run it

**One file: `Meowcord.exe`** (Windows 10/11 x64) — that is both the server and the client. Double-click it and a small Meowcord-styled picker appears with three cards (keys `1` `2` `3` pick directly, arrow keys move, `Enter` opens, `Esc` quits; the mode you chose last time is focused and tagged **last used**):

1. **Server** — choose **Server**, set an invite code (password) and port (default 3000) in the host window. Next time you open the exe in Server mode the saved server starts by itself. The host window shows the address, invite code and live logs, and lets you change the password or port.
2. **Client** — choose **Client**, enter the server address, create an account with the invite code. Your login is remembered.
3. **Server + Client** — opens the host window and the chat window together and auto-starts your server if it is already configured (otherwise the host window asks for the password and port first). Closing one window keeps the other running; the server stops when the last window is closed.
4. **Browser / phone** — the server also serves the client at `http://localhost:3000/client/renderer/index.html` (from a phone on the same Wi-Fi use your PC's LAN address, e.g. `http://192.168.1.10:3000/client/renderer/index.html`).

On first launch the exe unpacks itself to `%LOCALAPPDATA%\Meowcord\app-<version>` behind a splash screen; later launches start straight away. Server config, accounts and uploads live in `%APPDATA%\meowcord-client`, so replacing `Meowcord.exe` with a newer version keeps your server and logins.

Coming from the batch-file version? The first time the host starts with no accounts it imports the old `server\data` database (accounts, messages, uploads, `jwt.secret`) automatically. It looks for `server\data` inside `%APPDATA%\meowcord-client`, so copy your old `server\data` there once if it isn't already. The old folder is only read, never changed.

Running from source still works too: edit `INVITE_CODE` in `start-server.bat` and double-click it, then double-click `start-client.bat` (both need Node 22.13 or newer).

To build `Meowcord.exe`: in `client/`, run `npm install`, then `npm run dist`. It runs electron-builder into `dist/win-unpacked` and `build/make-launcher.js` packs that into the single-file `client/dist/Meowcord.exe` (also copied to the project root).

- Building from a fresh clone: run `setup.bat build` (see below) — it downloads Node.js, `client\runtime\node.exe`, the packages and the NSIS packer, then runs `npm run dist`.
- `client\dist\` and `Meowcord.exe` are build output; they are ignored by git. The built `Meowcord.exe` is too large for a normal git repository (about 102 MB), so it is attached to a GitHub Release instead.

## Meowluncher

The project root ships a **`meowluncher.json`** manifest. It has two jobs for Meowluncher (the launcher window that lists all the Meow apps):

1. **Pass** — Meowluncher only adds an app when it finds `meowluncher.json` in the picked `.exe`'s folder (or up to 4 folders above it) and the manifest's `exe` is the file you picked. No manifest, broken manifest, or a different `.exe` → the app is refused.
2. **Details** — the card's name, tagline, icon, colour and "running" detection all come from this file, not from Meowluncher.

| Field | Value here | Meaning |
| --- | --- | --- |
| `meowluncher` | `1` | Manifest version (required) |
| `id` | `meowcord` | App id inside Meowluncher |
| `name` / `tagline` | `MeowCord` / `Chat, voice & servers with your friends` | Text shown on the card |
| `exe` | `Meowcord.exe` | File Meowluncher opens, relative to this folder (required) |
| `icon` | `client/assets/Meowcord.ico` | Card icon, relative to this folder (optional) |
| `accent` | `#7c8cff` | Card colour, `#rrggbb` (optional) |
| `watch.names` | `Meowcord.exe` | Process names that mean "running" |
| `watch.dirs` | `[]` | `[]` = any folder. Needed here because `Meowcord.exe` unpacks and runs `%LOCALAPPDATA%\Meowcord\app-<version>\Meowcord.exe` — omitted would only count processes from the exe's own folder |

Keep `meowluncher.json` in the project root next to `Meowcord.exe`. To rename the card, change the description, icon or colour in Meowluncher, edit this file (then `apps.json` in Meowluncher picks it up next time the launcher opens). Rebuilding `Meowcord.exe` does not require touching it.

## Get everything (`setup.bat`)

Double-click **`setup.bat`** (or run it in a terminal) to download everything the app needs on a fresh machine:

- **Node.js 22.13+** — uses your installed Node if it is new enough, otherwise downloads a portable copy into `.tools\node` (nothing is installed system-wide).
- **`client\runtime\node.exe`** — the Node runtime that gets bundled into the exe.
- **npm packages** for `server\` and `client\` (`npm install` in both).
- **`Meowcord.exe`** — the ready-to-run app, downloaded from the [latest GitHub Release](https://github.com/Lucalilo10/Meowcord/releases/latest) if it is not already in the folder.

`setup.bat build` does the same and then builds `Meowcord.exe` from this source instead (`npm run dist`), downloading the NSIS packer it needs if it is missing; the build replaces any downloaded exe.

The script only needs Windows 10/11 x64 and internet — `curl.exe` and `tar.exe` ship with Windows. `.tools\` and `Meowcord.exe` are ignored by git.

## Project layout

```
Meowcord\
├─ Meowcord.exe        the app (server + client in one file) — just run this
├─ setup.bat           download everything the app needs (add "build" to build the exe from source)
├─ README.md
├─ start-server.bat    run the server from source (Node 22.13 or newer)
├─ start-client.bat    run the desktop client from source
├─ client\             Electron app: main.js, preload.js, renderer\ (UI pages), plugins\ (bundled plugins),
│                      assets\, build\ (packaging scripts), runtime\node.exe (Node bundled into the exe),
│                      node_modules\ (build dependencies), package.json
├─ server\             Node server: index.js, assets\, node_modules\ and data\ (the old batch-file database)
└─ tests\              e2e-test.js — end-to-end test of the built exe: run `node tests/e2e-test.js` from the project root
```

- `client\dist\` is build output only: `npm run dist` recreates it, and it is safe to delete between builds. The only file needed to run Meowcord is `Meowcord.exe` in the project root.
- Live data (server config, accounts, uploads) lives in `%APPDATA%\meowcord-client`, and the unpacked app in `%LOCALAPPDATA%\Meowcord\app-<version>` — neither is part of this folder.
- `server\data\` is the original batch-file database kept as a backup; the packaged exe never reads it (it has its own copy in `%APPDATA%\meowcord-client\server-data`).

Server environment variables (all optional): `PORT` (default `3000`), `DATA_DIR` (default `server/data`), `INVITE_CODE` (default `letmein`), `MAX_UPLOAD_MB` (default `25`), `GIPHY_API_KEY` (GIF search — a public key is built in), `TENOR_API_KEY` (optional second GIF provider). Local fallback GIFs work without internet.

Upgrading from Hangout or Meowcord 2.x: copy the files over your old folders but **keep `server/data`** (database, `jwt.secret` and `uploads/`). The server migrates the schema automatically; the old `hangout.db` is renamed to `meowcord.db`, old channels move into a default server, and existing logins stay valid.

## Phone UI

Open the browser link on a phone (same Wi-Fi, using your PC's LAN address, e.g. `http://192.168.1.10:3000/client/renderer/index.html`). Widths up to 768px — and short landscape phones — switch to the phone layout automatically; the desktop layout is unchanged.

- **Bottom tabs**: Messages (DMs/home), Servers (opens the server + channel drawer), Search and You (status, profile, settings). The Messages tab shows DM/group unread counts.
- **Off-canvas drawer**: the server rail and channel list slide in from the left with a dimmed backdrop. Tapping the backdrop, the menu button or a channel closes it. The active server has the usual unread/mention badges.
- **Full-screen sheets**: Members, Pinned messages, Search and every dialog become full-screen or bottom sheets. Settings uses a horizontal tab strip at the top.
- **Touch actions**: long-press a message to open its action menu (reply, react, pin, forward, copy, edit, delete), and long-press servers, channels, categories, DMs and members for their context menus.
- **Composer**: the **+** button holds Attach file, Voice message, GIF, Sticker and Create a poll, keeping the input roomy. Opening a channel no longer pops the keyboard automatically.
- **Phone details**: safe-area insets for notches and home bars, dynamic viewport height (`100dvh`), larger tap targets, no zoom-on-focus inputs, avatar-first message rows, compact call/stage tiles and a scrollable voice participant strip.

## Discord theme

`client/plugins/theme-discord.js` is a bundled theme plugin that restyles the whole app on Discord's visual language: the `#1e1f22 / #2b2d31 / #313338` surfaces, blurple `#5865f2` accent, round avatars, server rail with active pills and unread dots, Discord-style sidebar, chat header, message hover states, mentions, code blocks, polls, reactions, composer, context menus, modals, settings, call tiles and the phone layout. The other themes stay available; switching away and back restores the Discord look.

To use it: **Settings → Appearance → Discord**. To disable it, turn off **Discord Theme** in **Settings → Plugins**. It is a look-alike theme built for Meowcord's own layout and uses local fallback fonts — it is not affiliated with or endorsed by Discord and does not include Discord's proprietary fonts or assets, so it will not be pixel-for-pixel identical to Discord.

## What's new in 3.2

- **More screen share options**: pressing Share opens a dialog to choose the **source** (in the desktop app: any screen or window, shown with thumbnails; in the browser: let the browser choose, entire screen, application window or browser tab), the **quality** (480p · 720p · 1080p30 · 1080p60 · 1440p · native source) and **system audio** (browser build, when the source allows it). The last chosen quality is remembered, and a 1080p60 share sets the video track hint to motion.
- **Real GIFs from GIPHY**: the GIF picker now searches **GIPHY** (with Tenor as an optional second provider) instead of only local files. It has category chips (Trending, Memes, Cats, Dogs, Reactions, Anime, Gaming, Food, Party, Love, Sad, Sports), a search box, and **★ Favorites** saved on this device. Footer shows the provider (“via GIPHY”); local GIFs are only used offline.
- **Voice messages**: a microphone button in the composer records a voice note (up to 2 minutes, Esc cancels, a recording bar shows the timer). It uploads and sends as an audio attachment with an optional caption; messages render a compact player with play/pause, a clickable waveform, duration and a download link. Duration is stored with the attachment.
- **Per-server and per-channel notifications**: right-click a channel or open the server menu → **Notifications** → inherit, all messages, only @mentions, or mute for 15 minutes / 1 hour / 8 hours / 24 hours / until you turn it back on. Settings are stored on the server per account (synced across devices), muted channels show a red bell-off icon, and muted channels do not add unread badges or notify.
- **Soundboard**: a **Sounds** button in the call controls opens a soundboard with 12 built-in synthesized sounds (airhorn, applause, ding, boing, drumroll, rimshot, crickets, sad trombone, vine boom, bruh, woohoo, error) that everyone in the call hears, plus up to 24 **custom sounds per server** uploaded by members with Manage Emojis / Manage Server (also managed in Server settings → Emoji & stickers). In a stage, only speakers can play sounds.
- **Stage channels**: create a stage from the server menu, category menu or by converting a voice channel (`New stage channel`, `Convert to stage channel`). Everyone joins as a **listener** (muted) by default; hosts/creators/managers join as speakers. Listeners press **Raise hand**, speakers see the request with **Invite / Decline**, and can **Move to audience** at any time. The call view shows speakers as tiles and listeners as an audience list; the sidebar marks listeners as `listener`.
- **Server templates**: the Create a server dialog now offers templates — Default, Community, Gaming, Study & Focus, and Podcast / Stage — each creating its own categories, text channels, voice rooms and stage automatically.
- **Custom CSS & accent color**: Settings → Appearance adds an **Accent color** picker and a **Custom CSS** editor (applied only on this device). CSS is sanitized: `@import`, `expression()`, `javascript:` URLs, `behavior`, `-moz-binding` and `<style>` tags are stripped (unsafe parts are listed before applying) and the length is capped. Your CSS + accent can be saved as a **plugin theme** (`Install as plugin` / `Copy plugin code`) and picked from Themes as “Custom Theme”.
- **Electron**: the desktop app now shows its own screen/window picker with thumbnails for screen sharing (via `desktopCapturer`), and the smoke test still passes.

## What's new in 3.1

- **Discord-style call view**: when you are in a voice channel, DM call or group call, the call area shows participant **tiles** (rectangles with a large avatar, name, mute/deafen badges and a green speaking ring). Screen shares appear as 16:9 tiles above them, and the call controls (**Mute · Deafen · Share · Watch · Leave**) are docked at the bottom. Two new buttons at the top right of the chat header toggle the **voice chat** panel and the **call view**; your choice is remembered. The sidebar voice panel is tidier too. (Being in a call is not required to open a voice channel — you can still chat there without joining.)
- **Bigger profile & server banners**: the banner aspect ratio is now 7:2 (about 131px tall in the settings preview and ~83px in the profile card, up from 84px / 55px), with a matching crop dialog for framing.
- **Image framing for avatars and banners**: after uploading an avatar or banner (profile or server), a dialog opens where you drag the image and zoom in/out to pick exactly which part stays visible. The focal point (`x`, `y`, `zoom`) is saved on the server (`avatarPos` / `bannerPos`), works for animated GIFs without losing animation, and can be re-opened any time with **Adjust framing**.
- **Vencord-style user plugins**: Settings → Plugins now lists your own plugins next to the built-in ones. Each plugin is a plain `.js` file (desktop: in the plugins folder; browser: saved in this browser's storage). You can **Install from file…**, **Create example plugin**, toggle each one on/off, Reload after editing, or Remove user plugins.
  - Plugin API: `api.commands.register(name, { description, run(rest) })`, `api.themes.register({ id, name, color, css })`, `api.css(css)`, `api.on('message:render' | 'view:open' | 'app:ready', cb)`, `api.storage.get/set`, `api.toast`, `api.ui.openSettings/openView`. A plugin can return a cleanup function from `start(api)` (or export `stop(api)`).
  - Bundled plugins that ship with the app (enable/disable them in Settings → Plugins):
    | Plugin | What it does |
    | --- | --- |
    | **Cat Facts** | `/catfact`, `/meow` |
    | **Text Tools** | `/upper`, `/lower`, `/title`, `/reverse`, `/leet`, `/spoiler`, `/quote`, `/calc`, `/len` |
    | **Text Snippets** | `/snip save <name> <text>`, `/snip <name>`, `/snip list`, `/snip delete <name>` |
    | **Jumbo Emoji** | messages that are only 1–3 emoji are shown big |
    | **Keyword Highlights** | `/hl add <word>`, `/hl remove <word>`, `/hl list` — highlights matching messages |
    | **Word Filter** | `/filter add <word>`, `/filter remove <word>`, `/filter list` — blurs matching messages until hovered |
    | **Reminders** | `/remind 10m text`, `/reminders`, `/remind clear`, `/remind cancel <id>` — local timers with a toast + desktop notification |
    | **Decision Maker** | `/pick a, b, c`, `/shuffle one two three`, `/random 1-100` |
    | **Countdowns** | `/countdown add <name> <YYYY-MM-DD [HH:MM]>`, `/countdown list`, `/countdown remove <name>` |
    | **Chat Exporter** | `/export` copies the conversation on screen, `/export file` downloads it as `.txt` |
    | **GitHub Dark Theme** | adds a GitHub Dark theme to Settings → Appearance |
  - The example **Sparkle Messages** plugin is created by "Create example plugin" (`/sparkle`, custom CSS).
  - Plugins run locally inside the app with full page access — only install code you trust.
- **Settings UI fixes**: dialogs no longer clip their content when a tab is taller than the window (the pane now scrolls properly, including the navigation column), theme chips wrap onto multiple lines, and settings controls wrap instead of running off the edge.
- **Desktop shell**: `MEOWCORD_SMOKE=1` runs a hidden self-test (bridge, plugins, window boot), the `meowcord://` protocol and screen-share picker are wired up, and packaging/auto-update metadata lives in `client/package.json`.

## User plugins

1. Open **Settings → Plugins → User plugins**.
2. Press **Create example plugin** to make `my-plugin.js`, or **Install from file…** to add a `.js` file.
3. Toggle it on, then use its command (for example `/sparkle hello`). Edit the file and press **Reload** to apply changes.
4. **Open plugins folder** shows the desktop plugins directory (`%APPDATA%\<app>\plugins` on Windows). In the browser build plugins are stored in `localStorage` under `meowcord.plugins.files`.

Minimal plugin:

```js
module.exports = {
  name: 'Hello Plugin',
  description: 'Adds /hello.',
  author: 'you',
  version: '1.0.0',
  start(api) {
    api.commands.register('hello', { description: 'say hello', run: (rest) => '👋 Hello ' + (rest || 'world') + '!' });
  }
};
```

## Building and auto-update

Auto-update uses `electron-updater` and only runs in packaged builds. To build an installer and publish updates:

1. In `client/`, run `npm install` (installs `electron-builder`), then set your release feed URL in `package.json` under `build.publish` (the default is a placeholder `https://updates.example.com/meowcord/` — upload the files from `dist/` there, or switch the provider to `github`).
2. `npm run dist` builds the single-file `Meowcord.exe` into `client/dist` (and the project root); `npm run publish` builds and uploads the release to the configured feed.
3. Installed clients check for updates on launch and from **Settings → About → Check for updates**; when a new version is downloaded they show a notice and install it on restart.
4. Packages should be signed before distributing publicly, otherwise Windows SmartScreen will warn users.

## What's new in 3.0

### Chat
- **Persistent drafts** per channel, DM and group.
- **Paste & drop images/files** into chat (also pasting an invite link offers to join).
- **GIFs** via a GIF picker (Tenor search with local fallback GIFs) and **stickers** (big emoji + per-server custom stickers).
- **Custom emoji & stickers per server** — type `:name:` in a message.
- **Polls** with single or multiple choice, live results and click-to-vote.
- **Forward messages** to any channel, DM or group DM; click "Forwarded from" to jump to the original.
- **Copy message link** (`meowcord://message/<id>`).
- **Pin/unpin** from the hover toolbar and from the message context menu.
- **Minigame slash commands**: `/8ball`, `/coinflip`, `/rps`, `/trivia`, plus `/roll`, `/me`, `/shrug`, `/tableflip`, `/unflip`, `/code`, `/status`, `/topic`, `/invite`, `/join`, `/create`, `/profile`, `/theme`, `/search`, `/pins`, `/ping`, `/leave`. Win/loss stats show in **Settings → Minigames**.
- **Text chat in voice channels** — open any voice channel to read and write text below the call stage.

### Servers
- **Create and join servers** from the rail **+** button, `/create`, `/join` or invite links.
- **Roles & permissions** (Manage channels & categories, Manage roles, Manage server, Kick, Ban, Timeout, Manage messages, Manage nicknames & avatars, Manage emoji & stickers, Mention @everyone) with colored role chips.
- **Channel categories** — create, rename, move/reorder channels and collapse categories.
- **Server settings page** — Overview (name, icon, color, description, banner), Roles, Members (roles, nickname/avatar, timeout, kick, ban list), Emoji & stickers, Invites (copy code/link/app link, share picker, reset).
- **Per-server nicknames & avatars**.
- **Moderation**: timeout members, kick, ban/unban. Timed-out members cannot post.
- **Invite sharing**: invite dialog with code, browser link (`/invite/<code>` landing page) and `meowcord://invite/<code>` app link.

### People
- **Friends list** with All / Online / Pending / Blocked tabs, friend requests by username, accept/decline/remove.
- **Block & mute users** (ignored messages, no DMs or friend requests from blocked users).
- **Group DMs** — create, rename, change icon, add/remove members, leave.
- **Voice calls from a DM or group DM** with incoming-call ring (accept/decline).
- **Per-user volume sliders and local mute** in the call mixer, plus local mute shortcuts.
- **Push-to-talk** with a customizable key.
- **DND status + auto-idle**: status menu from your avatar (Online, Idle, Do Not Disturb, Invisible, custom status), auto-idle after a configurable inactivity period.
- **Screen share & Watch Together** in voice calls (YouTube or direct video URLs, synced play/pause/seek and a shared queue).
- **Settings → Profile** adds **animated profile banners**, and profile cards show them.
- **Settings → Plugins**: Markdown Extras, YouTube Embeds, Image Previews, Code Line Numbers, Minigame Stats, Call Chimes.

### App
- **More themes** (11 in total including Forest and Synthwave) in Settings → Appearance.
- **Electron desktop shell**: `meowcord://` protocol registration for invite/message links, screen-share support, and **auto-update** via `electron-updater` in packaged builds (Settings → About → Check for updates).
- **Command palette** (`Ctrl+K`), message search (`Ctrl+Shift+F`), keyboard shortcuts (`Ctrl+/`).

## Handy things

- `Ctrl+K` jumps to any channel, DM, server or action.
- `/help` lists commands; `Ctrl+/` shows shortcuts and formatting (`**bold**`, `*italic*`, `` `code` ``, spoilers `||secret||`, code blocks, quotes, `:emoji:`).
- Server commands: `/invite`, `/join <code>`, `/create <name>`, `/profile`, `/theme <id>`.
- GIF picker falls back to bundled animated GIFs in `server/assets/gifs` when Tenor is unreachable or has no key.
