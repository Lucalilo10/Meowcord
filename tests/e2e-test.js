// End-to-end test for the unified portable Meowcord.exe.
// Run from the project root:  node tests/e2e-test.js   (takes a couple of minutes; closes any running Meowcord first)
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname; // temporary .e2e-server-data / .e2e-client-data folders live next to this file
const EXE = path.join(ROOT, '..', 'Meowcord.exe');

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function killMeowcord() {
  try {
    execFileSync('powershell', ['-NoProfile', '-Command',
      "Get-Process Meowcord -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue"], { stdio: 'ignore' });
  } catch { /* ignore */ }
}

function killAll() {
  killMeowcord();
  for (const pid of pidsOnPorts([3199, 3201])) {
    try { execFileSync('taskkill', ['/F', '/PID', String(pid)], { stdio: 'ignore' }); } catch { /* ignore */ }
  }
}

function pidsOnPorts(ports) {
  try {
    const out = execFileSync('powershell', ['-NoProfile', '-Command',
      `Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -in ${ports.join(',')} } | ForEach-Object { $_.OwningProcess }`], { encoding: 'utf8' });
    return [...new Set(out.split(/\s+/).filter(Boolean).map(Number))];
  } catch { return []; }
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('eval error: ' + JSON.stringify(r.exceptionDetails));
    return r.result.value;
  }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

async function connectPage(debugPort, urlPart, timeoutMs = 90000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = '';
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const list = await res.json();
      const target = list.find((t) => t.type === 'page' && t.url.includes(urlPart));
      if (target) {
        const ws = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => {
          ws.addEventListener('open', resolve, { once: true });
          ws.addEventListener('error', () => reject(new Error('ws error')), { once: true });
        });
        return new CDP(ws);
      }
    } catch (e) { lastErr = e.message; }
    await sleep(500);
  }
  throw new Error(`timed out waiting for page ${urlPart} on ${debugPort} (${lastErr})`);
}

async function launch({ userData, mode, port }) {
  fs.rmSync(userData, { recursive: true, force: true });
  const child = spawn(EXE, [`--remote-debugging-port=${port}`], {
    env: { ...process.env, MEOWCORD_USERDATA: userData, MEOWCORD_MODE: mode },
    detached: true,
    stdio: 'ignore'
  });
  child.unref();
  return child;
}

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT FAILED: ' + msg);
  console.log('  ok - ' + msg);
}

(async () => {
  const serverData = path.join(ROOT, '.e2e-server-data');
  const clientData = path.join(ROOT, '.e2e-client-data');
  killAll();

  console.log('== 1. Server mode: first-time setup ==');
  await launch({ userData: serverData, mode: 'server', port: 9333 });
  let cdp = await connectPage(9333, 'server-host.html');
  await sleep(800);
  const firstTime = await cdp.eval(`(() => ({
    setupHidden: document.getElementById('setup').classList.contains('hidden'),
    mainHidden: document.getElementById('main').classList.contains('hidden'),
    hasPass: !!document.getElementById('setupPass'),
    status: null
  }))()`);
  assert(!firstTime.setupHidden && firstTime.mainHidden && firstTime.hasPass, 'first run shows the password setup form');

  const setupRes = await cdp.eval(`(async () => {
    const st = await window.meow.server.setup('first-secret', 3199);
    await new Promise(r => setTimeout(r, 500));
    return { ok: st.ok, running: st.running, port: st.port, inviteCode: st.inviteCode, error: st.error || null };
  })()`);
  assert(setupRes.ok && setupRes.inviteCode === 'first-secret' && setupRes.port === 3199, 'setup stores password and port');

  // wait for server HTTP
  let pingOk = false;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch('http://127.0.0.1:3199/api/ping');
      if (r.ok) { pingOk = true; break; }
    } catch { /* not up yet */ }
    await sleep(500);
  }
  assert(pingOk, 'embedded server answers /api/ping on port 3199');

  const regOld = await fetch('http://127.0.0.1:3199/api/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'tester', password: 'pw123456', invite: 'first-secret' })
  });
  assert(regOld.ok, 'register works with the configured password');

  console.log('== 2. Server host settings: change password ==');
  const uiState = await cdp.eval(`(async () => {
    document.getElementById('tabSettings').click();
    const settingsVisible = !document.getElementById('panelSettings').classList.contains('hidden');
    document.getElementById('newPass').value = 'second-secret';
    document.getElementById('changePassBtn').click();
    await new Promise(r => setTimeout(r, 2500));
    const st = await window.meow.server.status();
    return {
      settingsVisible,
      msg: document.getElementById('passError').textContent,
      inviteCode: st.inviteCode,
      running: st.running,
      shownInInfo: document.getElementById('serverInfo').textContent.includes('second-secret')
    };
  })()`);
  assert(uiState.settingsVisible, 'settings tab is reachable');
  assert(uiState.inviteCode === 'second-secret' && uiState.running, 'password changed and server restarted');
  assert(uiState.shownInInfo, 'new password is shown in host status');
  assert(/changed/i.test(uiState.msg), 'confirmation message shows');

  let pingOk2 = false;
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch('http://127.0.0.1:3199/api/ping'); if (r.ok) { pingOk2 = true; break; } } catch { /* wait */ }
    await sleep(500);
  }
  assert(pingOk2, 'server is back up after password change');
  const wrongInvite = await fetch('http://127.0.0.1:3199/api/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'tester2', password: 'pw123456', invite: 'first-secret' })
  });
  assert(wrongInvite.status === 403, 'old password is rejected for new accounts');
  const newInvite = await fetch('http://127.0.0.1:3199/api/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'tester3', password: 'pw123456', invite: 'second-secret' })
  });
  assert(newInvite.ok, 'new password is accepted for new accounts');
  cdp.close();

  console.log('== 3. Server mode: relaunch opens existing server ==');
  killAll();
  await sleep(1200);
  const keepUserData = () => {}; // do not wipe: relaunch with same data
  const child2 = spawn(EXE, ['--remote-debugging-port=9334'], {
    env: { ...process.env, MEOWCORD_USERDATA: serverData, MEOWCORD_MODE: 'server' },
    detached: true, stdio: 'ignore'
  });
  child2.unref();
  cdp = await connectPage(9334, 'server-host.html');
  await sleep(1200);
  const secondRun = await cdp.eval(`(async () => {
    const st = await window.meow.server.status();
    return {
      setupHidden: document.getElementById('setup').classList.contains('hidden'),
      mainHidden: document.getElementById('main').classList.contains('hidden'),
      inviteCode: st.inviteCode,
      port: st.port,
      running: st.running
    };
  })()`);
  assert(secondRun.setupHidden && !secondRun.mainHidden, 'existing server skips first-time setup');
  assert(secondRun.inviteCode === 'second-secret' && secondRun.port === 3199 && secondRun.running, 'server auto-starts with saved password and port');
  cdp.close();

  console.log('== 4. Client mode: first run shows sign-up ==');
  await launch({ userData: clientData, mode: 'client', port: 9335 });
  cdp = await connectPage(9335, 'renderer/index.html');
  await sleep(1200);
  const signup = await cdp.eval(`(() => ({
    loginVisible: !document.getElementById('login').classList.contains('hidden'),
    appHidden: document.getElementById('app').classList.contains('hidden'),
    inviteVisible: !document.getElementById('inviteRow').classList.contains('hidden'),
    submit: document.getElementById('loginSubmit').textContent,
    server: document.getElementById('loginServer').value
  }))()`);
  assert(signup.loginVisible && signup.appHidden, 'login screen is shown');
  assert(signup.inviteVisible && /Create account/i.test(signup.submit), 'first run opens the sign-up page');

  const loginRes = await cdp.eval(`(async () => {
    document.getElementById('loginServer').value = 'http://127.0.0.1:3199';
    document.getElementById('loginUser').value = 'clientuser';
    document.getElementById('loginPass').value = 'pw123456';
    document.getElementById('loginInvite').value = 'second-secret';
    document.getElementById('loginForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 500));
      if (!document.getElementById('app').classList.contains('hidden')) return { ok: true };
      const err = document.getElementById('loginError').textContent;
      if (err) return { ok: false, err };
    }
    return { ok: false, err: 'timeout' };
  })()`);
  assert(loginRes.ok, 'account created and app opened' + (loginRes.err ? ' (' + loginRes.err + ')' : ''));
  cdp.close();
  // give Chromium a moment to flush localStorage (login token) to disk before the hard kill
  await sleep(5000);

  console.log('== 5. Client mode: relaunch logs in automatically ==');
  killAll();
  await sleep(1200);
  // open the same exe again in server mode first: it auto-starts the saved server on 3199
  const childS = spawn(EXE, [], {
    env: { ...process.env, MEOWCORD_USERDATA: serverData, MEOWCORD_MODE: 'server' },
    detached: true, stdio: 'ignore'
  });
  childS.unref();
  let serverBack = false;
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch('http://127.0.0.1:3199/api/ping'); if (r.ok) { serverBack = true; break; } } catch { /* wait */ }
    await sleep(500);
  }
  assert(serverBack, 'launcher reopened in server mode auto-starts the server again');
  const child3 = spawn(EXE, ['--remote-debugging-port=9336'], {
    env: { ...process.env, MEOWCORD_USERDATA: clientData, MEOWCORD_MODE: 'client' },
    detached: true, stdio: 'ignore'
  });
  child3.unref();
  cdp = await connectPage(9336, 'renderer/index.html');
  await sleep(2500);
  const auto = await cdp.eval(`(async () => {
    for (let i = 0; i < 60; i++) {
      const a = document.getElementById('app');
      if (a && !a.classList.contains('hidden')) break;
      await new Promise(r => setTimeout(r, 500));
    }
    const a = document.getElementById('app');
    const l = document.getElementById('login');
    let ping = null;
    try { ping = (await fetch('http://127.0.0.1:3199/api/ping')).status; } catch (e) { ping = String(e); }
    return {
      appVisible: !!a && !a.classList.contains('hidden'),
      loginHidden: !!l && l.classList.contains('hidden'),
      server: localStorage.getItem('meowcord.server'),
      hasToken: !!localStorage.getItem('meowcord.token'),
      user: localStorage.getItem('meowcord.user'),
      loginError: (document.getElementById('loginError') || {}).textContent || '',
      ping
    };
  })()`);
  assert(auto.appVisible && auto.loginHidden, 'second run logs straight into the saved account ' + JSON.stringify(auto));
  cdp.close();

  console.log('== 6. Server + Client mode: one launch opens both ==');
  killAll();
  await sleep(1200);
  const child4 = spawn(EXE, ['--remote-debugging-port=9337'], {
    env: { ...process.env, MEOWCORD_USERDATA: serverData, MEOWCORD_MODE: 'both' },
    detached: true, stdio: 'ignore'
  });
  child4.unref();
  const hostCdp = await connectPage(9337, 'server-host.html');
  const clientCdp = await connectPage(9337, 'renderer/index.html');
  await sleep(1500);
  const bothHost = await hostCdp.eval(`(async () => { const st = await window.meow.server.status(); return { running: st.running, port: st.port, inviteCode: st.inviteCode }; })()`);
  assert(bothHost.running && bothHost.port === 3199 && bothHost.inviteCode === 'second-secret', 'both mode: host window opens and auto-starts the configured server');
  const bothClient = await clientCdp.eval(`({ loginVisible: !document.getElementById('login').classList.contains('hidden'), bridge: !!(window.meow && window.meow.server) })`);
  assert(bothClient.loginVisible && bothClient.bridge, 'both mode: chat client window opens next to the host');
  let pingBoth = false;
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch('http://127.0.0.1:3199/api/ping'); if (r.ok) { pingBoth = true; break; } } catch { /* wait */ }
    await sleep(500);
  }
  assert(pingBoth, 'both mode: server answers on port 3199 while the client window is open');
  hostCdp.close();
  clientCdp.close();

  killAll();
  fs.rmSync(serverData, { recursive: true, force: true });
  fs.rmSync(clientData, { recursive: true, force: true });
  console.log('ALL E2E TESTS PASSED');
  process.exit(0);
})().catch((e) => {
  console.error('E2E FAILED:', e && e.stack || e);
  killAll();
  process.exit(1);
});
