// Executor mínimo: t('nome', async () => {...}); await t.run('título')
'use strict';
const list = [];
function t(name, fn) { list.push({ name, fn }); }
t.run = async function (title) {
  let ok = 0, fail = 0; const t0 = Date.now();
  for (const c of list) {
    try { await c.fn(); ok++; console.log('  ✓ ' + c.name); }
    catch (e) { fail++; console.log('  ✗ ' + c.name + '\n      ' + String(e && e.stack || e).split('\n').slice(0, 3).join('\n      ')); }
  }
  console.log(`${fail ? 'FALHOU' : 'PASSOU'}: ${title} — ${ok} ok, ${fail} com erro (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  process.exitCode = fail ? 1 : 0; return fail === 0;
};
module.exports = t;
