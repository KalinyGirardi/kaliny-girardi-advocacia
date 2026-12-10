// Painel: quadro de aniversários no Dashboard com botão de WhatsApp e mensagem pronta.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
let srv, pc;
const iso = (d, anos) => { const x = new Date(d); return (x.getFullYear() - anos) + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const dia = k => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d; };
t('aniversariantes: hoje com botão do WhatsApp, próximos dias em lista, sem data contada', async () => {
  srv = S.novo(); pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv);
  const b = { hoje: iso(dia(0), 40), ontem: iso(dia(-1), 30), daqui5: iso(dia(5), 50), longe: iso(dia(40), 20) };
  await pc.evaluate(async b => {
    for (const c of [{ id: 'a1', name: 'Helena Aniversariante', phone: '(45) 99911-2233', birthDate: b.hoje }, { id: 'a2', name: 'Otávio Ontem', phone: '45999112244', birthDate: b.ontem },
      { id: 'a3', name: 'Paula Semana', phone: '45999112255', birthDate: b.daqui5 }, { id: 'a4', name: 'Lucas Longe', birthDate: b.longe }, { id: 'a5', name: 'Sem Data' }]) { c.status = 'Ativo'; data.clients.push(c); await saveClientRemote(c, true); }
    save(); renderAll();
  }, b);
  await pc.waitForTimeout(300);
  const txt = await P.texto(pc, '#anivOverview');
  assert.ok(txt.includes('Helena Aniversariante') && /hoje · faz 40 anos/.test(txt), txt);
  assert.ok(txt.includes('Otávio Ontem') && txt.includes('foi ontem'));
  assert.ok(txt.includes('Paula Semana') && txt.includes('em 5 dias'));
  assert.ok(!txt.includes('Lucas Longe'), 'fora da janela não aparece');
  assert.match(txt, /1 cliente está sem data de nascimento/);
  const links = await pc.$$eval('#anivOverview a[data-an-sent]', as => as.map(a => a.href));
  assert.equal(links.length, 2, 'botão só para hoje e para quem fez há pouco');
  const hoje = decodeURIComponent(links[0]); assert.match(hoje, /^https:\/\/wa\.me\/5545999112233\?text=Olá, Helena!/); assert.match(hoje, /feliz aniversário/);
  assert.match(decodeURIComponent(links[1]), /atrasado/);
  assert.equal(await pc.$$eval('#anivOverview .an-hoje', x => x.length), 1);
  await P.print(pc, 'p09-aniversarios');
  await pc.evaluate(() => { const a = document.querySelector('#anivOverview a[data-an-sent]'); a.removeAttribute('href'); a.removeAttribute('target'); a.click(); });
  await pc.waitForTimeout(500);
  assert.match(await P.texto(pc, '#anivOverview'), /✓ Mensagem enviada/);
  assert.equal(await pc.$$eval('#anivOverview a[data-an-sent]', x => x.length), 1, 'depois de enviar, vira ✓');
  assert.deepEqual(pc.erros, []);
});
t('29 de fevereiro vira 28 em ano comum', async () => {
  const r = await pc.evaluate(() => { const o = window.kalinyAniversarios.occurrence('1992-02-29', new Date(2027, 1, 20)); return [o.date.getMonth(), o.date.getDate(), o.diff, o.age]; });
  assert.deepEqual(r, [1, 28, 8, 35]);
});
t('celular: o quadro cabe na tela', async () => {
  const m = await P.pagina(srv, { ...P.devices['iPhone 13'] }); await P.entrar(m, srv); await m.waitForFunction(() => /Helena Aniversariante/.test((document.getElementById('anivOverview') || {}).textContent || ''), null, { timeout: 20000 });
  assert.ok(await P.semVazamento(m, '#anivOverview'), JSON.stringify(await P.vazamentos(m, '#anivOverview'))); await P.print(m, 'p09-aniversarios-celular'); assert.deepEqual(m.erros, []);
});
(async () => { await t.run('p09 aniversários'); await P.encerrar(); })();
