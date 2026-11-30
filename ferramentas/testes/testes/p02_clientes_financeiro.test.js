// Painel: cadastrar cliente pelo formulário, abrir a ficha; lançar no financeiro, marcar como pago e desfazer.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
let srv, pc;
t('cadastro de cliente pelo formulário chega ao servidor e abre a ficha', async () => {
  srv = S.novo(); pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv);
  await P.irPara(pc, 'clients'); await pc.click('#newClient'); await pc.waitForSelector('#clientForm');
  await pc.fill('#clientForm [name=name]', 'Joana Teste da Silva'); await pc.fill('#clientForm [name=phone]', '(45) 99911-2233'); await pc.fill('#clientForm [name=cpf]', '529.982.247-25');
  await pc.click('#clientForm button[type=submit]'); await pc.waitForTimeout(800);
  const tk = Object.keys(srv.cache).filter(k => k.startsWith('AUTH_TOKEN_'))[0].slice(11);
  const c = srv.get('clientList', tk).clients.find(x => x.name === 'Joana Teste da Silva'); assert.ok(c, 'cliente salvo no servidor');
  await P.irPara(pc, 'clients'); await pc.waitForTimeout(300); await pc.click(`#page-clients [data-k-open-client="${c.id}"]`); await pc.waitForTimeout(600);
  assert.match(await P.texto(pc, 'body'), /Joana Teste da Silva[\s\S]*Resumo/); assert.deepEqual(pc.erros, []);
});
t('lançamento pelo formulário rápido, marcar como recebido e desfazer', async () => {
  await pc.evaluate(() => { try { closeModal() } catch (e) {} }); await P.irPara(pc, 'finance'); await pc.click('#newFinance'); await pc.waitForSelector('#finQuick');
  await pc.fill('#finQuick [name=value]', '1500'); await pc.fill('#finQuick [name=desc]', 'Honorários iniciais Joana'); await pc.click('#finQuick button[type=submit]'); await pc.waitForTimeout(500);
  const f = await pc.evaluate(() => data.finance.find(x => x.desc === 'Honorários iniciais Joana')); assert.ok(f, 'lançamento criado'); assert.equal(Number(f.value), 1500);
  await pc.click('#page-finance [data-fa-period="all"]').catch(() => {}); await pc.waitForTimeout(200);
  const before = f.status; await pc.click(`#page-finance [data-fa-toggle="${f.id}"]`); await pc.waitForTimeout(300);
  const after = await pc.evaluate(id => data.finance.find(x => x.id === id).status, f.id); assert.notEqual(after, before, 'mudou a situação');
  const undo = pc.locator('#toast button, #toast [data-undo], [data-fa-undo]').first(); if (await undo.count()) { await undo.click(); await pc.waitForTimeout(300); assert.equal(await pc.evaluate(id => data.finance.find(x => x.id === id).status, f.id), before, 'desfazer volta'); }
  await P.sincronizar(pc); const tk = Object.keys(srv.cache).filter(k => k.startsWith('AUTH_TOKEN_'))[0].slice(11);
  assert.ok(srv.pull(tk, 'finance').items.some(x => x.desc === 'Honorários iniciais Joana'), 'chegou à planilha'); assert.deepEqual(pc.erros, []);
});
(async () => { await t.run('p02 clientes e financeiro'); await P.encerrar(); })();
