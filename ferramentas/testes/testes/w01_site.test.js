// Site público: carrega sem erro, foto "Sobre" aparece ao rolar, assistente → horário → pedido chega ao servidor,
// celular sem rolagem lateral, acessibilidade (axe-core) sem problemas sérios.
const assert = require('assert'), path = require('path'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
const AXE = path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
async function rolarAteFoto(pg) {
  await pg.waitForTimeout(2600); for (let i = 0; i < 40; i++) { await pg.mouse.wheel(0, 250); await pg.waitForTimeout(50); if (await pg.evaluate(() => document.getElementById('escritorio').getBoundingClientRect().top < 200)) break; }
  await pg.waitForTimeout(2200); return pg.evaluate(() => { const i = document.querySelector('#escritorio .about-photo img'); return { ok: i.complete && i.naturalWidth > 0, wiped: i.classList.contains('wiped') }; });
}
t('página inicial sem erros e foto "Sobre a Kaliny" aparece ao rolar (computador)', async () => {
  const pg = await P.pagina(S.novo(), { viewport: { width: 1888, height: 900 } }); await pg.goto(P.BASE + '/', { waitUntil: 'load' });
  const f = await rolarAteFoto(pg); assert.ok(f.ok && f.wiped, JSON.stringify(f)); assert.deepEqual(pg.erros, []);
});
t('"Qual é o seu caso?" → horário livre → pedido de consulta chega ao escritório', async () => {
  const srv = S.novo(); const pg = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await pg.goto(P.BASE + '/'); await pg.waitForTimeout(1200);
  await pg.click('[data-g-area="Família e Sucessões"]'); await pg.waitForTimeout(200); await pg.click('[data-g-mode="Online"]');
  await pg.waitForSelector('#guideSlots button.slot', { timeout: 15000 }); const slot = pg.locator('#guideSlots button.slot').first(); const d = await slot.getAttribute('data-slot-d'), h = await slot.getAttribute('data-slot-t');
  await slot.click(); await pg.waitForSelector('#appointmentForm'); await pg.waitForTimeout(400);
  assert.equal(await pg.inputValue('#appointmentForm [name=date]'), d); assert.equal(await pg.inputValue('#appointmentForm [name=time]'), h); assert.equal(await pg.inputValue('#appointmentForm [name=type]'), 'Família e Sucessões');
  await pg.fill('#appointmentForm [name=name]', 'Maria Teste'); await pg.fill('#appointmentForm [name=phone]', '(45) 99900-1122'); await pg.fill('#appointmentForm [name=email]', 'maria@example.com'); await pg.check('#appointmentForm [name=consent]');
  await pg.click('#appointmentForm button[type=submit]'); await pg.waitForTimeout(1500);
  const tk = srv.entrar().token; const a = srv.get('adminList', tk).appointments.find(x => x.name === 'Maria Teste'); assert.ok(a, 'pedido gravado'); assert.equal(a.date, d); assert.equal(a.time, h); assert.equal(a.status, 'Pendente');
  assert.deepEqual(pg.erros, []);
});
t('celular: início, áreas, conteúdos e privacidade sem rolagem lateral; foto aparece', async () => {
  const pg = await P.pagina(S.novo(), P.devices['iPhone 13']); const ruins = [];
  for (const u of ['/', '/areas/familia-e-sucessoes.html', '/areas/previdenciario.html', '/conteudos.html', '/privacidade.html']) { await pg.goto(P.BASE + u); await pg.waitForTimeout(700); const v = await P.vazamentos(pg, 'body'); if (v.paginaRola || v.itens.length) ruins.push(u + ': ' + v.itens.join(' ; ')); }
  assert.ok(!ruins.length, ruins.join(' || ')); await pg.goto(P.BASE + '/'); const f = await rolarAteFoto(pg); assert.ok(f.ok && f.wiped, 'foto no celular: ' + JSON.stringify(f));
});
t('acessibilidade (axe-core): nenhum problema sério ou crítico no site', async () => {
  const pg = await P.pagina(S.novo(), { viewport: { width: 1280, height: 900 } }); const achados = [];
  for (const u of ['/', '/areas/familia-e-sucessoes.html', '/conteudos.html', '/privacidade.html', '/gestao/']) {
    await pg.goto(P.BASE + u); await pg.waitForTimeout(3500); await pg.addScriptTag({ path: AXE });
    const r = await pg.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => v.id + '(' + v.nodes.length + ')'));
    if (r.length) achados.push(u + ': ' + r.join(', '));
  }
  assert.ok(!achados.length, achados.join(' || '));
});
(async () => { await t.run('w01 site público'); await P.encerrar(); })();
