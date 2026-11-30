// Servidor: agendamento pelo site (horários livres, pedido, e-mails, confirmação).
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor');
const dia = n => { const d = new Date(Date.now() + n * 864e5); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const pedido = (srv, o) => srv.call('POST', Object.assign({ action: 'createAppointment', date: dia(4), time: '10:00', name: 'Maria Teste', phone: '(45) 99900-1122', email: 'maria@example.com', type: 'Família', mode: 'Online' }, o || {}));
t('mostra horários livres num dia útil', () => { const srv = S.novo(); const r = srv.call('GET', { action: 'availability', date: dia(4) }); assert.ok(r.slots.includes('10:00'), JSON.stringify(r)); });
t('pedido entra como pendente, avisa o escritório e o cliente, e tira o horário', () => {
  const srv = S.novo(); const r = pedido(srv); assert.ok(r.ok, JSON.stringify(r));
  const tk = srv.entrar().token; const lst = srv.get('adminList', tk).appointments; const a = lst.find(x => x.name === 'Maria Teste'); assert.equal(a.status, 'Pendente'); assert.equal(a.time, '10:00');
  assert.ok(!srv.call('GET', { action: 'availability', date: dia(4) }).slots.includes('10:00'), 'horário ocupado');
  assert.equal(pedido(srv, { name: 'Outro', email: 'o@example.com', phone: '(45) 98888-7777' }).error, 'slot_taken');
  srv.ctx.processAppointmentNotifications(); assert.ok(srv.mails.some(m => m.to === 'maria@example.com'), 'cliente recebe o aviso de recebimento');
});
t('dados inválidos e robôs são barrados', () => {
  const srv = S.novo(); assert.equal(pedido(srv, { email: 'sem-arroba' }).error, 'invalid_email'); assert.equal(pedido(srv, { phone: '12' }).error, 'invalid_phone');
  assert.equal(pedido(srv, { time: '03:00' }).error, 'slot_unavailable'); const n = srv.sheet('Agendamentos') ? srv.sheet('Agendamentos').getLastRow() : 0;
  assert.ok(pedido(srv, { website: 'spam' }).ok); assert.equal(srv.sheet('Agendamentos') ? srv.sheet('Agendamentos').getLastRow() : 0, n, 'robô não grava');
});
t('confirmar pelo painel muda a situação e manda e-mail de confirmação', () => {
  const srv = S.novo(); pedido(srv); const tk = srv.entrar().token; const a = srv.get('adminList', tk).appointments[0];
  const r = srv.post('adminUpdate', tk, { id: a.id, status: 'Confirmado' }); assert.ok(r.ok, JSON.stringify(r)); srv.ctx.processAppointmentNotifications();
  assert.equal(srv.get('adminList', tk).appointments[0].status, 'Confirmado'); assert.ok(srv.mails.some(m => m.to === 'maria@example.com' && /confirmada/i.test(m.subject)), 'e-mail de confirmação');
});
t.run('s04 agendamento');
