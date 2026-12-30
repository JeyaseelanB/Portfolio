/* Core Web Vitals against the production export, measured in headless Edge
   with CPU and network throttling for the mobile pass. Reports LCP, FCP, CLS
   and long-task total (the TBT proxy) as the browser's own PerformanceObserver
   reports them — nothing here is estimated. Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9550);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* Installed before navigation via Page.addScriptToEvaluateOnNewDocument, so
   the observers exist before the first paint they are meant to record. */
const COLLECTOR = String.raw`
window.__vitals = { lcp: 0, fcp: 0, cls: 0, longTasks: 0, longTaskCount: 0, lcpEl: '' };
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      window.__vitals.lcp = e.startTime;
      const el = e.element;
      window.__vitals.lcpEl = el
        ? el.tagName.toLowerCase() +
          (el.id ? '#' + el.id : '') +
          (typeof el.className === 'string' && el.className
            ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
            : '')
        : '(none)';
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
} catch (e) {}
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.name === 'first-contentful-paint') window.__vitals.fcp = e.startTime;
    }
  }).observe({ type: 'paint', buffered: true });
} catch (e) {}
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (!e.hadRecentInput) window.__vitals.cls += e.value;
    }
  }).observe({ type: 'layout-shift', buffered: true });
} catch (e) {}
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      window.__vitals.longTaskCount += 1;
      /* TBT counts only the part of each long task beyond 50ms. */
      window.__vitals.longTasks += Math.max(0, e.duration - 50);
    }
  }).observe({ type: 'longtask', buffered: true });
} catch (e) {}
`;

const PROFILES = [
  /* Moto G4-class: 4x CPU slowdown, Slow 4G. Google's own mobile preset. */
  {
    name: 'mobile',
    width: 390,
    height: 780,
    mobile: true,
    cpu: 4,
    net: { downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 },
  },
  { name: 'desktop', width: 1440, height: 900, mobile: false, cpu: 1, net: null },
];

const ROUTES = ['/', '/work/photoframes-studio'];

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-vitals-'));
  const edge = spawn(
    EDGE,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${dir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let c;
  const rows = [];
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');
    await c.send('Network.enable');
    await c.send('Emulation.setScriptExecutionDisabled', { value: false });
    await c.send('Page.addScriptToEvaluateOnNewDocument', { source: COLLECTOR });

    for (const p of PROFILES) {
      for (const route of ROUTES) {
        await c.send('Emulation.setDeviceMetricsOverride', {
          width: p.width,
          height: p.height,
          deviceScaleFactor: 1,
          mobile: p.mobile,
          screenWidth: p.width,
          screenHeight: p.height,
        });
        await c.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
        if (p.net) await c.send('Network.emulateNetworkConditions', { offline: false, ...p.net });
        else
          await c.send('Network.emulateNetworkConditions', {
            offline: false,
            downloadThroughput: -1,
            uploadThroughput: -1,
            latency: 0,
          });

        /* A cold load every time: the cache would otherwise make run two of
           the same route a measurement of the cache, not of the site. */
        await c.send('Network.clearBrowserCache');
        await c.send('Page.navigate', { url: 'about:blank' });
        await sleep(200);
        await c.send('Page.navigate', { url: BASE + route });
        await sleep(p.cpu > 1 ? 9000 : 5000);

        const v = await c.eval('window.__vitals');
        const extra = await c.eval(`(() => ({
          nodes: document.querySelectorAll('*').length,
          jsHeap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1,
          transferJS: performance.getEntriesByType('resource')
            .filter(r => r.name.endsWith('.js'))
            .reduce((n, r) => n + (r.transferSize || 0), 0),
          transferAll: performance.getEntriesByType('resource')
            .reduce((n, r) => n + (r.transferSize || 0), 0),
        }))()`);
        rows.push({ profile: p.name, route, ...v, ...extra });
        console.log(
          `${p.name.padEnd(8)} ${route.padEnd(26)} FCP=${Math.round(v.fcp)}ms  LCP=${Math.round(v.lcp)}ms  CLS=${v.cls.toFixed(4)}  TBT~=${Math.round(v.longTasks)}ms (${v.longTaskCount} long tasks)  LCPel=${v.lcpEl}  nodes=${extra.nodes}  js=${Math.round(extra.transferJS / 1024)}kB  all=${Math.round(extra.transferAll / 1024)}kB`
        );
      }
    }
  } finally {
    c?.close();
    edge.kill();
  }
  fs.writeFileSync(path.join(__dirname, 'vitals.json'), JSON.stringify(rows, null, 2));
  console.log('\nwrote scripts/audit/vitals.json');
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
