// Servidor: login com senha + código por e-mail, reenvio, limites, lembrar aparelho, sessão.
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor');
t('senha errada é recusada', () => { const srv = S.novo(); assert.equal(srv.call('POST', { action: 'login', email: S.KA, password: 'errada' }).error, 'invalid_credentials'); });
t('senha certa pede código; o código do e-mail entra e dá acesso', () => {
  const srv = S.novo(); const a = srv.call('POST', { action: 'login', email: S.KA, password: S.SENHA }); assert.equal(a.error, 'code_required');
  const m = srv.mails.pop(); assert.equal(m.to, S.KA); assert.match(m.subject, /^Código de acesso ao painel \(enviado às \d\d:\d\d\): \d{6}$/);
  const r = srv.call('POST', { action: 'loginCode', challenge: a.challenge, code: m.subject.slice(-6) }); assert.ok(r.ok && r.token); assert.equal(r.user.role, 'Administradora');
  assert.equal(srv.get('systemStatus', r.token).ok, true); assert.equal(srv.get('systemStatus', 'token-falso').error, 'unauthorized');
});
t('"Reenviar" com e-mail atrasado: o código anterior vale na tela nova', () => {
  const srv = S.novo(); srv.call('POST', { action: 'login', email: S.KA, password: S.SENHA }); const c1 = srv.ultimoCodigo(S.KA);
  const b = srv.call('POST', { action: 'login', email: S.KA, password: S.SENHA }); assert.ok(srv.call('POST', { action: 'loginCode', challenge: b.challenge, code: c1 }).ok);
});
t('código errado: 5 tentativas e a tela expira', () => {
  const srv = S.novo(); const a = srv.call('POST', { action: 'login', email: S.KA, password: S.SENHA }); let r;
  for (let i = 0; i < 5; i++) r = srv.call('POST', { action: 'loginCode', challenge: a.challenge, code: '00000' + i }); assert.equal(r.error, 'code_expired');
});
t('"Lembrar este aparelho" entra depois sem código', () => {
  const srv = S.novo(); const r = srv.entrar(S.KA, S.SENHA, { remember: true }); assert.ok(r.deviceToken, 'devolve o token do aparelho');
  const n = srv.mails.length; const r2 = srv.call('POST', { action: 'login', email: S.KA, password: S.SENHA, device: r.deviceToken }); assert.ok(r2.ok && r2.token); assert.equal(srv.mails.length, n, 'sem novo e-mail');
});
t('muitas senhas erradas bloqueiam o login por um tempo', () => {
  const srv = S.novo(); let r; for (let i = 0; i < 11; i++) r = srv.call('POST', { action: 'login', email: S.KA, password: 'x' + i }); assert.equal(r.error, 'too_many_attempts');
});
t.run('s01 login');
