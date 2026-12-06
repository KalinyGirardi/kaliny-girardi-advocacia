// Servidor: assistente virtual do site (Chat.js) com uma API do Claude simulada — não gasta crédito.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor');
const dia = n => { const d = new Date(Date.now() + n * 864e5); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const SID = 'teste_conversa_0001';
const txt = (s, extra) => ({ body: Object.assign({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 'sig' }, { type: 'text', text: s }], usage: { input_tokens: 900, output_tokens: 40, cache_read_input_tokens: 800 } }, extra || {}) });
const tool = (name, input, id) => ({ body: { stop_reason: 'tool_use', content: [{ type: 'thinking', thinking: '', signature: 'sig-' + name }, { type: 'tool_use', id: id || 'tu_' + name, name, input }], usage: { input_tokens: 900, output_tokens: 30 } } });
function montar(roteiro, props) {
  const srv = S.novo(); srv.props.ANTHROPIC_API_KEY = 'chave-de-teste'; Object.assign(srv.props, props || {});
  const fila = (roteiro || []).slice(); srv.fetch = (url, o, body) => { const r = fila.shift(); if (!r) throw new Error('roteiro acabou'); return typeof r === 'function' ? r(body, url, o) : r; };
  srv.chat = (msgs, sid) => srv.call('POST', { action: 'chat', sid: sid || SID, msgs: JSON.stringify(msgs) });
  return srv;
}
const OI = [{ r: 'a', t: 'Olá! Aqui é o assistente virtual…' }, { r: 'u', t: 'Oi, vocês atendem divórcio?' }];

t('sem chave o chat fica desligado (o site continua com o WhatsApp)', () => {
  const srv = S.novo(); assert.equal(srv.call('GET', { action: 'chatStatus' }).ativo, false);
  const r = srv.call('POST', { action: 'chat', sid: SID, msgs: JSON.stringify(OI) }); assert.equal(r.error, 'chat_off'); assert.match(r.ui.whatsapp, /wa\.me\/5545998434981/);
  srv.props.ANTHROPIC_API_KEY = 'x'; assert.equal(srv.call('GET', { action: 'chatStatus' }).ativo, true); srv.props.CHAT_ATIVO = '0'; assert.equal(srv.call('GET', { action: 'chatStatus' }).ativo, false);
});
t('pergunta simples: pedido certo para a API e resposta de volta', () => {
  const srv = montar([txt('Atendemos sim, na área de Família e Sucessões. Quer agendar uma consulta?')]); const r = srv.chat(OI);
  assert.ok(r.ok, JSON.stringify(r)); assert.match(r.reply, /Família e Sucessões/);
  const f = srv.fetches[0]; assert.equal(f.url, 'https://api.anthropic.com/v1/messages'); assert.equal(f.o.headers['x-api-key'], 'chave-de-teste'); assert.equal(f.o.headers['anthropic-version'], '2026-10-21');
  const b = f.body; assert.equal(b.model, 'claude-haiku-5-5'); assert.equal(b.output_config.effort, 'low'); assert.ok(!('temperature' in b) && !('thinking' in b));
  assert.deepEqual(b.system[0].cache_control, { type: 'ephemeral' }); assert.match(b.system[0].text, /Nunca informe valores/); assert.match(b.system[1].text, /^Agora: /);
  assert.deepEqual(b.tools.map(x => x.name), ['ver_horarios', 'agendar', 'transferir_humano']);
  assert.equal(b.messages.length, 1, 'a saudação do site não vai como primeira mensagem'); assert.equal(b.messages[0].role, 'user');
  const log = srv.sheet('Chat do site').getDataRange().getValues(); assert.equal(log.length, 2); assert.match(String(log[1][2]), /divórcio/); assert.equal(log[1][7], 800, 'registra o cache');
});
t('agendamento completo: horários reais, reserva Pendente e e-mails', () => {
  const d = dia(4); let viu;
  const srv = montar([tool('ver_horarios', { a_partir: d, dias: 3 }), b => { viu = b; return txt('Tenho horários na próxima semana. Toque em um deles.'); },
    tool('agendar', { data: d, hora: '10:00', nome: 'Joana Teste', email: 'joana@example.com', telefone: '(45) 99911-2233', area: 'Família e Sucessões', modalidade: 'Online', resumo: 'Divórcio consensual' }),
    txt('Pronto, Joana! Seu horário ficou reservado.')]);
  const r1 = srv.chat(OI.concat([{ r: 'a', t: 'Quer agendar?' }, { r: 'u', t: 'Quero, online' }]));
  assert.ok(r1.ui.slots && r1.ui.slots.length, 'botões de horário: ' + JSON.stringify(r1)); assert.ok(r1.ui.slots.every(s => s.d >= d && /^\d\d:\d\d$/.test(s.h)));
  const ult = viu.messages[viu.messages.length - 1]; assert.equal(ult.content[0].type, 'tool_result'); assert.match(ult.content[0].content, /10:00/);
  assert.equal(viu.messages[viu.messages.length - 2].content[0].type, 'thinking', 'blocos de raciocínio voltam sem mexer');
  const r2 = srv.chat(OI.concat([{ r: 'a', t: 'Quer agendar?' }, { r: 'u', t: 'Quero, online' }, { r: 'a', t: r1.reply }, { r: 'u', t: 'Sim, pode marcar' }]));
  assert.deepEqual(r2.ui.agendado, { d, h: '10:00', modo: 'Online' }); assert.match(r2.reply, /reservado/);
  const tk = srv.entrar().token; const a = srv.get('adminList', tk).appointments.find(x => x.name === 'Joana Teste');
  assert.equal(a.status, 'Pendente'); assert.equal(a.type, 'Família e Sucessões'); assert.match(a.notes, /^\[Agendado pelo assistente do site\] Divórcio consensual/);
  assert.ok(!srv.call('GET', { action: 'availability', date: d }).slots.includes('10:00'), 'horário saiu da agenda');
});
t('horário ocupado: a ferramenta avisa o modelo para oferecer outro', () => {
  const d = dia(5); let viu;
  const srv = montar([tool('agendar', { data: d, hora: '10:00', nome: 'A B', email: 'a@example.com', telefone: '45999112233', area: 'Cível', modalidade: 'Presencial' }), b => { viu = b; return txt('Esse horário acabou de ser ocupado.'); }]);
  srv.call('POST', { action: 'createAppointment', date: d, time: '10:00', name: 'X', phone: '45988887777', email: 'x@example.com', type: 'Cível', mode: 'Online' });
  srv.chat(OI); const res = viu.messages[viu.messages.length - 1].content[0]; assert.equal(res.is_error, true); assert.match(res.content, /ocupado/);
});
t('passar para a Dra.: botão do WhatsApp com o resumo', () => {
  const srv = montar([tool('transferir_humano', { motivo: 'urgente', resumo: 'Recebi uma intimação ontem.' }), txt('Vou passar para a Dra. Kaliny; o botão está abaixo.')]);
  const r = srv.chat(OI); assert.match(r.ui.whatsapp, /^https:\/\/wa\.me\/5545998434981\?text=/); assert.match(decodeURIComponent(r.ui.whatsapp), /intimação ontem/); assert.equal(r.ui.urgente, true);
});
t('falhas viram o botão do WhatsApp (API fora, recusa, conversa longa, limite do dia)', () => {
  let srv = montar([{ code: 529, body: { type: 'error' } }]); let r = srv.chat(OI); assert.ok(r.ok && r.falha); assert.match(r.ui.whatsapp, /wa\.me/);
  srv = montar([{ body: { stop_reason: 'refusal', content: [], usage: {} } }]); r = srv.chat(OI); assert.ok(r.falha); assert.match(r.reply, /Dra\. Kaliny/);
  srv = montar([]); const longa = []; for (let i = 0; i < 45; i++) longa.push({ r: 'u', t: 'oi ' + i }, { r: 'a', t: 'resposta ' + i }); longa.push({ r: 'u', t: 'mais uma' });
  r = srv.chat(longa); assert.ok(r.limite); assert.equal(srv.fetches.length, 0, 'não chama a API');
  srv = montar([txt('1'), txt('2'), txt('3')], { CHAT_MAX_DIA: '2' }); srv.chat(OI, 'conversa_aaaaaaaa1'); srv.chat(OI, 'conversa_bbbbbbbb2'); r = srv.chat(OI, 'conversa_cccccccc3');
  assert.ok(r.falha); assert.match(r.reply, /limite/); assert.equal(srv.fetches.length, 2);
});
t('limite por conversa e entradas inválidas', () => {
  const roteiro = []; for (let i = 0; i < 30; i++) roteiro.push(txt('ok ' + i)); const srv = montar(roteiro); let r;
  for (let i = 0; i < 26; i++) r = srv.chat(OI); assert.ok(r.limite, 'a 26ª resposta da mesma conversa para'); assert.equal(srv.fetches.length, 25);
  assert.equal(srv.chat(OI, 'curto').error, 'invalid_session'); assert.equal(srv.chat([{ r: 'u', t: 'oi' }, { r: 'a', t: 'oi' }], 'outra_conversa_123').error, 'invalid_data');
  assert.equal(srv.call('POST', { action: 'chat', sid: 'outra_conversa_123', msgs: '{nao json' }).error, 'invalid_data');
  const g = montar([txt('ok')]); g.chat([{ r: 'u', t: 'x'.repeat(5000) }], 'outra_conversa_456'); assert.equal(g.fetches[0].body.messages[0].content.length, 600, 'texto cortado em 600');
});
t('registro apaga sozinho o que passou de 90 dias', () => {
  const srv = montar([txt('ok')]); srv.ctx.genericSheet_('Chat do site', ['quando', 'conversa', 'pergunta', 'resposta', 'ferramentas', 'tokens_entrada', 'tokens_saida', 'tokens_cache']);
  const sh = srv.sheet('Chat do site'); sh.appendRow([new Date(Date.now() - 100 * 864e5).toISOString(), 'velha', 'a', 'b', '', 0, 0, 0]); sh.appendRow([new Date(Date.now() - 10 * 864e5).toISOString(), 'recente', 'a', 'b', '', 0, 0, 0]);
  srv.chat(OI); const v = sh.getDataRange().getValues().slice(1).map(r => r[1]); assert.deepEqual(v, ['recente', SID.slice(0, 12)]);
});
t.run('s06 assistente do site');
