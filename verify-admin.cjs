/** Admin flow verification: sign in as commissioner, get admin claim via auth trigger, seed demo data. */
const puppeteer = require('puppeteer');
const fs = require('fs');

const BASE = 'http://localhost:4173';
const ADMIN_EMAIL = 'richprince84@gmail.com';
const ADMIN_PASS = 'password123';
const results = [];
const consoleErrors = [];
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function record(step, ok, detail) {
  results.push({ step, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${step} — ${detail}`);
}

(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.toString()}`));

  // 1. Go to /admin
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle2', timeout: 45000 });
  await delay(1000);
  const hasLoginForm = await page.evaluate(() => !!document.querySelector('form input[type="email"]'));
  record('Admin route shows sign-in', hasLoginForm, 'login form present for anonymous users');

  // 2. Sign in (creates account on first run; auth trigger grants admin claim)
  await page.type('input[type="email"]', ADMIN_EMAIL);
  await page.type('input[type="password"]', ADMIN_PASS);
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Sign in'));
    if (btn) btn.click();
  });

  // 3. Wait for dashboard (claims may take a few seconds to propagate)
  let dashboard = false;
  let bodyText = '';
  for (let i = 0; i < 20; i++) {
    await delay(2500);
    bodyText = await page.evaluate(() => document.body.innerText);
    if (bodyText.includes('Total visits') || bodyText.includes('Views per residence')) {
      dashboard = true;
      break;
    }
  }
  record('Admin dashboard reached (custom claims)', dashboard, dashboard ? 'overview visible' : `still not admin after retries — body: ${bodyText.slice(0, 120)}`);

  if (dashboard) {
    record('Dashboard shows stats', bodyText.includes('Total visits') && bodyText.includes('New inquiries'), 'stat cards rendered');
    record('Dashboard shows seed notice', bodyText.includes('Demo mode is OFF'), 'demo mode indicator present');

    // 4. Go to Settings tab and seed
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Settings'));
      if (btn) btn.click();
    });
    await delay(800);
    const hasSeedBtn = await page.evaluate(() => Array.from(document.querySelectorAll('button')).some((b) => b.textContent.includes('Seed demo data')));
    record('Settings tab has seed + kill + transfer', hasSeedBtn && (await page.evaluate(() => document.body.innerText.includes('Transfer Admin') && document.body.innerText.includes('Kill Demo Data'))), 'all three tools present');

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Seed demo data'));
      if (btn) btn.click();
    });
    // Wait for seed callable to finish (idempotent — may report 'already present')
    let seededMsg = '';
    for (let i = 0; i < 20; i++) {
      await delay(1500);
      seededMsg = await page.evaluate(() => document.body.innerText);
      if (seededMsg.includes('Seeded') || seededMsg.includes('already present')) break;
    }
    const seedOk = seededMsg.includes('Seeded') || seededMsg.includes('already present');
    record('Seed demo data executed', seedOk, seededMsg.match(/(Seeded[^.]*|already present \([^)]*\))/)?.[0] ?? 'no message');

    // 5. Verify demo houses in emulator DB
    const houses = await page.evaluate(async () => {
      // can't reach emulator from page context without auth; use count via admin snapshot instead
      return null;
    });
    void houses;
  }

  // 6. Check Overview tab counts (listings appear)
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Overview'));
    if (btn) btn.click();
  });
  await delay(1500);
  const overviewText = await page.evaluate(() => document.body.innerText);
  // Stat numbers render BEFORE their labels in the DOM, e.g. "40\nTotal visits".
  const visitsMatch = overviewText.match(/(\d+)\s*Total visits/);
  const availMatch = overviewText.match(/(\d+)\s*Available/);
  record('Overview lists seeded data', (visitsMatch && Number(visitsMatch[1]) >= 30) && (availMatch && Number(availMatch[1]) >= 5), `visits=${visitsMatch?.[1]} available=${availMatch?.[1]}`);

  await browser.close();

  fs.writeFileSync('walkthrough-admin.json', JSON.stringify({ results, consoleErrors: Array.from(new Set(consoleErrors)) }, null, 2));
  console.log('\n=== CONSOLE ERRORS ===');
  console.log(consoleErrors.length ? Array.from(new Set(consoleErrors)).join('\n') : '(none)');
  const fails = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - fails}/${results.length} checks passed.`);
  process.exit(fails > 0 ? 2 : 0);
})().catch((e) => { console.error('FATAL:', e); process.exit(3); });
