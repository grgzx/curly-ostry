function summarize(text) {
  const num = k => { const m = new RegExp('^ℹ ' + k + ' (\\d+)', 'm').exec(text); return m ? Number(m[1]) : 0; };
  const failed = [...new Set([...text.matchAll(/^\s*✖ (.+?) \(\d[\d.]*ms\)$/gm)].map(m => m[1]))].filter(n => !/^failing tests:?$/.test(n));
  const tests = num('tests'), pass = num('pass'), fail = num('fail');
  return { tests, pass, fail, failed, line: (fail === 0 && tests > 0 ? 'OK ' : 'BŁĄD ') + pass + '/' + tests + ' testów, nieudanych: ' + fail };
}
function details(text, names) {
  return names.map(name => {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = new RegExp('^\\s*✖ ' + esc + ' \\([\\d.]+ms\\)\\n((?:[ \\t]+.+\\n){1,24})', 'm').exec(text);
    const lines = m ? m[1].split('\n').filter(l => /AssertionError|Error:|expected|actual|operator|at /.test(l) && !/node:internal|node_modules/.test(l)).map(l => l.length > 140 ? l.slice(0, 140) + '…' : l).slice(0, 6) : [];
    return '  ✖ ' + name + (lines.length ? '\n' + lines.join('\n') : '');
  }).join('\n');
}
module.exports = { summarize, details };
