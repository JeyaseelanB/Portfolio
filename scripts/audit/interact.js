/* Interaction probes: the mobile drawer, deep-link anchor landing, the hero
   opening, and the Skills bento at phone widths. Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9355);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-ix-'));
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
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');

    const viewport = async (width, height) => {
      await c.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width <= 820,
        screenWidth: width,
        screenHeight: height,
      });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: width <= 820 });
      await c.send('Emulation.setEmitTouchEventsForMouse', {
        enabled: width <= 820,
        configuration: width <= 820 ? 'mobile' : 'desktop',
      });
    };

    const go = async (url, wait = 2000) => {
      await c.send('Page.navigate', { url: BASE + url });
      await sleep(wait);
    };

    /* ── A. the mobile drawer ─────────────────────────────────────────── */
    console.log('\n=== A. mobile drawer (390x780) ===');
    await viewport(390, 780);
    await go('/');
    console.log(
      await c.eval(String.raw`(async () => {
        const burger = document.querySelector('.header__hamburger');
        burger.click();
        await new Promise(r => setTimeout(r, 600));
        const before = window.scrollY;
        // What a finger does: a wheel gesture and a programmatic scroll both
        // go through paths the lock has to cover.
        window.scrollBy(0, 600);
        await new Promise(r => setTimeout(r, 400));
        const nav = document.querySelector('.header__nav');
        const navBox = nav.getBoundingClientRect();
        const last = document.querySelector('.header__nav-actions')?.lastElementChild;
        const lastBox = last ? last.getBoundingClientRect() : null;
        return {
          drawerOpen: nav.classList.contains('header__nav--open'),
          bodyOverflow: document.body.style.overflow,
          htmlLocked: document.documentElement.hasAttribute('data-scroll-locked'),
          scrolledBehindDrawer: window.scrollY - before,
          navHeight: Math.round(navBox.height),
          navScrollHeight: nav.scrollHeight,
          navOverflows: nav.scrollHeight > Math.ceil(navBox.height) + 1,
          lastActionBottom: lastBox ? Math.round(lastBox.bottom) : null,
          viewportH: window.innerHeight,
          lastActionReachable: lastBox ? lastBox.bottom <= window.innerHeight + 1 : null,
        };
      })()`)
    );

    /* ── B. the drawer in landscape ───────────────────────────────────── */
    console.log('\n=== B. drawer in landscape (740x360) ===');
    await viewport(740, 360);
    await go('/');
    console.log(
      await c.eval(String.raw`(async () => {
        const burger = document.querySelector('.header__hamburger');
        burger.click();
        await new Promise(r => setTimeout(r, 600));
        const nav = document.querySelector('.header__nav');
        const box = nav.getBoundingClientRect();
        const last = document.querySelector('.header__nav-actions')?.lastElementChild;
        const lastBox = last ? last.getBoundingClientRect() : null;
        return {
          navHeight: Math.round(box.height),
          navScrollHeight: nav.scrollHeight,
          contentOverflowsBy: nav.scrollHeight - Math.ceil(box.height),
          navOverflowY: getComputedStyle(nav).overflowY,
          lastActionBottom: lastBox ? Math.round(lastBox.bottom) : null,
          viewportH: window.innerHeight,
          lastActionReachable: lastBox ? lastBox.bottom <= window.innerHeight + 1 : null,
        };
      })()`)
    );

    /* ── C. deep-link anchor landing ──────────────────────────────────── */
    console.log('\n=== C. deep links land clear of the bar ===');
    for (const width of [390, 768, 1440]) {
      await viewport(width, width <= 430 ? 780 : 900);
      const rows = [];
      for (const id of ['about', 'skills', 'work', 'experience', 'contact']) {
        await go(`/#${id}`, 2600);
        rows.push(
          await c.eval(String.raw`(() => {
            const el = document.getElementById('${id}');
            const bar = document.querySelector('.header__bar');
            const barBox = bar.getBoundingClientRect();
            const r = el.getBoundingClientRect();
            // The first thing in the section that has to stay readable.
            const heading = el.querySelector('h2, .section-title, h1');
            const hb = heading ? heading.getBoundingClientRect() : null;
            return {
              id: '${id}',
              sectionTop: Math.round(r.top),
              barBottom: Math.round(barBox.bottom),
              headingTop: hb ? Math.round(hb.top) : null,
              headingUnderBar: hb ? hb.top < barBox.bottom : null,
            };
          })()`)
        );
      }
      console.log(`  width ${width}:`);
      for (const r of rows) {
        console.log(
          `    #${r.id.padEnd(11)} sectionTop=${String(r.sectionTop).padStart(5)} barBottom=${r.barBottom} headingTop=${String(r.headingTop).padStart(5)} ${r.headingUnderBar ? 'COVERED' : 'clear'}`
        );
      }
    }

    /* ── D. the hero opening on a phone ───────────────────────────────── */
    console.log('\n=== D. hero opening (390x780) ===');
    await viewport(390, 780);
    await c.send('Page.navigate', { url: `${BASE}/` });
    await sleep(400);
    /* A resize mid-flight is what a mobile address bar collapsing looks
       like to the page. The entrance listens for it. */
    await c.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 720,
      deviceScaleFactor: 1,
      mobile: true,
      screenWidth: 390,
      screenHeight: 720,
    });
    await sleep(2600);
    console.log(
      await c.eval(String.raw`(() => {
        const hero = document.querySelector('.hero');
        const probe = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return { opacity: Number(s.opacity).toFixed(2), h: Math.round(r.height), transform: s.transform.slice(0, 32) };
        };
        return {
          phase: hero.getAttribute('data-hero-phase'),
          headline: probe('.hero__hl-inner'),
          portrait: probe('.hero-portrait__cut'),
          cta: probe('[data-hero~="cta"]'),
          stat: probe('[data-hero~="stat"]'),
          bar: probe('.header__bar'),
        };
      })()`)
    );

    /* ── E. the Skills bento at phone widths ──────────────────────────── */
    console.log('\n=== E. Skills bento ===');
    for (const width of [320, 390, 768, 1024, 1440]) {
      await viewport(width, width <= 430 ? 780 : 900);
      await go('/#skills', 3000);
      console.log(
        width,
        await c.eval(String.raw`(() => {
          const sec = document.getElementById('skills');
          const cells = [...document.querySelectorAll('.sk-grid__cell')];
          const over = [];
          for (const el of sec.querySelectorAll('*')) {
            const r = el.getBoundingClientRect();
            if (r.width && r.right > window.innerWidth + 1) {
              let clipped = false;
              for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                const ox = getComputedStyle(p).overflowX;
                if (ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll') { clipped = true; break; }
              }
              if (!clipped) over.push(el.className + '@' + Math.round(r.right));
            }
          }
          const stage = document.querySelector('.sk-orbit__stage');
          const nodes = [...document.querySelectorAll('.sk-orbit__node')].map(n => {
            const r = n.getBoundingClientRect();
            return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width) };
          });
          return {
            sectionH: Math.round(sec.getBoundingClientRect().height),
            cells: cells.length,
            cellWidths: cells.map(c => Math.round(c.getBoundingClientRect().width)),
            stageBox: stage ? [Math.round(stage.clientWidth), Math.round(stage.clientHeight)] : null,
            nodesPlaced: nodes.filter(n => n.x !== 0 || n.y !== 0).length,
            nodeOverlaps: (() => {
              let n = 0;
              for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
                const a = nodes[i], b = nodes[j];
                if (Math.abs(a.x - b.x) < a.w * 0.8 && Math.abs(a.y - b.y) < a.w * 0.8) n++;
              }
              return n;
            })(),
            editorScrolls: (() => {
              const e = document.querySelector('.sk-editor__body');
              return e ? e.scrollWidth > e.clientWidth : null;
            })(),
            overflowing: over.slice(0, 6),
          };
        })()`)
      );
    }
  } finally {
    c?.close();
    edge.kill();
  }
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
