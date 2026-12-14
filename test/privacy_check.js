// No personal details in files that git would track. Run before every commit (test/run_all.sh does).
// It always checks that the shareable build carries no one's details. It also searches every file that is not
// git-ignored for the strings in privacy_terms.local.txt (one per line; that file is git-ignored) and for the values
// in personal.json (git-ignored), when those exist in this checkout.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const IGNORED = new Set(['.git', 'node_modules', 'personal.json', 'kaala-personal.html', 'rectify', '__pycache__', 'out']);
const ignored = name => IGNORED.has(name) || name.includes('.local.');
const terms = [];
const local = path.join(ROOT, 'privacy_terms.local.txt');
if (fs.existsSync(local)) terms.push(...fs.readFileSync(local, 'utf8').split('\n').map(s => s.trim()).filter(Boolean));
const personal = path.join(ROOT, 'personal.json');
if (fs.existsSync(personal)) { const p = JSON.parse(fs.readFileSync(personal, 'utf8')); for (const k of ['birth', 'name']) if (p[k]) terms.push(String(p[k])); }
const fails = [];
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (ignored(name)) continue;
    const f = path.join(dir, name), st = fs.statSync(f);
    if (st.isDirectory()) { walk(f); continue; }
    if (st.size > 5e6) continue;
    const text = fs.readFileSync(f, 'latin1');
    for (const t of terms) if (text.includes(t)) fails.push(`${path.relative(ROOT, f)} contains a private term`);
  }
}
walk(ROOT);
const shared = path.join(ROOT, 'dist', 'kaala.html');
if (fs.existsSync(shared) && fs.readFileSync(shared, 'utf8').includes('KAALA_DEFAULTS = {"')) fails.push('dist/kaala.html carries someone\'s details');
console.log(fails.length ? fails.map(f => `FAIL: ${f}`).join('\n') : `privacy check passed (${terms.length} private terms searched)`);
process.exit(fails.length ? 1 : 0);
