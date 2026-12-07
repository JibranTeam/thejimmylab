/**
 * Build-time prerendering for THE JIMMY LAB.
 *
 * Runs after `vite build`. Serves the built `dist/` folder with `vite preview`,
 * opens every URL from `public/sitemap.xml` in a headless Chromium
 * (@sparticuz/chromium + puppeteer-core — free, open source, no paid service),
 * waits for the React app to render, and saves the finished HTML to
 * `dist/<route>/index.html` so Vercel serves real content for each URL.
 * The React app itself is untouched: in the browser it mounts into #root and
 * takes over exactly as before (client routing, lazy pages, map, carousel,
 * contact form).
 *
 * The home page is rendered last so `dist/index.html` (the shell that
 * `vite preview` falls back to for unknown paths) is only replaced at the end.
 */
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SITEMAP = path.join(ROOT, 'public', 'sitemap.xml');
const PREVIEW_PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;
// The Suspense fallback ("THE JIMMY LAB." logo only) has ~15 chars of text;
// any real page has hundreds. This threshold proves the page rendered.
const MIN_TEXT_LENGTH = 500;
const MIN_HTML_LENGTH = 8000;

function routesFromSitemap() {
  return readFile(SITEMAP, 'utf8').then((xml) => {
    const origin = 'https://thejimmylab.vercel.app';
    const routes = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((m) => m[1].trim().replace(origin, '') || '/')
      .filter((r, i, all) => all.indexOf(r) === i);
    // Home last: dist/index.html is the fallback shell until it is replaced.
    routes.sort((a, b) => (a === '/' ? 1 : b === '/' ? -1 : a.localeCompare(b)));
    return routes;
  });
}

function waitForPreviewReady(timeoutMs = 30000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await fetch(`${BASE_URL}/`);
        if (res.ok) return resolve();
      } catch {
        // not up yet
      }
      if (Date.now() - started > timeoutMs) {
        return reject(new Error(`vite preview did not start within ${timeoutMs}ms`));
      }
      setTimeout(tick, 500);
    };
    tick();
  });
}

async function renderRoute(page, cdp, route) {
  // One shared page is reused for every route (see main): creating and
  // closing a page per route costs ~17s of lifecycle overhead each, while
  // navigating the same page costs ~1s. Each goto is a full page load, so
  // the app mounts fresh for every route exactly as with a new page.
  // Capture the HTML through the CDP DOM domain, NOT Runtime.evaluate:
  // after ~1s with no CDP traffic the headless renderer suspends and the
  // first Runtime.evaluate takes ~12s to wake it, while DOM.getDocument /
  // DOM.getOuterHTML return the same serialized document in ~10ms. The
  // document node's outerHTML includes the <!DOCTYPE html> line.
  const started = Date.now();
  const elapsed = () => ((Date.now() - started) / 1000).toFixed(1);
  await page.goto(`${BASE_URL}${route}`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  // Real content, not the Suspense fallback: the lazy page chunk must have
  // loaded and rendered for #root to hold this much text. textContent (not
  // innerText) is used: innerText only counts visible text, and long pages
  // keep most of their text below the fold / behind entrance animations,
  // so innerText stayed under the threshold. Polling is an explicit 500ms
  // interval, NOT the default 'raf': in headless Chrome the page is
  // backgrounded and requestAnimationFrame rarely fires, so the default
  // polling never re-evaluated and every page burned the full timeout.
  // The fallback holds ~15 chars; any real page has 500+.
  await page
    .waitForFunction(
      (min) => document.getElementById('root')?.textContent.length > min,
      { timeout: 20000, polling: 500 },
      MIN_TEXT_LENGTH,
    )
    .catch(() => {});
  // Capture the HTML IMMEDIATELY after the content wait, with no idle
  // gap and no Runtime.evaluate in between. Two measured facts drive this:
  // (1) after ~1s with no CDP traffic the headless renderer suspends and
  // the next CDP call costs 3-19s to wake it; (2) a Runtime.evaluate issued
  // right after the content wait costs ~13s, while DOM.getDocument /
  // DOM.getOuterHTML at the same instant cost ~10ms. So the DOM domain,
  // captured at once, is the only fast path. No settle delay: the DOM text
  // is complete once the chunk renders (the wait above proves it), and
  // GSAP entrance animations only change inline styles, which React/GSAP
  // re-run on mount in the browser anyway; crawlers read the text.
  const doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  let html = (await cdp.send('DOM.getOuterHTML', { nodeId: doc.root.nodeId })).outerHTML;
  if (!/^<!doctype/i.test(html)) html = '<!doctype html>\n' + html;
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  return { html, title, secs: elapsed() };
}

async function main() {
  const routes = await routesFromSitemap();
  console.log(`[prerender] ${routes.length} routes from sitemap.xml`);

  const viteBin = path.join(ROOT, 'node_modules', '.bin', 'vite');
  const preview = spawn(
    viteBin,
    ['preview', '--port', String(PREVIEW_PORT), '--strictPort', '--host', '127.0.0.1'],
    {
      cwd: ROOT,
      stdio: 'ignore',
    },
  );
  const failures = [];
  let browser;
  try {
    await waitForPreviewReady();
    console.log(`[prerender] preview server up on ${BASE_URL}`);

    browser = await puppeteer.launch({
      // --disable-renderer-backgrounding, --disable-backgrounding-occluded-
      // windows and --disable-background-timer-throttling keep the headless
      // renderer from being backgrounded/throttled: without them the
      // renderer suspends intermittently and the next CDP call costs 5-20s
      // to wake it, making per-page times erratic (0.7s to 21s).
      args: [
        ...chromium.args,
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
        '--disable-background-timer-throttling',
      ],
      defaultViewport: { width: 1280, height: 800 },
      executablePath: await chromium.executablePath(),
      headless: true,
    });

    // One page for all routes (see renderRoute). A fresh page is created
    // only if a route fails and the shared page looks unusable.
    let page = await browser.newPage();
    let cdp = await page.createCDPSession();
    await page.setViewport({ width: 1280, height: 800 });

    for (const route of routes) {
      let result;
      let lastError;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          result = await renderRoute(page, cdp, route);
          if (result.html.length < MIN_HTML_LENGTH) {
            throw new Error(`rendered HTML only ${result.html.length} chars`);
          }
          lastError = undefined;
          break;
        } catch (err) {
          lastError = err;
          console.warn(`[prerender] ${route} attempt ${attempt} failed: ${err.message}`);
          if (attempt === 1) {
            await page.close().catch(() => {});
            page = await browser.newPage();
            cdp = await page.createCDPSession();
            await page.setViewport({ width: 1280, height: 800 });
          }
        }
      }
      if (!result || lastError) {
        failures.push(route);
        console.error(`[prerender] FAILED ${route}: ${lastError?.message}`);
        continue;
      }
      const outPath =
        route === '/' ? path.join(DIST, 'index.html') : path.join(DIST, route, 'index.html');
      await mkdir(path.dirname(outPath), { recursive: true });
      await writeFile(outPath, result.html, 'utf8');
      console.log(
        `[prerender] ${route} -> ${path.relative(ROOT, outPath)} (${result.html.length} chars, "${result.title}", ${result.secs}s)`,
      );
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    preview.kill('SIGTERM');
  }

  if (failures.length > 0) {
    console.error(`[prerender] ${failures.length} route(s) failed: ${failures.join(', ')}`);
    process.exit(1);
  }
  console.log(`[prerender] done, ${routes.length} pages prerendered`);
}

main().catch((err) => {
  console.error('[prerender] fatal:', err);
  process.exit(1);
});
