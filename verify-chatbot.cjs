/** Chatbot verification: real questions must be answered from live Firestore listings via Gemini. */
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

const QUESTIONS = [
  'Are there any houses available?',
  'Tell me about homes in Beverly Hills',
  'What is the most affordable listing?',
];

(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.toString()}`));

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle2', timeout: 45000 });
  await delay(1200);

  // Open chatbot
  await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="Open chat assistant"]');
    if (btn) btn.click();
  });
  await delay(1000);
  const opened = await page.evaluate(() => document.body.innerText.includes('MOVEXA Assistant'));
  record('Chatbot opens', opened, 'widget visible');

  const answers = [];
  for (let i = 0; i < QUESTIONS.length; i++) {
    const q = QUESTIONS[i];
    await page.type('input[placeholder="Ask about properties…"]', q);
    await page.keyboard.press('Enter');
    // Wait for the bot to reply (Gemini round-trip)
    let found = false;
    for (let t = 0; t < 24; t++) {
      await delay(1500);
      const msgs = await page.evaluate(() => {
        const bubbles = Array.from(document.querySelectorAll('div.rounded-2xl.px-4.py-3'));
        return bubbles.map((b) => b.textContent);
      });
      const botMsgs = msgs.filter((m) => !m.startsWith('⚠'));
      const last = botMsgs[botMsgs.length - 1];
      // The last user message should be followed by a bot reply (different text)
      if (last && last.length > 0 && !last.includes('Consulting the portfolio')) {
        const isNewReply = botMsgs.length >= (i + 2);
        if (isNewReply) {
          found = true;
          answers.push({ q, a: last });
          break;
        }
      }
    }
    record(`Q${i + 1} "${q}" answered`, found, found ? answers[answers.length - 1].a.slice(0, 140) : 'no reply in 36s');
    await delay(400);
  }

  // Validate answers contain real listing data (titles, prices, addresses)
  const knownFacts = ['Glass Pavilion', 'Solstice', 'Villa', 'Estate', 'Beverly Hills', 'Malibu', 'Bordeaux', '$', 'bedroom', 'available'];
  let realDataCount = 0;
  for (const { q, a } of answers) {
    const hits = knownFacts.filter((f) => a.toLowerCase().includes(f.toLowerCase()));
    if (hits.length >= 2) realDataCount++;
    record(`Data grounded for "${q.slice(0, 30)}"`, hits.length >= 2, `facts found: ${hits.join(', ') || 'none'}`);
  }
  record('At least 2 of 3 answers grounded in real listings', realDataCount >= 2, `${realDataCount}/3 grounded`);

  await browser.close();

  fs.writeFileSync('walkthrough-chatbot.json', JSON.stringify({ results, consoleErrors: Array.from(new Set(consoleErrors)) }, null, 2));
  console.log('\n=== CONSOLE ERRORS ===');
  console.log(consoleErrors.length ? Array.from(new Set(consoleErrors)).join('\n') : '(none)');
  const fails = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - fails}/${results.length} checks passed.`);
  process.exit(fails > 0 ? 2 : 0);
})().catch((e) => { console.error('FATAL:', e); process.exit(3); });
