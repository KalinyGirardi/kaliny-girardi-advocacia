// Painel: Meu resultado — entradas − repasse − despesas = lucro; caixinha; retiradas; nada vaza no celular.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
let srv, pc;
t('previsto e recebido: lucro, caixinha 10% e o que é da Ka', async () => {
  srv = S.novo(); srv.ctx.teamInvite_({ name: 'Aryana Dolla', email: 'aryana@example.com' }); pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv);
  await pc.evaluate(() => window.kalinyTeam.refreshTeam()); await pc.waitForTimeout(400);
  await pc.evaluate(async () => { const p = n => String(n).padStart(2, '0'), d = new Date(), M = dd => d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(dd), now = new Date().toISOString(), A = { email: 'aryana@example.com', name: 'Aryana Dolla', pct: 30 };
    const c = { id: 'c1', name: 'Ana Souza' }; data.clients.push(c); await saveClientRemote(c, true);
    data.finance.push({ id: 'r1', clientId: 'c1', desc: 'Parcela contrato', type: 'receita', value: 2000, status: 'pago', dueDate: M(2), paidAt: M(2), collab: A, updatedAt: now },
      { id: 'r2', clientId: 'c1', desc: 'Outro cliente', type: 'receita', value: 3000, status: 'pago', dueDate: M(3), paidAt: M(3), updatedAt: now },
      { id: 'r3', clientId: 'c1', desc: 'Parcela futura', type: 'receita', value: 1000, status: 'pendente', dueDate: M(25), collab: A, updatedAt: now },
      { id: 'x1', desc: 'Aluguel da sala', type: 'despesa', category: 'Despesas fixas', value: 1500, status: 'pendente', dueDate: M(10), updatedAt: now },
      { id: 'x2', desc: 'Internet', type: 'despesa', category: 'Despesas fixas', value: 120, status: 'pago', paidAt: M(15), dueDate: M(15), updatedAt: now }); save(); });
  await P.irPara(pc, 'partners'); await pc.waitForSelector('#prPct'); await pc.fill('#prPct', '20'); await pc.dispatchEvent('#prPct', 'change'); await pc.waitForTimeout(150);
  await P.irPara(pc, 'result'); await pc.waitForSelector('#rsPct'); await pc.fill('#rsPct', '10'); await pc.dispatchEvent('#rsPct', 'change'); await pc.waitForTimeout(150);
  let tx = await P.texto(pc, '#resultApp'); assert.match(tx, /Entradas \(previstas\) R\$ 6\.000,00/); assert.match(tx, /= Lucro do mês R\$ 3\.660,00/); assert.match(tx, /= Seu resultado R\$ 3\.294,00/);
  await pc.click('[data-rs-mode="rec"]'); await pc.waitForTimeout(100); tx = await P.texto(pc, '#resultApp');
  assert.match(tx, /= Lucro do mês R\$ 2\.900,00/); assert.match(tx, /= Seu resultado R\$ 2\.610,00/); assert.match(tx, /Pode retirar agora.*?R\$ 2\.610,00/);
});
t('retirada e uso da caixinha; retiradas não são despesa do escritório', async () => {
  await pc.click('#resultApp .pr-bar [data-rs-draw]'); await pc.waitForSelector('#odForm'); await pc.fill('#odForm [name=value]', '1000'); await pc.click('#odForm button[type=submit]'); await pc.waitForTimeout(200);
  let tx = await P.texto(pc, '#resultApp'); assert.match(tx, /Pode retirar agora.*?R\$ 1\.610,00/); assert.match(tx, /= Lucro do mês R\$ 2\.900,00/);
  await pc.click('[data-rs-box]'); await pc.waitForSelector('#odForm'); await pc.fill('#odForm [name=value]', '90'); await pc.click('#odForm button[type=submit]'); await pc.waitForTimeout(200);
  tx = await P.texto(pc, '#resultApp'); assert.match(tx, /Caixinha guardada.*?R\$ 200,00/); assert.deepEqual(pc.erros, []);
});
t('celular: Meu resultado sem nada cortado', async () => {
  const ph = await P.pagina(srv, P.devices['iPhone 13']); await P.entrar(ph, srv); await ph.evaluate(() => document.querySelector('[data-page="result"]').click()); await ph.waitForSelector('#rsPct');
  const v = await P.vazamentos(ph, '#resultApp'); assert.ok(!v.paginaRola && !v.itens.length, JSON.stringify(v)); await P.print(ph, 'resultado-celular');
});
(async () => { await t.run('p05 meu resultado'); await P.encerrar(); })();
