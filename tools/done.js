// Rutyna po zmianie w grze: składnia, zgodność cache, kompletność js/files.js i testy.
// npm run done [-- --bump] [-- --fast] [-- --skip-tests]
//   --bump        automatycznie podbija wersję CACHE w sw.js
//   --fast        uruchamia tylko structure.test.js + testy pasujące do zmienionych plików z git diff
//   --skip-tests  pomija testy
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { summarize, details } = require('./summary');

const root = path.join(__dirname, '..');
const argv = process.argv.slice(2);
let bad = 0;
const say = (ok, msg) => { console.log((ok ? '✔ ' : '✖ ') + msg); if (!ok) bad++; };

const swPath = path.join(root, 'sw.js');
let swSrc = fs.readFileSync(swPath, 'utf8');
if (argv.includes('--bump')) {
  const next = swSrc.replace(/const CACHE = 'curly-ostry-v(\d+)'/, (_, n) => `const CACHE = 'curly-ostry-v${Number(n) + 1}'`);
  if (next === swSrc) { console.log('✖ Nie udało się podbić CACHE w sw.js'); process.exit(1); }
  swSrc = next;
  fs.writeFileSync(swPath, swSrc);
  const filesPath = path.join(root, 'js', 'files.js');
  const filesSrc = fs.readFileSync(filesPath, 'utf8');
  const nextFiles = filesSrc.replace(/var GAME_VERSION = (\d+);/, (_, n) => `var GAME_VERSION = ${Number(n) + 1};`);
  if (nextFiles === filesSrc) { console.log('✖ Nie udało się podbić GAME_VERSION w js/files.js'); process.exit(1); }
  fs.writeFileSync(filesPath, nextFiles);
  const histPath = path.join(root, 'docs', 'historia-zmian.md');
  const hist = fs.readFileSync(histPath, 'utf8');
  const ver = /curly-ostry-v(\d+)/.exec(swSrc)[1];
  if (!hist.includes('| v' + ver + ' |')) {
    const head = '| --- | --- | --- | --- |\n';
    fs.writeFileSync(histPath, hist.replace(head, head + '| v' + ver + ' | ' + new Date().toISOString().slice(0, 10) + ' | (ten commit) | DOPISZ OPIS |\n'));
  }
}
const sw = /const CACHE = '([^']+)'/.exec(swSrc)[1];

const verMatch = /var GAME_VERSION = (\d+);/.exec(fs.readFileSync(path.join(root, 'js', 'files.js'), 'utf8'));
say(!!verMatch && 'curly-ostry-v' + verMatch[1] === sw, 'numer wersji na ekranie startowym (GAME_VERSION w js/files.js) zgodny z cache' + (verMatch && 'curly-ostry-v' + verMatch[1] === sw ? '' : ': ' + (verMatch ? 'v' + verMatch[1] : 'brak') + ' ≠ ' + sw));

{
  const hist = fs.readFileSync(path.join(root, 'docs', 'historia-zmian.md'), 'utf8');
  const v = /curly-ostry-v(\d+)/.exec(swSrc)[1];
  const row = hist.split('\n').find(l => l.startsWith('| v' + v + ' |'));
  const ok = !!row && !row.includes('DOPISZ OPIS');
  say(ok, 'wiersz v' + v + ' w docs/historia-zmian.md' + (ok ? '' : row ? ': uzupełnij opis (DOPISZ OPIS)' : ': brak, dopisz wiersz (npm run bump dodaje go sam)'));
}

const check = spawnSync('npm', ['run', 'check', '--silent'], { cwd: root, encoding: 'utf8' });
say(check.status === 0, 'składnia (npm run check)' + (check.status ? '\n' + (check.stderr || check.stdout).slice(0, 600) : ''));

const diffBase = spawnSync('git', ['rev-parse', '--verify', 'origin/master'], { cwd: root, encoding: 'utf8' }).status === 0 ? 'origin/master' : 'HEAD';
const diffCommitted = (spawnSync('git', ['diff', '--name-only', diffBase], { cwd: root, encoding: 'utf8' }).stdout || '').split('\n');
const diffWork = (spawnSync('git', ['diff', '--name-only', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout || '').split('\n');
const untracked = (spawnSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).stdout || '').split('\n');
const changed = [...new Set([...diffCommitted, ...diffWork, ...untracked].map(s => s.trim()).filter(Boolean))];
const jsTouched = changed.some(f => f.startsWith('js/') || f === 'index.html');
const swTouched = changed.includes('sw.js') || argv.includes('--bump');
say(!jsTouched || swTouched, 'cache w sw.js (' + sw + ')' + (!jsTouched || swTouched ? '' : ' NIE został podbity przy zmianie w js/ (użyj: npm run bump)'));

const allTests = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.test.js'));
const all = fs.readFileSync(path.join(root, 'js', 'files.js'), 'utf8');
const missing = [];
(function walk(d) {
  for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
    const rel = d + '/' + e.name;
    if (e.isDirectory()) walk(rel); else if (e.name.endsWith('.js') && rel !== 'js/files.js' && !all.includes("'" + rel + "'")) missing.push(rel);
  }
})('js');
say(!missing.length, 'wszystkie pliki js/ są w js/files.js' + (missing.length ? ': brak ' + missing.join(', ') : ''));

const LEVEL_TEST_MAP = {
  'level_01_jungle': ['gameplay.test.js'],
  'level_02_jungle': ['levels_3_6.test.js'],
  'level_03_jungle': ['gameplay.test.js', 'puzzle_room_03.test.js'],
  'level_04_beach': ['levels_3_6.test.js', 'puzzle_room_04.test.js'],
  'level_05_beach': ['levels_3_6.test.js', 'puzzle_room_05.test.js'],
  'level_06_city': ['level_07.test.js', 'puzzle_room_06.test.js', 'funfair.test.js'],
  'level_07_starry': ['levels_3_6.test.js', 'puzzle_room_07.test.js'],
  'level_08_cave': ['level_08.test.js', 'puzzle_room_08a.test.js', 'puzzle_room_08b.test.js'],
  'level_09_cubist': ['level_09.test.js', 'puzzle_room_09.test.js', 'puzzle_room_09b.test.js'],
  'level_10_tower': ['level_10.test.js', 'puzzle_room_10a.test.js', 'puzzle_room_10b.test.js'],
  'level_11_tower': ['boss.test.js'],
};

if (!argv.includes('--skip-tests')) {
  let files = allTests.map(f => path.join('tests', f));
  if (argv.includes('--fast')) {
    const pick = new Set(['structure.test.js']);
    const workChanged = [...new Set([...diffWork, ...untracked].map(s => s.trim()).filter(Boolean))];
    const scope = workChanged.length ? workChanged : changed;
    for (const f of scope) {
      if (f.startsWith('tests/') && f.endsWith('.test.js')) pick.add(path.basename(f));
      const base = path.basename(f, '.js').replace(/_(data|draw|logic)$/, '');
      if (LEVEL_TEST_MAP[base]) LEVEL_TEST_MAP[base].forEach(t => pick.add(t));
      for (const t of allTests) if (t.includes(base)) pick.add(t);
      if (f.startsWith('js/puzzle/')) for (const t of allTests) if (t.startsWith('puzzle')) pick.add(t);
      if (f === 'js/game.js' || f.startsWith('js/core/')) ['core.test.js', 'gameplay.test.js', 'screens.test.js'].forEach(t => pick.add(t));
      if (f === 'js/screens/title.js') ['screens.test.js', 'hidden_start.test.js', 'core.test.js'].forEach(t => pick.add(t));
    }
    files = [...pick].map(f => path.join('tests', f));
  }
  const log = path.join(os.tmpdir(), 'curly-ostry-full.log');
  console.log('… testy (' + files.length + ' plików' + (argv.includes('--fast') ? ', tryb --fast (częściowy): ' + files.join(' ') : ', pełny bieg') + ')');
  const r = spawnSync('node', ['--test', '--test-concurrency=2', ...files], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 29 });
  const text = (r.stdout || '') + (r.stderr || '');
  fs.writeFileSync(log, text);
  const s = summarize(text);
  say(s.fail === 0 && s.tests > 0, s.line);
  if (s.failed.length) console.log(details(text, s.failed) + '\n  Pełny log: ' + log);
}
console.log(bad ? 'WYNIK: są błędy, nie wypychaj' : 'WYNIK: wszystko zielone, można commitować i wypchnąć');
process.exit(bad ? 1 : 0);
