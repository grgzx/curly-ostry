// Uruchamia wybrane pliki testowe i wypisuje krótkie podsumowanie (pełny log idzie do pliku).
// npm run t -- ostry puzzle   (nazwa = fragment nazwy pliku tests/<nazwa>.test.js)
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { summarize } = require('./summary');

const root = path.join(__dirname, '..');
const names = process.argv.slice(2);
if (!names.length) { console.log('Użycie: npm run t -- <fragment nazwy pliku testowego> [...]'); process.exit(1); }
const files = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.test.js') && names.some(n => f.includes(n)));
if (!files.length) { console.log('Brak pasujących plików testowych dla: ' + names.join(', ')); process.exit(1); }
const log = path.join(os.tmpdir(), 'curly-ostry-t.log');
const r = spawnSync('node', ['--test', '--test-concurrency=2', ...files.map(f => path.join('tests', f))], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
fs.writeFileSync(log, (r.stdout || '') + (r.stderr || ''));
const s = summarize(fs.readFileSync(log, 'utf8'));
console.log(files.join(' ') + '\n' + s.line);
if (s.failed.length) console.log('Nieudane:\n' + s.failed.map(x => '  ' + x).join('\n') + '\nPełny log: ' + log);
process.exit(s.fail > 0 || r.status ? 1 : 0);
