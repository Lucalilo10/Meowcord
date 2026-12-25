// Meowcord server: REST + Socket.IO + SQLite + file uploads + WebRTC signaling
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { DatabaseSync } = require('node:sqlite'); // built into Node 22.13+, no native build needed
const { Server } = require('socket.io');

// ---------- config ----------
const VERSION = '3.2.0';
const PORT = process.env.PORT || 3000;
const INVITE_CODE = process.env.INVITE_CODE || 'letmein'; // change this! friends need it to register
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const GIF_DIR = path.join(__dirname, 'assets', 'gifs');
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB || 25);
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(GIF_DIR, { recursive: true });

// JWT secret is generated once and kept on disk so logins survive restarts
const secretFile = path.join(DATA_DIR, 'jwt.secret');
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(48).toString('hex'));
const JWT_SECRET = fs.readFileSync(secretFile, 'utf8').trim();

// ---------- database ----------
const DB_FILE = path.join(DATA_DIR, 'meowcord.db');
const OLD_DB_FILE = path.join(DATA_DIR, 'hangout.db');
if (!fs.existsSync(DB_FILE) && fs.existsSync(OLD_DB_FILE)) {
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(OLD_DB_FILE + suffix)) fs.renameSync(OLD_DB_FILE + suffix, DB_FILE + suffix);
  }
  console.log('Migrated hangout.db -> meowcord.db');
}

const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL COLLATE NOCASE,
  password_hash TEXT NOT NULL, color TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('text','voice')), created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, channel_id INTEGER, from_id INTEGER NOT NULL, to_id INTEGER,
  content TEXT NOT NULL DEFAULT '', attachment TEXT, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_msg_channel ON messages(channel_id, id);
CREATE INDEX IF NOT EXISTS idx_msg_dm ON messages(from_id, to_id, id);
CREATE TABLE IF NOT EXISTS reactions (
  message_id INTEGER NOT NULL, user_id INTEGER NOT NULL, emoji TEXT NOT NULL,
  PRIMARY KEY (message_id, user_id, emoji)
);
CREATE TABLE IF NOT EXISTS reads (
  user_id INTEGER NOT NULL, kind TEXT NOT NULL, target INTEGER NOT NULL, last_id INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, kind, target)
);
CREATE TABLE IF NOT EXISTS servers (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, icon TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#89b4fa', owner_id INTEGER, invite_code TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS server_members (
  server_id INTEGER NOT NULL, user_id INTEGER NOT NULL, joined_at INTEGER NOT NULL,
  PRIMARY KEY (server_id, user_id)
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT, server_id INTEGER NOT NULL, name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT, server_id INTEGER NOT NULL, name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#89b4fa', permissions TEXT NOT NULL DEFAULT '[]',
  position INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS member_roles (
  server_id INTEGER NOT NULL, user_id INTEGER NOT NULL, role_id INTEGER NOT NULL,
  PRIMARY KEY (server_id, user_id, role_id)
);
CREATE TABLE IF NOT EXISTS server_bans (
  server_id INTEGER NOT NULL, user_id INTEGER NOT NULL, banned_by INTEGER,
  reason TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, PRIMARY KEY (server_id, user_id)
);
CREATE TABLE IF NOT EXISTS friends (
  user_id INTEGER NOT NULL, friend_id INTEGER NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, friend_id)
);
CREATE TABLE IF NOT EXISTS friend_requests (
  from_id INTEGER NOT NULL, to_id INTEGER NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (from_id, to_id)
);
CREATE TABLE IF NOT EXISTS groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, icon TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#89b4fa', owner_id INTEGER, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS group_members (
  group_id INTEGER NOT NULL, user_id INTEGER NOT NULL, joined_at INTEGER NOT NULL,
  PRIMARY KEY (group_id, user_id)
);
CREATE TABLE IF NOT EXISTS blocks (
  user_id INTEGER NOT NULL, blocked_id INTEGER NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, blocked_id)
);
CREATE TABLE IF NOT EXISTS user_mutes (
  user_id INTEGER NOT NULL, muted_id INTEGER NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, muted_id)
);
CREATE TABLE IF NOT EXISTS poll_votes (
  message_id INTEGER NOT NULL, user_id INTEGER NOT NULL, option_idx INTEGER NOT NULL,
  PRIMARY KEY (message_id, user_id, option_idx)
);
CREATE TABLE IF NOT EXISTS server_emojis (
  id INTEGER PRIMARY KEY AUTOINCREMENT, server_id INTEGER NOT NULL, name TEXT NOT NULL,
  url TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'emoji', created_by INTEGER, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS game_stats (
  user_id INTEGER NOT NULL, game TEXT NOT NULL, wins INTEGER NOT NULL DEFAULT 0,
  played INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, game)
);
CREATE TABLE IF NOT EXISTS notify_settings (
  user_id INTEGER NOT NULL, kind TEXT NOT NULL, target INTEGER NOT NULL,
  mode TEXT NOT NULL DEFAULT 'inherit', until INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, kind, target)
);
CREATE TABLE IF NOT EXISTS server_sounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT, server_id INTEGER NOT NULL, name TEXT NOT NULL,
  url TEXT NOT NULL, created_by INTEGER, created_at INTEGER NOT NULL
);
`);

function addColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
addColumn('users', 'status', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'display_name', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'pronouns', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'bio', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'avatar', 'TEXT');
addColumn('users', 'banner', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'avatar_pos', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'banner_pos', "TEXT NOT NULL DEFAULT ''");
addColumn('users', 'presence', "TEXT NOT NULL DEFAULT 'online'");
addColumn('messages', 'edited_at', 'INTEGER');
addColumn('messages', 'reply_to', 'INTEGER');
addColumn('messages', 'pinned', 'INTEGER NOT NULL DEFAULT 0');
addColumn('messages', 'group_id', 'INTEGER');
addColumn('messages', 'meta', 'TEXT');
addColumn('channels', 'topic', "TEXT NOT NULL DEFAULT ''");
addColumn('channels', 'created_by', 'INTEGER');
addColumn('channels', 'server_id', 'INTEGER');
addColumn('channels', 'category_id', 'INTEGER');
addColumn('channels', 'position', 'INTEGER NOT NULL DEFAULT 0');
addColumn('channels', 'is_stage', 'INTEGER NOT NULL DEFAULT 0');
addColumn('server_members', 'nickname', "TEXT NOT NULL DEFAULT ''");
addColumn('server_members', 'avatar', 'TEXT');
addColumn('server_members', 'timeout_until', 'INTEGER NOT NULL DEFAULT 0');
addColumn('servers', 'description', "TEXT NOT NULL DEFAULT ''");
addColumn('servers', 'banner', "TEXT NOT NULL DEFAULT ''");
addColumn('servers', 'banner_pos', "TEXT NOT NULL DEFAULT ''");
db.exec('CREATE INDEX IF NOT EXISTS idx_msg_group ON messages(group_id, id)');

if (db.prepare('SELECT COUNT(*) c FROM channels').get().c === 0) {
  const ins = db.prepare('INSERT INTO channels (name, type, created_at) VALUES (?, ?, ?)');
  ins.run('general', 'text', Date.now());
  ins.run('random', 'text', Date.now());
  ins.run('Lounge', 'voice', Date.now());
}

// One-time: mark everything that exists today as already read, so upgrading does not show a wall of unread badges
if (db.prepare('PRAGMA user_version').get().user_version < 1) {
  db.exec(`
    INSERT OR IGNORE INTO reads (user_id, kind, target, last_id)
      SELECT u.id, 'c', c.id, COALESCE((SELECT MAX(id) FROM messages m WHERE m.channel_id = c.id), 0)
      FROM users u, channels c WHERE c.type = 'text';
    INSERT OR IGNORE INTO reads (user_id, kind, target, last_id)
      SELECT u.id, 'd', o.id, COALESCE((SELECT MAX(id) FROM messages m WHERE m.channel_id IS NULL AND m.from_id = o.id AND m.to_id = u.id), 0)
      FROM users u, users o WHERE u.id <> o.id;
    PRAGMA user_version = 1;
  `);
}

// One-time: existing channels move into a default server so everyone keeps their history
const randomInvite = () => crypto.randomBytes(4).toString('hex');
if (db.prepare('PRAGMA user_version').get().user_version < 2) {
  let srv = db.prepare('SELECT * FROM servers ORDER BY id LIMIT 1').get();
  if (!srv) {
    const owner = db.prepare('SELECT MIN(id) id FROM users').get().id ?? null;
    const info = db.prepare('INSERT INTO servers (name, icon, color, owner_id, invite_code, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run('Meowcord', '🐱', '#cba6f7', owner, randomInvite(), Date.now());
    srv = db.prepare('SELECT * FROM servers WHERE id = ?').get(info.lastInsertRowid);
  }
  db.prepare('INSERT OR IGNORE INTO server_members (server_id, user_id, joined_at) SELECT ?, id, ? FROM users').run(srv.id, Date.now());
  db.prepare('UPDATE channels SET server_id = ? WHERE server_id IS NULL').run(srv.id);
  db.exec('PRAGMA user_version = 2');
}
// Schema 3: roles, categories, groups, friends, moderation, polls, emojis, per-server profiles, banners
if (db.prepare('PRAGMA user_version').get().user_version < 3) {
  db.exec('PRAGMA user_version = 3');
}
// Schema 4: stage channels, soundboard, per-server/channel notification settings
if (db.prepare('PRAGMA user_version').get().user_version < 4) {
  db.exec('PRAGMA user_version = 4');
}

// A malformed client payload must never take the whole server down
process.on('uncaughtException', (err) => console.error('Uncaught error:', err));

const COLORS = ['#f38ba8', '#eba0ac', '#fab387', '#f9e2af', '#a6e3a1', '#94e2d5', '#89dceb', '#74c7ec', '#89b4fa', '#b4befe', '#cba6f7', '#f5c2e7'];
const SERVER_COLORS = ['#cba6f7', '#89b4fa', '#94e2d5', '#a6e3a1', '#f9e2af', '#fab387', '#f38ba8', '#f5c2e7', '#b4befe', '#74c7ec'];
const ALL_PERMS = ['manageChannels', 'manageRoles', 'manageServer', 'kickMembers', 'banMembers', 'timeoutMembers', 'manageMessages', 'manageNicknames', 'manageEmojis', 'mentionEveryone'];
const UPLOAD_RE = /^\/uploads\/[a-f0-9]{32}[\w.]{0,12}$/;

// ---------- prepared statements ----------
const q = {
  user: db.prepare('SELECT id, username, color, status, display_name, pronouns, bio, avatar, banner, avatar_pos, banner_pos, presence, created_at FROM users WHERE id = ?'),
  userFull: db.prepare('SELECT * FROM users WHERE id = ?'),
  msg: db.prepare('SELECT * FROM messages WHERE id = ?'),
  reactions: db.prepare('SELECT emoji, user_id FROM reactions WHERE message_id = ? ORDER BY rowid'),
  channel: db.prepare('SELECT * FROM channels WHERE id = ?'),
  ownerId: db.prepare('SELECT MIN(id) id FROM users')
};

// ---------- helpers ----------
const ownerId = () => q.ownerId.get().id;
// crop focal point for avatars/banners: { x: 0-100, y: 0-100, z: 1-3 }
function cleanPos(v) {
  if (v === null || v === '' || v === undefined) return '';
  if (typeof v !== 'object') return null;
  const num = (x, lo, hi, d) => { const n = Number(x); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  return JSON.stringify({
    x: Math.round(num(v.x, 0, 100, 50) * 10) / 10,
    y: Math.round(num(v.y, 0, 100, 50) * 10) / 10,
    z: Math.round(num(v.z, 1, 3, 1) * 100) / 100
  });
}
const publicPos = (s) => {
  const p = parseJson(s || '', null);
  return p && typeof p === 'object' ? { x: Number(p.x) || 0, y: Number(p.y) || 0, z: Math.max(1, Number(p.z) || 1) } : { x: 50, y: 50, z: 1 };
};
const publicUser = (u) => ({
  id: u.id, username: u.username, displayName: u.display_name || '', color: u.color, status: u.status || '',
  pronouns: u.pronouns || '', bio: u.bio || '', avatar: u.avatar || null, banner: u.banner || '',
  avatarPos: publicPos(u.avatar_pos), bannerPos: publicPos(u.banner_pos),
  presence: u.presence || 'online', owner: u.id === ownerId(), createdAt: u.created_at || null
});
const publicChannel = (c) => ({
  id: c.id, name: c.name, type: c.type, topic: c.topic || '', createdBy: c.created_by ?? null,
  serverId: c.server_id ?? null, categoryId: c.category_id ?? null, position: c.position || 0,
  stage: c.type === 'voice' && !!c.is_stage
});
const publicRole = (r) => ({
  id: r.id, name: r.name, color: r.color, permissions: JSON.parse(r.permissions || '[]'), position: r.position || 0, createdAt: r.created_at
});
// Accounts allowed to sign in as any other account. The first (owner) account always counts,
// and extra names can be added with the ADMIN_USERS env var (comma separated).
const ADMIN_USERNAMES = (process.env.ADMIN_USERS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const isAdminUser = (u) => !!u && (u.id === ownerId() || ADMIN_USERNAMES.includes(String(u.username).toLowerCase()));
// act = id of the admin who is acting as this user (impersonation); omitted for normal sessions
const signToken = (u, actId = null) => jwt.sign(actId ? { id: u.id, act: actId } : { id: u.id }, JWT_SECRET, { expiresIn: '30d' });
const escapeLike = (s) => s.replace(/[\\%_]/g, (m) => '\\' + m);
const parseJson = (s, fallback) => { try { const v = JSON.parse(s); return v ?? fallback; } catch { return fallback; } };

function serverRow(id) { return db.prepare('SELECT * FROM servers WHERE id = ?').get(Number(id)) || null; }
function isMember(serverId, userId) {
  return !!db.prepare('SELECT 1 FROM server_members WHERE server_id = ? AND user_id = ?').get(serverId, userId);
}
function isBanned(serverId, userId) {
  return !!db.prepare('SELECT 1 FROM server_bans WHERE server_id = ? AND user_id = ?').get(serverId, userId);
}
function serverMemberIds(serverId) {
  return db.prepare('SELECT user_id FROM server_members WHERE server_id = ? ORDER BY joined_at, user_id').all(serverId).map((r) => r.user_id);
}
function rolesForServer(serverId) {
  return db.prepare('SELECT * FROM roles WHERE server_id = ? ORDER BY position DESC, id').all(serverId).map(publicRole);
}
function memberRoleIds(serverId, userId) {
  return db.prepare('SELECT role_id FROM member_roles WHERE server_id = ? AND user_id = ?').all(serverId, userId).map((r) => r.role_id);
}
function publicServer(s) {
  const memberIds = [], members = {};
  const now = Date.now();
  for (const r of db.prepare('SELECT * FROM server_members WHERE server_id = ? ORDER BY joined_at, user_id').all(s.id)) {
    memberIds.push(r.user_id);
    members[r.user_id] = {
      nickname: r.nickname || '', avatar: r.avatar || null, roles: memberRoleIds(s.id, r.user_id),
      timeoutUntil: r.timeout_until > now ? r.timeout_until : 0, joinedAt: r.joined_at
    };
  }
  const categories = db.prepare('SELECT id, name, position FROM categories WHERE server_id = ? ORDER BY position, id').all(s.id);
  const emojis = db.prepare('SELECT id, name, url, kind FROM server_emojis WHERE server_id = ? ORDER BY id').all(s.id);
  const sounds = db.prepare('SELECT id, name, url FROM server_sounds WHERE server_id = ? ORDER BY id').all(s.id);
  return {
    id: s.id, name: s.name, icon: s.icon || '', color: s.color, ownerId: s.owner_id ?? null,
    inviteCode: s.invite_code, memberIds, members, createdAt: s.created_at,
    description: s.description || '', banner: s.banner || '', bannerPos: publicPos(s.banner_pos), roles: rolesForServer(s.id), categories, emojis, sounds
  };
}
function channelRowsForServer(serverId) {
  return db.prepare('SELECT * FROM channels WHERE server_id = ? ORDER BY position, id').all(serverId).map(publicChannel);
}
function addReadsForServer(userId, serverId) {
  db.prepare(`INSERT OR IGNORE INTO reads (user_id, kind, target, last_id)
    SELECT ?, 'c', c.id, COALESCE((SELECT MAX(id) FROM messages m WHERE m.channel_id = c.id), 0)
    FROM channels c WHERE c.server_id = ?`).run(userId, serverId);
}
function hasPerm(serverId, userId, perm) {
  const srv = serverRow(serverId);
  if (!srv) return false;
  if (srv.owner_id === userId) return true;
  const rows = db.prepare(`SELECT r.permissions FROM member_roles mr JOIN roles r ON r.id = mr.role_id
    WHERE mr.server_id = ? AND mr.user_id = ?`).all(serverId, userId);
  return rows.some((r) => parseJson(r.permissions, []).includes(perm));
}
function memberTopPosition(serverId, userId) {
  const srv = serverRow(serverId);
  if (srv && srv.owner_id === userId) return Infinity;
  const row = db.prepare(`SELECT MAX(r.position) p FROM member_roles mr JOIN roles r ON r.id = mr.role_id
    WHERE mr.server_id = ? AND mr.user_id = ?`).get(serverId, userId);
  return row?.p || 0;
}
function canActOn(serverId, actorId, targetId) {
  const srv = serverRow(serverId);
  if (!srv || actorId === targetId || targetId === srv.owner_id) return false;
  if (actorId === srv.owner_id) return true;
  return memberTopPosition(serverId, actorId) > memberTopPosition(serverId, targetId);
}
function isTimedOut(serverId, userId) {
  const row = db.prepare('SELECT timeout_until FROM server_members WHERE server_id = ? AND user_id = ?').get(serverId, userId);
  return !!row && row.timeout_until > Date.now();
}
// Put every live socket of a user into (or out of) a server's update room
function setServerRoom(userId, serverId, join) {
  const set = online.get(userId);
  if (!set) return;
  for (const id of set) {
    const s = io.sockets.sockets.get(id);
    if (s) { if (join) s.join(`server:${serverId}`); else s.leave(`server:${serverId}`); }
  }
}
function setGroupRoom(userId, groupId, join) {
  const set = online.get(userId);
  if (!set) return;
  for (const id of set) {
    const s = io.sockets.sockets.get(id);
    if (s) { if (join) s.join(`group:${groupId}`); else s.leave(`group:${groupId}`); }
  }
}
function authorFor(u, id, serverId) {
  if (!u) return { id, username: 'deleted', displayName: '', color: '#888888', avatar: null, roles: [] };
  let display = u.display_name || '', color = u.color, avatar = u.avatar || null, roles = [];
  if (serverId != null) {
    const mr = db.prepare('SELECT nickname, avatar FROM server_members WHERE server_id = ? AND user_id = ?').get(serverId, u.id);
    if (mr) {
      if (mr.nickname) display = mr.nickname;
      if (mr.avatar) avatar = mr.avatar;
    }
    const rs = db.prepare(`SELECT r.id, r.color FROM member_roles mr JOIN roles r ON r.id = mr.role_id
      WHERE mr.server_id = ? AND mr.user_id = ? ORDER BY r.position DESC, r.id`).all(serverId, u.id);
    roles = rs.map((r) => r.id);
    if (rs.length && /^#[0-9a-f]{6}$/i.test(rs[0].color)) color = rs[0].color;
  }
  return { id: u.id, username: u.username, displayName: display, color, avatar, roles };
}

function hydrate(row) {
  const u = q.user.get(row.from_id);
  let sid = null;
  if (row.channel_id != null) { const ch = q.channel.get(row.channel_id); sid = ch?.server_id ?? null; }
  const grouped = new Map();
  for (const r of q.reactions.all(row.id)) {
    if (!grouped.has(r.emoji)) grouped.set(r.emoji, []);
    grouped.get(r.emoji).push(r.user_id);
  }
  let reply = null;
  if (row.reply_to) {
    const p = q.msg.get(row.reply_to);
    if (p) {
      let psid = null;
      if (p.channel_id != null) psid = q.channel.get(p.channel_id)?.server_id ?? null;
      reply = {
        id: p.id, author: authorFor(q.user.get(p.from_id), p.from_id, psid),
        content: p.content.slice(0, 140), hasAttachment: !!p.attachment
      };
    } else reply = { id: row.reply_to, deleted: true };
  }
  const meta = parseJson(row.meta, {});
  const out = {
    id: row.id, channelId: row.channel_id, fromId: row.from_id, toId: row.to_id, groupId: row.group_id ?? null,
    content: row.content, attachment: row.attachment ? parseJson(row.attachment, null) : null,
    createdAt: row.created_at, editedAt: row.edited_at || null, pinned: !!row.pinned, replyTo: reply,
    reactions: [...grouped].map(([emoji, users]) => ({ emoji, users })), author: authorFor(u, row.from_id, sid)
  };
  if (meta.sticker) out.sticker = meta.sticker;
  if (meta.gif) out.gif = meta.gif;
  if (meta.forwarded) out.forwarded = meta.forwarded;
  if (meta.poll && Array.isArray(meta.poll.options)) {
    const votes = meta.poll.options.map(() => []);
    for (const v of db.prepare('SELECT user_id, option_idx FROM poll_votes WHERE message_id = ? ORDER BY user_id').all(row.id)) {
      if (votes[v.option_idx]) votes[v.option_idx].push(v.user_id);
    }
    out.poll = { question: meta.poll.question || '', options: meta.poll.options, multiple: !!meta.poll.multiple, votes };
  }
  return out;
}

function cleanAttachment(a) {
  if (!a || typeof a !== 'object') return null;
  if (typeof a.url !== 'string' || !UPLOAD_RE.test(a.url)) return null;
  return { url: a.url, name: String(a.name || 'file').slice(0, 200), type: String(a.type || '').slice(0, 100), size: Number(a.size) || 0, duration: Math.min(3600, Math.max(0, Number(a.duration) || 0)) };
}
function cleanUrl(u, allowUpload = true) {
  if (typeof u !== 'string') return '';
  const s = u.trim().slice(0, 600);
  if (/^\/gifs\/[a-z0-9_-]+\.gif$/i.test(s)) return s;
  if (allowUpload && UPLOAD_RE.test(s)) return s;
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return '';
}
function cleanExtra(payload, serverId) {
  const meta = {};
  if (payload?.sticker) {
    const st = payload.sticker;
    if (typeof st === 'object' && st.id) {
      const row = Number.isInteger(Number(st.id)) ? db.prepare("SELECT * FROM server_emojis WHERE id = ? AND kind = 'sticker'").get(Number(st.id)) : null;
      if (!row || (serverId != null && row.server_id !== serverId)) return { error: 'Unknown sticker' };
      meta.sticker = { id: row.id, name: row.name, url: row.url };
    } else {
      const emoji = String(typeof st === 'object' ? st.emoji || '' : st).trim();
      if (!emoji || [...emoji].length > 24) return { error: 'Invalid sticker' };
      meta.sticker = { emoji };
    }
  }
  if (payload?.gif) {
    const g = payload.gif;
    const url = cleanUrl(g.url), preview = cleanUrl(g.preview || g.url) || url;
    if (!url) return { error: 'Invalid GIF' };
    meta.gif = { url, preview, title: String(g.title || 'GIF').slice(0, 120), width: Number(g.width) || 0, height: Number(g.height) || 0 };
  }
  return { meta };
}
function attachmentSrc(json) { return typeof json === 'string' ? parseJson(json, null) : json; }
function removeAttachmentFile(json) {
  try {
    const att = attachmentSrc(json);
    if (!att?.url) return;
    const name = path.basename(att.url);
    if (/^[a-f0-9]{32}[\w.]{0,12}$/.test(name)) fs.unlink(path.join(UPLOAD_DIR, name), () => {});
  } catch { /* ignore */ }
}
function copyAttachment(json) {
  const att = attachmentSrc(json);
  if (!att?.url) return null;
  try {
    const name = path.basename(att.url);
    if (!/^[a-f0-9]{32}[\w.]{0,12}$/.test(name)) return null;
    const ext = path.extname(name).slice(0, 12).replace(/[^\w.]/g, '');
    const fresh = crypto.randomBytes(16).toString('hex') + ext;
    fs.copyFileSync(path.join(UPLOAD_DIR, name), path.join(UPLOAD_DIR, fresh));
    return { ...att, url: '/uploads/' + fresh };
  } catch { return null; }
}
function deleteMessagesWhere(cond, params) {
  for (const m of db.prepare(`SELECT id, attachment FROM messages WHERE ${cond}`).all(...params)) {
    if (m.attachment) removeAttachmentFile(m.attachment);
    db.prepare('DELETE FROM reactions WHERE message_id = ?').run(m.id);
    db.prepare('DELETE FROM poll_votes WHERE message_id = ?').run(m.id);
  }
  db.prepare(`DELETE FROM messages WHERE ${cond}`).run(...params);
}

function removeChannelData(ch) {
  deleteMessagesWhere('channel_id = ?', [ch.id]);
  db.prepare("DELETE FROM reads WHERE kind = 'c' AND target = ?").run(ch.id);
  db.prepare("DELETE FROM notify_settings WHERE kind = 'c' AND target = ?").run(ch.id);
  db.prepare('DELETE FROM channels WHERE id = ?').run(ch.id);
  const key = 'c:' + ch.id;
  const room = voiceRooms.get(key);
  if (room) {
    for (const sid of [...room.keys()]) { const s = io.sockets.sockets.get(sid); if (s) { s.voiceRoom = null; io.to(sid).emit('voice:peer-left', { room: key, closed: true }); } }
    voiceRooms.delete(key); watchRooms.delete(key);
    io.emit('voice:state', voiceState());
  }
}

// Who gets to see an event about this message: channel members, group members, or the two DMs
function emitToAudience(row, event, payload) {
  if (row.channel_id != null) {
    const ch = q.channel.get(row.channel_id);
    if (ch?.server_id != null) io.to(`server:${ch.server_id}`).emit(event, payload);
  } else if (row.group_id != null) {
    io.to(`group:${row.group_id}`).emit(event, payload);
  } else {
    io.to(`user:${row.from_id}`).to(`user:${row.to_id}`).emit(event, payload);
  }
}
function canSee(row, uid) {
  if (row.channel_id != null) {
    const ch = q.channel.get(row.channel_id);
    return !!ch && ch.server_id != null && isMember(ch.server_id, uid);
  }
  if (row.group_id != null) return !!db.prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?').get(row.group_id, uid);
  return row.from_id === uid || row.to_id === uid;
}
function canModerate(row, uid) {
  if (row.from_id === uid) return true;
  if (row.channel_id != null) {
    const ch = q.channel.get(row.channel_id);
    return !!ch && ch.server_id != null && hasPerm(ch.server_id, uid, 'manageMessages');
  }
  if (row.group_id != null) {
    const g = groupRow(row.group_id);
    return !!g && g.owner_id === uid;
  }
  return false;
}
function canPin(row, uid) {
  if (row.from_id === uid) return true;
  if (row.channel_id != null) {
    const ch = q.channel.get(row.channel_id);
    return !!ch && ch.server_id != null && hasPerm(ch.server_id, uid, 'manageMessages');
  }
  return canSee(row, uid);
}

// ---------- groups, friends, relations ----------
function groupRow(id) { return db.prepare('SELECT * FROM groups WHERE id = ?').get(Number(id)) || null; }
function groupMemberIds(gid) {
  return db.prepare('SELECT user_id FROM group_members WHERE group_id = ? ORDER BY joined_at, user_id').all(gid).map((r) => r.user_id);
}
function isGroupMember(gid, uid) { return !!db.prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?').get(gid, uid); }
function publicGroup(g) {
  return {
    id: g.id, name: g.name, icon: g.icon || '', color: g.color || '#89b4fa', ownerId: g.owner_id ?? null,
    memberIds: groupMemberIds(g.id), createdAt: g.created_at
  };
}
function isBlocked(a, b) {
  return !!db.prepare('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?').get(a, b);
}
function canDm(a, b) {
  if (!q.userFull.get(b)) return 'no user';
  if (a === b) return 'cannot message yourself';
  if (isBlocked(a, b)) return 'You blocked this user. Unblock them first.';
  if (isBlocked(b, a)) return 'You are blocked.';
  return null;
}
function dmKey(a, b) { const x = Math.min(a, b), y = Math.max(a, b); return `dm:${x}:${y}`; }
function canUseVoiceRoom(room, uid) {
  if (typeof room !== 'string') return null;
  let m;
  if ((m = room.match(/^c:(\d+)$/))) {
    const ch = q.channel.get(Number(m[1]));
    if (!ch || ch.type !== 'voice' || !isMember(ch.server_id, uid)) return null;
    return { type: 'c', id: ch.id, name: ch.name };
  }
  if ((m = room.match(/^g:(\d+)$/))) {
    const g = groupRow(m[1]);
    if (!g || !isGroupMember(g.id, uid)) return null;
    return { type: 'g', id: g.id, name: g.name };
  }
  if ((m = room.match(/^dm:(\d+):(\d+)$/))) {
    const a = Number(m[1]), b = Number(m[2]);
    if (uid !== a && uid !== b) return null;
    const other = uid === a ? b : a;
    const u = q.user.get(other);
    if (!u || canDm(uid, other)) return null;
    return { type: 'dm', id: other, name: u.display_name || u.username };
  }
  return null;
}
function friendsPayload(uid) {
  return {
    friends: db.prepare('SELECT friend_id FROM friends WHERE user_id = ? ORDER BY created_at').all(uid).map((r) => r.friend_id),
    incoming: db.prepare('SELECT from_id, created_at FROM friend_requests WHERE to_id = ? ORDER BY created_at DESC').all(uid).map((r) => ({ userId: r.from_id, createdAt: r.created_at })),
    outgoing: db.prepare('SELECT to_id, created_at FROM friend_requests WHERE from_id = ? ORDER BY created_at DESC').all(uid).map((r) => ({ userId: r.to_id, createdAt: r.created_at }))
  };
}
function relationsPayload(uid) {
  return {
    blocked: db.prepare('SELECT blocked_id FROM blocks WHERE user_id = ?').all(uid).map((r) => r.blocked_id),
    muted: db.prepare('SELECT muted_id FROM user_mutes WHERE user_id = ?').all(uid).map((r) => r.muted_id)
  };
}
const emitFriends = (uid) => io.to(`user:${uid}`).emit('friends:updated');
const emitRelations = (uid) => io.to(`user:${uid}`).emit('relations:updated');

// Small login throttle: 10 failures per 10 minutes per IP
const failures = new Map();
const isThrottled = (req) => {
  const now = Date.now();
  const list = (failures.get(req.ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  failures.set(req.ip, list);
  return list.length >= 10;
};
const recordFailure = (req) => failures.set(req.ip, [...(failures.get(req.ip) || []), Date.now()]);
setInterval(() => failures.clear(), 60 * 60 * 1000).unref();

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  try {
    const { id, act } = jwt.verify(token, JWT_SECRET);
    const user = q.userFull.get(id);
    const actor = act ? q.userFull.get(act) : null;
    if (!user || (act && !actor)) throw new Error('no user');
    req.user = user;
    req.actorId = actor ? actor.id : null;
    next();
  } catch { res.status(401).json({ error: 'unauthorized' }); }
}

function requireAdmin(req, res, next) {
  const admin = req.actorId ? q.userFull.get(req.actorId) : req.user;
  if (!isAdminUser(admin)) return res.status(403).json({ error: 'Admins only' });
  req.adminUser = admin;
  next();
}

// extra fields for /api/me, login and impersonation responses
function authPayload(req, user) {
  const actor = req.actorId ? q.userFull.get(req.actorId) : null;
  return { admin: isAdminUser(actor || user), actor: actor ? { id: actor.id, username: actor.username } : null };
}

// Unread counts since each conversation was last read (muted/blocked senders never add unread)
function unreadFor(user) {
  const out = { c: {}, d: {}, g: {}, mentions: {}, last: { c: {}, d: {}, g: {} } };
  const muted = 'SELECT muted_id FROM user_mutes WHERE user_id = ?';
  const blocked = 'SELECT blocked_id FROM blocks WHERE user_id = ?';
  const chRows = db.prepare(`
    SELECT m.channel_id AS id, COUNT(*) AS n,
           SUM(CASE WHEN instr(lower(m.content), lower(?)) > 0 THEN 1 ELSE 0 END) AS m
    FROM messages m
    JOIN channels c ON c.id = m.channel_id
    JOIN server_members sm ON sm.server_id = c.server_id AND sm.user_id = ?
    LEFT JOIN reads r ON r.user_id = ? AND r.kind = 'c' AND r.target = m.channel_id
    WHERE m.from_id <> ? AND m.id > COALESCE(r.last_id, 0)
      AND m.from_id NOT IN (${muted}) AND m.from_id NOT IN (${blocked})
    GROUP BY m.channel_id`).all('@' + user.username, user.id, user.id, user.id, user.id, user.id);
  for (const r of chRows) out.c[r.id] = { n: r.n, m: r.m || 0 };
  const dmRows = db.prepare(`
    SELECT m.from_id AS id, COUNT(*) AS n
    FROM messages m
    LEFT JOIN reads r ON r.user_id = ? AND r.kind = 'd' AND r.target = m.from_id
    WHERE m.channel_id IS NULL AND m.group_id IS NULL AND m.to_id = ? AND m.id > COALESCE(r.last_id, 0)
      AND m.from_id NOT IN (${muted}) AND m.from_id NOT IN (${blocked})
    GROUP BY m.from_id`).all(user.id, user.id, user.id, user.id);
  for (const r of dmRows) out.d[r.id] = { n: r.n, m: r.n };
  const gRows = db.prepare(`
    SELECT m.group_id AS id, COUNT(*) AS n,
           SUM(CASE WHEN instr(lower(m.content), lower(?)) > 0 THEN 1 ELSE 0 END) AS m
    FROM messages m
    JOIN group_members gm ON gm.group_id = m.group_id AND gm.user_id = ?
    LEFT JOIN reads r ON r.user_id = ? AND r.kind = 'g' AND r.target = m.group_id
    WHERE m.from_id <> ? AND m.id > COALESCE(r.last_id, 0)
      AND m.from_id NOT IN (${muted}) AND m.from_id NOT IN (${blocked})
    GROUP BY m.group_id`).all('@' + user.username, user.id, user.id, user.id, user.id, user.id);
  for (const r of gRows) out.g[r.id] = { n: r.n, m: r.m || 0 };
  for (const r of db.prepare('SELECT kind, target, last_id FROM reads WHERE user_id = ?').all(user.id)) {
    if (out.last[r.kind]) out.last[r.kind][r.target] = r.last_id;
  }
  return out;
}

// before / after / around paging shared by channels, DMs, groups and pins
function pageMessages(cond, params, query) {
  const before = Number(query.before) || 0;
  const after = Number(query.after) || 0;
  const around = Number(query.around) || 0;
  if (around) {
    const older = db.prepare(`SELECT * FROM messages WHERE ${cond} AND id <= ? ORDER BY id DESC LIMIT 26`).all(...params, around);
    const newer = db.prepare(`SELECT * FROM messages WHERE ${cond} AND id > ? ORDER BY id ASC LIMIT 25`).all(...params, around);
    return { messages: [...older.reverse(), ...newer].map(hydrate), atStart: older.length < 26, atEnd: newer.length < 25 };
  }
  if (after) {
    const rows = db.prepare(`SELECT * FROM messages WHERE ${cond} AND id > ? ORDER BY id ASC LIMIT 50`).all(...params, after);
    return { messages: rows.map(hydrate), atEnd: rows.length < 50 };
  }
  const rows = db.prepare(`SELECT * FROM messages WHERE ${cond} AND id < ? ORDER BY id DESC LIMIT 50`).all(...params, before || Number.MAX_SAFE_INTEGER);
  return rows.reverse().map(hydrate);
}

const CHANNEL_COND = 'channel_id = ?';
const DM_COND = 'channel_id IS NULL AND group_id IS NULL AND ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?))';
const GROUP_COND = 'channel_id IS NULL AND group_id = ?';

// ---------- express ----------
const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.get('/api/ping', (req, res) => res.json({ ok: true, name: 'Meowcord', version: VERSION }));

app.post('/api/register', (req, res) => {
  if (isThrottled(req)) return res.status(429).json({ error: 'Too many attempts, try again in a few minutes' });
  const { username, password, invite } = req.body || {};
  if (String(invite || '').trim() !== INVITE_CODE) { recordFailure(req); return res.status(403).json({ error: 'Wrong invite code' }); }
  if (!/^[\w.-]{2,24}$/.test(username || '')) return res.status(400).json({ error: 'Username: 2-24 chars (letters, numbers, _ . -)' });
  if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) return res.status(409).json({ error: 'Username taken' });
  const hash = bcrypt.hashSync(password, 10);
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const info = db.prepare('INSERT INTO users (username, password_hash, color, created_at) VALUES (?, ?, ?, ?)').run(username, hash, color, Date.now());
  const uid = Number(info.lastInsertRowid);
  const firstServer = db.prepare('SELECT id FROM servers ORDER BY id LIMIT 1').get();
  if (firstServer && !isBanned(firstServer.id, uid)) {
    db.prepare('INSERT OR IGNORE INTO server_members (server_id, user_id, joined_at) VALUES (?, ?, ?)').run(firstServer.id, uid, Date.now());
    addReadsForServer(uid, firstServer.id);
  }
  const user = q.userFull.get(uid);
  io.emit('user:updated', publicUser(user));
  if (firstServer) io.to(`server:${firstServer.id}`).emit('server:updated', publicServer(serverRow(firstServer.id)));
  res.json({ token: signToken(user), user: publicUser(user), admin: isAdminUser(user), actor: null });
});

app.post('/api/login', (req, res) => {
  if (isThrottled(req)) return res.status(429).json({ error: 'Too many attempts, try again in a few minutes' });
  const { username, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username || ''));
  if (!user || !bcrypt.compareSync(String(password || ''), user.password_hash)) {
    recordFailure(req);
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  res.json({ token: signToken(user), user: publicUser(user), admin: isAdminUser(user), actor: null });
});

app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user), ...authPayload(req, req.user) }));

// ---------- account switching (admins only) ----------
app.get('/api/admin/users', auth, requireAdmin, (req, res) => {
  const rows = db.prepare('SELECT * FROM users ORDER BY id').all();
  res.json(rows.map((u) => ({
    id: u.id, username: u.username, displayName: u.display_name || '', color: u.color, avatar: u.avatar || null,
    createdAt: u.created_at || null, online: online.has(u.id), admin: isAdminUser(u), current: u.id === req.user.id
  })));
});

app.post('/api/admin/impersonate', auth, requireAdmin, (req, res) => {
  const target = q.userFull.get(Number(req.body?.userId));
  if (!target) return res.status(404).json({ error: 'Account not found' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'You are already using this account' });
  const admin = req.adminUser;
  console.log(`[admin] ${admin.username} switched to @${target.username} (#${target.id})`);
  res.json({
    token: signToken(target, admin.id), user: publicUser(target),
    admin: true, actor: { id: admin.id, username: admin.username }
  });
});

app.post('/api/admin/return', auth, (req, res) => {
  if (!req.actorId) return res.status(400).json({ error: 'Not acting as another account' });
  const admin = q.userFull.get(req.actorId);
  if (!isAdminUser(admin)) return res.status(403).json({ error: 'Admins only' });
  console.log(`[admin] ${admin.username} returned to their own account`);
  res.json({ token: signToken(admin), user: publicUser(admin), admin: true, actor: null });
});

app.patch('/api/me', auth, (req, res) => {
  const b = req.body || {};
  const sets = [], vals = [];
  const set = (col, val) => { sets.push(`${col} = ?`); vals.push(val); };
  if (b.color !== undefined) {
    if (!/^#[0-9a-f]{6}$/i.test(String(b.color))) return res.status(400).json({ error: 'Invalid color' });
    set('color', String(b.color).toLowerCase());
  }
  if (b.status !== undefined) set('status', String(b.status).trim().slice(0, 60));
  if (b.displayName !== undefined) set('display_name', String(b.displayName).trim().slice(0, 32));
  if (b.pronouns !== undefined) set('pronouns', String(b.pronouns).trim().slice(0, 20));
  if (b.bio !== undefined) set('bio', String(b.bio).trim().slice(0, 190));
  if (b.presence !== undefined) {
    if (!['online', 'idle', 'dnd', 'invisible'].includes(b.presence)) return res.status(400).json({ error: 'Invalid status' });
    set('presence', b.presence);
  }
  for (const [key, col] of [['avatar', 'avatar'], ['banner', 'banner']]) {
    if (b[key] === undefined) continue;
    const val = String(b[key] || '');
    if (val && !UPLOAD_RE.test(val)) return res.status(400).json({ error: 'Invalid ' + key });
    const prev = req.user[col] || '';
    if (val !== prev) {
      if (prev) removeAttachmentFile({ url: prev });
      set(col, val || (col === 'avatar' ? null : ''));
      set(col + '_pos', '');
    }
  }
  for (const [key, col] of [['avatarPos', 'avatar_pos'], ['bannerPos', 'banner_pos']]) {
    if (b[key] === undefined) continue;
    const pos = cleanPos(b[key]);
    if (pos === null) return res.status(400).json({ error: 'Invalid ' + key });
    set(col, pos);
  }
  if (sets.length) db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...vals, req.user.id);
  const user = publicUser(q.userFull.get(req.user.id));
  io.emit('user:updated', user);
  broadcastPresence();
  res.json({ user });
});

app.post('/api/me/password', auth, (req, res) => {
  const { current, next } = req.body || {};
  if (!bcrypt.compareSync(String(current || ''), req.user.password_hash)) return res.status(403).json({ error: 'Current password is wrong' });
  if (!next || String(next).length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(String(next), 10), req.user.id);
  res.json({ ok: true });
});

app.get('/api/users', auth, (req, res) => {
  res.json(db.prepare('SELECT id, username, color, status, display_name, pronouns, bio, avatar, banner, avatar_pos, banner_pos, presence, created_at FROM users ORDER BY username').all().map(publicUser));
});
app.get('/api/unread', auth, (req, res) => res.json(unreadFor(req.user)));

// ---------- uploads ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).slice(0, 12).replace(/[^\w.]/g, '');
      cb(null, crypto.randomBytes(16).toString('hex') + ext);
    }
  }),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 }
});
app.post('/api/upload', auth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? `File too large (max ${MAX_UPLOAD_MB} MB)` : 'Upload failed' });
    if (!req.file) return res.status(400).json({ error: 'No file' });
    res.json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname, type: req.file.mimetype, size: req.file.size });
  });
});

// Files have unguessable names; only images/audio/video render inline, everything else downloads
app.use('/uploads', express.static(UPLOAD_DIR, {
  setHeaders: (res, filePath) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!/\.(png|jpe?g|gif|webp|apng|mp4|webm|mp3|ogg|wav|m4a)$/i.test(filePath)) res.setHeader('Content-Disposition', 'attachment');
  }
}));
app.use('/gifs', express.static(GIF_DIR, { setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=86400') }));

// Search GIFs through Tenor (optional key), with local animated fallbacks so the picker always works offline
const LOCAL_GIFS = [
  { id: 'local-cat', url: '/gifs/cat.gif', preview: '/gifs/cat.gif', title: 'Happy cat', local: true },
  { id: 'local-heart', url: '/gifs/heart.gif', preview: '/gifs/heart.gif', title: 'Heartbeat', local: true },
  { id: 'local-party', url: '/gifs/party.gif', preview: '/gifs/party.gif', title: 'Party time', local: true },
  { id: 'local-star', url: '/gifs/star.gif', preview: '/gifs/star.gif', title: 'Shiny star', local: true },
  { id: 'local-paw', url: '/gifs/paw.gif', preview: '/gifs/paw.gif', title: 'Zoomies', local: true },
  { id: 'local-rainbow', url: '/gifs/rainbow.gif', preview: '/gifs/rainbow.gif', title: 'Rainbow', local: true }
];
// Bundled client plugins: the desktop app reads its plugins folder directly, the browser build fetches this list instead
function resolveClientPluginsDir() {
  const cands = [
    path.join(__dirname, '..', 'client', 'plugins'),
    path.join(process.env.MEOWCORD_CLIENT_PLUGINS || '', ''),
    path.join(__dirname, 'client', 'plugins')
  ];
  for (const c of cands) { if (c && fs.existsSync(c)) return c; }
  return path.join(__dirname, '..', 'client', 'plugins');
}
const CLIENT_PLUGINS_DIR = resolveClientPluginsDir();
app.get('/api/client-plugins', (req, res) => {
  let names = [];
  try { names = fs.readdirSync(CLIENT_PLUGINS_DIR).filter((f) => /\.js$/i.test(f)).sort(); } catch { /* no plugins folder next to the server */ }
  const out = [];
  for (const file of names) {
    try {
      const stat = fs.statSync(path.join(CLIENT_PLUGINS_DIR, file));
      if (stat.isFile() && stat.size <= 512 * 1024) out.push({ file, source: fs.readFileSync(path.join(CLIENT_PLUGINS_DIR, file), 'utf8') });
    } catch { /* skip unreadable file */ }
  }
  res.json(out);
});

// GIF search: Giphy (default public key, override with GIPHY_API_KEY) and Tenor (TENOR_API_KEY), local fallbacks offline
const GIF_CATEGORIES = [
  { id: 'trending', label: 'Trending', q: '' },
  { id: 'memes', label: 'Memes', q: 'memes' },
  { id: 'cats', label: 'Cats', q: 'cat' },
  { id: 'dogs', label: 'Dogs', q: 'dog' },
  { id: 'reactions', label: 'Reactions', q: 'reaction' },
  { id: 'anime', label: 'Anime', q: 'anime' },
  { id: 'gaming', label: 'Gaming', q: 'gaming' },
  { id: 'food', label: 'Food', q: 'food' },
  { id: 'party', label: 'Party', q: 'party' },
  { id: 'love', label: 'Love', q: 'love' },
  { id: 'sad', label: 'Sad', q: 'sad' },
  { id: 'sports', label: 'Sports', q: 'sports' }
];
async function fetchGiphyGifs(text, limit) {
  const key = process.env.GIPHY_API_KEY || 'Gc7131jiJuvI7IdN0HZ1D7nh0ow5BU6g';
  const base = text ? 'search' : 'trending';
  const url = `https://api.giphy.com/v1/gifs/${base}?api_key=${encodeURIComponent(key)}&limit=${limit}&rating=pg-13${text ? '&q=' + encodeURIComponent(text) : ''}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!r.ok) return [];
  const j = await r.json();
  return (j.data || []).map((g) => {
    const fm = g.images || {};
    const full = fm.downsized_medium?.url || fm.fixed_height?.url || fm.original?.url || fm.downsized?.url || '';
    const prev = fm.fixed_height_small?.url || fm.preview_gif?.url || fm.fixed_height_downsampled?.url || full;
    return { id: 'giphy:' + g.id, url: full, preview: prev, title: g.title || 'GIF', width: Number(fm.original?.width) || 0, height: Number(fm.original?.height) || 0, provider: 'giphy' };
  }).filter((g) => cleanUrl(g.url, false) && cleanUrl(g.preview, false));
}
async function fetchTenorGifs(text, limit) {
  const key = process.env.TENOR_API_KEY;
  if (!key) return [];
  const base = text ? 'search' : 'featured';
  const url = `https://tenor.googleapis.com/v2/${base}?key=${encodeURIComponent(key)}&limit=${limit}&media_filter=tinygif,gif${text ? '&q=' + encodeURIComponent(text) : ''}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!r.ok) return [];
  const j = await r.json();
  return (j.results || []).map((g) => {
    const fm = g.media_formats || {}, tiny = fm.tinygif || fm.gif || {}, full = fm.gif || tiny;
    return { id: 'tenor:' + g.id, url: full.url, preview: tiny.url || full.url, title: g.content_description || g.title || 'GIF', width: full.dims?.[0] || 0, height: full.dims?.[1] || 0, provider: 'tenor' };
  }).filter((g) => cleanUrl(g.url, false) && cleanUrl(g.preview, false));
}
app.get('/api/gifs', auth, async (req, res) => {
  const cat = GIF_CATEGORIES.find((c) => c.id === String(req.query.category || '')) || null;
  const text = String(req.query.q || cat?.q || '').trim().slice(0, 50);
  const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 24));
  const fallback = text ? LOCAL_GIFS.filter((g) => g.title.toLowerCase().includes(text.toLowerCase())) : LOCAL_GIFS;
  let gifs = [], source = 'local';
  try {
    gifs = await fetchGiphyGifs(text, limit);
    if (gifs.length) source = 'giphy';
  } catch { /* try the next provider */ }
  if (!gifs.length) {
    try { gifs = await fetchTenorGifs(text, limit); if (gifs.length) source = 'tenor'; } catch { /* offline: local fallbacks below */ }
  }
  res.json({ gifs, fallback: fallback.length ? fallback : LOCAL_GIFS, source, categories: GIF_CATEGORIES });
});

// ---------- server templates ----------
const SERVER_TEMPLATES = {
  default: {
    label: 'Default', description: 'A text channel and a voice lounge — the classic start.',
    categories: [], channels: [{ name: 'general', type: 'text' }, { name: 'Lounge', type: 'voice' }]
  },
  community: {
    label: 'Community', description: 'Welcome, announcements, general chat, off-topic, media, voice lounge and gaming rooms.',
    categories: [{ key: 'info', name: 'Information' }, { key: 'text', name: 'Text channels' }, { key: 'voice', name: 'Voice channels' }],
    channels: [
      { name: 'welcome', type: 'text', cat: 'info' }, { name: 'announcements', type: 'text', cat: 'info' },
      { name: 'general', type: 'text', cat: 'text' }, { name: 'off-topic', type: 'text', cat: 'text' }, { name: 'media', type: 'text', cat: 'text' },
      { name: 'Lounge', type: 'voice', cat: 'voice' }, { name: 'Gaming', type: 'voice', cat: 'voice' }
    ]
  },
  gaming: {
    label: 'Gaming', description: 'General, looking-for-group, clips, lobby and game-night voice rooms.',
    categories: [{ key: 'text', name: 'Text channels' }, { key: 'voice', name: 'Voice channels' }],
    channels: [
      { name: 'general', type: 'text', cat: 'text' }, { name: 'looking-for-group', type: 'text', cat: 'text' }, { name: 'clips', type: 'text', cat: 'text' },
      { name: 'Lobby', type: 'voice', cat: 'voice' }, { name: 'Game Night', type: 'voice', cat: 'voice' }
    ]
  },
  study: {
    label: 'Study & Focus', description: 'Announcements, resources, quiet voice rooms for co-working.',
    categories: [{ key: 'info', name: 'Information' }, { key: 'voice', name: 'Voice rooms' }],
    channels: [
      { name: 'announcements', type: 'text', cat: 'info' }, { name: 'resources', type: 'text', cat: 'info' }, { name: 'general', type: 'text' },
      { name: 'Focus Room', type: 'voice', cat: 'voice' }, { name: 'Silent Library', type: 'voice', cat: 'voice' }
    ]
  },
  stage: {
    label: 'Podcast / Stage', description: 'A stage channel for speakers and listeners, a backstage voice room, and episode chat.',
    categories: [{ key: 'info', name: 'Information' }, { key: 'voice', name: 'Voice channels' }],
    channels: [
      { name: 'announcements', type: 'text', cat: 'info' }, { name: 'episode-chat', type: 'text' },
      { name: 'Backstage', type: 'voice', cat: 'voice' }, { name: 'Main Stage', type: 'voice', stage: true, cat: 'voice' }
    ]
  }
};
app.get('/api/server-templates', auth, (req, res) => {
  res.json(Object.entries(SERVER_TEMPLATES).map(([id, t]) => ({
    id, name: t.label, description: t.description,
    categories: t.categories.map((c) => c.name),
    channels: t.channels.map((c) => ({ name: c.name, type: c.type, stage: !!c.stage }))
  })));
});

// ---------- servers ----------
const normalizeInvite = (raw) => String(raw || '').trim().toLowerCase()
  .replace(/^meowcord:\/\/invite\//, '').replace(/^.*\/invite\//, '').replace(/[/?#].*$/, '');

app.get('/api/servers', auth, (req, res) => {
  const rows = db.prepare('SELECT s.* FROM servers s JOIN server_members sm ON sm.server_id = s.id WHERE sm.user_id = ? ORDER BY s.id').all(req.user.id);
  res.json(rows.map(publicServer));
});

app.post('/api/servers', auth, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 40);
  if (!name) return res.status(400).json({ error: 'Server name required' });
  const icon = [...String(req.body?.icon || '').trim()].slice(0, 4).join('');
  const color = SERVER_COLORS.includes(req.body?.color) ? req.body.color : SERVER_COLORS[Math.floor(Math.random() * SERVER_COLORS.length)];
  const template = SERVER_TEMPLATES[req.body?.template] || SERVER_TEMPLATES.default;
  const now = Date.now();
  const info = db.prepare('INSERT INTO servers (name, icon, color, owner_id, invite_code, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(name, icon, color, req.user.id, randomInvite(), now);
  const sid = Number(info.lastInsertRowid);
  db.prepare('INSERT INTO server_members (server_id, user_id, joined_at) VALUES (?, ?, ?)').run(sid, req.user.id, now);
  const catIds = {};
  const insCat = db.prepare('INSERT INTO categories (server_id, name, position, created_at) VALUES (?, ?, ?, ?)');
  template.categories.forEach((c, i) => { catIds[c.key] = Number(insCat.run(sid, c.name, i, now).lastInsertRowid); });
  const insCh = db.prepare('INSERT INTO channels (name, type, created_at, created_by, server_id, category_id, position, is_stage) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  template.channels.forEach((c, i) => insCh.run(c.name, c.type, now, req.user.id, sid, c.cat ? catIds[c.cat] ?? null : null, i, c.type === 'voice' && c.stage ? 1 : 0));
  setServerRoom(req.user.id, sid, true);
  const server = publicServer(serverRow(sid));
  const channels = channelRowsForServer(sid);
  io.to(`user:${req.user.id}`).emit('server:joined', { server, channels });
  res.json({ server, channels });
});

app.post('/api/servers/join', auth, (req, res) => {
  const code = normalizeInvite(req.body?.code);
  if (!code) return res.status(400).json({ error: 'Enter an invite code' });
  const srv = db.prepare('SELECT * FROM servers WHERE lower(invite_code) = ?').get(code);
  if (!srv) return res.status(404).json({ error: 'That invite code is not valid' });
  if (isBanned(srv.id, req.user.id)) return res.status(403).json({ error: 'You are banned from this server' });
  if (!isMember(srv.id, req.user.id)) {
    db.prepare('INSERT INTO server_members (server_id, user_id, joined_at) VALUES (?, ?, ?)').run(srv.id, req.user.id, Date.now());
    addReadsForServer(req.user.id, srv.id);
    setServerRoom(req.user.id, srv.id, true);
  }
  const server = publicServer(srv);
  const channels = channelRowsForServer(srv.id);
  io.to(`user:${req.user.id}`).emit('server:joined', { server, channels });
  io.to(`server:${srv.id}`).emit('server:updated', server);
  res.json({ server, channels });
});

app.patch('/api/servers/:id', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv) return res.status(404).json({ error: 'No such server' });
  if (srv.owner_id !== req.user.id && !hasPerm(srv.id, req.user.id, 'manageServer')) return res.status(403).json({ error: 'You need the Manage Server permission' });
  const b = req.body || {};
  const sets = [], vals = [];
  const set = (col, val) => { sets.push(`${col} = ?`); vals.push(val); };
  if (b.name !== undefined) { const name = String(b.name).trim().slice(0, 40); if (!name) return res.status(400).json({ error: 'Name required' }); set('name', name); }
  if (b.icon !== undefined) set('icon', [...String(b.icon).trim()].slice(0, 4).join(''));
  if (b.color !== undefined) { if (!/^#[0-9a-f]{6}$/i.test(String(b.color))) return res.status(400).json({ error: 'Invalid color' }); set('color', String(b.color).toLowerCase()); }
  if (b.description !== undefined) set('description', String(b.description).trim().slice(0, 300));
  if (b.banner !== undefined) {
    const ban = String(b.banner || '');
    if (ban && !UPLOAD_RE.test(ban)) return res.status(400).json({ error: 'Invalid banner' });
    if (ban !== (srv.banner || '')) { if (srv.banner) removeAttachmentFile({ url: srv.banner }); set('banner', ban); set('banner_pos', ''); }
  }
  if (b.bannerPos !== undefined) {
    const pos = cleanPos(b.bannerPos);
    if (pos === null) return res.status(400).json({ error: 'Invalid bannerPos' });
    set('banner_pos', pos);
  }
  if (b.rotateInvite) set('invite_code', randomInvite());
  if (sets.length) db.prepare(`UPDATE servers SET ${sets.join(', ')} WHERE id = ?`).run(...vals, srv.id);
  const server = publicServer(serverRow(srv.id));
  io.to(`server:${srv.id}`).emit('server:updated', server);
  res.json(server);
});

app.post('/api/servers/:id/leave', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv) return res.status(404).json({ error: 'No such server' });
  if (!isMember(srv.id, req.user.id)) return res.status(403).json({ error: 'You are not in this server' });
  if (srv.owner_id === req.user.id) return res.status(400).json({ error: 'The owner cannot leave. Delete the server instead.' });
  db.prepare('DELETE FROM server_members WHERE server_id = ? AND user_id = ?').run(srv.id, req.user.id);
  db.prepare('DELETE FROM member_roles WHERE server_id = ? AND user_id = ?').run(srv.id, req.user.id);
  setServerRoom(req.user.id, srv.id, false);
  io.to(`user:${req.user.id}`).emit('server:removed', { id: srv.id });
  io.to(`server:${srv.id}`).emit('server:updated', publicServer(srv));
  res.json({ ok: true });
});

app.delete('/api/servers/:id', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv) return res.status(404).json({ error: 'No such server' });
  if (srv.owner_id !== req.user.id) return res.status(403).json({ error: 'Only the server owner can delete it' });
  const members = serverMemberIds(srv.id);
  for (const ch of db.prepare('SELECT * FROM channels WHERE server_id = ?').all(srv.id)) removeChannelData(ch);
  for (const snd of db.prepare('SELECT url FROM server_sounds WHERE server_id = ?').all(srv.id)) removeAttachmentFile({ url: snd.url });
  db.prepare("DELETE FROM notify_settings WHERE kind = 's' AND target = ?").run(srv.id);
  for (const table of ['server_members', 'categories', 'roles', 'member_roles', 'server_bans', 'server_emojis', 'server_sounds']) {
    db.prepare(`DELETE FROM ${table} WHERE server_id = ?`).run(srv.id);
  }
  db.prepare('DELETE FROM servers WHERE id = ?').run(srv.id);
  io.to(`server:${srv.id}`).emit('server:deleted', { id: srv.id });
  for (const uid of members) setServerRoom(uid, srv.id, false);
  res.json({ ok: true });
});

// ---------- categories ----------
app.post('/api/servers/:id/categories', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!hasPerm(srv.id, req.user.id, 'manageChannels')) return res.status(403).json({ error: 'You need the Manage Channels permission' });
  const name = String(req.body?.name || '').trim().slice(0, 32);
  if (!name) return res.status(400).json({ error: 'Category name required' });
  const pos = (db.prepare('SELECT COALESCE(MAX(position), -1) p FROM categories WHERE server_id = ?').get(srv.id).p) + 1;
  db.prepare('INSERT INTO categories (server_id, name, position, created_at) VALUES (?, ?, ?, ?)').run(srv.id, name, pos, Date.now());
  const server = publicServer(srv);
  io.to(`server:${srv.id}`).emit('server:updated', server);
  res.json(server);
});
app.patch('/api/categories/:id', auth, (req, res) => {
  const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(req.params.id));
  if (!cat) return res.status(404).json({ error: 'No such category' });
  if (!hasPerm(cat.server_id, req.user.id, 'manageChannels')) return res.status(403).json({ error: 'You need the Manage Channels permission' });
  const name = req.body?.name !== undefined ? String(req.body.name).trim().slice(0, 32) : cat.name;
  if (!name) return res.status(400).json({ error: 'Category name required' });
  const position = req.body?.position !== undefined ? Number(req.body.position) || 0 : cat.position;
  db.prepare('UPDATE categories SET name = ?, position = ? WHERE id = ?').run(name, position, cat.id);
  const server = publicServer(serverRow(cat.server_id));
  io.to(`server:${cat.server_id}`).emit('server:updated', server);
  res.json(server);
});
app.delete('/api/categories/:id', auth, (req, res) => {
  const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(req.params.id));
  if (!cat) return res.status(404).json({ error: 'No such category' });
  if (!hasPerm(cat.server_id, req.user.id, 'manageChannels')) return res.status(403).json({ error: 'You need the Manage Channels permission' });
  db.prepare('UPDATE channels SET category_id = NULL WHERE category_id = ?').run(cat.id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(cat.id);
  const server = publicServer(serverRow(cat.server_id));
  io.to(`server:${cat.server_id}`).emit('server:updated', server);
  res.json(server);
});

// ---------- channels + messages ----------
app.get('/api/channels', auth, (req, res) => {
  const rows = db.prepare('SELECT c.* FROM channels c JOIN server_members sm ON sm.server_id = c.server_id WHERE sm.user_id = ? ORDER BY c.server_id, c.position, c.id').all(req.user.id);
  res.json(rows.map(publicChannel));
});
function canManageChannel(user, channel) {
  return hasPerm(channel.server_id, user.id, 'manageChannels') || channel.created_by === user.id;
}
app.post('/api/channels', auth, (req, res) => {
  const serverId = Number(req.body?.serverId);
  if (!serverId || !isMember(serverId, req.user.id)) return res.status(403).json({ error: 'Join a server before creating channels' });
  if (!hasPerm(serverId, req.user.id, 'manageChannels')) return res.status(403).json({ error: 'You need the Manage Channels permission' });
  const name = String(req.body?.name || '').trim().slice(0, 32);
  const type = (req.body?.type === 'voice' || req.body?.type === 'stage') ? 'voice' : 'text';
  const stage = type === 'voice' && (req.body?.stage === true || req.body?.type === 'stage') ? 1 : 0;
  if (!name) return res.status(400).json({ error: 'Name required' });
  let categoryId = null;
  if (req.body?.categoryId != null) {
    const cat = db.prepare('SELECT id FROM categories WHERE id = ? AND server_id = ?').get(Number(req.body.categoryId), serverId);
    if (!cat) return res.status(400).json({ error: 'Category not found in this server' });
    categoryId = cat.id;
  }
  const pos = (db.prepare('SELECT COALESCE(MAX(position), -1) p FROM channels WHERE server_id = ?').get(serverId).p) + 1;
  const info = db.prepare('INSERT INTO channels (name, type, created_at, created_by, server_id, category_id, position, is_stage) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(name, type, Date.now(), req.user.id, serverId, categoryId, pos, stage);
  const channel = publicChannel(q.channel.get(info.lastInsertRowid));
  io.to(`server:${serverId}`).emit('channel:created', channel);
  res.json(channel);
});
app.patch('/api/channels/:id', auth, (req, res) => {
  const ch = q.channel.get(Number(req.params.id));
  if (!ch || !isMember(ch.server_id, req.user.id)) return res.status(404).json({ error: 'No such channel' });
  if (!canManageChannel(req.user, ch)) return res.status(403).json({ error: 'You need the Manage Channels permission' });
  const name = req.body?.name !== undefined ? String(req.body.name).trim().slice(0, 32) : ch.name;
  const topic = req.body?.topic !== undefined ? String(req.body.topic).trim().slice(0, 120) : ch.topic;
  if (!name) return res.status(400).json({ error: 'Name required' });
  let categoryId = ch.category_id ?? null;
  if (req.body?.categoryId !== undefined) {
    if (req.body.categoryId === null || req.body.categoryId === '') categoryId = null;
    else {
      const cat = db.prepare('SELECT id FROM categories WHERE id = ? AND server_id = ?').get(Number(req.body.categoryId), ch.server_id);
      if (!cat) return res.status(400).json({ error: 'Category not found in this server' });
      categoryId = cat.id;
    }
  }
  const position = req.body?.position !== undefined ? Number(req.body.position) || 0 : ch.position || 0;
  const isStage = ch.type === 'voice' ? (req.body?.stage !== undefined ? (req.body.stage ? 1 : 0) : (ch.is_stage ? 1 : 0)) : 0;
  db.prepare('UPDATE channels SET name = ?, topic = ?, category_id = ?, position = ?, is_stage = ? WHERE id = ?').run(name, topic, categoryId, position, isStage, ch.id);
  const channel = publicChannel(q.channel.get(ch.id));
  io.to(`server:${ch.server_id}`).emit('channel:updated', channel);
  res.json(channel);
});
app.delete('/api/channels/:id', auth, (req, res) => {
  const ch = q.channel.get(Number(req.params.id));
  if (!ch || !isMember(ch.server_id, req.user.id)) return res.status(404).json({ error: 'No such channel' });
  if (!canManageChannel(req.user, ch)) return res.status(403).json({ error: 'You need the Manage Channels permission' });
  removeChannelData(ch);
  io.to(`server:${ch.server_id}`).emit('channel:deleted', { id: ch.id, serverId: ch.server_id });
  res.json({ ok: true });
});
app.get('/api/channels/:id/messages', auth, (req, res) => {
  const ch = q.channel.get(Number(req.params.id));
  if (!ch || !isMember(ch.server_id, req.user.id)) return res.status(404).json({ error: 'No such channel' });
  res.json(pageMessages(CHANNEL_COND, [ch.id], req.query));
});
app.get('/api/dm/:userId/messages', auth, (req, res) => {
  const me = req.user.id, other = Number(req.params.userId);
  if (!q.userFull.get(other)) return res.status(404).json({ error: 'No such user' });
  res.json(pageMessages(DM_COND, [me, other, other, me], req.query));
});
app.get('/api/groups/:id/messages', auth, (req, res) => {
  const g = groupRow(req.params.id);
  if (!g || !isGroupMember(g.id, req.user.id)) return res.status(404).json({ error: 'No such group' });
  res.json(pageMessages(GROUP_COND, [g.id], req.query));
});
app.get('/api/pins', auth, (req, res) => {
  const id = Number(req.query.id);
  if (req.query.kind === 'd') return res.json(db.prepare(`SELECT * FROM messages WHERE pinned = 1 AND ${DM_COND} ORDER BY id DESC LIMIT 100`).all(req.user.id, id, id, req.user.id).map(hydrate));
  if (req.query.kind === 'g') {
    if (!isGroupMember(id, req.user.id)) return res.status(404).json({ error: 'No such group' });
    return res.json(db.prepare(`SELECT * FROM messages WHERE pinned = 1 AND ${GROUP_COND} ORDER BY id DESC LIMIT 100`).all(id).map(hydrate));
  }
  const ch = q.channel.get(id);
  if (!ch || !isMember(ch.server_id, req.user.id)) return res.status(404).json({ error: 'No such channel' });
  res.json(db.prepare(`SELECT * FROM messages WHERE pinned = 1 AND ${CHANNEL_COND} ORDER BY id DESC LIMIT 100`).all(id).map(hydrate));
});

// Resolve meowcord://message/<id> links for the current user
app.get('/api/messages/:id', auth, (req, res) => {
  const row = q.msg.get(Number(req.params.id));
  if (!row || !canSee(row, req.user.id)) return res.status(404).json({ error: 'Message not found or not visible to you' });
  let view, where;
  if (row.channel_id != null) {
    const ch = q.channel.get(row.channel_id);
    view = { type: 'c', id: ch.id }; where = '#' + ch.name;
  } else if (row.group_id != null) {
    const g = groupRow(row.group_id); view = { type: 'g', id: g.id }; where = g.name;
  } else {
    const other = row.from_id === req.user.id ? row.to_id : row.from_id;
    view = { type: 'd', id: other }; where = 'direct message';
  }
  res.json({ message: hydrate(row), view, where });
});

// search supports plain words plus  from:name  and  has:file
app.get('/api/search', auth, (req, res) => {
  let text = String(req.query.q || '').trim().slice(0, 100);
  const uid = req.user.id;
  const where = [`(
    channel_id IN (SELECT c.id FROM channels c JOIN server_members sm ON sm.server_id = c.server_id WHERE sm.user_id = ?)
    OR group_id IN (SELECT group_id FROM group_members WHERE user_id = ?)
    OR (channel_id IS NULL AND group_id IS NULL AND (from_id = ? OR to_id = ?))
  )`];
  const params = [uid, uid, uid, uid];
  const from = text.match(/\bfrom:([\w.-]+)/i);
  if (from) {
    text = text.replace(from[0], '').trim();
    const u = db.prepare('SELECT id FROM users WHERE username = ?').get(from[1]);
    where.push('from_id = ?'); params.push(u ? u.id : -1);
  }
  const has = text.match(/\bhas:file\b/i);
  if (has) { text = text.replace(has[0], '').trim(); where.push('attachment IS NOT NULL'); }
  if (!text && !from && !has) return res.json([]);
  if (text) { where.push(`content LIKE ? ESCAPE '\\'`); params.push('%' + escapeLike(text) + '%'); }
  if (req.query.kind === 'c' && Number(req.query.id)) { where.push('channel_id = ?'); params.push(Number(req.query.id)); }
  if (req.query.kind === 'g' && Number(req.query.id)) { where.push('group_id = ?'); params.push(Number(req.query.id)); }
  const rows = db.prepare(`SELECT * FROM messages WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT 40`).all(...params);
  res.json(rows.map((r) => {
    const m = hydrate(r);
    m.channelName = r.channel_id != null ? q.channel.get(r.channel_id)?.name || '?' : null;
    if (r.group_id != null) m.groupName = groupRow(r.group_id)?.name || '?';
    return m;
  }));
});

// ---------- roles & permissions ----------
function cleanPermissions(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter((p) => ALL_PERMS.includes(p)))];
}
function sendServerUpdate(srvId, extra = {}) {
  const server = publicServer(serverRow(srvId));
  io.to(`server:${srvId}`).emit('server:updated', server);
  return server;
}

app.post('/api/servers/:id/roles', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!hasPerm(srv.id, req.user.id, 'manageRoles')) return res.status(403).json({ error: 'You need the Manage Roles permission' });
  const name = String(req.body?.name || '').trim().slice(0, 32);
  if (!name) return res.status(400).json({ error: 'Role name required' });
  const color = /^#[0-9a-f]{6}$/i.test(String(req.body?.color || '')) ? String(req.body.color).toLowerCase() : '#89b4fa';
  const permissions = cleanPermissions(req.body?.permissions);
  const maxPos = (db.prepare('SELECT COALESCE(MAX(position), 0) p FROM roles WHERE server_id = ?').get(srv.id).p) + 1;
  let position = req.body?.position !== undefined ? Math.max(1, Math.min(100, Number(req.body.position) || 1)) : maxPos;
  const top = memberTopPosition(srv.id, req.user.id);
  if (top !== Infinity && position >= top) return res.status(403).json({ error: 'You cannot create a role at or above your highest role' });
  const info = db.prepare('INSERT INTO roles (server_id, name, color, permissions, position, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(srv.id, name, color, JSON.stringify(permissions), position, Date.now());
  const server = sendServerUpdate(srv.id);
  res.json({ server, role: publicRole(db.prepare('SELECT * FROM roles WHERE id = ?').get(info.lastInsertRowid)) });
});

app.patch('/api/roles/:id', auth, (req, res) => {
  const role = db.prepare('SELECT * FROM roles WHERE id = ?').get(Number(req.params.id));
  if (!role) return res.status(404).json({ error: 'No such role' });
  if (!hasPerm(role.server_id, req.user.id, 'manageRoles')) return res.status(403).json({ error: 'You need the Manage Roles permission' });
  const top = memberTopPosition(role.server_id, req.user.id);
  if (top !== Infinity && top <= role.position) return res.status(403).json({ error: 'You cannot edit a role at or above your highest role' });
  const name = req.body?.name !== undefined ? String(req.body.name).trim().slice(0, 32) : role.name;
  if (!name) return res.status(400).json({ error: 'Role name required' });
  const color = req.body?.color !== undefined && /^#[0-9a-f]{6}$/i.test(String(req.body.color)) ? String(req.body.color).toLowerCase() : role.color;
  const permissions = req.body?.permissions !== undefined ? cleanPermissions(req.body.permissions) : parseJson(role.permissions, []);
  let position = role.position;
  if (req.body?.position !== undefined) {
    position = Math.max(1, Math.min(100, Number(req.body.position) || 1));
    if (top !== Infinity && position >= top) return res.status(403).json({ error: 'You cannot move a role at or above your highest role' });
  }
  db.prepare('UPDATE roles SET name = ?, color = ?, permissions = ?, position = ? WHERE id = ?')
    .run(name, color, JSON.stringify(permissions), position, role.id);
  const server = sendServerUpdate(role.server_id);
  res.json({ server, role: publicRole(db.prepare('SELECT * FROM roles WHERE id = ?').get(role.id)) });
});

app.delete('/api/roles/:id', auth, (req, res) => {
  const role = db.prepare('SELECT * FROM roles WHERE id = ?').get(Number(req.params.id));
  if (!role) return res.status(404).json({ error: 'No such role' });
  if (!hasPerm(role.server_id, req.user.id, 'manageRoles')) return res.status(403).json({ error: 'You need the Manage Roles permission' });
  const top = memberTopPosition(role.server_id, req.user.id);
  if (top !== Infinity && top <= role.position) return res.status(403).json({ error: 'You cannot delete a role at or above your highest role' });
  db.prepare('DELETE FROM member_roles WHERE role_id = ?').run(role.id);
  db.prepare('DELETE FROM roles WHERE id = ?').run(role.id);
  res.json({ server: sendServerUpdate(role.server_id) });
});

app.put('/api/servers/:id/members/:uid/roles', auth, (req, res) => {
  const srv = serverRow(req.params.id), target = Number(req.params.uid);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!hasPerm(srv.id, req.user.id, 'manageRoles')) return res.status(403).json({ error: 'You need the Manage Roles permission' });
  if (!isMember(srv.id, target)) return res.status(404).json({ error: 'That user is not a member' });
  const top = memberTopPosition(srv.id, req.user.id);
  if (top !== Infinity && memberTopPosition(srv.id, target) >= top) return res.status(403).json({ error: 'You cannot edit roles of someone at or above your highest role' });
  const ids = [...new Set((Array.isArray(req.body?.roleIds) ? req.body.roleIds : []).map(Number).filter(Number.isInteger))];
  const roles = ids.map((id) => db.prepare('SELECT * FROM roles WHERE id = ? AND server_id = ?').get(id, srv.id)).filter(Boolean);
  if (roles.length !== ids.length) return res.status(400).json({ error: 'One of those roles is not in this server' });
  if (top !== Infinity && roles.some((r) => r.position >= top)) return res.status(403).json({ error: 'You cannot assign a role at or above your highest role' });
  db.prepare('DELETE FROM member_roles WHERE server_id = ? AND user_id = ?').run(srv.id, target);
  const ins = db.prepare('INSERT OR IGNORE INTO member_roles (server_id, user_id, role_id) VALUES (?, ?, ?)');
  for (const r of roles) ins.run(srv.id, target, r.id);
  res.json({ server: sendServerUpdate(srv.id) });
});

// ---------- per-server profiles & moderation ----------
app.patch('/api/servers/:id/members/:uid', auth, (req, res) => {
  const srv = serverRow(req.params.id), target = Number(req.params.uid);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!isMember(srv.id, target)) return res.status(404).json({ error: 'That user is not a member' });
  const self = target === req.user.id;
  if (!self && !(hasPerm(srv.id, req.user.id, 'manageNicknames') && canActOn(srv.id, req.user.id, target))) return res.status(403).json({ error: 'You need the Manage Nicknames permission' });
  const row = db.prepare('SELECT * FROM server_members WHERE server_id = ? AND user_id = ?').get(srv.id, target);
  const nickname = req.body?.nickname !== undefined ? String(req.body.nickname).trim().slice(0, 32) : row.nickname || '';
  let avatar = row.avatar || '';
  if (req.body?.avatar !== undefined) {
    const av = String(req.body.avatar || '');
    if (av && !UPLOAD_RE.test(av)) return res.status(400).json({ error: 'Invalid avatar' });
    if (av !== (row.avatar || '')) { if (row.avatar) removeAttachmentFile({ url: row.avatar }); avatar = av; }
  }
  db.prepare('UPDATE server_members SET nickname = ?, avatar = ? WHERE server_id = ? AND user_id = ?').run(nickname, avatar || null, srv.id, target);
  res.json({ server: sendServerUpdate(srv.id) });
});

function removeServerMember(srv, target, reason) {
  db.prepare('DELETE FROM server_members WHERE server_id = ? AND user_id = ?').run(srv.id, target);
  db.prepare('DELETE FROM member_roles WHERE server_id = ? AND user_id = ?').run(srv.id, target);
  for (const ch of db.prepare('SELECT id FROM channels WHERE server_id = ?').all(srv.id)) {
    const room = voiceRooms.get('c:' + ch.id);
    if (!room) continue;
    for (const sid of [...room.keys()]) {
      if (room.get(sid).userId === target) { const s = io.sockets.sockets.get(sid); if (s) leaveVoice(s); }
    }
  }
  setServerRoom(target, srv.id, false);
  io.to(`user:${target}`).emit('server:removed', { id: srv.id, reason, serverName: srv.name });
  io.to(`server:${srv.id}`).emit('server:updated', publicServer(serverRow(srv.id)));
}

app.post('/api/servers/:id/members/:uid/kick', auth, (req, res) => {
  const srv = serverRow(req.params.id), target = Number(req.params.uid);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!isMember(srv.id, target)) return res.status(404).json({ error: 'That user is not a member' });
  if (!hasPerm(srv.id, req.user.id, 'kickMembers')) return res.status(403).json({ error: 'You need the Kick Members permission' });
  if (!canActOn(srv.id, req.user.id, target)) return res.status(403).json({ error: 'You cannot kick this member' });
  removeServerMember(srv, target, 'kicked');
  res.json({ ok: true });
});

app.post('/api/servers/:id/members/:uid/ban', auth, (req, res) => {
  const srv = serverRow(req.params.id), target = Number(req.params.uid);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!isMember(srv.id, target)) return res.status(404).json({ error: 'That user is not a member' });
  if (!hasPerm(srv.id, req.user.id, 'banMembers')) return res.status(403).json({ error: 'You need the Ban Members permission' });
  if (!canActOn(srv.id, req.user.id, target)) return res.status(403).json({ error: 'You cannot ban this member' });
  const reason = String(req.body?.reason || '').trim().slice(0, 200);
  db.prepare(`INSERT INTO server_bans (server_id, user_id, banned_by, reason, created_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(server_id, user_id) DO UPDATE SET banned_by = excluded.banned_by, reason = excluded.reason, created_at = excluded.created_at`)
    .run(srv.id, target, req.user.id, reason, Date.now());
  removeServerMember(srv, target, 'banned');
  res.json({ ok: true });
});

app.post('/api/servers/:id/members/:uid/timeout', auth, (req, res) => {
  const srv = serverRow(req.params.id), target = Number(req.params.uid);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!isMember(srv.id, target)) return res.status(404).json({ error: 'That user is not a member' });
  if (!hasPerm(srv.id, req.user.id, 'timeoutMembers')) return res.status(403).json({ error: 'You need the Timeout Members permission' });
  if (target !== req.user.id && !canActOn(srv.id, req.user.id, target)) return res.status(403).json({ error: 'You cannot time out this member' });
  const minutes = Math.max(0, Math.min(43200, Number(req.body?.minutes) || 0));
  const until = minutes ? Date.now() + minutes * 60000 : 0;
  db.prepare('UPDATE server_members SET timeout_until = ? WHERE server_id = ? AND user_id = ?').run(until, srv.id, target);
  const server = sendServerUpdate(srv.id);
  if (until) io.to(`user:${target}`).emit('user:moderated', { serverId: srv.id, serverName: srv.name, until, minutes, byId: req.user.id });
  res.json({ server });
});

app.get('/api/servers/:id/bans', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (srv.owner_id !== req.user.id && !hasPerm(srv.id, req.user.id, 'banMembers') && !hasPerm(srv.id, req.user.id, 'manageServer')) return res.status(403).json({ error: 'You need the Ban Members permission' });
  const rows = db.prepare('SELECT * FROM server_bans WHERE server_id = ? ORDER BY created_at DESC').all(srv.id);
  res.json(rows.map((b) => ({ user: publicUser(q.userFull.get(b.user_id)), reason: b.reason, createdAt: b.created_at, bannedBy: b.banned_by })).filter((b) => b.user));
});
app.delete('/api/servers/:id/bans/:uid', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv) return res.status(404).json({ error: 'No such server' });
  if (!hasPerm(srv.id, req.user.id, 'banMembers')) return res.status(403).json({ error: 'You need the Ban Members permission' });
  db.prepare('DELETE FROM server_bans WHERE server_id = ? AND user_id = ?').run(srv.id, Number(req.params.uid));
  res.json({ ok: true });
});

// ---------- custom emojis & stickers ----------
app.post('/api/servers/:id/emojis', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!hasPerm(srv.id, req.user.id, 'manageEmojis')) return res.status(403).json({ error: 'You need the Manage Emojis permission' });
  const name = String(req.body?.name || '').trim().toLowerCase();
  const kind = req.body?.kind === 'sticker' ? 'sticker' : 'emoji';
  const url = String(req.body?.url || '');
  if (!/^[a-z0-9_]{2,20}$/.test(name)) return res.status(400).json({ error: 'Name: 2-20 chars (a-z, 0-9, _)' });
  if (!UPLOAD_RE.test(url)) return res.status(400).json({ error: 'Upload an image first' });
  if (db.prepare('SELECT COUNT(*) c FROM server_emojis WHERE server_id = ?').get(srv.id).c >= 60) return res.status(400).json({ error: 'This server has 60 custom emojis/stickers already' });
  if (db.prepare('SELECT 1 FROM server_emojis WHERE server_id = ? AND lower(name) = ? AND kind = ?').get(srv.id, name, kind)) return res.status(409).json({ error: 'That name is already used' });
  const info = db.prepare('INSERT INTO server_emojis (server_id, name, url, kind, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(srv.id, name, url, kind, req.user.id, Date.now());
  const server = sendServerUpdate(srv.id);
  res.json({ server, emoji: db.prepare('SELECT id, name, url, kind FROM server_emojis WHERE id = ?').get(info.lastInsertRowid) });
});
app.delete('/api/servers/:id/emojis/:eid', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  const row = db.prepare('SELECT * FROM server_emojis WHERE id = ? AND server_id = ?').get(Number(req.params.eid), Number(req.params.id));
  if (!srv || !row) return res.status(404).json({ error: 'No such emoji' });
  if (!hasPerm(srv.id, req.user.id, 'manageEmojis')) return res.status(403).json({ error: 'You need the Manage Emojis permission' });
  db.prepare('DELETE FROM server_emojis WHERE id = ?').run(row.id);
  removeAttachmentFile({ url: row.url });
  res.json({ server: sendServerUpdate(srv.id) });
});

// ---------- soundboard, notification settings ----------
app.post('/api/servers/:id/sounds', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  if (!srv || !isMember(srv.id, req.user.id)) return res.status(404).json({ error: 'No such server' });
  if (!hasPerm(srv.id, req.user.id, 'manageEmojis') && !hasPerm(srv.id, req.user.id, 'manageServer')) return res.status(403).json({ error: 'You need the Manage Emojis permission' });
  const name = String(req.body?.name || '').trim().toLowerCase().replace(/\s+/g, '-');
  const url = String(req.body?.url || '');
  if (!/^[a-z0-9_-]{2,24}$/.test(name)) return res.status(400).json({ error: 'Name: 2-24 chars (a-z, 0-9, _ or -)' });
  if (!UPLOAD_RE.test(url)) return res.status(400).json({ error: 'Upload a sound file first' });
  if (db.prepare('SELECT COUNT(*) c FROM server_sounds WHERE server_id = ?').get(srv.id).c >= 24) return res.status(400).json({ error: 'This server has 24 soundboard sounds already' });
  if (db.prepare('SELECT 1 FROM server_sounds WHERE server_id = ? AND lower(name) = ?').get(srv.id, name)) return res.status(409).json({ error: 'That sound name is already used' });
  const info = db.prepare('INSERT INTO server_sounds (server_id, name, url, created_by, created_at) VALUES (?, ?, ?, ?, ?)').run(srv.id, name, url, req.user.id, Date.now());
  const server = sendServerUpdate(srv.id);
  res.json({ server, sound: db.prepare('SELECT id, name, url FROM server_sounds WHERE id = ?').get(info.lastInsertRowid) });
});
app.delete('/api/servers/:id/sounds/:sid', auth, (req, res) => {
  const srv = serverRow(req.params.id);
  const row = db.prepare('SELECT * FROM server_sounds WHERE id = ? AND server_id = ?').get(Number(req.params.sid), Number(req.params.id));
  if (!srv || !row) return res.status(404).json({ error: 'No such sound' });
  if (!hasPerm(srv.id, req.user.id, 'manageEmojis') && !hasPerm(srv.id, req.user.id, 'manageServer')) return res.status(403).json({ error: 'You need the Manage Emojis permission' });
  db.prepare('DELETE FROM server_sounds WHERE id = ?').run(row.id);
  removeAttachmentFile({ url: row.url });
  res.json({ server: sendServerUpdate(srv.id) });
});

function notifyPayload(uid) {
  const now = Date.now();
  const out = { server: {}, channel: {} };
  for (const r of db.prepare('SELECT kind, target, mode, until FROM notify_settings WHERE user_id = ?').all(uid)) {
    if (r.mode === 'inherit') continue;
    if (r.until && r.until <= now) { db.prepare('DELETE FROM notify_settings WHERE user_id = ? AND kind = ? AND target = ?').run(uid, r.kind, r.target); continue; }
    (r.kind === 's' ? out.server : out.channel)[r.target] = { mode: r.mode, until: r.until || 0 };
  }
  return out;
}
const emitNotify = (uid) => io.to(`user:${uid}`).emit('notify:updated', notifyPayload(uid));
app.get('/api/notify', auth, (req, res) => res.json(notifyPayload(req.user.id)));
app.put('/api/notify/:kind/:id', auth, (req, res) => {
  const kind = req.params.kind === 's' ? 's' : req.params.kind === 'c' ? 'c' : null;
  const target = Number(req.params.id);
  if (!kind || !Number.isInteger(target)) return res.status(400).json({ error: 'Invalid target' });
  if (kind === 's') { if (!isMember(target, req.user.id)) return res.status(404).json({ error: 'No such server' }); }
  else { const ch = q.channel.get(target); if (!ch || !isMember(ch.server_id, req.user.id)) return res.status(404).json({ error: 'No such channel' }); }
  const mode = String(req.body?.mode || 'inherit');
  if (!['inherit', 'all', 'mentions', 'none'].includes(mode)) return res.status(400).json({ error: 'Invalid mode' });
  let until = 0;
  if (mode === 'none' && Number(req.body?.minutes) > 0) until = Date.now() + Math.min(Number(req.body.minutes), 60 * 24 * 365) * 60000;
  if (mode === 'inherit') db.prepare('DELETE FROM notify_settings WHERE user_id = ? AND kind = ? AND target = ?').run(req.user.id, kind, target);
  else db.prepare(`INSERT INTO notify_settings (user_id, kind, target, mode, until) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, kind, target) DO UPDATE SET mode = excluded.mode, until = excluded.until`).run(req.user.id, kind, target, mode, until);
  emitNotify(req.user.id);
  res.json(notifyPayload(req.user.id));
});

// ---------- socket.io, presence and realtime ----------
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: true }, maxHttpBufferSize: 1e6 });
const online = new Map(); // userId -> Set<socketId>
const voiceRooms = new Map(); // 'c:1' | 'g:2' | 'dm:1:2' -> Map<socketId, member>
const watchRooms = new Map(); // reserved for watch-together sessions

const MAX_MESSAGE = 6000;

function presenceIds() {
  const ids = [];
  for (const id of online.keys()) {
    const u = q.userFull.get(id);
    if (u && u.presence !== 'invisible') ids.push(id);
  }
  return ids;
}
function broadcastPresence() { io.emit('presence', presenceIds()); }

function cleanText(raw) {
  return String(raw ?? '').replace(/\r\n/g, '\n').slice(0, MAX_MESSAGE).trim();
}
function cleanPoll(p) {
  if (!p || typeof p !== 'object') return null;
  const question = String(p.question || '').trim().slice(0, 200);
  const options = (Array.isArray(p.options) ? p.options : [])
    .map((o) => String(o || '').trim().slice(0, 80)).filter(Boolean).slice(0, 10);
  if (!question || options.length < 2) return null;
  return { question, options, multiple: !!p.multiple };
}
function cleanNewMessage(payload, serverId) {
  const content = cleanText(payload?.content);
  const attachment = cleanAttachment(payload?.attachment);
  const extra = cleanExtra(payload, serverId);
  if (extra.error) return { error: extra.error };
  const meta = { ...extra.meta };
  if (payload?.poll) {
    const poll = cleanPoll(payload.poll);
    if (!poll) return { error: 'A poll needs a question and at least two options' };
    meta.poll = poll;
  }
  return { content, attachment, meta };
}
function hasPayload({ content, attachment, meta }) {
  return !!(content || attachment || meta?.sticker || meta?.gif || meta?.poll);
}
function resolveReply(replyId, uid, target) {
  const id = Number(replyId) || 0;
  if (!id) return null;
  const p = q.msg.get(id);
  if (!p || !canSee(p, uid)) return null;
  if (target.channelId != null && p.channel_id !== target.channelId) return null;
  if (target.groupId != null && p.group_id !== target.groupId) return null;
  if (target.dm) {
    if (p.channel_id != null || p.group_id != null) return null;
    if (!((p.from_id === target.dm[0] && p.to_id === target.dm[1]) || (p.from_id === target.dm[1] && p.to_id === target.dm[0]))) return null;
  }
  return p.id;
}
function insertMessage({ fromId, channelId = null, toId = null, groupId = null, content = '', attachment = null, meta = null, replyTo = null }) {
  const info = db.prepare(`INSERT INTO messages (channel_id, from_id, to_id, group_id, content, attachment, created_at, reply_to, meta)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    channelId, fromId, toId, groupId, content || '', attachment ? JSON.stringify(attachment) : null,
    Date.now(), replyTo || null, meta && Object.keys(meta).length ? JSON.stringify(meta) : null
  );
  return hydrate(q.msg.get(Number(info.lastInsertRowid)));
}
function emitMessageNew(message) {
  if (message.channelId != null) {
    const ch = q.channel.get(message.channelId);
    if (ch?.server_id != null) io.to(`server:${ch.server_id}`).emit('message:new', message);
  } else if (message.groupId != null) {
    io.to(`group:${message.groupId}`).emit('group:new', message);
  } else {
    io.to(`user:${message.fromId}`).to(`user:${message.toId}`).emit('dm:new', message);
  }
}
function emitMessageUpdateRow(row) {
  const fresh = q.msg.get(row.id) || row;
  const message = hydrate(fresh);
  if (message.channelId != null) {
    const ch = q.channel.get(message.channelId);
    if (ch?.server_id != null) io.to(`server:${ch.server_id}`).emit('message:update', message);
  } else if (message.groupId != null) {
    io.to(`group:${message.groupId}`).emit('message:update', message);
  } else {
    io.to(`user:${message.fromId}`).to(`user:${message.toId}`).emit('message:update', message);
  }
  return message;
}
function emitMessageDeleteRow(row) {
  const payload = { id: row.id, channelId: row.channel_id, fromId: row.from_id, toId: row.to_id, groupId: row.group_id ?? null };
  if (row.channel_id != null) {
    const ch = q.channel.get(row.channel_id);
    if (ch?.server_id != null) io.to(`server:${ch.server_id}`).emit('message:delete', payload);
  } else if (row.group_id != null) {
    io.to(`group:${row.group_id}`).emit('message:delete', payload);
  } else {
    io.to(`user:${row.from_id}`).to(`user:${row.to_id}`).emit('message:delete', payload);
  }
}
function emitFriendsAndRelations(a, b) {
  emitFriends(a);
  if (b != null) { emitFriends(b); emitRelations(b); }
}
function emitGroups(uid) { io.to(`user:${uid}`).emit('groups:updated'); }
function emitGroupUpdated(gid) {
  const g = groupRow(gid);
  if (!g) return;
  const group = publicGroup(g);
  io.to(`group:${gid}`).emit('group:updated', group);
  for (const uid of group.memberIds) io.to(`user:${uid}`).emit('group:updated', group);
}

function voiceState() {
  const out = {};
  for (const [roomKey, members] of voiceRooms) {
    if (!members.size) continue;
    const m = roomKey.match(/^c:(\d+)$/);
    const key = m ? m[1] : roomKey;
    out[key] = [...members.values()].map((x) => ({ socketId: x.socketId, userId: x.userId, muted: !!x.muted, deafened: !!x.deafened, screen: !!x.screen, audience: !!x.audience }));
  }
  return out;
}
function broadcastVoiceState() { io.emit('voice:state', voiceState()); }
function toastToRoom(roomKey, text) { io.to(roomKey).emit('voice:notice', { text }); }
function leaveVoice(socket) {
  const roomKey = socket.voiceRoom;
  if (!roomKey) return;
  socket.voiceRoom = null;
  const room = voiceRooms.get(roomKey);
  if (room) {
    room.delete(socket.id);
    io.to(roomKey).emit('voice:peer-left', { socketId: socket.id, room: roomKey });
    if (!room.size) voiceRooms.delete(roomKey);
  }
  socket.leave(roomKey);
  broadcastVoiceState();
}

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    const { id } = jwt.verify(token, JWT_SECRET);
    const user = q.userFull.get(id);
    if (!user) return next(new Error('unauthorized'));
    socket.userId = user.id;
    next();
  } catch { next(new Error('unauthorized')); }
});

function socketCanSeeChannel(uid, ch) {
  return !!ch && ch.server_id != null && isMember(ch.server_id, uid);
}

io.on('connection', (socket) => {
  const uid = socket.userId;
  const me = q.userFull.get(uid);
  if (!online.has(uid)) online.set(uid, new Set());
  online.get(uid).add(socket.id);
  socket.join(`user:${uid}`);
  for (const r of db.prepare('SELECT server_id FROM server_members WHERE user_id = ?').all(uid)) socket.join(`server:${r.server_id}`);
  for (const r of db.prepare('SELECT group_id FROM group_members WHERE user_id = ?').all(uid)) socket.join(`group:${r.group_id}`);
  socket.emit('voice:state', voiceState());
  broadcastPresence();

  socket.on('ping:check', (payload, ack) => {
    if (typeof payload === 'function') return payload();
    if (typeof ack === 'function') ack();
  });

  socket.on('message:send', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const ch = q.channel.get(Number(payload?.channelId));
    if (!socketCanSeeChannel(uid, ch)) return ack({ error: 'You cannot post in that channel' });
    if (isTimedOut(ch.server_id, uid)) {
      const row = db.prepare('SELECT timeout_until FROM server_members WHERE server_id = ? AND user_id = ?').get(ch.server_id, uid);
      return ack({ error: `You are timed out until ${new Date(row.timeout_until).toLocaleTimeString()}` });
    }
    const clean = cleanNewMessage(payload, ch.server_id);
    if (clean.error) return ack({ error: clean.error });
    if (!hasPayload(clean)) return ack({ error: 'Message is empty' });
    if (/@(everyone|here)(?![\w.-])/i.test(clean.content) && !hasPerm(ch.server_id, uid, 'mentionEveryone')) {
      return ack({ error: 'You need the Mention Everyone permission to ping everyone' });
    }
    const replyTo = resolveReply(payload?.replyTo, uid, { channelId: ch.id });
    const message = insertMessage({ fromId: uid, channelId: ch.id, content: clean.content, attachment: clean.attachment, meta: clean.meta, replyTo });
    io.to(`server:${ch.server_id}`).emit('message:new', message);
    ack({ ok: true, message });
  });

  socket.on('dm:send', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const toId = Number(payload?.toUserId);
    const problem = canDm(uid, toId);
    if (problem) return ack({ error: problem === 'You are blocked.' ? 'You cannot message this user' : problem });
    const clean = cleanNewMessage(payload, null);
    if (clean.error) return ack({ error: clean.error });
    if (!hasPayload(clean)) return ack({ error: 'Message is empty' });
    const replyTo = resolveReply(payload?.replyTo, uid, { dm: [uid, toId] });
    const message = insertMessage({ fromId: uid, toId, content: clean.content, attachment: clean.attachment, meta: clean.meta, replyTo });
    io.to(`user:${uid}`).to(`user:${toId}`).emit('dm:new', message);
    ack({ ok: true, message });
  });

  socket.on('group:send', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const gid = Number(payload?.groupId);
    const g = groupRow(gid);
    if (!g || !isGroupMember(gid, uid)) return ack({ error: 'You are not in that group' });
    const clean = cleanNewMessage(payload, null);
    if (clean.error) return ack({ error: clean.error });
    if (!hasPayload(clean)) return ack({ error: 'Message is empty' });
    const replyTo = resolveReply(payload?.replyTo, uid, { groupId: gid });
    const message = insertMessage({ fromId: uid, groupId: gid, content: clean.content, attachment: clean.attachment, meta: clean.meta, replyTo });
    io.to(`group:${gid}`).emit('group:new', message);
    ack({ ok: true, message });
  });

  socket.on('message:edit', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const row = q.msg.get(Number(payload?.id));
    if (!row) return ack({ error: 'Message not found' });
    if (row.from_id !== uid) return ack({ error: 'You can only edit your own messages' });
    const content = cleanText(payload?.content);
    const meta = parseJson(row.meta, {});
    if (!content && !row.attachment && !meta.sticker && !meta.gif && !meta.poll) return ack({ error: 'Message cannot be empty' });
    if (row.channel_id != null) {
      const ch = q.channel.get(row.channel_id);
      if (ch?.server_id != null && isTimedOut(ch.server_id, uid)) return ack({ error: 'You are timed out' });
      if (/@(everyone|here)(?![\w.-])/i.test(content) && ch?.server_id != null && !hasPerm(ch.server_id, uid, 'mentionEveryone')) return ack({ error: 'You need the Mention Everyone permission' });
    }
    db.prepare('UPDATE messages SET content = ?, edited_at = ? WHERE id = ?').run(content, Date.now(), row.id);
    const message = emitMessageUpdateRow(q.msg.get(row.id));
    ack({ ok: true, message });
  });

  socket.on('reaction:toggle', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const row = q.msg.get(Number(payload?.id));
    if (!row || !canSee(row, uid)) return ack({ error: 'Message not found' });
    const emoji = String(payload?.emoji || '').trim().slice(0, 64);
    if (!emoji) return ack({ error: 'Invalid emoji' });
    const has = db.prepare('SELECT 1 FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').get(row.id, uid, emoji);
    if (has) db.prepare('DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').run(row.id, uid, emoji);
    else db.prepare('INSERT OR IGNORE INTO reactions (message_id, user_id, emoji) VALUES (?, ?, ?)').run(row.id, uid, emoji);
    const message = emitMessageUpdateRow(row);
    ack({ ok: true, message });
  });

  socket.on('message:pin', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const row = q.msg.get(Number(payload?.id));
    if (!row || !canSee(row, uid)) return ack({ error: 'Message not found' });
    const pinned = payload?.pinned === undefined ? !row.pinned : !!payload.pinned;
    if (pinned && !canPin(row, uid)) return ack({ error: 'You cannot pin this message' });
    if (!pinned && row.pinned && !canPin(row, uid) && row.from_id !== uid) return ack({ error: 'You cannot unpin this message' });
    db.prepare('UPDATE messages SET pinned = ? WHERE id = ?').run(pinned ? 1 : 0, row.id);
    const message = emitMessageUpdateRow(row);
    ack({ ok: true, message });
  });

  socket.on('message:delete', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const row = q.msg.get(Number(payload?.id));
    if (!row) return ack({ error: 'Message not found' });
    if (!canModerate(row, uid)) return ack({ error: 'You cannot delete this message' });
    if (row.channel_id != null) {
      const ch = q.channel.get(row.channel_id);
      if (ch?.server_id != null && isTimedOut(ch.server_id, uid) && row.from_id === uid) return ack({ error: 'You are timed out' });
    }
    deleteMessagesWhere('id = ?', [row.id]);
    emitMessageDeleteRow(row);
    ack({ ok: true });
  });

  socket.on('poll:vote', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const row = q.msg.get(Number(payload?.id));
    if (!row || !canSee(row, uid)) return ack({ error: 'Message not found' });
    const meta = parseJson(row.meta, {});
    if (!meta.poll || !Array.isArray(meta.poll.options)) return ack({ error: 'That message is not a poll' });
    const idx = Number(payload?.optionIdx);
    if (!Number.isInteger(idx) || idx < 0 || idx >= meta.poll.options.length) return ack({ error: 'Invalid poll option' });
    const existing = db.prepare('SELECT option_idx FROM poll_votes WHERE message_id = ? AND user_id = ?').all(row.id, uid).map((r) => r.option_idx);
    if (meta.poll.multiple) {
      if (existing.includes(idx)) db.prepare('DELETE FROM poll_votes WHERE message_id = ? AND user_id = ? AND option_idx = ?').run(row.id, uid, idx);
      else db.prepare('INSERT OR IGNORE INTO poll_votes (message_id, user_id, option_idx) VALUES (?, ?, ?)').run(row.id, uid, idx);
    } else {
      db.prepare('DELETE FROM poll_votes WHERE message_id = ? AND user_id = ?').run(row.id, uid);
      if (!existing.includes(idx)) db.prepare('INSERT INTO poll_votes (message_id, user_id, option_idx) VALUES (?, ?, ?)').run(row.id, uid, idx);
    }
    const message = emitMessageUpdateRow(row);
    ack({ ok: true, message });
  });

  socket.on('typing', (payload) => {
    const u = q.userFull.get(uid);
    if (!u) return;
    if (payload?.channelId != null) {
      const ch = q.channel.get(Number(payload.channelId));
      if (!socketCanSeeChannel(uid, ch)) return;
      socket.to(`server:${ch.server_id}`).emit('typing', { userId: uid, username: u.username, channelId: ch.id });
    } else if (payload?.groupId != null) {
      const gid = Number(payload.groupId);
      if (!isGroupMember(gid, uid)) return;
      socket.to(`group:${gid}`).emit('typing', { userId: uid, username: u.username, groupId: gid });
    } else if (payload?.toUserId != null) {
      const to = Number(payload.toUserId);
      if (canDm(uid, to)) return;
      io.to(`user:${to}`).emit('typing', { userId: uid, username: u.username, toUserId: uid });
    }
  });

  socket.on('read', (payload) => {
    const kind = payload?.kind;
    const target = Number(payload?.target);
    if (!['c', 'd', 'g'].includes(kind) || !Number.isFinite(target)) return;
    if (kind === 'c') {
      const ch = q.channel.get(target);
      if (!socketCanSeeChannel(uid, ch)) return;
    } else if (kind === 'd') {
      if (target === uid || !q.userFull.get(target)) return;
    } else if (kind === 'g') {
      if (!isGroupMember(target, uid)) return;
    }
    const lastId = Math.max(0, Math.floor(Number(payload?.lastId) || 0));
    db.prepare(`INSERT INTO reads (user_id, kind, target, last_id) VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id, kind, target) DO UPDATE SET last_id = MAX(last_id, excluded.last_id)`).run(uid, kind, target, lastId);
    io.to(`user:${uid}`).emit('read:sync', { kind, target });
  });

  // voice rooms: channel voice chats, group calls and DM calls
  socket.on('voice:join', (payload, ack) => {
    if (typeof payload === 'function') { ack = payload; payload = {}; }
    ack = typeof ack === 'function' ? ack : () => {};
    const roomKey = payload?.room || (payload?.channelId != null ? 'c:' + Number(payload.channelId) : null);
    const info = canUseVoiceRoom(roomKey, uid);
    if (!info) return ack({ error: 'You cannot join that call' });
    if (socket.voiceRoom === roomKey) {
      const room0 = voiceRooms.get(roomKey);
      const peers = [...(room0?.values() || [])].filter((m) => m.socketId !== socket.id).map((m) => ({ socketId: m.socketId, userId: m.userId, audience: !!m.audience }));
      return ack({ peers, room: roomKey, audience: !!(room0?.get(socket.id)?.audience) });
    }
    if (socket.voiceRoom) leaveVoice(socket);
    let room = voiceRooms.get(roomKey);
    if (!room) { room = new Map(); voiceRooms.set(roomKey, room); }
    const peers = [...room.values()].map((m) => ({ socketId: m.socketId, userId: m.userId, audience: !!m.audience }));
    // stage channels: everyone joins as a listener unless they host/manage the channel
    let audience = false;
    if (info.type === 'c') {
      const ch = q.channel.get(info.id);
      const srv = ch ? serverRow(ch.server_id) : null;
      if (ch?.is_stage) {
        const host = !!srv && (srv.owner_id === uid || ch.created_by === uid || hasPerm(ch.server_id, uid, 'manageChannels'));
        audience = !host;
      }
    }
    room.set(socket.id, { socketId: socket.id, userId: uid, muted: audience, deafened: false, screen: false, audience });
    socket.voiceRoom = roomKey;
    socket.join(roomKey);
    for (const p of peers) io.to(p.socketId).emit('voice:peer-joined', { room: roomKey, socketId: socket.id, userId: uid });
    broadcastVoiceState();
    if (roomKey.startsWith('dm:')) {
      const parts = roomKey.slice(3).split(':').map(Number);
      const other = parts.find((id) => id !== uid);
      if (other) io.to(`user:${other}`).emit('call:incoming', { room: roomKey, from: authorFor(q.userFull.get(uid), uid), kind: 'dm', id: other });
    } else if (roomKey.startsWith('g:')) {
      const gid = Number(roomKey.slice(2));
      for (const memberId of groupMemberIds(gid)) {
        if (memberId !== uid && !(room && [...room.values()].some((m) => m.userId === memberId))) {
          io.to(`user:${memberId}`).emit('call:incoming', { room: roomKey, from: authorFor(q.userFull.get(uid), uid), kind: 'g', id: gid });
        }
      }
    }
    ack({ peers, room: roomKey, audience });
  });

  socket.on('voice:leave', () => leaveVoice(socket));

  socket.on('voice:self', (payload) => {
    const roomKey = socket.voiceRoom;
    if (!roomKey) return;
    const member = voiceRooms.get(roomKey)?.get(socket.id);
    if (!member) return;
    if (member.audience) member.muted = true; else if (payload?.muted !== undefined) member.muted = !!payload.muted;
    if (payload?.deafened !== undefined) member.deafened = !!payload.deafened;
    if (!member.audience) { if (payload?.screen !== undefined) member.screen = !!payload.screen; } else member.screen = false;
    broadcastVoiceState();
  });

  // stage channels: listeners raise a hand, speakers accept or decline
  socket.on('voice:request-speak', () => {
    const roomKey = socket.voiceRoom;
    const room = roomKey && voiceRooms.get(roomKey);
    const me = room?.get(socket.id);
    if (!room || !me || !me.audience) return;
    const m = roomKey.match(/^c:(\d+)$/);
    const ch = m ? q.channel.get(Number(m[1])) : null;
    if (!ch?.is_stage) return;
    const speakers = [...room.values()].filter((x) => !x.audience);
    const canStart = !speakers.length || ch.created_by === uid || hasPerm(ch.server_id, uid, 'manageChannels');
    if (canStart) {
      me.audience = false; me.muted = false;
      io.to(socket.id).emit('stage:promoted');
      broadcastVoiceState();
      return;
    }
    for (const sp of speakers) io.to(sp.socketId).emit('stage:request', { socketId: socket.id, userId: uid });
    io.to(socket.id).emit('stage:requested');
  });
  socket.on('stage:respond', (payload) => {
    const roomKey = socket.voiceRoom;
    const room = roomKey && voiceRooms.get(roomKey);
    const me = room?.get(socket.id);
    if (!room || !me || me.audience) return;
    const target = room.get(payload?.socketId);
    if (!target || !target.audience) return;
    if (payload?.accept) {
      target.audience = false; target.muted = false;
      io.to(target.socketId).emit('stage:promoted');
      io.to(target.socketId).emit('stage:request-resolved', { socketId: target.socketId, accept: true });
      toastToRoom(roomKey, `${q.userFull.get(target.userId)?.username || 'Someone'} is now a speaker`);
    } else {
      io.to(target.socketId).emit('stage:denied');
      io.to(target.socketId).emit('stage:request-resolved', { socketId: target.socketId, accept: false });
    }
    for (const sp of room.values()) if (!sp.audience) io.to(sp.socketId).emit('stage:request-resolved', { socketId: target.socketId, accept: !!payload?.accept });
    broadcastVoiceState();
  });
  socket.on('stage:leave-speak', () => {
    const roomKey = socket.voiceRoom;
    const room = roomKey && voiceRooms.get(roomKey);
    const me = room?.get(socket.id);
    if (!room || !me || me.audience) return;
    me.audience = true; me.muted = true; me.screen = false;
    io.to(socket.id).emit('stage:audience');
    broadcastVoiceState();
  });

  // soundboard: relays a sound to everyone else in the caller's voice room
  socket.on('soundboard:play', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const roomKey = socket.voiceRoom;
    const room = roomKey && voiceRooms.get(roomKey);
    const me = room?.get(socket.id);
    if (!room || !me) return ack({ error: 'Join a voice channel first' });
    if (me.audience) return ack({ error: 'Only speakers can play sounds in a stage' });
    const p = payload?.sound || {};
    const from = { id: uid, username: q.userFull.get(uid)?.username || '?' };
    if (p.type === 'builtin') {
      const key = String(p.key || '').slice(0, 24);
      if (!/^[a-z0-9_]+$/.test(key)) return ack({ error: 'Unknown sound' });
      socket.to(roomKey).emit('soundboard:play', { sound: { type: 'builtin', key }, from });
    } else if (p.type === 'custom') {
      const row = db.prepare('SELECT * FROM server_sounds WHERE id = ?').get(Number(p.id));
      if (!row) return ack({ error: 'Unknown sound' });
      const m = roomKey.match(/^c:(\d+)$/);
      const ch = m ? q.channel.get(Number(m[1])) : null;
      if (!ch || ch.server_id !== row.server_id) return ack({ error: 'That sound belongs to another server' });
      socket.to(roomKey).emit('soundboard:play', { sound: { type: 'custom', id: row.id, name: row.name, url: row.url }, from });
    }
    ack({ ok: true });
  });

  socket.on('voice:signal', (payload) => {
    const roomKey = socket.voiceRoom;
    if (!roomKey) return;
    const room = voiceRooms.get(roomKey);
    const to = payload?.to;
    if (!room || !room.has(to) || to === socket.id) return;
    io.to(to).emit('voice:signal', { from: socket.id, userId: uid, data: payload.data });
  });

  // watch-together: optional synced playback relay inside a voice room
  socket.on('watch:sync', (payload) => {
    const roomKey = socket.voiceRoom;
    if (!roomKey) return;
    socket.to(roomKey).emit('watch:sync', { ...payload, from: socket.id, userId: uid });
  });

  socket.on('disconnect', () => {
    leaveVoice(socket);
    const set = online.get(uid);
    if (set) { set.delete(socket.id); if (!set.size) online.delete(uid); }
    broadcastPresence();
  });
});

// ---------- friends, relations, groups REST ----------
app.get('/api/friends', auth, (req, res) => res.json(friendsPayload(req.user.id)));

app.post('/api/friends/requests', auth, (req, res) => {
  const me = req.user.id;
  let target = null;
  if (req.body?.userId != null) target = q.userFull.get(Number(req.body.userId));
  else {
    const un = String(req.body?.username || '').trim().replace(/^@/, '');
    if (un) target = db.prepare('SELECT * FROM users WHERE username = ?').get(un);
  }
  if (!target) return res.status(404).json({ error: 'No such user' });
  if (target.id === me) return res.status(400).json({ error: 'You cannot add yourself' });
  if (isBlocked(me, target.id) || isBlocked(target.id, me)) return res.status(403).json({ error: 'You cannot add this user' });
  if (db.prepare('SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ?').get(me, target.id)) return res.status(409).json({ error: 'You are already friends' });
  const now = Date.now();
  const reverse = db.prepare('SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ?').get(target.id, me);
  if (reverse) {
    db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)').run(me, target.id, now);
    db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)').run(target.id, me, now);
    db.prepare('DELETE FROM friend_requests WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)').run(me, target.id, target.id, me);
  } else {
    db.prepare('INSERT OR IGNORE INTO friend_requests (from_id, to_id, created_at) VALUES (?, ?, ?)').run(me, target.id, now);
  }
  emitFriends(me); emitFriends(target.id);
  res.json(friendsPayload(me));
});

app.post('/api/friends/requests/:uid/accept', auth, (req, res) => {
  const me = req.user.id, other = Number(req.params.uid);
  if (!db.prepare('SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ?').get(other, me)) return res.status(404).json({ error: 'No pending request from that user' });
  if (isBlocked(me, other) || isBlocked(other, me)) return res.status(403).json({ error: 'You cannot add this user' });
  const now = Date.now();
  db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)').run(me, other, now);
  db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)').run(other, me, now);
  db.prepare('DELETE FROM friend_requests WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)').run(me, other, other, me);
  emitFriends(me); emitFriends(other);
  res.json(friendsPayload(me));
});

app.delete('/api/friends/requests/:uid', auth, (req, res) => {
  const me = req.user.id, other = Number(req.params.uid);
  db.prepare('DELETE FROM friend_requests WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)').run(other, me, me, other);
  emitFriends(me); emitFriends(other);
  res.json(friendsPayload(me));
});

app.delete('/api/friends/:uid', auth, (req, res) => {
  const me = req.user.id, other = Number(req.params.uid);
  db.prepare('DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)').run(me, other, other, me);
  emitFriends(me); emitFriends(other);
  res.json(friendsPayload(me));
});

app.get('/api/relations', auth, (req, res) => res.json(relationsPayload(req.user.id)));

app.put('/api/relations/block/:uid', auth, (req, res) => {
  const me = req.user.id, other = Number(req.params.uid);
  if (other === me || !q.userFull.get(other)) return res.status(400).json({ error: 'Invalid user' });
  db.prepare('INSERT OR IGNORE INTO blocks (user_id, blocked_id, created_at) VALUES (?, ?, ?)').run(me, other, Date.now());
  db.prepare('DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)').run(me, other, other, me);
  db.prepare('DELETE FROM friend_requests WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)').run(me, other, other, me);
  emitRelations(me); emitFriends(me); emitFriends(other);
  res.json(relationsPayload(me));
});

app.delete('/api/relations/block/:uid', auth, (req, res) => {
  db.prepare('DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?').run(req.user.id, Number(req.params.uid));
  emitRelations(req.user.id);
  res.json(relationsPayload(req.user.id));
});

app.put('/api/relations/mute/:uid', auth, (req, res) => {
  const me = req.user.id, other = Number(req.params.uid);
  if (other === me || !q.userFull.get(other)) return res.status(400).json({ error: 'Invalid user' });
  db.prepare('INSERT OR IGNORE INTO user_mutes (user_id, muted_id, created_at) VALUES (?, ?, ?)').run(me, other, Date.now());
  emitRelations(me);
  res.json(relationsPayload(me));
});

app.delete('/api/relations/mute/:uid', auth, (req, res) => {
  db.prepare('DELETE FROM user_mutes WHERE user_id = ? AND muted_id = ?').run(req.user.id, Number(req.params.uid));
  emitRelations(req.user.id);
  res.json(relationsPayload(req.user.id));
});

app.get('/api/groups', auth, (req, res) => {
  const rows = db.prepare('SELECT g.* FROM groups g JOIN group_members gm ON gm.group_id = g.id WHERE gm.user_id = ? ORDER BY g.created_at, g.id').all(req.user.id);
  const lastStmt = db.prepare('SELECT content, created_at, from_id FROM messages WHERE channel_id IS NULL AND group_id = ? ORDER BY id DESC LIMIT 1');
  let readAt = {};
  for (const r of db.prepare("SELECT target, last_id FROM reads WHERE user_id = ? AND kind = 'g'").all(req.user.id)) readAt[r.target] = r.last_id;
  res.json(rows.map((g) => {
    const last = lastStmt.get(g.id);
    const unreadRow = db.prepare(`SELECT COUNT(*) n, MAX(id) lastId FROM messages m WHERE m.group_id = ? AND m.from_id <> ? AND m.id > COALESCE((SELECT last_id FROM reads WHERE user_id = ? AND kind = 'g' AND target = ?), 0)
      AND m.from_id NOT IN (SELECT muted_id FROM user_mutes WHERE user_id = ?) AND m.from_id NOT IN (SELECT blocked_id FROM blocks WHERE user_id = ?)`).get(g.id, req.user.id, req.user.id, g.id, req.user.id, req.user.id);
    return { ...publicGroup(g), lastMessage: last || null, unread: unreadRow?.n || 0, lastId: unreadRow?.lastId || 0, readAt: readAt[g.id] || 0 };
  }));
});

app.post('/api/groups', auth, (req, res) => {
  const ids = [...new Set([req.user.id, ...(Array.isArray(req.body?.memberIds) ? req.body.memberIds : []).map(Number).filter(Number.isInteger)])]
    .filter((id) => q.userFull.get(id));
  if (ids.length < 2) return res.status(400).json({ error: 'Pick at least one other person' });
  const nameOf = (id) => { const u = q.userFull.get(id); return u ? (u.display_name || u.username) : ''; };
  let name = String(req.body?.name || '').trim().slice(0, 48);
  if (!name) name = ids.slice(0, 3).map(nameOf).join(', ').slice(0, 48) || 'Group';
  const icon = [...String(req.body?.icon || '👥').trim()].slice(0, 4).join('') || '👥';
  const color = /^#[0-9a-f]{6}$/i.test(String(req.body?.color || '')) ? String(req.body.color).toLowerCase() : SERVER_COLORS[Math.floor(Math.random() * SERVER_COLORS.length)];
  const now = Date.now();
  const info = db.prepare('INSERT INTO groups (name, icon, color, owner_id, created_at) VALUES (?, ?, ?, ?, ?)').run(name, icon, color, req.user.id, now);
  const gid = Number(info.lastInsertRowid);
  const ins = db.prepare('INSERT OR IGNORE INTO group_members (group_id, user_id, joined_at) VALUES (?, ?, ?)');
  for (const id of ids) { ins.run(gid, id, now); setGroupRoom(id, gid, true); }
  const group = publicGroup(groupRow(gid));
  for (const id of ids) { emitGroups(id); io.to(`user:${id}`).emit('group:created', group); }
  res.json(group);
});

app.patch('/api/groups/:id', auth, (req, res) => {
  const g = groupRow(req.params.id);
  if (!g || !isGroupMember(g.id, req.user.id)) return res.status(404).json({ error: 'No such group' });
  const name = req.body?.name !== undefined ? String(req.body.name).trim().slice(0, 48) : g.name;
  if (!name) return res.status(400).json({ error: 'Group name required' });
  const icon = req.body?.icon !== undefined ? ([...String(req.body.icon).trim()].slice(0, 4).join('') || '👥') : g.icon;
  const color = req.body?.color !== undefined && /^#[0-9a-f]{6}$/i.test(String(req.body.color)) ? String(req.body.color).toLowerCase() : g.color;
  db.prepare('UPDATE groups SET name = ?, icon = ?, color = ? WHERE id = ?').run(name, icon, color, g.id);
  emitGroupUpdated(g.id);
  for (const uid of groupMemberIds(g.id)) emitGroups(uid);
  res.json(publicGroup(groupRow(g.id)));
});

app.post('/api/groups/:id/members', auth, (req, res) => {
  const g = groupRow(req.params.id);
  if (!g || !isGroupMember(g.id, req.user.id)) return res.status(404).json({ error: 'No such group' });
  const addIds = [...new Set((Array.isArray(req.body?.userIds) ? req.body.userIds : [req.body?.userId]).map(Number).filter((id) => Number.isInteger(id) && q.userFull.get(id) && id !== req.user.id))];
  if (!addIds.length) return res.status(400).json({ error: 'Pick someone to add' });
  const ins = db.prepare('INSERT OR IGNORE INTO group_members (group_id, user_id, joined_at) VALUES (?, ?, ?)');
  for (const id of addIds) { ins.run(g.id, id, Date.now()); setGroupRoom(id, g.id, true); }
  emitGroupUpdated(g.id);
  for (const uid of groupMemberIds(g.id)) emitGroups(uid);
  res.json(publicGroup(groupRow(g.id)));
});

app.delete('/api/groups/:id/members/:uid', auth, (req, res) => {
  const g = groupRow(req.params.id), target = Number(req.params.uid);
  if (!g || !isGroupMember(g.id, req.user.id)) return res.status(404).json({ error: 'No such group' });
  if (target !== req.user.id && g.owner_id !== req.user.id) return res.status(403).json({ error: 'Only the group owner can remove people' });
  if (!isGroupMember(g.id, target)) return res.status(404).json({ error: 'That user is not in the group' });
  db.prepare('DELETE FROM group_members WHERE group_id = ? AND user_id = ?').run(g.id, target);
  setGroupRoom(target, g.id, false);
  const remaining = groupMemberIds(g.id);
  if (!remaining.length) {
    deleteMessagesWhere('group_id = ?', [g.id]);
    db.prepare('DELETE FROM groups WHERE id = ?').run(g.id);
  } else if (g.owner_id === target) {
    db.prepare('UPDATE groups SET owner_id = ? WHERE id = ?').run(remaining[0], g.id);
  }
  io.to(`user:${target}`).emit('group:removed', { id: g.id, name: g.name });
  emitGroups(target);
  if (remaining.length) {
    emitGroupUpdated(g.id);
    for (const uid of remaining) emitGroups(uid);
  }
  res.json({ ok: true });
});

app.delete('/api/groups/:id', auth, (req, res) => {
  const g = groupRow(req.params.id);
  if (!g || !isGroupMember(g.id, req.user.id)) return res.status(404).json({ error: 'No such group' });
  if (g.owner_id !== req.user.id) return res.status(403).json({ error: 'Only the group owner can delete it' });
  const members = groupMemberIds(g.id);
  deleteMessagesWhere('group_id = ?', [g.id]);
  db.prepare('DELETE FROM group_members WHERE group_id = ?').run(g.id);
  db.prepare("DELETE FROM reads WHERE kind = 'g' AND target = ?").run(g.id);
  db.prepare('DELETE FROM groups WHERE id = ?').run(g.id);
  for (const uid of members) {
    setGroupRoom(uid, g.id, false);
    io.to(`user:${uid}`).emit('group:removed', { id: g.id, name: g.name });
    emitGroups(uid);
  }
  res.json({ ok: true });
});

// ---------- forward message ----------
app.post('/api/messages/:id/forward', auth, (req, res) => {
  const src = q.msg.get(Number(req.params.id));
  if (!src || !canSee(src, req.user.id)) return res.status(404).json({ error: 'Message not found' });
  const kind = req.body?.kind;
  const destId = Number(req.body?.id);
  let target;
  if (kind === 'c') {
    const ch = q.channel.get(destId);
    if (!socketCanSeeChannel(req.user.id, ch)) return res.status(403).json({ error: 'You cannot post in that channel' });
    if (isTimedOut(ch.server_id, req.user.id)) return res.status(403).json({ error: 'You are timed out' });
    target = { channelId: ch.id, serverId: ch.server_id };
  } else if (kind === 'g') {
    if (!isGroupMember(destId, req.user.id)) return res.status(403).json({ error: 'You are not in that group' });
    target = { groupId: destId };
  } else if (kind === 'd') {
    const problem = canDm(req.user.id, destId);
    if (problem) return res.status(403).json({ error: problem === 'You are blocked.' ? 'You cannot message this user' : problem });
    target = { toId: destId };
  } else return res.status(400).json({ error: 'Pick somewhere to forward to' });

  const srcMeta = parseJson(src.meta, {});
  let where = 'direct message', srcServerId = null;
  if (src.channel_id != null) {
    const ch = q.channel.get(src.channel_id);
    srcServerId = ch?.server_id ?? null; where = '#' + (ch?.name || 'channel');
  } else if (src.group_id != null) {
    where = groupRow(src.group_id)?.name || 'group';
  } else {
    where = 'direct message';
  }
  const attachment = src.attachment ? copyAttachment(src.attachment) : null;
  const meta = { forwarded: { originalId: src.id, from: authorFor(q.userFull.get(src.from_id), src.from_id, srcServerId), where, createdAt: src.created_at } };
  if (srcMeta.gif) meta.gif = srcMeta.gif;
  let content = src.content || '';
  if (!content && srcMeta.sticker) content = srcMeta.sticker.emoji || '';
  if (srcMeta.poll && !content) content = `📊 ${srcMeta.poll.question}`;
  if (!content && !attachment && !meta.gif) content = '📎 forwarded message';
  const message = insertMessage({
    fromId: req.user.id, channelId: target.channelId ?? null, toId: target.toId ?? null, groupId: target.groupId ?? null,
    content, attachment, meta
  });
  emitMessageNew(message);
  res.json(message);
});

// ---------- minigame stats, invite landing page, static client ----------
app.get('/api/games/stats', auth, (req, res) => {
  res.json(db.prepare('SELECT game, wins, played FROM game_stats WHERE user_id = ? ORDER BY game').all(req.user.id));
});
app.post('/api/games/stats', auth, (req, res) => {
  const game = String(req.body?.game || '').trim().slice(0, 32);
  if (!game) return res.status(400).json({ error: 'Game required' });
  const win = req.body?.win ? 1 : 0;
  db.prepare(`INSERT INTO game_stats (user_id, game, wins, played) VALUES (?, ?, ?, 1)
    ON CONFLICT(user_id, game) DO UPDATE SET wins = wins + excluded.wins, played = played + 1`).run(req.user.id, game, win);
  res.json(db.prepare('SELECT game, wins, played FROM game_stats WHERE user_id = ? AND game = ?').get(req.user.id, game));
});

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
app.get('/invite/:code', (req, res) => {
  const code = normalizeInvite(req.params.code);
  const srv = db.prepare('SELECT * FROM servers WHERE lower(invite_code) = ?').get(code);
  if (!srv) return res.status(404).send('<!doctype html><meta charset="utf-8"><title>Meowcord invite</title><body style="font-family:sans-serif;background:#1e1e2e;color:#cdd6f4;display:grid;place-items:center;height:100vh"><div><h1>Invite not valid</h1><p>Ask your friend for a fresh Meowcord invite code.</p></div></body>');
  const count = db.prepare('SELECT COUNT(*) c FROM server_members WHERE server_id = ?').get(srv.id).c;
  res.type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Join ${escapeHtml(srv.name)} on Meowcord</title>
<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#1e1e2e;color:#cdd6f4;font-family:system-ui,sans-serif}.card{background:#181825;border:1px solid #45475a;border-radius:14px;padding:28px 32px;max-width:420px;width:calc(100% - 40px);text-align:center}.icon{font-size:44px}.code{font:700 20px monospace;letter-spacing:.12em;background:#11111b;border:1px solid #45475a;border-radius:8px;padding:10px;margin:14px 0}button{background:#cba6f7;color:#1e1e2e;border:0;border-radius:8px;padding:10px 16px;font-weight:700;cursor:pointer}a{color:#89b4fa}p{color:#9399b2;line-height:1.5}</style></head>
<body><div class="card"><div class="icon">${escapeHtml(srv.icon || '🐱')}</div><h1>${escapeHtml(srv.name)}</h1><p>${escapeHtml(srv.description || 'You have been invited to a Meowcord server.')} · ${count} member${count === 1 ? '' : 's'}</p>
<div class="code" id="code">${escapeHtml(srv.invite_code)}</div>
<button onclick="navigator.clipboard.writeText('${escapeHtml(srv.invite_code)}')">Copy invite code</button>
<p>Open Meowcord, then either click <b>+ → Join a server</b> and paste the code, or run <code>/join ${escapeHtml(srv.invite_code)}</code>.</p>
<p><a href="meowcord://invite/${escapeHtml(srv.invite_code)}">Open in the Meowcord app</a></p></div></body></html>`);
});

app.use('/client', express.static(path.join(__dirname, '..', 'client')));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

server.listen(PORT, () => {
  console.log(`Meowcord server ${VERSION} listening on http://localhost:${PORT}`);
});
