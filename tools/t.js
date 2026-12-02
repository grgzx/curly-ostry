// Uruchamia wybrane pliki testowe i wypisuje krótkie podsumowanie (pełny log idzie do pliku).
// npm run t -- ostry puzzle [--grep="wzorzec nazwy testu"]
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { summarize, details } = require('./summary');

const root = path.join(__dirname, '..');
const raw = process.argv.slice(2);
let grep = null;
const names = [];
for (const a of raw) {
  const m = /^--(?:grep|name)=(.+)$/.exec(a);
  if (m) grep = m[1]; else names.push(a);
}
if (!names.length) { console.log('Użycie: npm run t -- <fragment nazwy pliku testowego> [...] [--grep="wzorzec"]'); process.exit(1); }
const files = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.test.js') && names.some(n => f.includes(n)));
if (!files.length) { console.log('Brak pasujących plików testowych dla: ' + names.join(', ')); process.exit(1); }
const log = path.join(os.tmpdir(), 'curly-ostry-t.log');
const nodeArgs = ['--test', '--test-concurrency=2'];
if (grep) nodeArgs.push('--test-name-pattern=' + grep);
nodeArgs.push(...files.map(f => path.join('tests', f)));
const r = spawnSync('node', nodeArgs, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
const text = (r.stdout || '') + (r.stderr || '');
fs.writeFileSync(log, text);
const s = summarize(text);
console.log(files.join(' ') + (grep ? ' (grep: ' + grep + ')' : '') + '\n' + s.line);
if (s.failed.length) console.log('Nieudane:\n' + details(text, s.failed) + '\nPełny log: ' + log);
process.exit(s.fail > 0 || r.status ? 1 : 0);
