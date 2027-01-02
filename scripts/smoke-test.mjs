/**
 * 零依赖浏览器冒烟测试：通过 Chrome DevTools Protocol (CDP) 驱动本机 Edge/Chrome。
 * 用法：先启动 `pnpm preview`，再执行 `EDGE_PATH="..." node scripts/smoke-test.mjs`。
 * 环境变量：BASE_URL（默认 http://127.0.0.1:4329）、EDGE_PATH（自动探测常见 Edge/Chrome 路径）。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:4329').replace(/\/$/, '');
const EDGE_CANDIDATES = [
  process.env.EDGE_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean);
const browserBin = EDGE_CANDIDATES.find((p) => fs.existsSync(p));
if (!browserBin) {
  console.error('未找到 Edge/Chrome，请通过 EDGE_PATH 指定浏览器可执行文件路径。');
  process.exit(1);
}

const PORT = 9334;
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'setsuna-cdp-'));
const proc = spawn(browserBin, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${userDataDir}`,
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getTargetWs() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error('无法连接浏览器 CDP 端口');
}

let ws;
let nextId = 0;
const pending = new Map();
const loadedWaiters = [];

async function connect(url) {
  ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === 'Fetch.requestPaused') {
      // Patterns are installed only for the failure-injection checks below.
      send('Fetch.failRequest', { requestId: msg.params.requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    } else if (msg.method === 'Page.loadEventFired') {
      while (loadedWaiters.length) loadedWaiters.shift()();
    }
  });
}

function send(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
  return res.result.value;
}

async function navigate(url) {
  const loaded = new Promise((r) => loadedWaiters.push(r));
  await send('Page.navigate', { url });
  await Promise.race([loaded, sleep(4000)]);
  await sleep(700);
}

async function setViewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
}

const overflowExpr = `(() => {
  const vw = window.innerWidth;
  const list = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > vw + 1 && !el.closest('.marquee-track, .marquee-band')) {
      list.push({ tag: el.tagName, cls: String(el.className).slice(0, 60), right: Math.round(r.right), width: Math.round(r.width) });
      if (list.length >= 12) break;
    }
  }
  return { innerWidth: vw, docScrollWidth: document.documentElement.scrollWidth, overflowPx: document.documentElement.scrollWidth - vw, culprits: list };
})()`;

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(detail)}`);
}

try {
  await connect(await getTargetWs());
  await send('Page.enable');
  await send('Runtime.enable');

  // 1. 桌面首页无横向溢出
  await setViewport(1440, 900);
  await navigate(BASE + '/');
  const desktopOverflow = await evaluate(overflowExpr);
  record('桌面首页无横向溢出', desktopOverflow.overflowPx <= 1, desktopOverflow);

  // 2. 移动端首页无横向溢出 + 截图
  await setViewport(390, 844);
  await navigate(BASE + '/');
  const mobileOverflow = await evaluate(overflowExpr);
  record('移动端首页无横向溢出', mobileOverflow.overflowPx <= 1, mobileOverflow);

  // 3. 首页年代索引和精选人物链接
  const homeNav = await evaluate(`({
    chapters: document.querySelectorAll('.era-index-row').length,
    featured: document.querySelectorAll('.person-card').length,
    hero: document.querySelectorAll('.collage-grid > a').length,
  })`);
  record('首页五年代、六精选及四封面', homeNav.chapters === 5 && homeNav.featured === 6 && homeNav.hero === 4, homeNav);

  // 4. 主题切换（默认浅色 -> 月夜）
  const themeToggle = await evaluate(`(() => {
    const btn = document.querySelector('#theme-toggle');
    const before = document.documentElement.dataset.theme || document.documentElement.className;
    btn.click();
    const after = document.documentElement.dataset.theme || document.documentElement.className;
    return { before, after, saved: localStorage.getItem('setsuna-theme') };
  })()`);
  record('月夜主题切换生效', themeToggle.before !== themeToggle.after, themeToggle);

  // 5. 档案页关键词与标签筛选
  await setViewport(1440, 1000);
  await navigate(BASE + '/archive/');
  const filterRes = await evaluate(`(() => {
    const input = document.querySelector('#filter-q') || document.querySelector('input[type="search"], .filter-top input');
    input.value = '中森明菜';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const visible = [...document.querySelectorAll('.person-card')].filter((c) => !c.hidden && !c.closest('[data-archive-chapter][hidden]'));
    return { visibleCount: visible.length, firstName: visible[0]?.getAttribute('data-name')?.slice(0, 12) || null, url: location.search };
  })()`);
  record('档案页关键词筛选“中森明菜”只显示 1 人', filterRes.visibleCount === 1, filterRes);

  const resetRes = await evaluate(`(() => {
    document.querySelector('#reset-filters').click();
    return { count: document.querySelector('#result-count').textContent,
      chapters: document.querySelectorAll('[data-archive-chapter]:not([hidden])').length,
      extras: document.querySelectorAll('#tag-group, #category-select, .sort-btn').length };
  })()`);
  record('恢复26位及5个年代，无多余筛选', resetRes.count === '26' && resetRes.chapters === 5 && resetRes.extras === 0, resetRes);

  await navigate(BASE + '/archive/?era=bubble-apex');
  const eraFilterRes = await evaluate(`({
    count: document.querySelector('#bubble-apex').querySelectorAll('.person-card').length,
    all: document.querySelectorAll('.person-card:not([hidden])').length
  })`);
  record('旧年代链接仍可访问且全部26位可见', eraFilterRes.count === 6 && eraFilterRes.all === 26, eraFilterRes);

  // 6. 人物详情页只呈现巅峰年份（页面不含后期人生内容）
  await navigate(BASE + '/people/nakamori-akina/');
  const personCheck = await evaluate(`({
    title: document.querySelector('h1')?.textContent,
    hasLateWord: document.body.innerText.includes('晚年'),
    mediaCount: document.querySelectorAll('img').length,
    specimenCount: document.querySelectorAll('.specimen-plate').length
  })`);
  record('人物页正常渲染且无“晚年”内容', personCheck.title === '中森明菜' && !personCheck.hasLateWord, personCheck);

  // 7. 构建同源图片时，阻断 R2 不能影响正常封面加载。
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*r2.dev/*', resourceType: 'Image' }] });
  await navigate(BASE + '/archive/');
  const archivePhotos = await evaluate(`(async () => {
    const imgs = [...document.querySelectorAll('[data-portrait-image]')];
    imgs.forEach(i => i.loading = 'eager');
    await Promise.all(imgs.map(i => i.decode().catch(() => {})));
    return {
      all: imgs.length,
      loaded: imgs.filter(i => i.naturalWidth > 0).length,
      sameOrigin: imgs.filter(i => i.naturalWidth > 0 && new URL(i.currentSrc).origin === location.origin).length
    };
  })()`);
  if (process.env.EXPECT_SAME_ORIGIN === '1') {
    record('R2 不可达时全部26位封面仍从本站解码', archivePhotos.all === 26 && archivePhotos.loaded === 26 && archivePhotos.sameOrigin === 26, archivePhotos);
  } else {
    record('R2 不可达时六张内置开放肖像仍可解码', archivePhotos.all === 26 && archivePhotos.sameOrigin >= 6, archivePhotos);
  }

  // 8. 同站缓存和 R2 同时失败时仍可安全降级。
  await send('Fetch.disable');
  await send('Network.clearBrowserCache');
  await send('Fetch.enable', { patterns: [
    { urlPattern: '*r2.dev/*', resourceType: 'Image' },
    { urlPattern: '*media-cache/people/nakamori-akina/*', resourceType: 'Image' }
  ] });
  await navigate(BASE + '/people/nakamori-akina/');
  let inaccessible;
  for (let i = 0; i < 32; i++) {
    inaccessible = await evaluate(`({
      fallback: !document.querySelector('[data-portrait-fallback]').hidden,
      photoHidden: document.querySelector('[data-portrait-photo]').hidden
    })`);
    if (inaccessible.fallback && inaccessible.photoHidden) break;
    await sleep(250);
  }
  record('本站缓存与 R2 均失败时仍然降级', inaccessible.fallback && inaccessible.photoHidden, inaccessible);

  await send('Fetch.disable');
  await send('Fetch.enable', { patterns: [{ urlPattern: '*r2.dev/*', resourceType: 'Image' }] });
  await navigate(BASE + '/people/hara-setsuko/');
  const local = await evaluate(`({
    loaded: document.querySelector('[data-portrait-image]').naturalWidth > 0,
    local: new URL(document.querySelector('[data-portrait-image]').currentSrc).origin === location.origin,
    gallery: !!document.querySelector('.portrait-gallery'),
    corrected: document.body.innerText.includes('孝子'),
    noGenericSearch: !document.querySelector('a[href*="google.com/search"]')
  })`);
  record('原节子本地肖像、影像拾遗及已更正角色', local.loaded && local.local && local.gallery && local.corrected && local.noGenericSearch, local);
  await send('Fetch.disable');

  // 9. 保存最终移动截图
  await setViewport(390, 2200);
  await navigate(BASE + '/');
  const shotMobile = await send('Page.captureScreenshot', { format: 'png' });
  const shotDir = process.env.SHOT_DIR || path.join(os.tmpdir(), 'setsuna-shots-cdp');
  fs.mkdirSync(shotDir, { recursive: true });
  fs.writeFileSync(path.join(shotDir, 'mobile-fixed.png'), Buffer.from(shotMobile.data, 'base64'));
  console.log('Mobile screenshot saved to', path.join(shotDir, 'mobile-fixed.png'));

  await Promise.race([send('Browser.close'), sleep(400)]);
  await sleep(400);
} catch (err) {
  console.error('冒烟测试执行异常:', err);
  try { proc.kill(); } catch {}
  process.exit(1);
} finally {
  try { ws?.close(); } catch {}
  try { proc.kill(); } catch {}
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
}

const failed = results.filter((r) => !r.pass);
console.log(`\n汇总：${results.length - failed.length}/${results.length} 项通过`);
process.exit(failed.length ? 1 : 0);
