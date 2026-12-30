/* Walks the Skills section down the page in small steps, screenshotting each
   stop and measuring every card. Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9477);
const BASE = process.env.BASE || 'http://127.0.0.1:3001';
const OUT = process.env.OUT || path.join(os.tmpdir(), 'skills-shots');
const W = Number(process.env.W || 1440);
const H = Number(process.env.H || 900);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROBE = String.raw`(() => {
  const sec = document.querySelector('#skills');
  if (!sec) return { missing: true };
  const vw = innerWidth, vh = innerHeight;
  const box = (el) => { const r = el.getBoundingClientRect(); return {
    x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const rows = [];
  for (const el of sec.querySelectorAll('.sk-grid__cell, .sk-card, .sk-eng__item, .sk-tool, .sk-marquee, .sk-heading')) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    rows.push({
      sel: el.className.split(' ').slice(0, 2).join('.'),
      variant: el.dataset ? (el.dataset.variant || '') : '',
      ...box(el),
      op: Number(s.opacity).toFixed(2),
      tf: s.transform === 'none' ? '' : s.transform,
      vis: s.visibility,
      ovfRight: Math.round(r.right - vw),
      clipped: r.width < 2 || r.height < 2,
    });
  }
  const d = document.documentElement;
  return {
    scrollY: Math.round(scrollY),
    sec: box(sec),
    docOverflowX: Math.max(0, d.scrollWidth - d.clientWidth),
    vw, vh,
    rows,
  };
})()`;

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-skills-'));
  const edge = spawn(
    EDGE,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let client;
  try {
    client = await attach(PORT);
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Log.enable');
    const errors = [];
    client.on((m) => {
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
        errors.push(m.params.entry.text.slice(0, 300));
      if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        errors.push((d.exception?.description || d.text || '').slice(0, 300));
      }
    });

    await client.send('Emulation.setDeviceMetricsOverride', {
      width: W, height: H, deviceScaleFactor: 1, mobile: false,
      screenWidth: W, screenHeight: H,
    });
    await client.send('Page.navigate', { url: BASE + '/' });
    await sleep(2000);
    // Dev-mode compiles the lazy chunks on demand; wait for the shell itself.
    await client.eval(`(async () => { for (let i = 0; i < 300; i += 1) { if (document.querySelector('header')) return true; await new Promise((r) => setTimeout(r, 200)); } return false; })()`);
    // The sections below the fold are client-only dynamic imports; walk the
    // page once so every one of them mounts before anything is measured.
    await client.eval(`(async () => {
      const step = innerHeight * 0.7;
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 180));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 600));
      for (let i = 0; i < 80; i += 1) {
        if (document.querySelector('#skills .sk-grid')) return true;
        await new Promise((r) => setTimeout(r, 100));
      }
      return false;
    })()`);
    await sleep(1200);

    // Walk down from just before #skills to just past it, like a reader would.
    const top = await client.eval(
      `(() => { const s = document.querySelector('#skills'); return s ? Math.round(s.getBoundingClientRect().top + scrollY) : -1; })()`
    );
    const height = await client.eval(
      `(() => { const s = document.querySelector('#skills'); return s ? Math.round(s.getBoundingClientRect().height) : 0; })()`
    );
    console.log('skills top=', top, 'height=', height);
    if (top < 0) {
      console.log(await client.eval(`JSON.stringify({ title: document.title, ids: [...document.querySelectorAll('[id]')].map(e=>e.id).slice(0,40), classes: [...document.body.querySelectorAll('section,main,div')].slice(0,15).map(e=>e.className).join(' | '), h: document.documentElement.scrollHeight, text: document.body.innerText.slice(0,300) })`));
      console.log('errors', errors.slice(0, 10));
      throw new Error('#skills not found');
    }

    const step = Math.round(H * 0.5);
    const stops = [];
    for (let y = Math.max(0, top - H * 0.6); y < top + height + H * 0.3; y += step) stops.push(Math.round(y));

    const report = [];
    for (let i = 0; i < stops.length; i += 1) {
      await client.eval(`window.scrollTo(0, ${stops[i]})`);
      await sleep(900);
      const data = await client.eval(PROBE);
      report.push(data);
      const shot = await client.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUT, `s${String(i).padStart(2, '0')}-y${stops[i]}.png`), Buffer.from(shot.data, 'base64'));
    }

    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ errors, report }, null, 2));

    // Summary: anything invisible or overflowing at any stop.
    const bad = new Map();
    for (const stop of report) {
      for (const r of stop.rows) {
        const issues = [];
        if (Number(r.op) < 0.99) issues.push(`opacity ${r.op}`);
        if (r.ovfRight > 1) issues.push(`overflows right by ${r.ovfRight}`);
        if (r.clipped) issues.push('zero-size');
        if (r.vis !== 'visible') issues.push(`visibility ${r.vis}`);
        if (issues.length) {
          const key = `${r.sel}|${r.variant}`;
          if (!bad.has(key)) bad.set(key, []);
          bad.get(key).push(`y=${stop.scrollY} ${issues.join(', ')}`);
        }
      }
      if (stop.docOverflowX > 0) console.log(`y=${stop.scrollY} DOC overflow-x ${stop.docOverflowX}px`);
    }
    for (const [k, v] of bad) console.log(k, '->', v.slice(0, 4).join(' | '));
    console.log('console errors:', errors.length, errors.slice(0, 5));
    console.log('shots in', OUT);
  } finally {
    if (client) client.close();
    edge.kill();
  }
})();
