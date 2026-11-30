// Servidor: sincronização (envia/recebe, a alteração mais nova vence, exclusão sincroniza).
const assert = require('assert'), t = require('../lib/t'), S = require('../lib/servidor');
const iso = ms => new Date(ms).toISOString();
t('o que um aparelho envia o outro recebe, em todas as coleções', () => {
  const srv = S.novo(); const tk = srv.entrar().token; const now = Date.now();
  for (const col of ['processes', 'finance', 'notes', 'tasks', 'agenda', 'documents', 'calcHistory', 'previdenciario']) {
    const r = srv.push(tk, col, [{ id: col + '1', title: 'Item ' + col, updatedAt: iso(now) }]); assert.equal(r.results[0].status, 'saved', col);
    const p = srv.pull(tk, col); assert.ok(p.items.some(x => x.id === col + '1' && x.title === 'Item ' + col), col);
  }
});
t('versão mais antiga não sobrescreve a mais nova (devolve a do servidor)', () => {
  const srv = S.novo(); const tk = srv.entrar().token; const now = Date.now();
  srv.push(tk, 'finance', [{ id: 'f1', desc: 'nova', value: 200, updatedAt: iso(now) }]);
  const r = srv.push(tk, 'finance', [{ id: 'f1', desc: 'velha', value: 100, updatedAt: iso(now - 60000) }]); assert.equal(r.results[0].status, 'stale'); assert.equal(r.results[0].item.desc, 'nova');
  assert.equal(srv.pull(tk, 'finance').items.find(x => x.id === 'f1').desc, 'nova');
});
t('exclusão chega aos outros aparelhos', () => {
  const srv = S.novo(); const tk = srv.entrar().token; const now = Date.now();
  srv.push(tk, 'tasks', [{ id: 't1', title: 'A', updatedAt: iso(now) }]); srv.push(tk, 'tasks', [{ id: 't1', updatedAt: iso(now + 1000), deletedAt: iso(now + 1000) }]);
  const it = srv.pull(tk, 'tasks').items.find(x => x.id === 't1'); assert.ok(!it || it.deletedAt, 'marcado como excluído');
});
t('clientes: salvar, listar e excluir', () => {
  const srv = S.novo(); const tk = srv.entrar().token;
  const r = srv.post('clientSave', tk, { data: JSON.stringify({ id: 'c1', name: 'Ana Souza', cpf: '123.456.789-09', phone: '(45) 99911-2233' }) }); assert.ok(r.ok, JSON.stringify(r));
  assert.ok(srv.get('clientList', tk).clients.some(c => c.id === 'c1' && c.name === 'Ana Souza'));
  assert.ok(srv.post('clientDelete', tk, { id: 'c1' }).ok); assert.ok(!srv.get('clientList', tk).clients.some(c => c.id === 'c1'));
});
t('sem login nada é lido nem gravado', () => {
  const srv = S.novo(); assert.equal(srv.pull('x', 'finance').error, 'unauthorized'); assert.equal(srv.push('x', 'finance', []).error, 'unauthorized');
});
t.run('s02 sincronização');
