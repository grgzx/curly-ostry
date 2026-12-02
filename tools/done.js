// Rutyna po zmianie w grze: składnia, zgodność nazwy cache, pełne testy. Wypisuje kilka linii zamiast całego logu.
// npm run done [-- --skip-tests]   (log pełnych testów: katalog tymczasowy systemu, plik curly-ostry-full.log)
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { summarize } = require('./summary');

const root = path.join(__dirname, '..');
let bad = 0;
const say = (ok, msg) => { console.log((ok ? '✔ ' : '✖ ') + msg); if (!ok) bad++; };

const check = spawnSync('npm', ['run', 'check', '--silent'], { cwd: root, encoding: 'utf8' });
say(check.status === 0, 'składnia (npm run check)' + (check.status ? '\n' + (check.stderr || check.stdout).slice(0, 600) : ''));

const sw = /const CACHE = '([^']+)'/.exec(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'))[1];
const dev = fs.readFileSync(path.join(root, 'DEVELOPMENT.md'), 'utf8');
say(dev.includes(sw), 'cache w sw.js (' + sw + ') ' + (dev.includes(sw) ? 'jest też w DEVELOPMENT.md' : 'NIE występuje w DEVELOPMENT.md, podbij oba'));

const files = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.test.js')).map(f => path.join('tests', f));
const all = fs.readFileSync(path.join(root, 'js', 'files.js'), 'utf8');
const missing = [];
(function walk(d) {
  for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
    const rel = d + '/' + e.name;
    if (e.isDirectory()) walk(rel); else if (e.name.endsWith('.js') && rel !== 'js/files.js' && !all.includes("'" + rel + "'")) missing.push(rel);
  }
})('js');
say(!missing.length, 'wszystkie pliki js/ są w js/files.js' + (missing.length ? ': brak ' + missing.join(', ') : ''));

if (!process.argv.includes('--skip-tests')) {
  const log = path.join(os.tmpdir(), 'curly-ostry-full.log');
  console.log('… testy (' + files.length + ' plików, to potrwa kilkanaście minut)');
  const r = spawnSync('node', ['--test', '--test-concurrency=2', ...files], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 29 });
  fs.writeFileSync(log, (r.stdout || '') + (r.stderr || ''));
  const s = summarize(fs.readFileSync(log, 'utf8'));
  say(s.fail === 0 && s.tests > 0, s.line);
  if (s.failed.length) console.log(s.failed.map(x => '    ' + x).join('\n') + '\n  Pełny log: ' + log);
}
console.log(bad ? 'WYNIK: są błędy, nie wypychaj' : 'WYNIK: wszystko zielone, można commitować i wypchnąć');
process.exit(bad ? 1 : 0);
