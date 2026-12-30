/* Screenshots, for looking at. Captures each section at a given width so the
   desktop composition can be checked against what it is supposed to be, and
   so the Skills bento — the one part of this page whose stylesheet is new —
   can be seen at a phone, a tablet and a desktop width.
   Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9420);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const OUT = path.join(__dirname, 'shots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* width -> [height, sections] */
const PLAN = [
  { w: 1440, h: 900, sections: ['home', 'about', 'skills', 'work', 'experience', 'contact'] },
  { w: 1920, h: 1080, sections: ['home', 'skills'] },
  { w: 390, h: 780, sections: ['home', 'skills', 'work', 'experience', 'contact'] },
  { w: 768, h: 1024, sections: ['skills', 'work'] },
  { w: 320, h: 568, sections: ['home', 'skills'] },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-shot-'));
  const edge = spawn(
    EDGE,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${dir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let c;
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');

    for (const { w, h, sections } of PLAN) {
      await c.send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: w <= 820,
        screenWidth: w,
        screenHeight: h,
      });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: w <= 820 });
      await c.send('Page.navigate', { url: `${BASE}/` });
      await sleep(2500);

      /* Walk the whole page once so every lazy chunk commits and every
         reveal has fired, then come back and shoot each section from the
         top. Shooting on the way down catches reveals mid-flight.

         Through Lenis, not `window.scrollTo`: Lenis re-applies its own target
         every frame, so a native scroll is undone before the next step and
         the page never moves. Every screenshot in the first run of this
         script was the top of the hero for exactly that reason. */
      await c.eval(String.raw`(async () => {
        const goto = (y) =>
          window.__lenis
            ? window.__lenis.scrollTo(y, { immediate: true, force: true })
            : window.scrollTo(0, y);
        const step = window.innerHeight * 0.8;
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
          goto(y);
          await new Promise((r) => setTimeout(r, 110));
        }
        goto(0);
        await new Promise((r) => setTimeout(r, 900));
      })()`);

      for (const id of sections) {
        await c.eval(`(() => {
          const el = document.getElementById(${JSON.stringify(id)});
          if (!el) return false;
          const top = el.getBoundingClientRect().top + window.scrollY;
          const y = ${id === 'home' ? '0' : 'Math.max(0, top - 10)'};
          if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true });
          else window.scrollTo(0, y);
          return true;
        })()`);
        await sleep(1100);
        const shot = await c.send('Page.captureScreenshot', { format: 'png' });
        const file = path.join(OUT, `${w}-${id}.png`);
        fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
        console.log(`wrote ${path.relative(process.cwd(), file)}`);
      }
    }
  } finally {
    c?.close();
    edge.kill();
  }
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
