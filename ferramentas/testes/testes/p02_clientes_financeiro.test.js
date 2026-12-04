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
  const before = f.status; await pc.click(`#page-finance [data-fa-toggle="${f.id}"]`); await pc.waitForSelector('#faPaidAsk'); await pc.click('#faPaidAsk [data-pa-ok]'); await pc.waitForTimeout(300);
  const after = await pc.evaluate(id => data.finance.find(x => x.id === id).status, f.id); assert.notEqual(after, before, 'mudou a situação');
  const undo = pc.locator('#toast button, #toast [data-undo], [data-fa-undo]').first(); if (await undo.count()) { await undo.click(); await pc.waitForTimeout(300); assert.equal(await pc.evaluate(id => data.finance.find(x => x.id === id).status, f.id), before, 'desfazer volta'); }
  await P.sincronizar(pc); const tk = Object.keys(srv.cache).filter(k => k.startsWith('AUTH_TOKEN_'))[0].slice(11);
  assert.ok(srv.pull(tk, 'finance').items.some(x => x.desc === 'Honorários iniciais Joana'), 'chegou à planilha'); assert.deepEqual(pc.erros, []);
});
t('recebido em outra data: a janelinha pergunta a data e grava a escolhida', async () => {
  await pc.evaluate(() => { data.finance.push({ id: 'r-dia', desc: 'Parcela paga dias atrás', type: 'receita', value: 300, status: 'pendente', dueDate: '2026-01-10', updatedAt: new Date().toISOString() }); save(); });
  await P.irPara(pc, 'finance'); await pc.click('#page-finance [data-fa-period="all"]').catch(() => {}); await pc.waitForTimeout(200);
  await pc.click('#page-finance [data-fa-toggle="r-dia"]'); await pc.waitForSelector('#faPaidAsk');
  assert.equal(await pc.inputValue('#faPaidDate'), await pc.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }), 'vem com hoje');
  await pc.click('#faPaidAsk [data-pa-cancel]'); assert.equal(await pc.evaluate(() => data.finance.find(x => x.id === 'r-dia').status), 'pendente', 'cancelar não muda nada');
  await pc.click('#page-finance [data-fa-toggle="r-dia"]'); await pc.waitForSelector('#faPaidAsk'); await pc.click('#faPaidAsk .pa-q button[data-d="2026-01-10"]'); await pc.click('#faPaidAsk [data-pa-ok]'); await pc.waitForTimeout(300);
  let f = await pc.evaluate(() => data.finance.find(x => x.id === 'r-dia')); assert.equal(f.status, 'pago'); assert.equal(f.paidAt, '2026-01-10', 'atalho "no vencimento"');
  await pc.click('#page-finance [data-fa-toggle="r-dia"]'); await pc.waitForTimeout(200); assert.ok(!(await pc.$('#faPaidAsk')), 'voltar para pendente não pergunta');
  await pc.click('#page-finance [data-fa-toggle="r-dia"]'); await pc.waitForSelector('#faPaidAsk'); await pc.fill('#faPaidDate', '2026-11-28'); await pc.click('#faPaidAsk [data-pa-ok]'); await pc.waitForTimeout(300);
  f = await pc.evaluate(() => data.finance.find(x => x.id === 'r-dia')); assert.equal(f.paidAt, '2026-11-28', 'data digitada'); assert.deepEqual(pc.erros, []);
});
(async () => { await t.run('p02 clientes e financeiro'); await P.encerrar(); })();
