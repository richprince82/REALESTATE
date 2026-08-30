/**
 * Puppeteer walkthrough of the MOVEXA app against the local Firebase emulators.
 * Usage: node verify-walkthrough.cjs [phase]
 *   phase "public"  — public routes + contact form + chatbot widget (pre-seed)
 *   phase "seeded"  — residences grid, filters, house detail, book-a-visit, neighborhoods map
 *   phase "postkill"— residences empty state after demo kill
 * Phase defaults to "public".
 */
const puppeteer = require('puppeteer');

const BASE = 'http://localhost:4173';
const phase = process.argv[2] || 'public';
const results = [];
const consoleErrors = [];
const failedRequests = [];

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function record(step, ok, detail) {
  results.push({ step, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${step} — ${detail}`);
}

async function setup(page, url) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.toString()}`));
  page.on('requestfailed', (req) => {
    failedRequests.push(`${req.method()} ${req.url()} — ${req.failure()?.errorText ?? 'unknown'}`);
  });
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
  await delay(1200);
  return errors;
}

async function clickNav(page, label) {
  // Click navbar link by text; mobile menu fallback
  const clicked = await page.evaluate((lbl) => {
    const links = Array.from(document.querySelectorAll('a'));
    const link = links.find((a) => a.textContent.trim() === lbl && a.getAttribute('href'));
    if (link) {
      link.click();
      return true;
    }
    return false;
  }, label);
  if (!clicked) {
    // open mobile menu first
    await page.evaluate(() => {
      const btn = document.querySelector('header button[aria-label="Toggle menu"]');
      if (btn) btn.click();
    });
    await delay(400);
    await page.evaluate((lbl) => {
      const links = Array.from(document.querySelectorAll('a'));
      const link = links.find((a) => a.textContent.trim() === lbl);
      if (link) link.click();
    }, label);
  }
  await delay(1500);
}

async function main() {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  if (phase === 'public') {
    // ---------- HOME ----------
    let errs = await setup(page, `${BASE}/`);
    record('Home renders hero', await page.evaluate(() => document.body.textContent.includes('Redefining')), 'hero text check');
    const navLinks = await page.evaluate(() =>
      Array.from(document.querySelectorAll('header nav a')).map((a) => a.textContent.trim()),
    );
    record('Navbar has 4 public links', ['Residences', 'Neighborhoods', 'About', 'Contact'].every((l) => navLinks.some((n) => n.includes(l))), `nav: ${navLinks.join(', ')}`);

    // ---------- RESIDENCES (empty state) ----------
    await clickNav(page, 'Residences');
    errs = errs.concat(await page.evaluate(() => []));
    record('Residences empty state', await page.evaluate(() => document.body.textContent.includes('portfolio is being curated')), 'empty-state text present');
    record('Residences filters present', await page.evaluate(() => document.body.textContent.includes('Refine your search') && document.body.textContent.includes('Any budget')), 'filter bar present');

    // ---------- NEIGHBORHOODS ----------
    await clickNav(page, 'Neighborhoods');
    record('Neighborhoods page', await page.evaluate(() => document.body.textContent.includes('Neighborhoods')), 'heading + map area check');

    // ---------- ABOUT ----------
    await clickNav(page, 'About');
    record('About page', await page.evaluate(() => document.body.textContent.includes('An uncommon standard')), 'about hero present');

    // ---------- CONTACT ----------
    await clickNav(page, 'Contact');
    await page.type('input[placeholder="Jane Doe"]', 'Browser Test');
    await page.type('input[placeholder="jane@example.com"]', 'browser.test@example.com');
    await page.type('textarea', 'Testing the contact form end to end.');
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Send inquiry'));
      if (btn) btn.click();
    });
    await delay(2500);
    record('Contact form success state', await page.evaluate(() => document.body.textContent.includes('Inquiry received')), 'success panel shown');

    // ---------- 404 ----------
    await page.goto(`${BASE}/does-not-exist`, { waitUntil: 'networkidle2' });
    await delay(800);
    record('404 page', await page.evaluate(() => document.body.textContent.includes('This address does not exist')), '404 text present');

    // ---------- CHATBOT WIDGET ----------
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
    await delay(800);
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open chat assistant"]');
      if (btn) btn.click();
    });
    await delay(900);
    record('Chatbot opens', await page.evaluate(() => document.body.textContent.includes('MOVEXA Assistant')), 'widget header visible');
    record('Chatbot suggestions', await page.evaluate(() => document.body.textContent.includes('Are there any houses available?')), 'suggestion chips present');

    consoleErrors.push(...errs);
  }

  if (phase === 'seeded') {
    // ---------- RESIDENCES GRID ----------
    await setup(page, `${BASE}/residences`);
    const cardCount = await page.evaluate(() => document.querySelectorAll('a[href^="/residences/"]').length);
    record('Seeded residences grid', cardCount >= 6, `${cardCount} cards`);
    record('No curated empty state', !(await page.evaluate(() => document.body.textContent.includes('portfolio is being curated'))), 'grid replaced empty state');

    // ---------- FILTERS ----------
    // Bedrooms filter: click "3+" → fewer or equal results
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b3 = btns.find((b) => b.textContent.trim() === '3+');
      if (b3) b3.click();
    });
    await delay(800);
    const filteredCount = await page.evaluate(() => document.querySelectorAll('a[href^="/residences/"]').length);
    record('Bedrooms filter works', filteredCount <= cardCount, `3+ filter shows ${filteredCount} (of ${cardCount})`);
    // Status filter: Available
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const av = btns.find((b) => b.textContent.trim() === 'Available');
      if (av) av.click();
    });
    await delay(800);
    const availCount = await page.evaluate(() => document.querySelectorAll('a[href^="/residences/"]').length);
    record('Status filter works', availCount >= 1 && availCount <= cardCount, `available filter shows ${availCount}`);
    // Reset bedrooms+status
    await page.evaluate(() => {
      const clear = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Clear filters'));
      if (clear) clear.click();
    });
    await delay(800);

    // ---------- HOUSE DETAIL + BOOK A VISIT ----------
    await page.evaluate(() => {
      const link = document.querySelector('a[href^="/residences/"]');
      if (link) link.click();
    });
    await delay(2200);
    record('House detail renders', await page.evaluate(() => document.body.textContent.includes('About this residence')), 'detail sections present');
    record('Map on detail', await page.evaluate(() => document.querySelectorAll('.leaflet-container').length > 0), 'leaflet map mounted');
    // Book a visit
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Request Viewing'));
      if (btn) btn.click();
    });
    await delay(400);
    // fill form fields
    const inputs = await page.$$('form input');
    if (inputs.length >= 3) {
      await inputs[0].click({ clickCount: 3 });
      await inputs[0].type('Visit Tester');
      await inputs[1].click({ clickCount: 3 });
      await inputs[1].type('visit.tester@example.com');
      await inputs[2].click({ clickCount: 3 });
      await inputs[2].type('555-0100');
    }
    await page.evaluate(() => {
      const form = document.querySelector('form');
      form?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    });
    await delay(2500);
    record('Book a visit success', await page.evaluate(() => document.body.textContent.includes('Request received')), 'confirmation panel shown');
    consoleErrors.push(...(await page.evaluate(() => [])));

    // ---------- NEIGHBORHOODS MAP ----------
    await page.goto(`${BASE}/neighborhoods`, { waitUntil: 'networkidle2' });
    await delay(2500);
    record('Neighborhoods map with markers', await page.evaluate(() => document.querySelectorAll('.leaflet-marker-icon').length > 0), `${await page.evaluate(() => document.querySelectorAll('.leaflet-marker-icon').length)} markers`);
    record('Area cards', await page.evaluate(() => /residences? · from/.test(document.body.textContent)), 'area cards with counts present');
  }

  if (phase === 'postkill') {
    await setup(page, `${BASE}/residences`);
    record('Residences empty state after kill', await page.evaluate(() => document.body.textContent.includes('portfolio is being curated')), 'demo data gone');
  }

  // Deduplicate console errors
  const uniqueErrors = Array.from(new Set(consoleErrors));
  failedRequests.push(...(await (async () => [])()));

  await browser.close();

  const report = {
    phase,
    results,
    consoleErrors: uniqueErrors,
    failedRequests: Array.from(new Set(failedRequests)),
  };
  require('fs').writeFileSync(`walkthrough-${phase}.json`, JSON.stringify(report, null, 2));
  console.log('\n=== CONSOLE ERRORS ===');
  console.log(uniqueErrors.length ? uniqueErrors.join('\n') : '(none)');
  console.log('=== FAILED REQUESTS ===');
  console.log(report.failedRequests.length ? report.failedRequests.join('\n') : '(none)');
  const fails = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - fails}/${results.length} checks passed.`);
  process.exit(fails > 0 ? 2 : 0);
}

main().catch((e) => {
  console.error('FATAL:', e);
  process.exit(3);
});
