// Painel: Biblioteca jurídica — artigo, súmula/tema, palavras, área, lei aberta, cópia com citação, Ctrl+K, celular.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
let srv, pc;
const Q = async q => { await pc.fill('#lbQ', q); await pc.waitForTimeout(350); await pc.waitForFunction(() => !/Procurando/.test(document.getElementById('lbBody').innerText), null, { timeout: 30000 }); return P.texto(pc, '#lbBody'); };
t('abre com 32 leis e 4 tribunais', async () => {
  srv = S.novo(); pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv); await P.irPara(pc, 'library'); await pc.waitForSelector('#libApp .lb-card');
  assert.equal(await pc.$$eval('#libApp [data-lb-law]', b => b.length), 32); assert.equal(await pc.$$eval('#libApp [data-lb-trib]', b => b.length), 4);
});
t('artigo (CPC, CC com milhar, ADCT, lei pelo número) e cópia com citação', async () => {
  assert.match(await Q('art 300 cpc'), /Art\. 300 A tutela de urgência/); await pc.click('#lbBody [data-lb-copy]'); await pc.waitForTimeout(120);
  assert.match(await pc.evaluate(() => window.__lbLastCopy), /^Código de Processo Civil \(Lei nº 13\.105\/2015\), art\. 300:\n“A tutela de urgência/);
  assert.match(await Q('art. 1.694 do código civil'), /Art\. 1\.694 Podem os parentes/); assert.match(await Q('art 5 adct'), /Art\. 5º/); assert.match(await Q('art 2 lei 11.804'), /Alimentos Gravídicos/);
});
t('súmula, vinculante, repetitivo, repercussão geral e PUIL pelo número', async () => {
  assert.match(await Q('súmula 533 stj'), /Súmula 533.*falta disciplinar/); assert.match(await Q('sv 13'), /Súmula vinculante 13/); assert.match(await Q('tema 1000 stj'), /Tema repetitivo 1000/); assert.match(await Q('tema 1 stf'), /repercussão geral 1/); assert.match(await Q('puil 1'), /aposentadoria por invalidez/);
});
t('palavras sem acento, filtro de área e "Ir para o art." na lei aberta', async () => {
  assert.match(await Q('alimentos gravidicos'), /Lei 11\.804\/08/); await pc.click('#libApp [data-lb-area="previdenciario"]'); const tx = await Q('salario-maternidade'); assert.match(tx, /Lei 8\.213\/91/); assert.ok(!/Código Civil ·/.test(tx));
  await pc.click('#libApp [data-lb-area=""]'); await pc.fill('#lbQ', ''); await pc.waitForTimeout(350); await pc.click('#libApp [data-lb-law="cc"]'); await pc.waitForSelector('#lb-a-1694');
  await pc.fill('#lbGo', '1.694'); await pc.click('#libApp [data-lb-go]'); await pc.waitForTimeout(500); assert.ok(await pc.evaluate(() => { const r = document.getElementById('lb-a-1694').getBoundingClientRect(); return r.top > -5 && r.top < innerHeight; }));
});
t('Ctrl+K leva a busca para a Biblioteca; celular sem nada cortado', async () => {
  await P.irPara(pc, 'overview'); await pc.keyboard.press('Control+k'); await pc.waitForSelector('#gsQ'); await pc.fill('#gsQ', 'usucapião'); await pc.waitForTimeout(80);
  await pc.locator('#gsRes .gs-it').last().click(); await pc.waitForFunction(() => /resultado/.test((document.getElementById('lbBody') || {}).innerText || ''), null, { timeout: 30000 }); assert.match(await P.texto(pc, '#lbBody'), /Código Civil/);
  const ph = await P.pagina(srv, P.devices['iPhone 13']); await P.entrar(ph, srv); await ph.evaluate(() => document.querySelector('[data-page="library"]').click()); await ph.waitForSelector('#libApp .lb-card'); await ph.fill('#lbQ', 'art 1.829 cc'); await ph.waitForTimeout(700);
  const v = await P.vazamentos(ph, '#libApp'); assert.ok(!v.paginaRola && !v.itens.length, JSON.stringify(v)); assert.deepEqual(pc.erros, []); assert.deepEqual(ph.erros, []);
});
(async () => { await t.run('p07 biblioteca'); await P.encerrar(); })();
