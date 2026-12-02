function summarize(text) {
  const num = k => { const m = new RegExp('^ℹ ' + k + ' (\\d+)', 'm').exec(text); return m ? Number(m[1]) : 0; };
  const failed = [...new Set([...text.matchAll(/^\s*✖ (.+?) \(\d[\d.]*ms\)$/gm)].map(m => m[1]))].filter(n => !/^failing tests:?$/.test(n));
  const tests = num('tests'), pass = num('pass'), fail = num('fail');
  return { tests, pass, fail, failed, line: (fail === 0 && tests > 0 ? 'OK ' : 'BŁĄD ') + pass + '/' + tests + ' testów, nieudanych: ' + fail };
}
module.exports = { summarize };
