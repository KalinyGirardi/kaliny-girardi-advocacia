// Ajudantes para testes no navegador: site servido localmente + painel ligado ao servidor simulado.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const SITE = process.env.SITE || path.resolve(__dirname, '..', '..', '..');
const OUT = process.env.PRINTS || path.resolve(__dirname, '..', 'privado', 'prints');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
let web, BASE, browser;
async function iniciar() {
  if (BASE) return BASE;
  web = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => web.listen(0, '127.0.0.1', r)); BASE = 'http://127.0.0.1:' + web.address().port;
  browser = await chromium.launch(); return BASE;
}
async function encerrar() { if (browser) await browser.close(); if (web) web.close(); browser = web = BASE = null; }
// Abre uma página; todas as chamadas ao Apps Script vão para o servidor simulado `srv`.
async function pagina(srv, opts) {
  await iniciar(); const ctx = await browser.newContext(Object.assign({ acceptDownloads: true }, opts || {}));
  const page = await ctx.newPage(); page.erros = [];
  page.on('pageerror', e => page.erros.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')));
  page.on('dialog', d => d.type() === 'prompt' ? d.accept('ok') : d.accept());
  await page.route(/googletagmanager|google-analytics|instagram\.com|cdninstagram|fbcdn/, r => r.abort());
  await page.route(/script\.google(usercontent)?\.com/, async route => {
    const req = route.request(), u = new URL(req.url()); let params = Object.fromEntries(u.searchParams.entries()), out;
    if (req.method() === 'POST') { params = Object.fromEntries(new URLSearchParams(req.postData() || '').entries()); out = srv.ctx.doPost({ parameter: params, postData: { contents: req.postData() || '' } }); }
    else out = srv.ctx.doGet({ parameter: params });
    await route.fulfill({ status: 200, body: out.s, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': params.callback ? 'text/javascript' : 'application/json' } });
  });
  return page;
}
// Login pela tela do painel (senha + código do e-mail simulado).
async function entrar(page, srv, email, senha) {
  email = email || srv.KA; senha = senha || srv.SENHA;
  await page.goto(BASE + '/gestao/'); await page.fill('input[name=email]', email); await page.fill('input[name=password]', senha); await page.click('#loginForm button[type=submit]');
  const r = await Promise.race([page.waitForSelector('#codeForm:not([hidden])').then(() => 'codigo'), page.waitForURL('**/dashboard.html').then(() => 'painel')]);
  if (r === 'codigo') { await page.fill('#codeForm input[name=code]', srv.ultimoCodigo(email)); await Promise.all([page.waitForURL('**/dashboard.html'), page.click('#codeForm button[type=submit]')]); }
  await page.waitForFunction(() => window.kalinySync && window.kalinyTeam, null, { timeout: 30000 });
}
const sincronizar = p => p.evaluate(() => window.kalinySync.syncNow());
const irPara = (p, pg) => p.evaluate(x => { const b = [...document.querySelectorAll('[data-page="' + x + '"]')].find(b => b.offsetHeight); b.click(); }, pg);
const texto = (p, sel) => p.evaluate(s => (document.querySelector(s) || {}).innerText || '', sel).then(s => s.replace(/\s+/g, ' '));
// Elementos que passam da borda direita sem estar numa área de rolagem horizontal intencional (faixas de filtros, tabelas largas).
const vazamentos = (p, sel) => p.evaluate(s => {
  const rolavel = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
  const ruins = [...document.querySelectorAll((s || 'body') + ' *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.right > innerWidth + 1 && !rolavel(e) && getComputedStyle(e).visibility !== 'hidden'; })
    .filter(e => !e.parentElement || e.parentElement.getBoundingClientRect().right <= innerWidth + 1 || rolavel(e.parentElement));
  return { paginaRola: document.documentElement.scrollWidth > innerWidth + 1, itens: ruins.slice(0, 5).map(e => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ' «' + (e.innerText || '').trim().slice(0, 30) + '» até ' + Math.round(e.getBoundingClientRect().right) + 'px') };
}, sel);
const semVazamento = async (p, sel) => { const v = await vazamentos(p, sel); return !v.paginaRola && v.itens.length === 0; };
const print = (p, nome, sel) => sel ? p.locator(sel).first().screenshot({ path: path.join(OUT, nome + '.png') }) : p.screenshot({ path: path.join(OUT, nome + '.png'), fullPage: true });
module.exports = { iniciar, encerrar, pagina, entrar, sincronizar, irPara, texto, semVazamento, vazamentos, print, devices, OUT, get BASE() { return BASE; } };
