// Painel: busca única (Ctrl+K e "/") e tarefas/compromissos que se repetem.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), addD = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
let srv, pc;
t('Ctrl+K acha cliente, processo e lançamento; CPF só com números; Enter abre', async () => {
  srv = S.novo(); pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv);
  await pc.evaluate(async () => { const now = new Date().toISOString(); const c = { id: 'c1', name: 'Ana Souza Pereira', cpf: '123.456.789-09', phone: '(45) 99911-2233' }; data.clients.push(c); await saveClientRemote(c, true);
    data.processes.push({ id: 'p1', clientId: 'c1', number: '0001234-56.2026.8.16.0021', subject: 'Divórcio consensual', court: '1ª Vara de Família', status: 'Em andamento', updatedAt: now });
    data.finance.push({ id: 'f1', clientId: 'c1', desc: 'Honorários iniciais', type: 'receita', value: 1500, status: 'pendente', dueDate: '2026-12-10', updatedAt: now }); save(); });
  await pc.keyboard.press('Control+k'); await pc.waitForSelector('#gsQ'); await pc.fill('#gsQ', 'souza'); await pc.waitForTimeout(80);
  const r = await P.texto(pc, '#gsRes'); assert.match(r, /Clientes.*Ana Souza Pereira/i); assert.match(r, /Processos.*0001234-56/i); assert.match(r, /Financeiro.*Honorários iniciais/i);
  await pc.fill('#gsQ', '12345678909'); await pc.waitForTimeout(60); assert.match(await P.texto(pc, '#gsRes'), /Ana Souza Pereira/); await pc.keyboard.press('Enter'); await pc.waitForTimeout(500);
  assert.ok(await pc.evaluate(() => !document.querySelector('#modal.show #gsQ')), 'Enter abriu o cliente');
  await pc.evaluate(() => { try { closeModal() } catch (e) {} document.activeElement && document.activeElement.blur(); }); await P.irPara(pc, 'overview'); await pc.keyboard.press('/'); await pc.waitForSelector('#gsQ');
  await pc.fill('#gsQ', '1234 2026'); await pc.waitForTimeout(60); await pc.click('#gsRes .gs-it'); await pc.waitForTimeout(500); assert.match(await P.texto(pc, 'body'), /Divórcio consensual/);
});
t('tarefa "toda semana": ao concluir, a próxima aparece em 7 dias, sem duplicar', async () => {
  await pc.evaluate(() => { try { closeModal() } catch (e) {} }); await P.irPara(pc, 'tasks'); await pc.click('#page-tasks [data-tm-new]'); await pc.waitForSelector('#tmForm [name=repeat]');
  await pc.fill('#tmForm [name=title]', 'Conferir RPI'); await pc.fill('#tmForm [name=dueDate]', addD(0)); await pc.selectOption('#tmForm [name=repeat]', 'weekly'); await pc.click('#tmForm button[type=submit]'); await pc.waitForTimeout(200);
  const tk = await pc.evaluate(() => data.tasks.find(x => x.title === 'Conferir RPI')); await pc.click(`#page-tasks [data-tm-toggle="${tk.id}"]`); await pc.waitForTimeout(900);
  const ts = await pc.evaluate(() => data.tasks.filter(x => x.title === 'Conferir RPI').map(x => ({ s: x.status, d: x.dueDate }))); assert.equal(ts.length, 2); assert.ok(ts.some(x => x.s !== 'feita' && x.d === addD(7)));
  await pc.evaluate(id => { delete data.tasks.find(x => x.id === id).nextId; window.kalinyRepeat.materialize(); }, tk.id); assert.equal(await pc.evaluate(() => data.tasks.filter(x => x.title === 'Conferir RPI').length), 2);
});
t('compromisso "toda semana" que já passou gera o próximo', async () => {
  await pc.evaluate(d => { data.agenda.push({ id: 'evt_rep1', title: 'Reunião semanal', date: d, time: '10:00', status: 'Confirmado', repeat: 'weekly', updatedAt: new Date().toISOString() }); save(); }, addD(-8)); await pc.waitForTimeout(900);
  assert.deepEqual(await pc.evaluate(() => data.agenda.filter(x => x.title === 'Reunião semanal').map(x => x.date).sort()), [addD(-8), addD(6)]); assert.deepEqual(pc.erros, []);
});
(async () => { await t.run('p03 busca e repetição'); await P.encerrar(); })();
