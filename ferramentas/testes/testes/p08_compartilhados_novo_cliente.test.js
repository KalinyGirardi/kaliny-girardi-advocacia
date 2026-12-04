// Painel: (1) filtro "Compartilhados com Aryana" em Clientes; (2) "+ Novo cliente" dentro do lançamento, sem fechar a janela.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
const AR = 'aryana@example.com'; let srv, pc;
t('clientes compartilhados com a parceira: filtro, contagem e selo com o motivo', async () => {
  srv = S.novo(); srv.ctx.teamInvite_({ name: 'Aryana Dolla', email: AR }); pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv);
  await pc.evaluate(async AR => {
    localStorage.setItem('kaliny_team_v1', JSON.stringify([{ email: AR, name: 'Aryana Dolla' }]));
    const now = new Date().toISOString();
    for (const c of [{ id: 'c1', name: 'Ana Comissão', status: 'Ativo' }, { id: 'c2', name: 'Bruno Equipe', status: 'Ativo', team: [AR] }, { id: 'c3', name: 'Carla Só da Ka', status: 'Ativo' }, { id: 'c4', name: 'Diego Processo', status: 'Ativo' }]) { data.clients.push(c); await saveClientRemote(c, true); }
    data.finance.push({ id: 'r1', clientId: 'c1', desc: 'Honorários', type: 'receita', value: 1000, status: 'pendente', dueDate: now.slice(0, 10), collab: { email: AR, name: 'Aryana Dolla', pct: 30 }, updatedAt: now });
    data.processes.push({ id: 'p1', clientId: 'c4', number: '0001', status: 'Em andamento', collabEmail: AR, updatedAt: now }); save();
  }, AR);
  await P.irPara(pc, 'clients'); await pc.waitForTimeout(300);
  const chip = pc.locator('#cliApp [data-k-cpartner]'); assert.equal(await chip.count(), 1, 'um botão por parceira');
  assert.match(await chip.innerText(), /Compartilhados com Aryana \(3\)/);
  await chip.click(); await pc.waitForTimeout(300);
  const txt = await P.texto(pc, '#cliApp');
  ['Ana Comissão', 'Bruno Equipe', 'Diego Processo'].forEach(n => assert.ok(txt.includes(n), n + ' aparece'));
  assert.ok(!txt.includes('Carla Só da Ka'), 'cliente só da Ka fica de fora');
  const tip = await pc.locator('#cliApp [data-k-shared]').first().getAttribute('title'); assert.match(tip, /Compartilhado com Aryana Dolla: /);
  await pc.click('#cliApp [data-k-cpartner]'); await pc.waitForTimeout(200); assert.ok((await P.texto(pc, '#cliApp')).includes('Carla Só da Ka'), 'tocar de novo tira o filtro');
  assert.deepEqual(pc.erros, []);
});
t('lançamento: "+ Novo cliente" cadastra, seleciona e mantém o que já foi digitado', async () => {
  await P.irPara(pc, 'finance'); await pc.click('#newFinance'); await pc.waitForSelector('#finQuick');
  await pc.fill('#finQuick [name=value]', '800'); await pc.fill('#finQuick [name=desc]', 'Consulta inicial Elisa');
  await pc.click('#finQuick [data-nc-open]'); await pc.fill('#finQuick [data-nc="name"]', 'Elisa Nova Cliente'); await pc.fill('#finQuick [data-nc="phone"]', '(45) 99900-1122');
  await pc.click('#finQuick [data-nc-save]'); await pc.waitForTimeout(800);
  assert.ok(await pc.isVisible('#finQuick'), 'a janela do lançamento continua aberta');
  assert.equal(await pc.inputValue('#finQuick [name=desc]'), 'Consulta inicial Elisa', 'descrição preservada');
  const sel = await pc.evaluate(() => { const s = document.querySelector('#finQuick [name=clientId]'); return s.options[s.selectedIndex].textContent; }); assert.equal(sel, 'Elisa Nova Cliente');
  const tk = Object.keys(srv.cache).filter(k => k.startsWith('AUTH_TOKEN_'))[0].slice(11);
  const c = srv.get('clientList', tk).clients.find(x => x.name === 'Elisa Nova Cliente'); assert.ok(c, 'cliente salvo na planilha'); assert.equal(c.phone, '(45) 99900-1122');
  await pc.click('#finQuick button[type=submit]'); await pc.waitForTimeout(500);
  const f = await pc.evaluate(() => data.finance.find(x => x.desc === 'Consulta inicial Elisa')); assert.ok(f, 'lançamento salvo'); assert.equal(f.clientId, c.id, 'lançamento ligado ao cliente novo');
  assert.deepEqual(pc.erros, []);
});
t('nome repetido: oferece usar o cadastro que já existe', async () => {
  await pc.click('#newFinance'); await pc.waitForSelector('#finQuick');
  await pc.click('#finQuick [data-nc-open]'); await pc.fill('#finQuick [data-nc="name"]', 'elisa nova cliente'); await pc.click('#finQuick [data-nc-save]'); await pc.waitForTimeout(400);
  const n = await pc.evaluate(() => data.clients.filter(c => /elisa nova cliente/i.test(c.name)).length); assert.equal(n, 1, 'não duplicou');
  const sel = await pc.evaluate(() => { const s = document.querySelector('#finQuick [name=clientId]'); return s.options[s.selectedIndex].textContent; }); assert.equal(sel, 'Elisa Nova Cliente');
});
t('celular: a caixa de novo cliente cabe na tela', async () => {
  const m = await P.pagina(srv, { ...P.devices['iPhone 13'] }); await P.entrar(m, srv); await P.irPara(m, 'finance'); await m.click('#newFinance'); await m.waitForSelector('#finQuick');
  await m.click('#finQuick [data-nc-open]'); await m.waitForTimeout(200); assert.ok(await P.semVazamento(m, '#modal'), JSON.stringify(await P.vazamentos(m, '#modal'))); await P.print(m, 'p08-novo-cliente-celular'); assert.deepEqual(m.erros, []);
});
(async () => { await t.run('p08 compartilhados e novo cliente'); await P.encerrar(); })();
