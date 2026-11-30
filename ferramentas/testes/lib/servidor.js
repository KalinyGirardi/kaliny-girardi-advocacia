// Atalhos para testar o servidor (Code.gs real) no simulador.
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto'), harness = require('./harness');
const CODE = process.env.CODE_GS || path.join(__dirname, '..', 'privado', 'servidor', 'Código.js');
const KA = 'kalinygirardi.adv@gmail.com', SENHA = 'SenhaTeste2026!';
function temCodigo() { return fs.existsSync(CODE); }
function novo(opts) {
  opts = opts || {};
  if (!temCodigo()) throw new Error('Code.gs não encontrado em ' + CODE + ' — baixe com clasp (veja LEIA-ME) ou defina CODE_GS');
  const srv = harness(CODE, opts);
  srv.props.ADMIN_EMAIL = KA;
  srv.props.ADMIN_PASSWORD_HASH = crypto.createHash('sha256').update(SENHA).digest('hex');
  if (opts.codigo === false) srv.props.LOGIN_2FA = '0';
  srv.KA = KA; srv.SENHA = SENHA;
  srv.ultimoCodigo = to => { const m = srv.mails.filter(x => x.to === to).pop(); const r = m && /(\d{6})\s*$/.exec(m.subject); return r ? r[1] : null; };
  srv.entrar = (email, senha, extra) => {
    let r = srv.call('POST', Object.assign({ action: 'login', email: email || KA, password: senha || SENHA }, extra || {}));
    if (r.error === 'code_required') r = srv.call('POST', Object.assign({ action: 'loginCode', challenge: r.challenge, code: srv.ultimoCodigo(email || KA) }, extra && extra.remember ? { remember: '1' } : {}));
    if (!r.ok) throw new Error('login falhou: ' + JSON.stringify(r)); return r;
  };
  srv.get = (action, token, p) => srv.call('GET', Object.assign({ action, token }, p || {}));
  srv.post = (action, token, p) => srv.call('POST', Object.assign({ action, token }, p || {}));
  srv.push = (token, collection, items) => srv.post('syncPush', token, { collection, data: JSON.stringify(items) });
  srv.pull = (token, collection) => srv.get('syncPull', token, { collection });
  srv.convidar = (name, email, senha) => { // convite + senha pela página do convite
    srv.ctx.teamInvite_({ name, email }); const m = srv.mails.filter(x => x.to === email).pop(); const link = /convite=([^\s&"'<]+)/.exec(m.body || m.htmlBody || '');
    if (!link) throw new Error('link do convite não encontrado'); const r = srv.call('POST', { action: 'teamSetPassword', invite: decodeURIComponent(link[1]), token: decodeURIComponent(link[1]), password: senha, email });
    return r;
  };
  return srv;
}
module.exports = { novo, temCodigo, KA, SENHA, CODE };
