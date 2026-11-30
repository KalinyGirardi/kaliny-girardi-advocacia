// Painel: "Ver" de evento da Google Agenda abre os detalhes; "Ver" de compromisso do painel abre o formulário.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor'), P = require('../lib/painel');
t('Ver: evento do Google (detalhes + link) e compromisso do painel (formulário)', async () => {
  const srv = S.novo(); const pc = await P.pagina(srv, { viewport: { width: 1440, height: 900 } }); await P.entrar(pc, srv);
  const d = new Date(), p = n => String(n).padStart(2, '0'), T = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  await pc.evaluate(T => { localStorage.setItem('kaliny_gcal_v1', JSON.stringify({ at: Date.now() + 3600e3, events: [{ id: 'abc123@google.com', title: 'Conferir RPI – MÉTODO RAIZ', date: T, time: '09:00', end: '09:30', allDay: false, location: 'Escritório' }], calendar: null }));
    data.agenda.push({ id: 'evt_p1', title: 'Reunião no painel', date: T, time: '11:00', status: 'Confirmado', updatedAt: new Date().toISOString() }); save(); }, T);
  await P.sincronizar(pc); await pc.reload(); await pc.waitForFunction(() => window.kalinySync); await pc.waitForTimeout(800); await P.irPara(pc, 'overview'); await pc.waitForTimeout(300);
  await pc.locator('#page-overview [data-a-ev="g_abc123@google.com"]').first().click(); await pc.waitForSelector('#modal.show .gev');
  const m = await P.texto(pc, '#modal'); assert.match(m, /Conferir RPI – MÉTODO RAIZ/); assert.match(m, /09:00–09:30/);
  assert.equal(await pc.getAttribute('#modal .gev a', 'href'), 'https://calendar.google.com/calendar/r/day/' + d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate());
  await pc.evaluate(() => closeModal()); await pc.locator('#page-overview [data-a-ev="evt_p1"]').first().click(); await pc.waitForSelector('#eventForm'); assert.deepEqual(pc.erros, []); await P.encerrar();
});
t.run('p06 agenda');
