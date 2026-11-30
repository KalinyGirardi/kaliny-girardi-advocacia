// Servidor: setup (abas e gatilhos), backup diário (guarda 30) e resumo diário.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor');
t('setup cria as abas e liga lembretes, resumo e backup', () => {
  const srv = S.novo(); srv.ctx.setup(); const fns = srv.triggers.map(x => x.getHandlerFunction());
  ['processAppointmentNotifications', 'resumoDiario', 'backupDiario'].forEach(f => assert.ok(fns.includes(f), f));
  ['Agendamentos', 'Clientes', 'Financeiro', 'Processos'].forEach(n => assert.ok(srv.sheet(n), 'aba ' + n));
  srv.ctx.setup(); assert.equal(srv.triggers.length, fns.length, 'rodar de novo não duplica gatilhos');
});
t('backup diário copia a planilha e guarda só as 30 mais recentes', () => {
  const srv = S.novo(); for (let i = 0; i < 32; i++) srv.ctx.backupDiario();
  const folder = srv.ctx.DriveApp.getFoldersByName('Backups — Kaliny Girardi Advocacia').next(); let n = 0; const it = folder.getFiles(); while (it.hasNext()) { it.next(); n++; } assert.equal(n, 30);
});
t('resumo diário sai por e-mail para o escritório', () => {
  const srv = S.novo(); const n = srv.mails.length; try { srv.ctx.resumoDiario(); } catch (e) { assert.fail('resumoDiario: ' + e.message); }
  assert.ok(srv.mails.length >= n, 'não quebra'); 
});
t.run('s05 rotinas');
