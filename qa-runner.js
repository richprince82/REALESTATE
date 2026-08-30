/**
 * Full MOVEXA verification suite.
 * Runs all phases against the Firebase emulators + the production preview server.
 *
 * Prereqs (see README):
 *   npx firebase emulators:start --only auth,functions,firestore,storage
 *   npm run build && npx vite preview --port 4173
 *
 * Usage: node qa-runner.js
 */
import { execSync } from 'node:child_process';

const PHASES = [
  { file: 'verify-walkthrough.cjs', arg: 'public', label: 'Public routes + contact form' },
  { file: 'verify-admin.cjs', label: 'Admin login (claims) + seed + dashboard' },
  { file: 'verify-walkthrough.cjs', arg: 'seeded', label: 'Seeded grid, filters, detail, map' },
  { file: 'verify-chatbot.cjs', label: 'Chatbot grounded answers' },
  { file: 'verify-kill.cjs', label: 'Kill demo data (one-way)' },
  { file: 'verify-walkthrough.cjs', arg: 'postkill', label: 'Post-kill empty state' },
];

let allPassed = true;
for (const phase of PHASES) {
  console.log(`\n=== ${phase.label} ===`);
  try {
    const cmd = `node ${phase.file}${phase.arg ? ` ${phase.arg}` : ''}`;
    execSync(cmd, { stdio: 'inherit' });
    console.log(`✓ ${phase.label}`);
  } catch (err) {
    allPassed = false;
    console.error(`✗ ${phase.label} failed (exit ${err.status})`);
  }
}

console.log(allPassed ? '\nALL PHASES PASSED ✔' : '\nSOME PHASES FAILED ✘');
process.exit(allPassed ? 0 : 1);
