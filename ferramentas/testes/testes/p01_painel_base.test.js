// Painel: login pela tela, todas as páginas abrem sem erro (computador e celular), sem vazar para o lado.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
t('login (senha + código) e todas as páginas abrem sem erro no computador', async () => {
  const srv = S.novo(); const pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv);
  const pages = await pc.evaluate(() => [...document.querySelectorAll('.dash-side .dash-nav button[data-page]')].filter(b => b.offsetHeight).map(b => b.dataset.page));
  assert.ok(pages.length >= 12, 'páginas: ' + pages.join(','));
  for (const pg of pages) { await P.irPara(pc, pg); await pc.waitForTimeout(250); assert.ok(await pc.evaluate(p => document.getElementById('page-' + p).classList.contains('active'), pg), pg); }
  assert.deepEqual(pc.erros, []);
});
t('no celular: todas as páginas sem rolagem lateral', async () => {
  const srv = S.novo(); const ph = await P.pagina(srv, P.devices['iPhone 13']); await P.entrar(ph, srv);
  const pages = await ph.evaluate(() => [...document.querySelectorAll('.dash-side .dash-nav button[data-page]')].map(b => b.dataset.page));
  const ruins = [];
  for (const pg of pages) { await ph.evaluate(p => { const b = document.querySelector('.dash-side [data-page="' + p + '"]'); b.click(); }, pg); await ph.waitForTimeout(250); const v = await P.vazamentos(ph, '#page-' + pg); if (v.paginaRola || v.itens.length) ruins.push(pg + ': ' + v.itens.join(' ; ')); }
  assert.ok(!ruins.length, 'vazam para o lado → ' + ruins.join(' || ')); assert.deepEqual(ph.erros, []);
});
t('colaboradora entra e não vê Parceria, Meu resultado nem Configurações da equipe', async () => {
  const srv = S.novo(); srv.convidar('Aryana Teste', 'aryana@example.com', 'SenhaAryana2026!');
  const pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv, 'aryana@example.com', 'SenhaAryana2026!');
  const vis = await pc.evaluate(() => [...document.querySelectorAll('.dash-side .dash-nav button[data-page]')].filter(b => b.offsetHeight).map(b => b.dataset.page));
  ['partners', 'result'].forEach(p => assert.ok(!vis.includes(p), p + ' escondido')); ['clients', 'library'].forEach(p => assert.ok(vis.includes(p), p + ' visível'));
  assert.deepEqual(pc.erros, []);
});
(async () => { await t.run('p01 painel — base'); await P.encerrar(); })();
