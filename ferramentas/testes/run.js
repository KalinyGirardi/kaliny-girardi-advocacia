// Roda a suíte inteira: node run.js [filtro]
// Cada arquivo de testes/ roda em processo separado; o que falhar roda de novo uma vez (regra: repetir antes de concluir).
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const S = require('./lib/servidor');
const dir = path.join(__dirname, 'testes'), filtro = process.argv[2] || '';
if (!S.temCodigo()) { console.log('Falta o código do servidor (Code.gs) em ' + S.CODE + '.\nVeja o LEIA-ME: baixe com o clasp ou defina CODE_GS=/caminho/Code.gs.'); process.exit(2); }
const files = fs.readdirSync(dir).filter(f => f.endsWith('.test.js') && f.includes(filtro)).sort();
const rodar = f => { const r = spawnSync(process.execPath, [path.join(dir, f)], { encoding: 'utf8', timeout: 10 * 60 * 1000 }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') }; };
const t0 = Date.now(); const res = [];
for (const f of files) {
  let r = rodar(f), repetido = false; if (!r.ok) { repetido = true; const r2 = rodar(f); if (r2.ok) r = Object.assign(r2, { instavel: true }); else r = r2; }
  res.push({ f, ...r, repetido }); const linha = r.out.trim().split('\n').filter(l => /^(PASSOU|FALHOU)/.test(l)).pop() || (r.ok ? 'PASSOU' : 'FALHOU (sem resumo)');
  console.log((r.ok ? '✓ ' : '✗ ') + f.padEnd(34) + linha.replace(/^(PASSOU|FALHOU): /, '') + (r.instavel ? '  ⚠ passou só na 2ª vez' : ''));
  if (!r.ok) console.log(r.out.split('\n').filter(l => /✗|^\s{6}/.test(l)).slice(0, 12).map(l => '    ' + l).join('\n'));
}
const falhas = res.filter(r => !r.ok), inst = res.filter(r => r.instavel);
console.log(`\n${falhas.length ? 'FALHOU' : 'TUDO PASSOU'} — ${res.length - falhas.length}/${res.length} arquivos${inst.length ? ', ' + inst.length + ' instável(is): ' + inst.map(r => r.f).join(', ') : ''} (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(falhas.length ? 1 : 0);
