/**
 * ตรวจหน้าเว็บอัตโนมัติ (เกณฑ์ 7.7 DevTools ไม่มี Error และ 7.10 Responsive)
 *
 * เปิด Chrome แบบ headless ผ่าน Chrome DevTools Protocol (ไม่ต้องติดตั้ง package เพิ่ม — ใช้ WebSocket ที่มากับ Node 22+)
 * แล้วเข้าทุกหน้าของทั้ง 3 บทบาท ในขนาดจอ Desktop และมือถือ เพื่อเก็บ:
 *   - Console error / warning และ exception ของ JavaScript
 *   - Network request ที่ล้มเหลว (HTTP ≥ 400 หรือโหลดไม่สำเร็จ)
 *   - หน้าที่กว้างเกินจอ (ต้องเลื่อนแนวนอน)
 *   - ภาพหน้าจอเต็มหน้า
 *
 * ใช้งาน (ต้องรันระบบไว้ก่อน เช่น docker compose up -d):
 *   node tools/ui-check/check.mjs
 *   BASE_URL=http://localhost:5173 node tools/ui-check/check.mjs     # ตรวจกับ vite dev server (เห็น Vue warning)
 *   CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" node tools/ui-check/check.mjs
 *   EXTRA_PAGES=/admin/reports/evaluatees/999 node tools/ui-check/check.mjs   # เพิ่มหน้าของ admin ที่ต้องการตรวจ (คั่นด้วย ,)
 *   PROFILE=contest BASE_URL=http://localhost:5173 node tools/ui-check/check.mjs  # ตรวจฉบับแข่ง (contest-edition) เฉพาะจอ Desktop
 *
 * สคริปต์สร้างผู้ใช้ทดสอบชั่วคราว (ผู้รับการประเมิน + กรรมการ) ในรอบที่เปิดอยู่ แล้วลบทิ้งเมื่อจบ
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const OUT = path.resolve(process.env.OUT_DIR || 'ui-check-output');
const ADMIN = { email: process.env.ADMIN_EMAIL || 'admin@hr.local', password: process.env.ADMIN_PASSWORD || 'Admin@1234' };
const PORT = 9333 + Math.floor(Math.random() * 500);

const CONTEST = process.env.PROFILE === 'contest';
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, mobile: false },
  { name: 'mobile', width: 390, height: 844, mobile: true },
].filter((v) => !CONTEST || !v.mobile); // ฉบับแข่งรองรับ Desktop อย่างเดียว

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = {
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
    win32: [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    ],
    linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
  }[process.platform] || [];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('ไม่พบ Chrome — ตั้งค่า CHROME_PATH');
  return found;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────────────────────── API ของระบบ (เตรียมผู้ใช้ทดสอบ) ─────────────────────────
async function api(method, url, { token, body } = {}) {
  const res = await fetch(`${BASE}/api${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status} ${json.message || ''}`);
  return json.data;
}

async function login(email, password) {
  return api('POST', '/auth/login', { body: { email, password } });
}

async function setupUsers(adminToken) {
  const stamp = Date.now();
  const make = async (role, label) => {
    const email = `uicheck.${label}.${stamp}@test.local`;
    const user = await api('POST', '/users', {
      token: adminToken,
      body: { email, password: 'Check1234', fullName: `ทดสอบหน้าจอ ${label}`, position: 'ครู', department: 'แผนกทดสอบ', role },
    });
    const first = await login(email, 'Check1234');
    return { id: user.id, email, firstSession: first };
  };
  const evaluatee = await make('evaluatee', 'evaluatee');
  const evaluator = await make('evaluator', 'evaluator');
  // หน้าเปลี่ยนรหัสผ่าน: เก็บ session ก่อนเปลี่ยนไว้ตรวจหน้า /change-password
  const changePasswordSession = evaluatee.firstSession;
  for (const u of [evaluatee, evaluator]) {
    u.session = await api('PUT', '/auth/change-password', {
      token: u.firstSession.token,
      body: { currentPassword: 'Check1234', newPassword: 'Ready1234' },
    });
  }
  const periods = await api('GET', '/periods', { token: adminToken });
  const period = periods.find((p) => p.status === 'open') || periods[0];
  let assignmentId = null;
  if (period) {
    const a = await api('POST', '/assignments', {
      token: adminToken,
      body: { periodId: period.id, evaluateeId: evaluatee.id, evaluatorId: evaluator.id, committeeRole: 'chair' },
    });
    assignmentId = a.id;
  }
  return { evaluatee, evaluator, changePasswordSession, assignmentId, periodId: period?.id };
}

// ───────────────────────── Chrome DevTools Protocol ─────────────────────────
async function launchChrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-check-'));
  const proc = spawn(
    chromePath(),
    ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'],
    { stdio: 'ignore' },
  );
  for (let i = 0; i < 50; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return { proc, profile, wsUrl: page.webSocketDebuggerUrl };
    } catch {
      /* ยังไม่พร้อม */
    }
    await sleep(200);
  }
  proc.kill();
  throw new Error('เปิด Chrome ไม่สำเร็จ');
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const listeners = new Map();
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method) {
        (listeners.get(msg.method) || []).forEach((fn) => fn(msg.params));
      }
    };
    ws.onerror = reject;
    ws.onopen = () =>
      resolve({
        send: (method, params = {}) =>
          new Promise((res, rej) => {
            seq += 1;
            pending.set(seq, { res, rej });
            ws.send(JSON.stringify({ id: seq, method, params }));
          }),
        on: (method, fn) => listeners.set(method, [...(listeners.get(method) || []), fn]),
        close: () => ws.close(),
      });
  });
}

// ───────────────────────── ตรวจหน้า ─────────────────────────
async function main() {
  fs.mkdirSync(path.join(OUT, 'screenshots'), { recursive: true });
  console.log(`🔎 ตรวจ ${BASE}`);

  const adminSession = await login(ADMIN.email, ADMIN.password);
  const fx = await setupUsers(adminSession.token);

  const extra = (process.env.EXTRA_PAGES || '').split(',').map((p) => p.trim()).filter(Boolean);
  const scenarios = CONTEST
    ? [
        { role: 'guest', session: null, pages: ['/login'] },
        { role: 'first-login', session: fx.changePasswordSession, pages: ['/change-password'] },
        {
          role: 'admin',
          session: adminSession,
          pages: ['/admin', '/admin/users', '/admin/periods', '/admin/assignments', '/admin/progress', `/admin/reports/${fx.evaluatee.id}`, '/admin/backup', '/profile', ...extra],
        },
        { role: 'evaluatee', session: fx.evaluatee.session, pages: ['/me', '/me/report', '/profile'] },
        { role: 'evaluator', session: fx.evaluator.session, pages: ['/evaluator', `/evaluator/${fx.assignmentId}`, '/profile'] },
      ]
    : [
        { role: 'guest', session: null, pages: ['/login'] },
        { role: 'first-login', session: fx.changePasswordSession, pages: ['/change-password'] },
        {
          role: 'admin',
          session: adminSession,
          pages: [
            '/', '/admin/periods', `/admin/periods/${fx.periodId}`, '/admin/assignments', '/admin/progress', '/admin/reports/summary',
            '/admin/validation', '/admin/backup', '/admin/users', `/admin/reports/evaluatees/${fx.evaluatee.id}`, '/profile',
            ...extra,
          ],
        },
        { role: 'evaluatee', session: fx.evaluatee.session, pages: ['/', '/my-evaluation', '/my-report', '/profile'] },
        { role: 'evaluator', session: fx.evaluator.session, pages: ['/', '/evaluator', `/evaluator/assignments/${fx.assignmentId}`, '/profile'] },
      ];

  const chrome = await launchChrome();
  const cdp = await connect(chrome.wsUrl);
  await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map((m) => cdp.send(m)));

  // ตัวเก็บเหตุการณ์ของหน้าปัจจุบัน
  let events = { console: [], network: [] };
  const inflight = new Set();
  const urls = new Map();
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (['error', 'warning', 'assert'].includes(p.type)) {
      events.console.push(`[${p.type}] ${p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300)}`);
    }
  });
  cdp.on('Runtime.exceptionThrown', (p) => events.console.push(`[exception] ${p.exceptionDetails.exception?.description || p.exceptionDetails.text}`.slice(0, 300)));
  cdp.on('Log.entryAdded', (p) => {
    if (p.entry.level === 'error' && p.entry.source !== 'network') events.console.push(`[log] ${p.entry.text}`.slice(0, 300));
  });
  cdp.on('Network.requestWillBeSent', (p) => {
    inflight.add(p.requestId);
    urls.set(p.requestId, p.request.url);
  });
  cdp.on('Network.responseReceived', (p) => {
    if (p.response.status >= 400) events.network.push(`${p.response.status} ${p.response.url.replace(BASE, '')}`);
  });
  cdp.on('Network.loadingFinished', (p) => inflight.delete(p.requestId));
  cdp.on('Network.loadingFailed', (p) => {
    inflight.delete(p.requestId);
    if (!p.canceled) events.network.push(`FAILED ${p.errorText} ${String(urls.get(p.requestId)).replace(BASE, '')}`);
  });

  /** รอจนไม่มี request ค้าง 600ms ติดกัน (หรือครบเวลา) */
  async function waitIdle(timeout = 10000) {
    const start = Date.now();
    let quietSince = Date.now();
    while (Date.now() - start < timeout) {
      if (inflight.size) quietSince = Date.now();
      else if (Date.now() - quietSince > 600) return;
      await sleep(100);
    }
  }

  async function open(urlPath) {
    const loaded = new Promise((r) => cdp.on('Page.loadEventFired', r));
    await cdp.send('Page.navigate', { url: BASE + urlPath });
    await Promise.race([loaded, sleep(10000)]);
    await waitIdle();
    await sleep(400); // ให้ transition/animation จบ
  }

  async function setSession(session) {
    await open('/login');
    const js = session
      ? `localStorage.setItem('token', ${JSON.stringify(JSON.stringify(session.token))}); localStorage.setItem('user', ${JSON.stringify(JSON.stringify(session.user))});`
      : 'localStorage.clear();';
    await cdp.send('Runtime.evaluate', { expression: js });
  }

  const results = [];
  try {
    for (const vp of VIEWPORTS) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.mobile });
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: vp.mobile });
      for (const sc of scenarios) {
        await setSession(sc.session);
        for (const pagePath of sc.pages) {
          events = { console: [], network: [] };
          await open(pagePath);
          const { result } = await cdp.send('Runtime.evaluate', {
            returnByValue: true,
            expression: `({ path: location.pathname, overflow: document.documentElement.scrollWidth - window.innerWidth,
              wide: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > window.innerWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('.v-table__wrapper, .table-wrap, .v-slide-group, .v-navigation-drawer, .v-overlay-container, .v-tooltip') }).slice(0, 5).map(e => e.tagName.toLowerCase() + '.' + [...e.classList].slice(0, 3).join('.')) })`,
          });
          const info = result.value;
          const { contentSize } = await cdp.send('Page.getLayoutMetrics');
          const shotName = `${vp.name}-${sc.role}-${pagePath.replace(/\//g, '_').replace(/^_/, '') || 'home'}.png`;
          const shot = await cdp.send('Page.captureScreenshot', {
            format: 'png',
            captureBeyondViewport: true,
            clip: { x: 0, y: 0, width: vp.width, height: Math.min(Math.ceil(contentSize.height), 6000), scale: 1 },
          });
          fs.writeFileSync(path.join(OUT, 'screenshots', shotName), Buffer.from(shot.data, 'base64'));
          const row = {
            viewport: vp.name,
            role: sc.role,
            page: pagePath,
            landedOn: info.path,
            console: events.console,
            network: events.network,
            overflowPx: Math.max(0, info.overflow),
            wideElements: info.wide,
            screenshot: `screenshots/${shotName}`,
          };
          row.ok = !row.console.length && !row.network.length && row.overflowPx === 0 && row.landedOn === pagePath;
          results.push(row);
          console.log(`${row.ok ? '✔' : '✖'} ${vp.name.padEnd(7)} ${sc.role.padEnd(11)} ${pagePath}${row.ok ? '' : `  → ${[row.landedOn !== pagePath && `ไปที่ ${row.landedOn}`, row.console.length && `console ${row.console.length}`, row.network.length && `network ${row.network.length}`, row.overflowPx && `ล้นจอ ${row.overflowPx}px`].filter(Boolean).join(', ')}`}`);
        }
      }
    }
  } finally {
    cdp.close();
    chrome.proc.kill();
    await sleep(300);
    fs.rmSync(chrome.profile, { recursive: true, force: true });
    for (const u of [fx.evaluatee, fx.evaluator]) await api('DELETE', `/users/${u.id}`, { token: adminSession.token }).catch(() => {});
  }

  // ───── รายงาน ─────
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ base: BASE, checkedAt: new Date().toISOString(), results }, null, 2));
  const failed = results.filter((r) => !r.ok);
  const md = [
    `# ผลตรวจหน้าเว็บ (${BASE})`,
    '',
    `ตรวจเมื่อ ${new Date().toLocaleString('th-TH')} — ผ่าน ${results.length - failed.length}/${results.length} หน้า`,
    '',
    '| จอ | บทบาท | หน้า | Console | Network | ล้นจอ | ภาพ |',
    '|---|---|---|---|---|---|---|',
    ...results.map((r) => `| ${r.viewport} | ${r.role} | \`${r.page}\` | ${r.console.length ? `❌ ${r.console.length}` : '✅'} | ${r.network.length ? `❌ ${r.network.length}` : '✅'} | ${r.overflowPx ? `❌ ${r.overflowPx}px` : '✅'} | [ภาพ](${r.screenshot}) |`),
    '',
    ...(failed.length ? ['## รายละเอียดที่ไม่ผ่าน', '', ...failed.flatMap((r) => [`### ${r.viewport} · ${r.role} · \`${r.page}\``, ...r.console.map((c) => `- ${c}`), ...r.network.map((n) => `- ${n}`), ...(r.overflowPx ? [`- ล้นจอ ${r.overflowPx}px: ${r.wideElements.join(', ')}`] : []), ...(r.landedOn !== r.page ? [`- ถูกพาไปหน้า ${r.landedOn}`] : []), ''])] : []),
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'report.md'), `${md}\n`);
  console.log(`\n${failed.length ? '❌' : '✅'} ผ่าน ${results.length - failed.length}/${results.length} — รายงาน: ${path.join(OUT, 'report.md')}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error('❌', err.message);
  process.exit(2);
});
