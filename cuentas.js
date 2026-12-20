/* =====================================================================
   Cuentas — registros de transacción (formulario S-24)
   ---------------------------------------------------------------------
   Módulo de la app de asignaciones (asignaciones-salon.html). Usa las
   globales de la app (data, fbDb, accessCode, currentUser, currentUserRole,
   $, escapeHtml, showToast, switchTab, accPubOf, tieneArea...).

   Cada registro es una donación de las cajas de contribución, un pago, un
   depósito en la caja de efectivo o un adelanto de efectivo. Lo rellena un
   hermano (con su nombre y su firma) y lo verifica OTRO hermano (con la
   suya). Con eso se genera el S-24 original completo (cuentas/S-24-S.pdf)
   para compartir por WhatsApp. Queda guardado en
   congregations/{código}/cuentas/{id}; una vez verificado no se edita,
   solo se puede anular con un motivo. Nadie lo borra (reglas del servidor).

   Quién: el Super Admin y el área "Cuentas" cargan, verifican y anulan;
   los que tienen "Ver Cuentas" (los ancianos) solo miran y bajan el PDF.
   ===================================================================== */
(function () {
  'use strict';

  const K = { lista: {}, loaded: false, unsub: null, code: null, started: false, month: null, error: null };
  window.__cuentas = K;   // para las pruebas

  const TIPOS = {
    donacion: { label: 'Donación', icon: '🎁' },
    pago: { label: 'Pago', icon: '🧾' },
    deposito: { label: 'Depósito en la caja de efectivo', icon: '📥' },
    adelanto: { label: 'Adelanto de efectivo', icon: '💵' }
  };
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIAS3 = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const PDF_LIB_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
  // El S-24 está al lado de este archivo (cuentas/S-24-S.pdf): sirve igual desde la app de asignaciones y desde la app de Cuentas.
  const S24_URL = (() => { try { return new URL('cuentas/S-24-S.pdf', document.currentScript.src).toString(); } catch (e) { return 'cuentas/S-24-S.pdf'; } })();

  const css = `
  #cuentasRoot { padding-bottom: 24px; }
  .ct-hero { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 2px 0 12px; }
  .ct-hero h2 { font-family: 'Fraunces', serif; font-size: 20px; margin: 0; }
  .ct-month { display: flex; align-items: center; gap: 6px; }
  .ct-month b { font-family: 'Fraunces', serif; font-size: 16px; min-width: 128px; text-align: center; }
  .ct-month button { width: 34px; height: 34px; padding: 0; justify-content: center; }
  .ct-tot { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px; }
  .ct-tot div { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; }
  .ct-tot small { display: block; font-size: 11.5px; color: var(--ink-soft); }
  .ct-tot b { font-size: 17px; }
  .ct-acts { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
  .ct-acts .btn { flex: 1; justify-content: center; }
  .ct-list { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 2px 14px; }
  .ct-it { display: flex; justify-content: space-between; gap: 8px; padding: 11px 0; border-bottom: 1px solid var(--line); width: 100%; border-left: none; border-right: none; border-top: none; background: none; font: inherit; color: var(--ink); text-align: left; cursor: pointer; }
  .ct-it:last-child { border-bottom: none; }
  .ct-it b { font-size: 13.5px; } .ct-it small { display: block; color: var(--ink-soft); font-size: 11.5px; margin-top: 1px; }
  .ct-it .r { text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 3px; flex-shrink: 0; }
  .ct-it.anul { opacity: .6; } .ct-it.anul .r b { text-decoration: line-through; }
  .ct-chip { font-size: 10.5px; font-weight: 800; padding: 2px 7px; border-radius: 99px; background: var(--bg); color: var(--ink-soft); white-space: nowrap; }
  .ct-chip.ok { background: #E3F1E6; color: #1E6B34; } .ct-chip.warn { background: #FBEBC8; color: #8A5A00; }
  html[data-theme="dark"] .ct-chip.ok { background: #1E3A28; color: #9BE0B0; } html[data-theme="dark"] .ct-chip.warn { background: #3D3218; color: #F3D08A; }
  .ct-empty { text-align: center; color: var(--ink-soft); font-size: 13px; padding: 22px 8px; }
  .ct-note { font-size: 12px; color: var(--ink-soft); margin: 10px 2px 0; line-height: 1.45; }
  .ct-modal .modal { max-width: 460px; }
  .ct-tipos { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 4px 0 12px; }
  .ct-tipos button { border: 1px solid var(--line); background: var(--surface); border-radius: 9px; padding: 8px; font: inherit; font-size: 12.5px; text-align: left; color: var(--ink); cursor: pointer; }
  .ct-tipos button.on { border: 2px solid var(--emphasis); font-weight: 700; }
  .ct-amt { display: flex; align-items: center; gap: 8px; justify-content: space-between; font-size: 13px; margin-top: 8px; }
  .ct-amt > span { flex: 1; min-width: 0; }
  .ct-amt input { width: 112px; flex-shrink: 0; text-align: right; border: 1px solid var(--line); border-radius: 8px; padding: 8px; font: inherit; font-size: 13.5px; background: var(--surface); color: var(--ink); }
  .ct-amt input.ct-conc { flex: 1; min-width: 0; width: auto; text-align: left; }
  .ct-total { border-top: 1.5px solid var(--ink); padding-top: 8px; margin-top: 10px; font-weight: 800; font-size: 14px; }
  .ct-sel { width: 100%; border: 1px solid var(--line); border-radius: var(--radius-s); padding: 9px; font: inherit; font-size: 13.5px; background: var(--surface); color: var(--ink); }
  .ct-pad { position: relative; border: 1.5px dashed var(--ink-faint); border-radius: 12px; background: #fff; height: 120px; margin-top: 8px; touch-action: none; }
  .ct-pad canvas { width: 100%; height: 100%; display: block; border-radius: 12px; }
  .ct-pad span { position: absolute; left: 10px; bottom: 6px; font-size: 11px; color: #9AA5AB; pointer-events: none; }
  .ct-pad button { position: absolute; right: 8px; top: 6px; border: none; background: none; color: #5C6B74; font: inherit; font-size: 12px; text-decoration: underline; cursor: pointer; }
  .ct-sum { background: var(--bg); border-radius: 10px; padding: 8px 12px; font-size: 13px; }
  .ct-sum div { display: flex; justify-content: space-between; gap: 10px; padding: 4px 0; }
  .ct-sum .t { border-top: 1px solid var(--line); font-weight: 800; }
  .ct-firma { background: #fff; border: 1px solid var(--line); border-radius: 8px; height: 46px; display: block; max-width: 160px; }
  .ct-firmas { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; font-size: 12px; }
  .ct-firmas small { display: block; color: var(--ink-soft); margin-bottom: 3px; }
  .ct-hist { margin-top: 10px; font-size: 12.5px; }
  .ct-hist div { display: flex; justify-content: space-between; gap: 8px; padding: 5px 0; border-bottom: 1px dashed var(--line); }
  .ct-hist span { color: var(--ink-soft); }
  .ct-err { color: var(--danger); font-size: 12.5px; margin-top: 8px; display: none; }
  .ct-foot { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; margin-top: 16px; }
  .ct-foto { display: flex; align-items: center; justify-content: center; min-height: 92px; margin-top: 8px; border: 1.5px dashed var(--ink-faint); border-radius: 12px; cursor: pointer; overflow: hidden; color: var(--ink-soft); font-size: 13px; background: var(--bg); }
  .ct-foto img { max-width: 100%; max-height: 240px; display: block; }
  .ct-fotover { width: 100%; border-radius: 10px; border: 1px solid var(--line); margin-top: 10px; display: block; background: #fff; }
  .ct-chip.papel { background: #E6ECF7; color: #2A4A86; } html[data-theme="dark"] .ct-chip.papel { background: #22314D; color: #AFC6F0; }
  .ct-mes { width: 100%; justify-content: center; margin-top: 10px; }
  .ct-anul { background: #FDECEC; color: #9B1C1C; border-radius: 10px; padding: 8px 12px; font-size: 13px; margin-bottom: 10px; }
  .fl { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--ink-soft); margin: 14px 0 6px; display: block; }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- Utilidades ---------- */
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const fmt = (n) => '$ ' + Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt0 = (n) => '$ ' + Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 });
  const fechaCorta = (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
  const diaCorto = (iso) => { const d = new Date(iso + 'T12:00:00'); return `${DIAS3[d.getDay()]} ${d.getDate()}`; };
  const ahoraTxt = (iso) => { if (!iso) return ''; const d = new Date(iso); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  // "85.000", "85000", "85.000,50", "85000.5", "$ 1.234,5" → número (o NaN).
  function parseMonto(v) {
    let s = String(v == null ? '' : v).replace(/[\s$]/g, '');
    if (!s) return 0;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
  }
  const congRef = () => fbDb.collection('congregations').doc(accessCode);
  const miEmail = () => (currentUser && currentUser.email) || '';
  const pubs = () => ((data && data.publishers) || []).filter(p => p.status !== 'inactivo').slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'es'));
  const miPub = () => (typeof accPubOf === 'function' && miEmail() ? accPubOf(miEmail()) : null);
  // Los nombres se escriben a mano: para comparar, sin mayúsculas, tildes ni espacios de más.
  const normNombre = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const pubDeNombre = (n) => { const k = normNombre(n); return k ? pubs().find(p => normNombre(p.name) === k) || null : null; };
  const nombreHTML = (id, val) => `<input class="ct-sel" id="${id}" type="text" maxlength="60" autocomplete="name" autocapitalize="words" enterkeyhint="done" placeholder="Nombre y apellido" value="${esc(val || '')}">`;

  /* ---------- Permisos ---------- */
  // edit: carga, verifica y anula · ver: mira y baja el PDF.
  // Ya salió del celular (compartido o descargado): desde ahí solo lo anula el coordinador o el secretario.
  const yaCompartido = (r) => !!(r && (r.compartido || (r.log || []).some(l => l.que === 'compartido' || l.que === 'descargado')));
  const puedeAnular = (r) => { const a = access(); return !!r && r.estado !== 'anulado' && ((a.edit && !yaCompartido(r)) || a.jefe); };
  const puedeCorregir = (r) => puedeAnular(r) && access().edit;
  function access() {
    if (!currentUser) return { edit: true, ver: true };
    const s = (data && data.settings) || {}, e = miEmail();
    const edit = currentUserRole === 'super' || (s.editorEmails || []).includes(e) || (s.cuentasAdminEmails || []).includes(e);
    // Coordinador o secretario: los únicos que anulan (o corrigen) un comprobante que ya se compartió.
    const jefe = (s.cuentasJefesEmails || []).includes(e);
    const ver = edit || jefe || (s.cuentasVerEmails || []).includes(e);
    return { edit, ver, jefe };
  }
  window.cuentasAccess = access;

  /* ---------- Datos ---------- */
  function start() {
    if (!fbDb || !accessCode || !currentUser || !access().ver) return false;
    if (K.started && K.code === accessCode) return true;
    stop();
    K.code = accessCode; K.started = true; K.loaded = false; K.error = null;
    K.unsub = congRef().collection('cuentas').onSnapshot((qs) => {
      const o = {}; qs.forEach(d => { o[d.id] = Object.assign({ id: d.id }, d.data() || {}); });
      K.lista = o; K.loaded = true; K.error = null;
      if (isVisible()) render();
      if (typeof window.cuentasOnChange === 'function') window.cuentasOnChange();
    }, (err) => { K.loaded = true; K.error = (err && err.code) || 'error'; console.warn('cuentas', err && err.code); if (isVisible()) render(); });
    return true;
  }
  function stop() { if (K.unsub) { try { K.unsub(); } catch (e) { /* nada */ } } K.unsub = null; K.started = false; K.lista = {}; K.loaded = false; }
  const docRef = (id) => congRef().collection('cuentas').doc(id);
  const nuevoId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const logItem = (que, quien) => ({ que, quien: quien || '', email: miEmail(), at: new Date().toISOString() });

  /* ---------- Pestaña ---------- */
  function isVisible() { const p = $('panel-cuentas'); return p && !p.classList.contains('hidden'); }
  function updateTabVisibility() {
    const a = access();
    const show = (!currentUser || a.ver) && currentUserRole !== 'anuncios' && currentUserRole !== 'grupo';
    document.querySelectorAll('.tab-btn[data-tab="cuentas"]').forEach(b => b.classList.toggle('hidden', !show || (!!currentUser && !a.ver)));
  }
  // Solo la pestaña Cuentas (Admin de Cuentas con esa única área, o un anciano con "Solo ver" + "Ver Cuentas").
  function applyCuentasOnly() {
    document.querySelectorAll('.tab-btn[data-tab]').forEach(b => { if (b.dataset.tab !== 'panel') b.classList.toggle('hidden', b.dataset.tab !== 'cuentas'); });
    ['navAnunciosBtn', 'navAnunciosBtnMobile'].forEach(id => { const el = $(id); if (el && !(typeof canManageAnuncios === 'function' && canManageAnuncios() && currentUserRole === 'cuentas')) el.classList.add('hidden'); });
    const tb = $('narrowThemeBtn'); if (tb) tb.classList.remove('hidden');
    const bb = $('backupBanner'); if (bb) bb.remove();
    const active = document.querySelector('.tab-btn.active');
    if (!active || active.dataset.tab !== 'cuentas') switchTab('cuentas');
  }
  window.cuentasOnRole = function () {
    if (currentUser && accessCode && fbDb) start();
    updateTabVisibility();
    if (currentUserRole === 'cuentas' || currentUserRole === 'cuentasver') applyCuentasOnly();
    // El aviso push de "falta verificar" abre la app con #cuentas.
    if (!K.linkDone && location.hash === '#cuentas' && access().ver) { K.linkDone = true; switchTab('cuentas'); }
    if (isVisible()) render();
  };
  window.cuentasRender = function () { start(); render(); };

  function delMes(ym) {
    return Object.values(K.lista).filter(r => (r.fecha || '').slice(0, 7) === ym)
      .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || String(b.creadoAt || '').localeCompare(String(a.creadoAt || '')));
  }
  function shiftYm(ym, n) { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }
  function resumenLineas(r) {
    const out = [];
    if (r.om) out.push(`Obra mundial ${fmt0(r.om)}`);
    if (r.gc) out.push(`Gastos ${fmt0(r.gc)}`);
    (r.otros || []).forEach(o => { if (o && (o.c || o.m)) out.push(`${o.c || 'Otro'}${o.m ? ' ' + fmt0(o.m) : ''}`); });
    return out.join(' · ');
  }
  function render() {
    const root = $('cuentasRoot');
    if (!root) return;
    const a = access();
    if (currentUser && !a.ver) { root.innerHTML = '<p class="ct-empty">No tenés acceso a Cuentas.</p>'; return; }
    if (!fbDb || !accessCode || !currentUser) { root.innerHTML = '<div class="ct-hero"><h2>Cuentas</h2></div><p class="ct-empty">Cuentas necesita la conexión a la nube: los registros se guardan ahí para que los vean los demás hermanos de Cuentas y los ancianos.</p>'; return; }
    if (!K.month) K.month = hoy().slice(0, 7);
    const [y, m] = K.month.split('-').map(Number);
    const lista = delMes(K.month);
    const vale = lista.filter(r => r.estado !== 'anulado');
    const don = vale.filter(r => r.tipo === 'donacion').reduce((n, r) => n + (r.total || 0), 0);
    const pag = vale.filter(r => r.tipo === 'pago' || r.tipo === 'adelanto').reduce((n, r) => n + (r.total || 0), 0);
    const pend = Object.values(K.lista).filter(r => r.estado === 'pendiente').length;
    const items = lista.map(r => {
      const T = TIPOS[r.tipo] || TIPOS.donacion;
      const chip = r.estado === 'anulado' ? '<span class="ct-chip">Anulado</span>' : r.papel ? '<span class="ct-chip papel">📄 De papel</span>' : r.estado === 'verificado' ? '<span class="ct-chip ok">✓ Verificado</span>' : '<span class="ct-chip warn">Falta verificar</span>';
      const sub = r.estado === 'anulado' ? 'Anulado: ' + esc((r.anulado && r.anulado.motivo) || '') : esc(resumenLineas(r));
      return `<button type="button" class="ct-it${r.estado === 'anulado' ? ' anul' : ''}" data-ct="${esc(r.id)}"><span><b>${esc(diaCorto(r.fecha))} · ${esc(T.label)}</b><small>${sub}</small></span><span class="r"><b>${fmt0(r.total)}</b>${chip}</span></button>`;
    }).join('');
    root.innerHTML = `<div class="ct-hero">${window.CUENTAS_APP ? '<span></span>' : '<h2>Cuentas</h2>'}<div class="ct-month"><button type="button" class="btn" data-ctm="-1" aria-label="Mes anterior">‹</button><b>${MESES[m - 1].replace(/^./, c => c.toUpperCase())} ${y}</b><button type="button" class="btn" data-ctm="1" aria-label="Mes siguiente">›</button></div></div>
      <div class="ct-tot"><div><small>Donaciones</small><b>${fmt0(don)}</b></div><div><small>Pagos y adelantos</small><b>${fmt0(pag)}</b></div></div>
      ${a.edit ? '<div class="ct-acts"><button type="button" class="btn btn-primary" id="ctNuevaDon">+ Donaciones de las cajas</button><button type="button" class="btn" id="ctNuevoMov">+ Pago u otro movimiento</button><button type="button" class="btn" id="ctNuevoPapel" style="flex-basis:100%;">📄 Cargar recibo de papel</button></div>' : ''}
      ${pend ? `<p class="ct-note" style="margin:0 2px 10px;">⏳ ${pend === 1 ? 'Hay 1 registro' : `Hay ${pend} registros`} esperando la firma de otro hermano.</p>` : ''}
      ${K.error ? '<p class="ct-empty">No se pudieron cargar los registros. Revisá tu conexión; si sigue, falta publicar las reglas nuevas del servidor.</p>' : !K.loaded ? '<p class="ct-empty">Cargando…</p>' : `<div class="ct-list">${items || '<p class="ct-empty">No hay registros en este mes.</p>'}</div>${vale.some(r => r.estado === 'verificado') ? '<button type="button" class="btn ct-mes" id="ctPdfMes">🖨 PDF del mes para la carpeta (A4)</button>' : ''}`}
      ${!window.CUENTAS_APP && accessCode ? `<p class="ct-note">📲 Cuentas también está como app aparte, con su propio ícono: <a href="cuentas/?codigo=${encodeURIComponent(accessCode)}" target="_blank" rel="noopener">abrir la app de Cuentas</a> y "Agregar a la pantalla principal".</p>` : ''}
      <p class="ct-note">${a.edit ? 'Cada registro lo firman dos hermanos: el que lo rellena y otro que lo verifica. Una vez verificado no se edita; si hubo un error se anula con un motivo.' : 'Podés ver los registros y bajar el S-24 de cada uno. Los cargan los hermanos de Cuentas.'}</p>`;
  }
  document.addEventListener('click', (e) => {
    const root = $('cuentasRoot');
    if (!root || !root.contains(e.target)) return;
    const mb = e.target.closest('[data-ctm]');
    if (mb) { K.month = shiftYm(K.month, Number(mb.dataset.ctm)); render(); return; }
    if (e.target.closest('#ctNuevaDon')) { openNuevo('donacion'); return; }
    if (e.target.closest('#ctNuevoMov')) { openNuevo('pago'); return; }
    if (e.target.closest('#ctNuevoPapel')) { openNuevo('donacion', null, true); return; }
    if (e.target.closest('#ctPdfMes')) { bajarPdfMes(K.month, e.target.closest('#ctPdfMes')); return; }
    const it = e.target.closest('[data-ct]');
    if (it) openDetalle(it.dataset.ct);
  });

  /* ---------- Ventanas ---------- */
  function abrirModal(html) {
    const ov = document.createElement('div');
    ov.className = 'modal-overlay ct-modal';
    ov.innerHTML = `<div class="modal">${html}</div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
    return ov;
  }

  // Lugar para firmar con el dedo (o el mouse). Devuelve { vacio(), png(), borrar() }.
  function padFirma(box) {
    const cv = box.querySelector('canvas');
    const W = 600, H = 160;
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.lineWidth = 3.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1E3A8A';
    let dib = false, vacio = true, last = null;
    const pos = (ev) => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * H / r.height]; };
    // Al tocar para firmar se suelta el campo de texto: así no se abre (o se cierra) el teclado.
    cv.addEventListener('touchstart', () => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }, { passive: true });
    cv.addEventListener('pointerdown', (ev) => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); ev.preventDefault(); dib = true; last = pos(ev); try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* nada */ } g.beginPath(); g.arc(last[0], last[1], 1.4, 0, Math.PI * 2); g.fillStyle = '#1E3A8A'; g.fill(); vacio = false; });
    cv.addEventListener('pointermove', (ev) => { if (!dib) return; ev.preventDefault(); const p = pos(ev); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; vacio = false; });
    const fin = () => { dib = false; };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin); cv.addEventListener('pointerleave', fin);
    box.querySelector('button').addEventListener('click', () => { g.clearRect(0, 0, W, H); vacio = true; });
    return { vacio: () => vacio, png: () => cv.toDataURL('image/png') };
  }
  const padHTML = '<div class="ct-pad"><canvas></canvas><span>Firmá con el dedo</span><button type="button">Borrar</button></div>';

  function openNuevo(tipo0, base, papel0) {
    if (!access().edit) return;
    if (base && !puedeCorregir(base)) return;
    const papel = base ? !!base.papel : !!papel0;
    let tipo = (base && base.tipo) || tipo0 || 'donacion';
    let foto = (base && base.papel && base.foto) || '';
    const vm = (n) => (n ? String(n).replace('.', ',') : '');
    const nb = (f) => (base && papel && base[f] && base[f].nombre) || '';
    const ov = abrirModal(`<h3>${base ? 'Corregir el registro' : papel ? 'Cargar un recibo de papel' : 'Registro de transacción'}</h3>
      ${base ? `<p class="modal-sub">Arreglá lo que esté mal. Se guarda como un registro nuevo${papel ? '' : ', que vuelven a firmar los dos hermanos'}; el anterior queda anulado como "Corregido" (no se borra).</p>`
        : papel ? '<p class="modal-sub">Para los S-24 que se hicieron a mano (por ejemplo, de meses anteriores). Copiá los montos, escribí los nombres de los dos que firmaron el papel y agregá una foto del recibo.</p>' : ''}
      <div class="ct-tipos">${Object.keys(TIPOS).map(k => `<button type="button" data-ctt="${k}">${TIPOS[k].label}</button>`).join('')}</div>
      <div class="field"><label for="ctFecha">Fecha</label><input type="date" id="ctFecha" value="${esc((base && base.fecha) || hoy())}"></div>
      <div class="ct-amt" data-solo="don"><span>Donaciones (Obra mundial)</span><input id="ctOm" inputmode="decimal" placeholder="0,00" value="${base ? vm(base.om) : ''}"></div>
      <div class="ct-amt" data-solo="don"><span>Donaciones (Gastos de la congregación)</span><input id="ctGc" inputmode="decimal" placeholder="0,00" value="${base ? vm(base.gc) : ''}"></div>
      ${[0, 1, 2].map(i => `<div class="ct-amt" data-solo="otro"><input class="ct-conc" id="ctC${i}" maxlength="60" placeholder="${i === 0 ? 'Concepto (ej.: factura de luz)' : 'Otro concepto (opcional)'}" value="${esc(((base && base.otros) || [])[i] ? base.otros[i].c : '')}"><input id="ctM${i}" inputmode="decimal" placeholder="0,00" value="${((base && base.otros) || [])[i] ? vm(base.otros[i].m) : ''}"></div>`).join('')}
      <div class="ct-amt ct-total"><span>TOTAL</span><b id="ctTotal">${fmt(0)}</b></div>
      ${papel ? `<span class="fl">Rellenado por (firmó el papel)</span>
      ${nombreHTML('ctPor', nb('rellenado'))}
      <span class="fl">Verificado por (firmó el papel)</span>
      ${nombreHTML('ctVPor', nb('verificado'))}
      <span class="fl">Foto del recibo</span>
      <label class="ct-foto" id="ctFotoBox"><input type="file" accept="image/*" id="ctFoto" hidden>${foto ? `<img src="${esc(foto)}" alt="Foto del recibo">` : '<span>📷 Sacar o elegir la foto</span>'}</label>` : `<span class="fl">Rellenado por</span>
      ${nombreHTML('ctPor', '')}
      ${padHTML}`}
      <p class="ct-err" id="ctErr"></p>
      <div class="ct-foot"><button type="button" class="btn" id="ctCancel">Cancelar</button>${papel && !base ? '<button type="button" class="btn" id="ctSaveOtro">Guardar y cargar otro</button>' : ''}<button type="button" class="btn btn-primary" id="ctSave">${papel ? 'Guardar' : 'Guardar y pedir verificación'}</button></div>`);
    const q = (id) => ov.querySelector('#' + id);
    const pad = papel ? null : padFirma(ov.querySelector('.ct-pad'));
    if (papel) q('ctFoto').addEventListener('change', async () => {
      const file = q('ctFoto').files && q('ctFoto').files[0];
      if (!file) return;
      q('ctFotoBox').querySelector('span, img') && (q('ctFotoBox').lastElementChild.outerHTML = '<span>Preparando la foto…</span>');
      try {
        foto = await comprimirFoto(file);
        q('ctFotoBox').lastElementChild.outerHTML = `<img src="${foto}" alt="Foto del recibo">`;
      } catch (e) { foto = ''; q('ctFotoBox').lastElementChild.outerHTML = '<span>📷 No se pudo leer esa foto. Probá con otra.</span>'; }
    });
    // Cada tipo muestra solo lo suyo: la donación, Obra mundial y Gastos; pago, depósito y adelanto, sus conceptos.
    const pintarTipo = () => {
      ov.querySelectorAll('[data-ctt]').forEach(b => b.classList.toggle('on', b.dataset.ctt === tipo));
      ov.querySelectorAll('[data-solo]').forEach(r => { r.style.display = (r.dataset.solo === 'don') === (tipo === 'donacion') ? '' : 'none'; });
      const c0 = ov.querySelector('#ctC0');
      if (c0) c0.placeholder = { pago: 'Concepto (ej.: factura de luz)', deposito: 'Concepto (ej.: depósito del banco)', adelanto: 'Concepto (ej.: compra de limpieza)' }[tipo] || c0.placeholder;
      try { recalc(); } catch (e) { /* al abrir todavía no existe */ }
    };
    pintarTipo();
    if (base) setTimeout(() => recalc(), 0);
    const leer = () => {
      const don = tipo === 'donacion';   // lo que no corresponde al tipo no cuenta (está oculto)
      const om = don ? parseMonto(q('ctOm').value) : 0, gc = don ? parseMonto(q('ctGc').value) : 0;
      const otros = don ? [] : [0, 1, 2].map(i => ({ c: q('ctC' + i).value.trim(), m: parseMonto(q('ctM' + i).value) }));
      const malos = [om, gc].concat(otros.map(o => o.m)).some(isNaN);
      const total = Math.round(((om || 0) + (gc || 0) + otros.reduce((n, o) => n + (o.m || 0), 0)) * 100) / 100;
      return { om: om || 0, gc: gc || 0, otros: otros.filter(o => o.c || o.m).map(o => ({ c: o.c, m: o.m || 0 })), total, malos };
    };
    const recalc = () => { const v = leer(); q('ctTotal').textContent = v.malos ? 'Revisá los montos' : fmt(v.total); };
    ov.addEventListener('input', recalc);
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ctt]');
      if (b) { tipo = b.dataset.ctt; pintarTipo(); return; }
      if (e.target.id === 'ctCancel') ov.remove();
    });
    const err = (m) => { q('ctErr').textContent = m; q('ctErr').style.display = 'block'; };
    const guardar = async (otro) => {
      const v = leer();
      const fecha = q('ctFecha').value, nombre = q('ctPor').value.replace(/\s+/g, ' ').trim();
      const nombre2 = papel ? q('ctVPor').value.replace(/\s+/g, ' ').trim() : '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return err('Elegí la fecha.');
      if (v.malos) return err('Hay un monto que no se entiende. Escribilo así: 85000 o 85.000,50');
      if (!(v.total > 0)) return err('Cargá al menos un monto.');
      if (v.otros.some(o => o.m && !o.c)) return err('Escribí el concepto de cada monto de "Otro concepto".');
      if (nombre.length < 3) return err('Escribí el nombre y apellido de quien lo rellena' + (papel ? 'ó.' : '.'));
      if (papel) {
        if (nombre2.length < 3) return err('Escribí el nombre y apellido de quien lo verificó.');
        if (normNombre(nombre) === normNombre(nombre2)) return err('Lo firman dos hermanos distintos: revisá los nombres.');
        if (!foto) return err('Falta la foto del recibo.');
      } else if (pad.vacio()) return err('Falta la firma de quien lo rellenó.');
      const pd = pubDeNombre(nombre), ahora = new Date().toISOString();
      const id = nuevoId();
      let reg;
      if (papel) {
        const pd2 = pubDeNombre(nombre2), mp = miPub(), yo = (mp && mp.name) || miEmail();
        reg = { tipo, fecha, om: v.om, gc: v.gc, otros: v.otros, total: v.total, estado: 'verificado', papel: true, foto, creadoPor: miEmail(), creadoAt: ahora,
          rellenado: { nombre, pubId: pd ? pd.id : '', at: ahora }, verificado: { nombre: nombre2, pubId: pd2 ? pd2.id : '', at: ahora }, log: [logItem('papel', yo)] };
      } else {
        reg = { tipo, fecha, om: v.om, gc: v.gc, otros: v.otros, total: v.total, estado: 'pendiente', creadoPor: miEmail(), creadoAt: ahora,
          rellenado: { nombre, pubId: pd ? pd.id : '', firma: pad.png(), at: ahora }, log: [logItem('rellenado', nombre)] };
      }
      if (base) reg.corrige = base.id;
      ov.querySelectorAll('.ct-foot .btn').forEach(b => { b.disabled = true; });
      try {
        await docRef(id).set(reg);
        K.lista[id] = Object.assign({ id }, reg);
        if (base) {
          // El anterior queda anulado como "Corregido", apuntando al nuevo.
          const mp = miPub(), por = (mp && mp.name) || miEmail();
          const anulado = { motivo: 'Corregido: lo reemplaza el registro del ' + fechaCorta(fecha), por, email: miEmail(), at: new Date().toISOString() };
          const log = (base.log || []).concat([logItem('corregido', por)]);
          try { await docRef(base.id).update({ estado: 'anulado', anulado, reemplazadoPor: id, log }); Object.assign(base, { estado: 'anulado', anulado, reemplazadoPor: id, log }); }
          catch (e) { showToast('Ojo: el registro nuevo se guardó, pero el anterior no se pudo anular. Anulalo a mano.'); }
        }
        K.month = fecha.slice(0, 7);
        if (otro) {
          // Queda abierta, con la misma fecha, tipo y nombres: solo cambian los montos y la foto.
          render();
          ['ctOm', 'ctGc', 'ctC0', 'ctM0', 'ctC1', 'ctM1', 'ctC2', 'ctM2'].forEach(x => { q(x).value = ''; });
          foto = ''; q('ctFoto').value = ''; q('ctFotoBox').lastElementChild.outerHTML = '<span>📷 Sacar o elegir la foto</span>';
          recalc(); q('ctErr').style.display = 'none';
          ov.querySelectorAll('.ct-foot .btn').forEach(b => { b.disabled = false; });
          showToast('Guardado ✓ Cargá el siguiente');
          return;
        }
        ov.remove(); render();
        showToast(base ? (papel ? 'Corregido ✓' : 'Corregido: falta que otro hermano verifique el nuevo') : papel ? 'Recibo de papel guardado ✓' : 'Guardado: falta que otro hermano lo verifique');
        openDetalle(id);
      } catch (e) { ov.querySelectorAll('.ct-foot .btn').forEach(b => { b.disabled = false; }); err('No se pudo guardar (' + ((e && e.code) || 'error') + '). Revisá tu conexión.'); }
    };
    q('ctSave').addEventListener('click', () => guardar(false));
    if (q('ctSaveOtro')) q('ctSaveOtro').addEventListener('click', () => guardar(true));
  }

  // La foto del recibo de papel: JPEG de hasta 1600 px, que entre cómodo en el registro (< 600 KB).
  function comprimirFoto(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        const hacer = (max, qq) => {
          const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
          const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          return c.toDataURL('image/jpeg', qq);
        };
        let d = hacer(1600, 0.72);
        if (d.length > 600000) d = hacer(1200, 0.62);
        if (d.length > 600000) d = hacer(900, 0.55);
        res(d);
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('foto')); };
      im.src = url;
    });
  }

  function openDetalle(id) {
    const r = K.lista[id];
    if (!r) return;
    const a = access();
    const T = TIPOS[r.tipo] || TIPOS.donacion;
    const filas = [['Obra mundial', r.om], ['Gastos de la congregación', r.gc]].filter(x => x[1]).map(([l, v]) => `<div><span>${l}</span><b>${fmt(v)}</b></div>`).join('')
      + (r.otros || []).map(o => `<div><span>${esc(o.c || 'Otro')}</span><b>${fmt(o.m)}</b></div>`).join('');
    const firma = (f, rol) => `<div><small>${rol}</small>${f ? `<img class="ct-firma" src="${esc(f.firma)}" alt="Firma de ${esc(f.nombre)}"><b>${esc(f.nombre)}</b>` : '<span class="ct-chip warn">Falta</span>'}</div>`;
    const QUE = { papel: '📄 Cargado de papel', rellenado: '✍ Rellenado', verificado: '✓ Verificado', compartido: '📤 Compartido', descargado: '⬇ Descargado', anulado: '✕ Anulado', corregido: '✎ Corregido' };
    const sh = yaCompartido(r), anula = puedeAnular(r), corrige = puedeCorregir(r);
    const aviso = r.estado === 'anulado' ? (r.reemplazadoPor && K.lista[r.reemplazadoPor] ? '<button type="button" class="btn" id="ctVerNuevo" style="width:100%;margin-bottom:10px;">Ver el registro corregido →</button>' : '')
      : r.corrige ? '<p class="hint" style="font-size:12px;margin:0 0 8px;">✎ Corrige un registro anterior (quedó anulado).</p>' : '';
    const nota = r.estado !== 'anulado' && sh && a.edit && !a.jefe ? '<p class="hint" style="font-size:12px;line-height:1.45;margin:0 0 8px;">🔒 Ya se compartió: si hay un error, solo el coordinador o el secretario lo pueden anular o corregir.</p>'
      : r.estado !== 'anulado' && !sh && a.edit ? '<p class="hint" style="font-size:12px;line-height:1.45;margin:0 0 8px;">¿Hay un error? Mientras no se comparta, se puede corregir. Después, solo el coordinador o el secretario.</p>' : '';
    const hist = (r.log || []).map(l => `<div><span>${QUE[l.que] || esc(l.que)}</span><b>${esc(l.quien || l.email || '')} · ${esc(ahoraTxt(l.at))}</b></div>`).join('');
    const ov = abrirModal(`<h3>${T.label} · ${esc(fechaCorta(r.fecha))}</h3>
      <p class="modal-sub">${r.estado !== 'anulado' && r.papel ? '📄 Recibo de papel' : r.estado === 'verificado' ? '✓ Verificado' : r.estado === 'anulado' ? 'Anulado' : '⏳ Falta que otro hermano lo verifique'}</p>
      ${r.estado === 'anulado' ? `<div class="ct-anul"><b>Anulado:</b> ${esc((r.anulado && r.anulado.motivo) || '')}${r.anulado && r.anulado.por ? ' — ' + esc(r.anulado.por) : ''}</div>` : ''}
      <div class="ct-sum">${filas}<div class="t"><span>Total</span><b>${fmt(r.total)}</b></div></div>
      ${r.papel ? `<div class="ct-firmas"><div><small>Rellenado por</small><b>${esc(r.rellenado && r.rellenado.nombre)}</b></div><div><small>Verificado por</small><b>${esc(r.verificado && r.verificado.nombre)}</b></div></div>
        <p class="hint" style="font-size:12px;margin:6px 0 0;">📄 Recibo hecho en papel: las firmas están en la foto.</p>${r.foto ? `<img class="ct-fotover" src="${esc(r.foto)}" alt="Foto del recibo de papel">` : ''}`
        : `<div class="ct-firmas">${firma(r.rellenado, 'Rellenado por')}${firma(r.verificado, 'Verificado por')}</div>`}
      ${aviso}
      ${hist ? `<div class="ct-hist">${hist}</div>` : ''}
      ${nota}
      <div class="ct-foot">
        ${anula ? '<button type="button" class="btn" id="ctAnular" style="color:var(--danger);">Anular…</button>' : ''}
        ${corrige ? '<button type="button" class="btn" id="ctCorregir" style="margin-right:auto;">✎ Corregir</button>' : anula ? '<span style="margin-right:auto"></span>' : ''}
        <button type="button" class="btn" id="ctPdf">⬇ PDF</button>
        <button type="button" class="btn${r.estado === 'pendiente' && a.edit ? '' : ' btn-primary'}" id="ctShare">📤 Compartir</button>
        ${a.edit && r.estado === 'pendiente' ? '<button type="button" class="btn btn-primary" id="ctVerif">Verificar y firmar</button>' : ''}
        <button type="button" class="btn" id="ctClose">Cerrar</button>
      </div>`);
    const q = (x) => ov.querySelector('#' + x);
    q('ctClose').addEventListener('click', () => ov.remove());
    if (q('ctVerif')) q('ctVerif').addEventListener('click', () => { ov.remove(); openVerificar(id); });
    if (q('ctAnular')) q('ctAnular').addEventListener('click', () => { ov.remove(); openAnular(id); });
    if (q('ctCorregir')) q('ctCorregir').addEventListener('click', () => { ov.remove(); openNuevo(null, r); });
    if (q('ctVerNuevo')) q('ctVerNuevo').addEventListener('click', () => { ov.remove(); openDetalle(r.reemplazadoPor); });
    q('ctPdf').addEventListener('click', () => entregarPdf(id, false));
    q('ctShare').addEventListener('click', () => entregarPdf(id, true));
  }

  function openVerificar(id) {
    const r = K.lista[id];
    if (!r || r.estado !== 'pendiente' || !access().edit) return;
    const filas = [['Obra mundial', r.om], ['Gastos de la congregación', r.gc]].filter(x => x[1]).map(([l, v]) => `<div><span>${l}</span><b>${fmt(v)}</b></div>`).join('')
      + (r.otros || []).map(o => `<div><span>${esc(o.c || 'Otro')}</span><b>${fmt(o.m)}</b></div>`).join('');
    const ov = abrirModal(`<h3>Verificar · ${esc((TIPOS[r.tipo] || TIPOS.donacion).label)} del ${esc(fechaCorta(r.fecha).slice(0, 5))}</h3>
      <p class="modal-sub">${r.tipo === 'donacion' ? 'Contá el efectivo y confirmá que coincide.' : 'Revisá el comprobante y confirmá que coincide.'}</p>
      <div class="ct-sum">${filas}<div class="t"><span>Total</span><b>${fmt(r.total)}</b></div><div><span>Rellenado por</span><b>${esc(r.rellenado && r.rellenado.nombre)} ✍</b></div></div>
      <span class="fl">Verificado por</span>
      ${nombreHTML('ctVPor', '')}
      ${padHTML}
      <p class="hint" style="margin-top:8px;font-size:12px;line-height:1.45;">Tiene que ser otro hermano, no el que lo rellenó. Puede firmar en este celular o desde el suyo.</p>
      <p class="ct-err" id="ctErr"></p>
      <div class="ct-foot"><button type="button" class="btn" id="ctCancel">Ahora no</button><button type="button" class="btn btn-primary" id="ctOk">Verificar y firmar</button></div>`);
    const q = (x) => ov.querySelector('#' + x);
    const pad = padFirma(ov.querySelector('.ct-pad'));
    q('ctCancel').addEventListener('click', () => ov.remove());
    const err = (m) => { q('ctErr').textContent = m; q('ctErr').style.display = 'block'; };
    q('ctOk').addEventListener('click', async () => {
      const nombre = q('ctVPor').value.replace(/\s+/g, ' ').trim();
      if (nombre.length < 3) return err('Escribí el nombre y apellido de quien lo verifica.');
      if (normNombre(nombre) === normNombre(r.rellenado && r.rellenado.nombre)) return err('Lo tiene que verificar otro hermano, no el que lo rellenó.');
      if (pad.vacio()) return err('Falta la firma de quien lo verifica.');
      const pd = pubDeNombre(nombre);
      const verificado = { nombre, pubId: pd ? pd.id : '', firma: pad.png(), at: new Date().toISOString() };
      const log = (r.log || []).concat([logItem('verificado', nombre)]);
      q('ctOk').disabled = true;
      try {
        await docRef(id).update({ estado: 'verificado', verificado, log });
        Object.assign(r, { estado: 'verificado', verificado, log });
        ov.remove(); render();
        showToast('Verificado ✓');
        openDetalle(id);
      } catch (e) { q('ctOk').disabled = false; err('No se pudo guardar (' + ((e && e.code) || 'error') + ').'); }
    });
  }

  function openAnular(id) {
    const r = K.lista[id];
    if (!puedeAnular(r)) return;
    const ov = abrirModal(`<h3>Anular el registro</h3>
      <p class="modal-sub">${esc((TIPOS[r.tipo] || TIPOS.donacion).label)} del ${esc(fechaCorta(r.fecha))} · ${fmt(r.total)}. Queda guardado como anulado (no se borra).${yaCompartido(r) ? ' Ya se había compartido: avisá a quienes lo recibieron.' : ''} Si hubo un error, mejor usá "Corregir".</p>
      <div class="field"><label for="ctMot">Motivo</label><input id="ctMot" maxlength="120" placeholder="Por ejemplo: monto mal cargado"></div>
      <p class="ct-err" id="ctErr"></p>
      <div class="ct-foot"><button type="button" class="btn" id="ctCancel">Cancelar</button><button type="button" class="btn btn-primary" id="ctOk" style="background:#B3261E;border-color:#B3261E;">Anular</button></div>`);
    const q = (x) => ov.querySelector('#' + x);
    q('ctCancel').addEventListener('click', () => ov.remove());
    q('ctOk').addEventListener('click', async () => {
      const motivo = q('ctMot').value.trim();
      if (!motivo) { q('ctErr').textContent = 'Escribí el motivo.'; q('ctErr').style.display = 'block'; return; }
      const mp = miPub();
      const por = (mp && mp.name) || miEmail();
      const anulado = { motivo, por, email: miEmail(), at: new Date().toISOString() };
      const log = (r.log || []).concat([logItem('anulado', por)]);
      try {
        await docRef(id).update({ estado: 'anulado', anulado, log });
        Object.assign(r, { estado: 'anulado', anulado, log });
        ov.remove(); render(); showToast('Registro anulado');
      } catch (e) { q('ctErr').textContent = 'No se pudo guardar (' + ((e && e.code) || 'error') + ').'; q('ctErr').style.display = 'block'; }
    });
  }

  /* ---------- PDF: el S-24 original con los datos y las firmas ---------- */
  let pdfLibPromise = null;
  function loadPdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (!pdfLibPromise) pdfLibPromise = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = PDF_LIB_URL;
      s.onload = () => (window.PDFLib ? res(window.PDFLib) : rej(new Error('pdf-lib')));
      s.onerror = () => { pdfLibPromise = null; rej(new Error('No se pudo cargar el generador de PDF (revisá tu conexión)')); };
      document.head.appendChild(s);
    });
    return pdfLibPromise;
  }
  // Posiciones en el S-24-S (396 × 234 pt), medidas sobre el original.
  const POS = {
    fecha: [312, 191], check: { donacion: [41.8, 180.6], pago: [225.7, 180.6], deposito: [41.8, 168.0], adelanto: [225.7, 168.0] },
    montoX: 356, filas: [145.4, 130.6, 116.4, 102.2, 87.9], conceptoX: 40, total: 73.5,
    firma1: [36, 50], firma2: [218, 50], nombre1: [120, 52], nombre2: [302, 52]
  };
  // Un recibo de papel: la foto, con una línea abajo de qué es y quién lo cargó.
  async function pdfPapel(r, PDFLib) {
    const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
    const pdf = await PDFDocument.create();
    const f = await pdf.embedFont(StandardFonts.Helvetica), fb = await pdf.embedFont(StandardFonts.HelveticaBold);
    const img = await pdf.embedJpg(r.foto);
    const W = 396, M = 10, PIE = 26;
    let w = W - 2 * M, h = w * img.height / img.width;
    if (h > 540) { h = 540; w = h * img.width / img.height; }
    const H = h + 2 * M + PIE;
    const page = pdf.addPage([W, H]);
    page.drawImage(img, { x: (W - w) / 2, y: M + PIE, width: w, height: h });
    const corta = (t, mw, size, font) => { let x = String(t); while (x.length > 1 && font.widthOfTextAtSize(x, size) > mw) x = x.slice(0, -1); return x === String(t) ? x : x.slice(0, -1) + '…'; };
    const gris = rgb(0.3, 0.33, 0.36);
    page.drawText(corta(`Recibo en papel · ${(TIPOS[r.tipo] || TIPOS.donacion).label} del ${fechaCorta(r.fecha)} · $ ${Number(r.total || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`, W - 2 * M, 8, fb), { x: M, y: M + 13, size: 8, font: fb, color: gris });
    const carga = (r.log || []).find(l => l.que === 'papel');
    page.drawText(corta(`Rellenado: ${(r.rellenado && r.rellenado.nombre) || ''} · Verificado: ${(r.verificado && r.verificado.nombre) || ''}${carga && carga.quien ? ' · Cargado en la app por ' + carga.quien : ''}`, W - 2 * M, 7, f), { x: M, y: M + 3, size: 7, font: f, color: gris });
    if (r.estado === 'anulado') {
      page.drawText('ANULADO', { x: W / 2 - 100, y: M + PIE + h / 2 - 20, size: 42, font: fb, color: rgb(0.75, 0.1, 0.1), opacity: 0.4, rotate: degrees(18) });
    }
    return pdf.save();
  }

  // El mes para la carpeta: los recibos verificados, por fecha, "pegados" en hojas A4 (tamaño real del S-24).
  async function generarPdfMes(ym) {
    const PDFLib = await loadPdfLib();
    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const todos = delMes(ym);
    const regs = todos.filter(r => r.estado === 'verificado').sort((a, b) => (a.fecha + (a.creadoAt || '')).localeCompare(b.fecha + (b.creadoAt || '')));
    if (!regs.length) throw new Error('No hay recibos verificados en este mes');
    const out = await PDFDocument.create();
    const f = await out.embedFont(StandardFonts.Helvetica), fb = await out.embedFont(StandardFonts.HelveticaBold);
    const A4 = [595.28, 841.89], M = 36, GAP = 16;
    const [y0, m0] = ym.split('-').map(Number);
    const mes = MESES[m0 - 1].replace(/^./, c => c.toUpperCase()) + ' ' + y0;
    const cong = (data && data.settings && data.settings.congregationName) || '';
    const tinta = rgb(0.13, 0.17, 0.2), gris = rgb(0.42, 0.46, 0.5), linea = rgb(0.72, 0.75, 0.78);
    const suma = (t) => regs.filter(r => t.includes(r.tipo)).reduce((n, r) => n + (r.total || 0), 0);
    const plata = (n) => '$ ' + Number(n).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const pages = [];
    let page, y;
    const nueva = () => {
      page = out.addPage(A4); pages.push(page);
      y = A4[1] - M;
      if (pages.length > 1) { page.drawText(`Cuentas · ${mes}${cong ? ' · ' + cong : ''}`, { x: M, y: y - 9, size: 9, font: fb, color: gris }); y -= 22; }
    };
    nueva();
    page.drawText(`Cuentas · ${mes}`, { x: M, y: y - 16, size: 16, font: fb, color: tinta });
    if (cong) page.drawText(cong, { x: A4[0] - M - f.widthOfTextAtSize(cong, 10), y: y - 14, size: 10, font: f, color: gris });
    y -= 34;
    page.drawText(`Donaciones: ${plata(suma(['donacion']))}   ·   Pagos y adelantos: ${plata(suma(['pago', 'adelanto']))}   ·   Depósitos: ${plata(suma(['deposito']))}`, { x: M, y, size: 9.5, font: f, color: tinta });
    y -= 14;
    const pend = todos.filter(r => r.estado === 'pendiente').length, anul = todos.filter(r => r.estado === 'anulado').length, pap = regs.filter(r => r.papel).length;
    const notas = [`${regs.length} ${regs.length === 1 ? 'recibo' : 'recibos'}${pap ? ` (${pap} de papel, en foto)` : ''}, por fecha`];
    if (pend) notas.push(`no incluye ${pend} sin verificar`);
    if (anul) notas.push(`ni ${anul} ${anul === 1 ? 'anulado' : 'anulados'}`);
    page.drawText(notas.join(', ') + '.', { x: M, y, size: 8.5, font: f, color: gris });
    y -= GAP + 4;
    const maxW = A4[0] - 2 * M;
    for (const r of regs) {
      const [ep] = await out.embedPdf(await generarPdf(r));
      const k = Math.min(1, maxW / ep.width, 340 / ep.height);   // una foto alta no ocupa la hoja entera
      const w = ep.width * k, h = ep.height * k;
      if (y - h < M + 18) nueva();
      const x = (A4[0] - w) / 2;
      page.drawRectangle({ x: x - 4, y: y - h - 4, width: w + 8, height: h + 8, borderColor: linea, borderWidth: 0.6, borderDashArray: [3, 3] });
      page.drawPage(ep, { x, y: y - h, width: w, height: h });
      y -= h + GAP;
    }
    pages.forEach((pg, i) => {
      const t = `${cong ? cong + ' · ' : ''}Cuentas ${mes} · hoja ${i + 1} de ${pages.length}`;
      pg.drawText(t, { x: (A4[0] - f.widthOfTextAtSize(t, 8)) / 2, y: 18, size: 8, font: f, color: gris });
    });
    return out.save();
  }
  async function bajarPdfMes(ym, btn) {
    const txt = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Armando el PDF…'; }
    try {
      const bytes = await generarPdfMes(ym);
      const name = `Cuentas ${ym}.pdf`;
      const blob = new Blob([bytes], { type: 'application/pdf' });
      K.lastPdf = { name, size: blob.size };
      const url = URL.createObjectURL(blob);
      const aEl = document.createElement('a'); aEl.href = url; aEl.download = name; document.body.appendChild(aEl); aEl.click(); aEl.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Listo: ' + name + ' (A4, para imprimir)');
    } catch (e) { showToast((e && e.message) || 'No se pudo armar el PDF'); }
    if (btn) { btn.disabled = false; btn.textContent = txt; }
  }
  window.cuentasPdfMes = generarPdfMes;

  async function generarPdf(r) {
    const PDFLib = await loadPdfLib();
    const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
    if (r.papel) return pdfPapel(r, PDFLib);
    if (!K.s24) {
      const res = await fetch(S24_URL);
      if (!res.ok) throw new Error('No se encontró el formulario S-24');
      K.s24 = new Uint8Array(await res.arrayBuffer());
    }
    const pdf = await PDFDocument.load(K.s24.slice(0));
    const page = pdf.getPages()[0];
    const f = await pdf.embedFont(StandardFonts.Helvetica), fb = await pdf.embedFont(StandardFonts.HelveticaBold);
    const ink = rgb(0.08, 0.2, 0.55);
    const der = (txt, x, y, font, size) => page.drawText(txt, { x: x - font.widthOfTextAtSize(txt, size), y, size, font, color: ink });
    const corta = (txt, w, size) => { let t = String(txt); while (t.length > 1 && f.widthOfTextAtSize(t, size) > w) t = t.slice(0, -1); return t === String(txt) ? t : t.slice(0, -1) + '…'; };
    page.drawText(fechaCorta(r.fecha), { x: POS.fecha[0], y: POS.fecha[1], size: 9.5, font: f, color: ink });
    const [cx, cy] = POS.check[r.tipo] || POS.check.donacion;
    page.drawLine({ start: { x: cx - 3, y: cy }, end: { x: cx - 0.6, y: cy - 3 }, thickness: 1.4, color: ink });
    page.drawLine({ start: { x: cx - 0.6, y: cy - 3 }, end: { x: cx + 4, y: cy + 3.5 }, thickness: 1.4, color: ink });
    const montos = ['$ ' + Number(r.om || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 }), '$ ' + Number(r.gc || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })];
    if (r.om) der(montos[0], POS.montoX, POS.filas[0], f, 9.5);
    if (r.gc) der(montos[1], POS.montoX, POS.filas[1], f, 9.5);
    (r.otros || []).slice(0, 3).forEach((o, i) => {
      const y = POS.filas[2 + i];
      if (o.c) page.drawText(corta(o.c, 235, 9), { x: POS.conceptoX, y: y + 0.5, size: 9, font: f, color: ink });
      if (o.m) der('$ ' + Number(o.m).toLocaleString('es-AR', { minimumFractionDigits: 2 }), POS.montoX, y, f, 9.5);
    });
    der('$ ' + Number(r.total || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 }), POS.montoX, POS.total, fb, 9.5);
    const ponerFirma = async (fi, pos, posN) => {
      if (!fi) return;
      try {
        const img = await pdf.embedPng(fi.firma);
        const w = 80, h = w * img.height / img.width;
        page.drawImage(img, { x: pos[0], y: pos[1], width: w, height: h });
      } catch (e) { /* firma ilegible: queda el nombre */ }
      page.drawText(corta(fi.nombre || '', 70, 7.5), { x: posN[0], y: posN[1], size: 7.5, font: f, color: ink });
    };
    await ponerFirma(r.rellenado, POS.firma1, POS.nombre1);
    await ponerFirma(r.verificado, POS.firma2, POS.nombre2);
    if (r.estado === 'anulado') {
      page.drawText('ANULADO', { x: 120, y: 95, size: 42, font: fb, color: rgb(0.75, 0.1, 0.1), opacity: 0.35, rotate: degrees(18) });
      page.drawText(corta('Motivo: ' + ((r.anulado && r.anulado.motivo) || ''), 330, 7), { x: 36, y: 22, size: 7, font: f, color: rgb(0.7, 0.1, 0.1) });
    } else if (r.estado !== 'verificado') {
      page.drawText('PENDIENTE DE VERIFICACIÓN', { x: 236, y: 22, size: 7, font: fb, color: rgb(0.6, 0.4, 0) });
    }
    return pdf.save();
  }
  const nombreArchivo = (r) => `S-24 ${r.fecha} ${((TIPOS[r.tipo] || TIPOS.donacion).label).replace(/[^A-Za-zÁÉÍÓÚáéíóúñÑ ]/g, '')}${r.estado === 'anulado' ? ' (anulado)' : ''}.pdf`;
  async function entregarPdf(id, compartir) {
    const r = K.lista[id];
    if (!r) return;
    let bytes;
    try { bytes = await generarPdf(r); } catch (e) { showToast((e && e.message) || 'No se pudo generar el PDF'); return; }
    const name = nombreArchivo(r);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    K.lastPdf = { name, size: blob.size };
    let compartido = false;
    if (compartir) {
      try {
        const file = new File([blob], name, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Registro de transacción', text: `${(TIPOS[r.tipo] || TIPOS.donacion).label} del ${fechaCorta(r.fecha)} · ${fmt(r.total)}` });
          compartido = true;
        }
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    if (!compartido) {
      const url = URL.createObjectURL(blob);
      const aEl = document.createElement('a'); aEl.href = url; aEl.download = name; document.body.appendChild(aEl); aEl.click(); aEl.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      if (compartir) showToast('Se descargó el PDF: mandalo por WhatsApp desde tus archivos');
    }
    // Queda en el historial (los que solo miran no escriben).
    // Desde acá queda "compartido": ya no se corrige ni se anula sin el coordinador o el secretario.
    if ((access().edit || access().jefe) && fbDb && accessCode) {
      const mp = miPub();
      const log = (r.log || []).concat([logItem(compartido ? 'compartido' : 'descargado', (mp && mp.name) || miEmail())]);
      try { await docRef(id).update({ log, compartido: true }); r.log = log; r.compartido = true; } catch (e) { /* no importa */ }
    }
  }
  window.cuentasPdf = (id) => generarPdf(K.lista[id]);   // para las pruebas
  window.cuentasParseMonto = parseMonto;
})();
