// Painel: Parceria — comissão, % do escritório, acerto do mês, pagamento avulso (adiantamento) e repasse descontando o adiantado.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
const AR = 'aryana@example.com';
let srv, pc;
t('acerto do mês: comissão 30%, escritório 20% → repasse', async () => {
  srv = S.novo(); srv.ctx.teamInvite_({ name: 'Aryana Dolla', email: AR }); pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv);
  await pc.evaluate(() => window.kalinyTeam.refreshTeam()); await pc.waitForTimeout(400);
  await pc.evaluate(async AR => { const p = n => String(n).padStart(2, '0'), d = new Date(), M = dd => d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(dd), now = new Date().toISOString();
    const c = { id: 'c1', name: 'Ana Souza' }; data.clients.push(c); await saveClientRemote(c, true);
    data.finance.push({ id: 'r1', clientId: 'c1', desc: 'Parcela contrato', type: 'receita', value: 2000, status: 'pago', dueDate: M(2), paidAt: M(2), collab: { email: AR, name: 'Aryana Dolla', pct: 30 }, updatedAt: now },
      { id: 'r3', clientId: 'c1', desc: 'Parcela futura', type: 'receita', value: 1000, status: 'pendente', dueDate: M(25), collab: { email: AR, name: 'Aryana Dolla', pct: 30 }, updatedAt: now }); save(); }, AR);
  await P.irPara(pc, 'partners'); await pc.waitForSelector('#prPct'); await pc.click('[data-pr-mode="rec"]'); await pc.fill('#prPct', '20'); await pc.dispatchEvent('#prPct', 'change'); await pc.waitForTimeout(200);
  const t1 = await P.texto(pc, '#partnersApp'); assert.match(t1, /Comissão de Aryana\s*\(?.*R\$ 600,00/); assert.match(t1, /Repasse para Aryana\s*R\$ 480,00/);
  assert.match(await P.texto(pc, '#partnersApp .pr-st'), /Pode repassar agora.*R\$ 480,00/);
});
t('pagamento avulso de R$ 250 vira crédito e o repasse desconta (paga R$ 230)', async () => {
  await pc.click('[data-pr-adv]'); await pc.waitForSelector('#advForm'); await pc.fill('#advForm [name=value]', '250'); await pc.click('#advForm button[type=submit]'); await pc.waitForTimeout(250);
  let st = await P.texto(pc, '#partnersApp .pr-st'); assert.match(st, /Pode repassar agora.*?R\$ 230,00/); assert.match(st, /Já adiantado, a descontar.*?R\$ 250,00/);
  await pc.click('[data-pr-rep="rule"]'); await pc.waitForSelector('#tm2RepForm'); await pc.waitForTimeout(150); assert.match(await pc.textContent('#tm2Tot'), /230,00/);
  await pc.click('#tm2RepForm button[type=submit]'); await pc.waitForTimeout(300);
  const rep = await pc.evaluate(() => data.finance.find(f => Array.isArray(f.repasseOf) && f.repasseOf.length)); assert.equal(rep.value, 230); assert.equal(rep.advanceUsed, 250);
  st = await P.texto(pc, '#partnersApp .pr-st'); assert.ok(!/Já adiantado/.test(st)); assert.match(st, /Já pago a Aryana.*?R\$ 480,00/);
});
t('a parceira não recebe as despesas de repasse/adiantamento; vê a parcela como repassada', async () => {
  await P.sincronizar(pc); const out = srv.ctx.syncPull_({ collection: 'finance' }, { role: 'colaboradora', email: AR, name: 'Aryana' }); const its = out.items || [];
  assert.ok(!its.some(f => f && (f.advance || Array.isArray(f.repasseOf)))); assert.ok(its.some(f => f && f.id === 'r1' && f.repasseAt)); assert.deepEqual(pc.erros, []);
});
(async () => { await t.run('p04 parceria'); await P.encerrar(); })();
