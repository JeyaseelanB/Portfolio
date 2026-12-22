const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');

/**
 * `next dev` and `next build` both default to .next, so a build started while
 * the dev server is up wipes the chunks and manifests out from under it — the
 * running server then 500s with "Cannot find module './<chunk>.js'" or a
 * missing routes-manifest.json, which reads like a code fault but isn't.
 * Giving the dev server its own build dir makes the two independent, so a
 * build can run at any time without taking the dev server down.
 *
 * @type {(phase: string) => import('next').NextConfig}
 */
module.exports = (phase) => ({
  output: 'export',
  images: { unoptimized: true },
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
});
