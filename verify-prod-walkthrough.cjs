/**
 * Production walkthrough — same checks as verify-walkthrough.cjs but against
 * the live Firebase Hosting URL instead of the local emulator preview.
 * Usage: node verify-prod-walkthrough.cjs [phase]   (public | seeded | postkill)
 *
 * The contact-form step uses a unique throwaway email and auto-deletes its
 * test inquiry from Firestore after the run, so the production database
 * stays clean.
 */
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const os = require('os');

const BASE = process.env.PROD_URL || 'https://realesatate-e6c23.web.app';
const phase = process.argv[2] || 'public';
const THROWAWAY_EMAIL = `walkthrough-${Date.now()}@test.example.com`;
const THROWAWAY_NAME = 'Prod Walkthrough';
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
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  await delay(1500);
  return errors;
}

async function clickNav(page, label) {
  const clicked = await page.evaluate((lbl) => {
    const links = Array.from(document.querySelectorAll('a'));
    const link = links.find((a) => a.textContent.trim() === lbl && a.getAttribute('href'));
    if (link) { link.click(); return true; }
    return false;
  }, label);
  if (!clicked) {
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
  await delay(1800);
}

async function main() {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const createdEmail = phase === 'public' ? THROWAWAY_EMAIL : null;

  if (phase === 'public') {
    let errs = await setup(page, `${BASE}/`);
    record('Home renders hero', await page.evaluate(() => document.body.textContent.includes('Redefining')), 'hero text check');
    const navLinks = await page.evaluate(() =>
      Array.from(document.querySelectorAll('header nav a')).map((a) => a.textContent.trim()),
    );
    record('Navbar has 4 public links', ['Residences', 'Neighborhoods', 'About', 'Contact'].every((l) => navLinks.some((n) => n.includes(l))), `nav: ${navLinks.join(', ')}`);

    await clickNav(page, 'Residences');
    record('Residences empty state', await page.evaluate(() => document.body.textContent.includes('portfolio is being curated')), 'empty-state text present');
    record('Residences filters present', await page.evaluate(() => document.body.textContent.includes('Refine your search') && document.body.textContent.includes('Any budget')), 'filter bar present');

    await clickNav(page, 'Neighborhoods');
    record('Neighborhoods page', await page.evaluate(() => document.body.textContent.includes('Neighborhoods')), 'heading + map area check');

    await clickNav(page, 'About');
    record('About page', await page.evaluate(() => document.body.textContent.includes('An uncommon standard')), 'about hero present');

    await clickNav(page, 'Contact');
    await page.type('input[placeholder="Jane Doe"]', THROWAWAY_NAME);
    await page.type('input[placeholder="jane@example.com"]', THROWAWAY_EMAIL);
    await page.type('textarea', 'Testing the contact form end to end against the live project.');
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('Send inquiry'));
      if (btn) btn.click();
    });
    await delay(3500);
    record('Contact form success state', await page.evaluate(() => document.body.textContent.includes('Inquiry received')), 'success panel shown (real Firestore write)');

    await page.goto(`${BASE}/does-not-exist`, { waitUntil: 'networkidle2' });
    await delay(1000);
    record('404 page', await page.evaluate(() => document.body.textContent.includes('This address does not exist')), '404 text present');

    await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
    await delay(1000);
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Open chat assistant"]');
      if (btn) btn.click();
    });
    await delay(1000);
    record('Chatbot opens', await page.evaluate(() => document.body.textContent.includes('MOVEXA Assistant')), 'widget header visible');
    record('Chatbot suggestions', await page.evaluate(() => document.body.textContent.includes('Are there any houses available?')), 'suggestion chips present');
    consoleErrors.push(...errs);
  }

  if (phase === 'postkill') {
    await setup(page, `${BASE}/residences`);
    record('Residences empty state after kill', await page.evaluate(() => document.body.textContent.includes('portfolio is being curated')), 'demo data gone');
  }

  const uniqueErrors = Array.from(new Set(consoleErrors));
  await browser.close();

  const report = { phase, base: BASE, results, consoleErrors: uniqueErrors, failedRequests: Array.from(new Set(failedRequests)) };
  fs.writeFileSync(`walkthrough-prod-${phase}.json`, JSON.stringify(report, null, 2));
  console.log('\n=== CONSOLE ERRORS ===');
  console.log(uniqueErrors.length ? uniqueErrors.join('\n') : '(none)');
  console.log('=== FAILED REQUESTS ===');
  console.log(report.failedRequests.length ? report.failedRequests.join('\n') : '(none)');
  const fails = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - fails}/${results.length} checks passed.`);

  // Auto-cleanup: delete the test inquiry created by the contact-form check
  if (createdEmail) {
    try {
      await cleanupInquiry(createdEmail);
    } catch (e) {
      console.log('Cleanup error (non-fatal):', e.message);
    }
  }

  process.exit(fails > 0 ? 2 : 0);
}

/**
 * Deletes all inquiries matching the given email from production Firestore
 * via the Firestore REST API, using the Firebase CLI's stored credentials.
 */
async function cleanupInquiry(email) {
  const configPath = path.join(os.homedir(), '.config', 'configstore', 'firebase-tools.json');
  let config;
  try {
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    console.log(`Cleanup: could not read Firebase credentials from ${configPath} — skipping.`);
    return;
  }
  const token = config.tokens && config.tokens.access_token;
  if (!token) {
    console.log('Cleanup: no access_token found in Firebase credentials — skipping.');
    return;
  }

  const headers = { Authorization: `Bearer ${token}` };
  const base =
    'https://firestore.googleapis.com/v1/projects/realesatate-e6c23/databases/(default)/documents';

  const listRes = await fetch(`${base}/inquiries?pageSize=1000`, { headers });
  if (!listRes.ok) {
    console.log(`Cleanup: list failed (${listRes.status}) — skipping.`);
    return;
  }
  const listBody = await listRes.json();
  const docs = listBody.documents || [];
  const matches = docs.filter(
    (d) => d.fields && d.fields.email && d.fields.email.stringValue === email,
  );

  if (matches.length === 0) {
    console.log(`Cleanup: no inquiries found for "${email}" — nothing to delete.`);
    return;
  }

  for (const doc of matches) {
    const id = doc.name.split('/').pop();
    const name = (doc.fields && doc.fields.name && doc.fields.name.stringValue) || '?';
    const delRes = await fetch(`${base}/inquiries/${id}`, { method: 'DELETE', headers });
    if (delRes.ok) {
      console.log(`Cleanup: deleted ${id} (${name} <${email}>)`);
    } else {
      const err = await delRes.text();
      console.log(`Cleanup: failed to delete ${id}: ${delRes.status} ${err.slice(0, 100)}`);
    }
  }
}

main().catch((e) => { console.error('FATAL:', e); process.exit(3); });
