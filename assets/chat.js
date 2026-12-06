/* Assistente virtual do site (V145.47).
   O botão flutuante abre uma janela de chat. Se o assistente estiver desligado no servidor
   (ou o JavaScript falhar), o botão continua abrindo o WhatsApp como antes. */
(function () {
  'use strict';
  var API = (typeof APPOINTMENTS_API_URL === 'string' && APPOINTMENTS_API_URL && APPOINTMENTS_API_URL.indexOf('COLE_AQUI') < 0) ? APPOINTMENTS_API_URL : '';
  var btn = document.getElementById('waFloat');
  if (!API || !btn) return;
  var KEY = 'kg_chat_v1', SAUDACAO = 'Olá! Aqui é o assistente virtual da Kaliny Girardi Advocacia. Posso tirar dúvidas sobre o escritório e agendar sua consulta. Se preferir falar com a Dra. Kaliny, é só dizer.';
  var WA = btn.getAttribute('href');
  var CHIPS = ['Quero agendar uma consulta', 'Quais áreas vocês atendem?', 'Onde fica o escritório?', 'Quero falar com a Dra. Kaliny'];
  var DIAS = { 'domingo': 'dom', 'segunda-feira': 'seg', 'terça-feira': 'ter', 'quarta-feira': 'qua', 'quinta-feira': 'qui', 'sexta-feira': 'sex', 'sábado': 'sáb' };
  var st = load(), panel, body, ta, send, busy = false, lastFocus = null;

  function load() { try { var s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s && s.sid && Array.isArray(s.msgs)) return s; } catch (e) {} return { sid: novoSid(), msgs: [{ r: 'a', t: SAUDACAO }] }; }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function novoSid() { var a = 'kg_'; try { var b = new Uint8Array(12); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) a += ('0' + b[i].toString(16)).slice(-2); } catch (e) { a += Date.now().toString(36) + Math.random().toString(36).slice(2, 10); } return a; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(s) { return esc(s).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>'); }
  function br(d) { var p = String(d).split('-'); return p[2] + '/' + p[1]; }

  // O assistente só assume o botão se estiver ligado no servidor.
  var cb = 'kgchat_' + Date.now();
  window[cb] = function (r) { try { delete window[cb]; } catch (e) { window[cb] = undefined; } if (r && r.ativo) ativar(); };
  var sc = document.createElement('script'); sc.src = API + '?action=chatStatus&callback=' + cb; sc.async = true;
  sc.onerror = function () { try { delete window[cb]; } catch (e) {} }; document.head.appendChild(sc);

  function ativar() {
    var link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'css/chat.css?v=145.47'; document.head.appendChild(link);
    btn.setAttribute('aria-label', 'Conversar com o assistente virtual'); btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); abrir(); });
    if (/[#&]chat\b/.test(location.hash)) abrir();
  }

  function montar() {
    panel = document.createElement('section'); panel.className = 'kc-panel'; panel.id = 'kgChat'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'false'); panel.setAttribute('aria-labelledby', 'kcTitle');
    panel.innerHTML = '<div class="kc-head"><img src="assets/marca/kg-rose.svg" alt=""><div><b id="kcTitle">Assistente virtual</b><small><i aria-hidden="true"></i>Kaliny Girardi Advocacia</small></div><button class="kc-x" type="button" aria-label="Fechar conversa">×</button></div>' +
      '<div class="kc-body" aria-live="polite" aria-relevant="additions"></div>' +
      '<div class="kc-foot"><form class="kc-form"><label class="sr-only" for="kcInput" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Sua mensagem</label><textarea id="kcInput" rows="1" maxlength="600" placeholder="Escreva sua mensagem…" autocomplete="off"></textarea>' +
      '<button class="kc-send" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.3 10l12.4 2-12.4 2z"/></svg></button></form>' +
      '<p class="kc-note">Assistente virtual com inteligência artificial: não dá orientação jurídica e não substitui a consulta. Ao conversar, você concorda com a <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</p></div>';
    document.body.appendChild(panel);
    body = panel.querySelector('.kc-body'); ta = panel.querySelector('textarea'); send = panel.querySelector('.kc-send');
    panel.querySelector('.kc-x').addEventListener('click', fechar);
    panel.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); enviar(ta.value); });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(ta.value); } });
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(110, ta.scrollHeight) + 'px'; send.disabled = busy || !ta.value.trim(); });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });
    body.addEventListener('click', function (e) {
      var c = e.target.closest('[data-kc-say]'); if (c) { enviar(c.getAttribute('data-kc-say')); return; }
    });
    render();
  }
  function abrir() {
    if (!panel) montar(); lastFocus = document.activeElement; panel.hidden = false;
    requestAnimationFrame(function () { panel.classList.add('on'); }); document.body.classList.add('kc-aberto');
    body.scrollTop = body.scrollHeight; setTimeout(function () { ta.focus(); }, 60);
  }
  function fechar() {
    panel.classList.remove('on'); document.body.classList.remove('kc-aberto');
    setTimeout(function () { panel.hidden = true; }, 220); if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function render() {
    var h = '';
    st.msgs.forEach(function (m, i) {
      h += '<div class="kc-msg ' + (m.r === 'u' ? 'u' : 'a') + '">' + fmt(m.t) + '</div>';
      var ui = m.ui || {}, ultimo = i === st.msgs.length - 1;
      if (ui.agendado) h += '<div class="kc-ok">✓ Pedido de consulta: <b>' + esc(br(ui.agendado.d)) + ' às ' + esc(ui.agendado.h) + '</b> · ' + esc(ui.agendado.modo) + '. Você recebe a confirmação por e-mail.</div>';
      if (ui.slots && ui.slots.length && ultimo) h += '<div class="kc-slots">' + ui.slots.map(function (s) {
        var frase = 'Quero ' + s.dia + ', ' + br(s.d) + ', às ' + s.h; return '<button type="button" class="kc-slot" data-kc-say="' + esc(frase) + '"><small>' + esc(DIAS[s.dia] || s.dia) + ' · ' + esc(br(s.d)) + '</small>' + esc(s.h) + '</button>'; }).join('') + '</div>';
      if (ui.whatsapp) h += '<a class="kc-wa" href="' + esc(ui.whatsapp) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.1 3.9A10 10 0 0 0 4.2 16.3L3 21l4.8-1.2A10 10 0 1 0 20.1 3.9Zm-8 15.5a8.3 8.3 0 0 1-4.3-1.2l-.3-.2-2.8.7.8-2.7-.2-.3a8.3 8.3 0 1 1 6.8 3.7Zm4.6-6.2c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.8 6.8 0 0 1-3.4-3c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.8-.3Z"/></svg>Falar com a Dra. Kaliny no WhatsApp</a>';
    });
    if (st.msgs.length === 1) h += '<div class="kc-chips">' + CHIPS.map(function (c) { return '<button type="button" class="kc-chip" data-kc-say="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    if (busy) h += '<div class="kc-typing" role="status" aria-label="O assistente está escrevendo"><span></span><span></span><span></span><em hidden>pensando…</em></div>';
    body.innerHTML = h; body.scrollTop = body.scrollHeight;
    if (send) send.disabled = busy || !ta.value.trim();
  }

  function enviar(texto) {
    texto = String(texto || '').trim().slice(0, 600); if (!texto || busy) return;
    st.msgs.push({ r: 'u', t: texto }); ta.value = ''; ta.style.height = ''; busy = true; save(); render();
    var lento = setTimeout(function () { var em = body.querySelector('.kc-typing em'); if (em) em.hidden = false; }, 8000);
    var fd = new URLSearchParams(); fd.set('action', 'chat'); fd.set('sid', st.sid);
    fd.set('msgs', JSON.stringify(st.msgs.map(function (m) { return { r: m.r, t: m.t }; })));
    var ctl = window.AbortController ? new AbortController() : null, tmo = setTimeout(function () { if (ctl) ctl.abort(); }, 45000);
    fetch(API, { method: 'POST', body: fd, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok && j.reply) st.msgs.push({ r: 'a', t: String(j.reply), ui: j.ui || {} });
        else st.msgs.push({ r: 'a', t: 'Desculpe, não consegui responder agora. Você pode falar direto com a Dra. Kaliny pelo WhatsApp.', ui: { whatsapp: (j && j.ui && j.ui.whatsapp) || WA } });
      })
      .catch(function () { st.msgs.push({ r: 'a', t: 'A conexão falhou. Tente de novo em instantes ou fale direto com a Dra. Kaliny pelo WhatsApp.', ui: { whatsapp: WA } }); })
      .then(function () { clearTimeout(lento); clearTimeout(tmo); busy = false; save(); render(); if (window.matchMedia && !window.matchMedia('(max-width:560px)').matches) ta.focus(); });
  }
})();
