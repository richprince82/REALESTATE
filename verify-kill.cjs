/** Kill Demo Data verification: one-way purge of all isDemo docs + demoModeEnabled=false. */
const puppeteer = require('puppeteer');
const fs = require('fs');

const BASE = 'http://localhost:4173';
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

  // Sign in as admin (account + claims already exist in the emulator)
  await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle2', timeout: 45000 });
  await delay(1200);
  const formVisible = await page.evaluate(() => !!document.querySelector('form input[type="email"]'));
  if (formVisible) {
    await page.type('input[type="email"]', 'richprince84@gmail.com');
    await page.type('input[type="password"]', 'password123');
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Sign in'));
      if (btn) btn.click();
    });
  }
  let dashboard = false;
  for (let i = 0; i < 20; i++) {
    await delay(2500);
    const t = await page.evaluate(() => document.body.innerText);
    if (t.includes('Total visits')) { dashboard = true; break; }
  }
  record('Admin signed in for kill test', dashboard, 'dashboard reached');

  // Settings tab → Kill demo data → confirm
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Settings'));
    if (btn) btn.click();
  });
  await delay(800);
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Kill demo data'));
    if (btn) btn.click();
  });
  await delay(600);
  const confirmShown = await page.evaluate(() => document.body.innerText.includes('Are you absolutely sure?'));
  record('Kill confirm dialog appears', confirmShown, 'two-step confirmation required');

  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Yes, delete everything'));
    if (btn) btn.click();
  });
  let killMsg = '';
  for (let i = 0; i < 15; i++) {
    await delay(1500);
    killMsg = await page.evaluate(() => document.body.innerText);
    if (killMsg.includes('Killed demo data')) break;
  }
  record('Kill executed', killMsg.includes('Killed demo data'), (killMsg.match(/Killed demo data[^]*?OFF\./) ?? [''])[0].replace(/\s+/g, ' ').slice(0, 140) || 'no message');
  record('Demo mode OFF indicator', killMsg.includes('Demo mode is OFF'), 'settings indicator flipped');

  await browser.close();

  fs.writeFileSync('walkthrough-kill.json', JSON.stringify({ results, consoleErrors: Array.from(new Set(consoleErrors)) }, null, 2));
  console.log('\n=== CONSOLE ERRORS ===');
  console.log(consoleErrors.length ? Array.from(new Set(consoleErrors)).join('\n') : '(none)');
  const fails = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - fails}/${results.length} checks passed.`);
  process.exit(fails > 0 ? 2 : 0);
})().catch((e) => { console.error('FATAL:', e); process.exit(3); });
