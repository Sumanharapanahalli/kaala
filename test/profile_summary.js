// Summarise a V8 .cpuprofile: self time by function (developer check).
// Run: node --cpu-prof --cpu-prof-dir=/tmp/prof /app/test/bench.js && node /app/test/profile_summary.js /tmp/prof
const fs = require('fs'), path = require('path');
const dir = process.argv[2], file = fs.readdirSync(dir).find(f => f.endsWith('.cpuprofile'));
const prof = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
const self = new Map(), byId = new Map(prof.nodes.map(n => [n.id, n]));
const dt = prof.timeDeltas, samples = prof.samples;
for (let i = 0; i < samples.length; i++) {
  const n = byId.get(samples[i]), cf = n.callFrame, key = `${cf.functionName || '(anon)'} ${path.basename(cf.url || '')}:${cf.lineNumber + 1}`;
  self.set(key, (self.get(key) || 0) + (dt[i] || 0) / 1000);
}
const total = [...self.values()].reduce((a, b) => a + b, 0);
[...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).forEach(([k, v]) => console.log(`${(100 * v / total).toFixed(1).padStart(5)}%  ${v.toFixed(0).padStart(6)} ms  ${k}`));
