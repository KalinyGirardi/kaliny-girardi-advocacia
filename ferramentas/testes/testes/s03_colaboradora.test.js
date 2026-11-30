// Servidor: o que a parceira (colaboradora) vê e pode alterar.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor');
const AR = 'aryana@example.com', iso = ms => new Date(ms).toISOString();
function montar() {
  const srv = S.novo(); const tk = srv.entrar().token; const now = Date.now();
  srv.post('clientSave', tk, { data: JSON.stringify({ id: 'c1', name: 'Cliente da Ka' }) }); srv.post('clientSave', tk, { data: JSON.stringify({ id: 'c2', name: 'Cliente dela' }) });
  srv.push(tk, 'finance', [
    { id: 'r-office', clientId: 'c1', type: 'receita', desc: 'Honorários do escritório', value: 5000, status: 'pago', updatedAt: iso(now) },
    { id: 'r-collab', clientId: 'c2', type: 'receita', desc: 'Parcela', value: 2000, status: 'pago', collab: { email: AR, name: 'Aryana', pct: 30 }, updatedAt: iso(now) },
    { id: 'd-aluguel', type: 'despesa', desc: 'Aluguel', value: 1500, status: 'pendente', category: 'Despesas fixas', updatedAt: iso(now) },
    { id: 'd-repasse', type: 'despesa', desc: 'Repasse — Aryana', value: 480, status: 'pago', repasseTo: AR, repasseOf: ['r-collab'], updatedAt: iso(now) },
    { id: 'd-adiant', type: 'despesa', desc: 'Adiantamento — Aryana', value: 250, status: 'pago', repasseTo: AR, repasseOf: [], advance: true, updatedAt: iso(now) },
    { id: 'd-retirada', type: 'despesa', desc: 'Retirada — Kaliny', value: 1000, status: 'pago', repasseOf: [], ownerDraw: true, updatedAt: iso(now) }]);
  const conv = srv.convidar('Aryana Teste', AR, 'SenhaAryana2026!'); assert.ok(conv.ok, 'convite: ' + JSON.stringify(conv));
  const ar = srv.entrar(AR, 'SenhaAryana2026!'); assert.equal(ar.user.role, 'colaboradora');
  return { srv, tk, ar: ar.token };
}
t('convite: a parceira cria a senha e entra com código', () => { montar(); });
t('ela não vê as receitas do escritório; vê as dela (só a parte dela)', () => {
  const { srv, ar } = montar(); const items = srv.pull(ar, 'finance').items.filter(x => !x.deletedAt); const ids = items.map(x => x.id);
  assert.ok(!ids.includes('r-office'), 'receita do escritório escondida'); const mine = items.find(x => x.id === 'r-collab'); assert.ok(mine, 'vê a parcela dela'); assert.equal(Number(mine.value), 600, 'só a comissão (30% de 2.000)');
});
t('ela vê as despesas do escritório, mas não repasses, adiantamentos nem retiradas', () => {
  const { srv, ar } = montar(); const ids = srv.pull(ar, 'finance').items.map(x => x.id);
  assert.ok(ids.includes('d-aluguel')); ['d-repasse', 'd-adiant', 'd-retirada'].forEach(i => assert.ok(!ids.includes(i), i + ' escondido'));
});
t('ela cria lançamentos, mas não altera os da Ka', () => {
  const { srv, ar } = montar(); const now = Date.now() + 5000;
  const r1 = srv.push(ar, 'finance', [{ id: 'd-dela', type: 'despesa', desc: 'Cópias', value: 30, clientId: 'c2', updatedAt: iso(now) }]); assert.equal(r1.results[0].status, 'saved');
  const r2 = srv.push(ar, 'finance', [{ id: 'd-aluguel', type: 'despesa', desc: 'Aluguel alterado', value: 1, updatedAt: iso(now) }]); assert.notEqual(r2.results[0].status, 'saved', 'não pode editar o da Ka');
});
t('ela não acessa ações só da administradora', () => {
  const { srv, ar } = montar(); assert.equal(srv.get('systemStatus', ar).error, 'forbidden'); assert.equal(srv.get('teamList', ar).error, 'forbidden');
});
t.run('s03 colaboradora');
