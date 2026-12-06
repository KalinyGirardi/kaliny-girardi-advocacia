// Site: janela do assistente virtual (assets/chat.js) com o servidor real e a API do Claude simulada.
const assert = require('assert'), path = require('path'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
const AXE = path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
const txt = s => ({ body: { stop_reason: 'end_turn', content: [{ type: 'text', text: s }], usage: { input_tokens: 10, output_tokens: 5 } } });
const tool = (name, input) => ({ body: { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'tu_' + name + Math.random().toString(36).slice(2, 6), name, input }], usage: {} } });
function servidor(roteiro) { const srv = S.novo(); srv.props.ANTHROPIC_API_KEY = 'chave-de-teste'; const fila = roteiro.slice(); srv.fetch = (u, o, b) => { const r = fila.shift(); if (!r) throw new Error('roteiro acabou'); return typeof r === 'function' ? r(b) : r; }; return srv; }
const balões = pg => pg.$$eval('#kgChat .kc-msg', els => els.map(e => e.className.replace('kc-msg ', '') + ':' + e.textContent));

t('assistente desligado: o botão continua sendo o WhatsApp', async () => {
  const pg = await P.pagina(S.novo(), { viewport: { width: 1280, height: 860 } }); await pg.goto(P.BASE + '/'); await pg.waitForTimeout(1200);
  assert.match(await pg.getAttribute('#waFloat', 'href'), /wa\.me/); assert.equal(await pg.getAttribute('#waFloat', 'aria-label'), 'Conversar no WhatsApp');
  assert.equal(await pg.$('#kgChat'), null); assert.deepEqual(pg.erros, []);
});
t('conversa: chips, horários em botões, agendamento e botão do WhatsApp', async () => {
  let pg, srv;
  srv = servidor([tool('ver_horarios', { dias: 5 }), txt('Tenho estes horários. Toque em um deles.'),
    b => { const ult = b.messages[b.messages.length - 1].content; const m = /Quero \S+, (\d\d)\/(\d\d), às (\d\d:\d\d)/.exec(ult); srv._escolha = m; return txt('Ótimo! Para reservar, me diga seu nome completo, e-mail e telefone.'); },
    b => { const m = srv._escolha, ano = new Date().getFullYear(); let d = ano + '-' + m[2] + '-' + m[1]; if (d < new Date().toISOString().slice(0, 10)) d = (ano + 1) + '-' + m[2] + '-' + m[1];
      return tool('agendar', { data: d, hora: m[3], nome: 'Joana Teste', email: 'joana@example.com', telefone: '(45) 99911-2233', area: 'Família e Sucessões', modalidade: 'Online', resumo: 'Divórcio' }); },
    txt('Pronto, Joana! Seu horário ficou reservado. O escritório confirma pelo WhatsApp ou e-mail.'),
    tool('transferir_humano', { motivo: 'pediu_humano', resumo: 'Quero falar sobre meu divórcio.' }), txt('Claro! O botão do WhatsApp da Dra. Kaliny está logo abaixo.')]);
  pg = await P.pagina(srv, { viewport: { width: 1280, height: 860 } }); await pg.goto(P.BASE + '/'); await pg.waitForTimeout(1200);
  assert.equal(await pg.getAttribute('#waFloat', 'aria-label'), 'Conversar com o assistente virtual');
  await pg.click('#waFloat'); await pg.waitForSelector('#kgChat.on'); assert.equal(pg.url(), P.BASE + '/', 'não saiu do site');
  assert.match((await balões(pg))[0], /^a:Olá! Aqui é o assistente virtual/); assert.equal(await pg.$$eval('#kgChat .kc-chip', e => e.length), 4);
  await pg.click('#kgChat .kc-chip >> text=Quero agendar uma consulta'); await pg.waitForSelector('#kgChat .kc-slot', { timeout: 15000 });
  assert.equal(await pg.$('#kgChat .kc-chip'), null, 'chips somem depois da primeira mensagem');
  await pg.click('#kgChat .kc-slot'); await pg.waitForFunction(() => document.querySelectorAll('#kgChat .kc-msg.a').length === 3);
  await pg.fill('#kcInput', 'Joana Teste, joana@example.com, (45) 99911-2233'); await pg.keyboard.press('Enter'); await pg.waitForSelector('#kgChat .kc-ok', { timeout: 15000 });
  assert.match(await pg.textContent('#kgChat .kc-ok'), /Pedido de consulta: \d\d\/\d\d às \d\d:\d\d · Online/);
  const tk = srv.entrar().token; const a = srv.get('adminList', tk).appointments.find(x => x.name === 'Joana Teste'); assert.ok(a, 'pedido no painel'); assert.equal(a.status, 'Pendente');
  await pg.fill('#kcInput', 'Quero falar com a Dra.'); await pg.click('#kgChat .kc-send'); await pg.waitForSelector('#kgChat .kc-wa', { timeout: 15000 });
  assert.match(decodeURIComponent(await pg.getAttribute('#kgChat .kc-wa', 'href')), /wa\.me\/5545998434981\?text=.*divórcio/);
  // a conversa continua ao recarregar a página (mesma aba)
  await pg.reload(); await pg.waitForTimeout(1200); await pg.click('#waFloat'); await pg.waitForSelector('#kgChat.on'); assert.equal((await balões(pg)).length, 9);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); assert.equal(await pg.$('#kgChat.on'), null, 'Esc fecha');
  assert.deepEqual(pg.erros, []);
});
t('falha do servidor vira o botão do WhatsApp', async () => {
  const srv = servidor([{ code: 500, body: {} }]); const pg = await P.pagina(srv, { viewport: { width: 1280, height: 860 } }); await pg.goto(P.BASE + '/'); await pg.waitForTimeout(1200);
  await pg.click('#waFloat'); await pg.fill('#kcInput', 'Oi'); await pg.keyboard.press('Enter'); await pg.waitForSelector('#kgChat .kc-wa', { timeout: 15000 }); assert.deepEqual(pg.erros, []);
});
t('celular: a janela ocupa a tela sem rolagem lateral; acessibilidade sem problema sério', async () => {
  const srv = servidor([tool('ver_horarios', {}), txt('Tenho estes horários.')]); const m = await P.pagina(srv, P.devices['iPhone 13']); await m.goto(P.BASE + '/'); await m.waitForTimeout(1200);
  await m.click('#waFloat'); await m.waitForSelector('#kgChat.on'); await m.click('#kgChat .kc-chip'); await m.waitForSelector('#kgChat .kc-slot', { timeout: 15000 }); await m.waitForTimeout(300);
  const box = await m.$eval('#kgChat', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, innerWidth]; }); assert.equal(box[0], 0); assert.equal(box[2], box[3]);
  const v = await P.vazamentos(m, '#kgChat'); assert.ok(!v.paginaRola && !v.itens.length, JSON.stringify(v)); await P.print(m, 'w02-chat-celular');
  await m.addScriptTag({ path: AXE }); const r = await m.evaluate(async () => (await axe.run('#kgChat', { resultTypes: ['violations'] })).violations.filter(x => ['serious', 'critical'].includes(x.impact)).map(x => x.id + ': ' + x.nodes.map(n => n.target).join(' ')));
  assert.deepEqual(r, []); assert.deepEqual(m.erros, []);
});
(async () => { await t.run('w02 assistente no site'); await P.encerrar(); })();
