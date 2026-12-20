// Un hermano admin de varias áreas (por ejemplo Acomodadores y Asignaciones): Ajustes → Acceso (tipo de acceso + áreas),
// lo que ve en la app (pestañas, subpestañas, puestos, panel, bienvenida) y que los de una sola área sigan igual.
const { launch, FILE, SHOTS, fixture } = require('./_helper');
const data = fixture();
Object.assign(data.settings, { editorEmails: ['hugo@x.com'], acomodadoresAdminEmails: ['martin@x.com', 'multi@x.com'], asignacionesAdminEmails: ['multi@x.com'],
  tecnicoAdminEmails: ['tec@x.com'], territoriosAdminEmails: ['ts@x.com'], salonAdminEmails: ['ts@x.com'], viewerEmails: ['ver@x.com'] });
let ok = 0, bad = 0; const check = (l, c, x) => { if (c) { ok++; console.log('  ✅', l); } else { bad++; console.log('  ❌', l, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };

(async () => {
  const b = await launch();
  const abrir = async (email) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript((d) => { localStorage.setItem('kh-schedule-data-v2', JSON.stringify(d)); localStorage.setItem('kh-welcome-multi', '1'); }, data);
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(FILE); await p.waitForTimeout(700);
    await p.evaluate((email) => { document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden')); accessCode = 'C'; currentUser = { email, getIdToken: async () => 'tok' }; currentUserRole = computeUserRole(); applyRoleUI(); }, email);
    await p.waitForTimeout(250);
    return p;
  };
  const tabs = (p) => p.evaluate(() => [...document.querySelectorAll('.bottom-tabs .tab-btn')].filter(x => !x.classList.contains('hidden')).map(x => x.dataset.tab));

  console.log('\nAjustes → Acceso: marcar varias áreas');
  let p = await abrir('hugo@x.com');
  await p.evaluate(() => { switchTab('ajustes'); const d = $('accessCard') || [...document.querySelectorAll('#panel-ajustes details')].find(x => x.querySelector('#accessRolesList')); if (d) d.open = true; renderAccessLists(); openAccMenu('martin@x.com', false); });
  await p.waitForTimeout(150);
  const m0 = await p.evaluate(() => ({ tipos: [...document.querySelectorAll('#accMenuBody [data-acc-role]')].map(x => x.dataset.accRole + (x.classList.contains('on') ? '*' : '')), areas: [...document.querySelectorAll('#accMenuBody [data-acc-area].on')].map(x => x.dataset.accArea) }));
  check('Martín: tipo "Admin" con Acomodadores marcada', m0.tipos.join() === 'editorEmails,admin*,anunciosOnlyEmails,viewerEmails' && m0.areas.join() === 'acomodadoresAdminEmails', m0);
  await p.click('[data-acc-area="asignacionesAdminEmails"]'); await p.waitForTimeout(150);
  check('sumar Asignaciones: queda en las dos listas', await p.evaluate(() => data.settings.acomodadoresAdminEmails.includes('martin@x.com') && data.settings.asignacionesAdminEmails.includes('martin@x.com')));
  const fila = await p.evaluate(() => [...document.querySelectorAll('.acc-row')].filter(r => r.querySelector('[data-acc="martin@x.com"]')).map(r => r.innerText.replace(/\s+/g, ' ')));
  check('en la lista: una sola fila "Acomodadores + Asignaciones"', fila.length === 1 && /Acomodadores \+ Asignaciones/.test(fila[0]), fila);
  await p.screenshot({ path: SHOTS + '/37-menu.png' });
  await p.click('[data-acc-area="acomodadoresAdminEmails"]'); await p.waitForTimeout(120);
  check('desmarcar Acomodadores: queda solo Asignaciones', await p.evaluate(() => !data.settings.acomodadoresAdminEmails.includes('martin@x.com') && data.settings.asignacionesAdminEmails.includes('martin@x.com')));
  await p.click('[data-acc-area="asignacionesAdminEmails"]'); await p.waitForTimeout(120);
  check('desmarcar la última: pasa a Solo ver', await p.evaluate(() => !data.settings.asignacionesAdminEmails.includes('martin@x.com') && data.settings.viewerEmails.includes('martin@x.com') && document.querySelector('[data-acc-role="viewerEmails"]').classList.contains('on')));
  await p.click('[data-acc-role="admin"]'); await p.waitForTimeout(120);
  check('"Admin" muestra las áreas sin cambiar nada todavía', await p.evaluate(() => document.querySelectorAll('#accMenuBody [data-acc-area]').length === 6 && data.settings.viewerEmails.includes('martin@x.com')));
  await p.click('[data-acc-area="tecnicoAdminEmails"]'); await p.waitForTimeout(120);
  await p.click('[data-acc-area="salonAdminEmails"]'); await p.waitForTimeout(120);
  check('marcar Equipo técnico y Mantenimiento: sale de Solo ver', await p.evaluate(() => data.settings.tecnicoAdminEmails.includes('martin@x.com') && data.settings.salonAdminEmails.includes('martin@x.com') && !data.settings.viewerEmails.includes('martin@x.com')));
  await p.click('[data-accm="remove"]'); await p.waitForTimeout(150);
  check('"Quitar acceso" lo saca de todas las áreas', await p.evaluate(() => !data.settings.tecnicoAdminEmails.includes('martin@x.com') && !data.settings.salonAdminEmails.includes('martin@x.com')));
  await p.evaluate(() => [...document.querySelectorAll('#toastContainer .toast')].find(t => /Se quitó/.test(t.textContent)).querySelector('.toast-undo').click()); await p.waitForTimeout(150);
  check('Deshacer lo devuelve a las dos', await p.evaluate(() => data.settings.tecnicoAdminEmails.includes('martin@x.com') && data.settings.salonAdminEmails.includes('martin@x.com')));
  await p.evaluate(() => closeAccMenu());
  await p.click('#accAddToggle'); await p.fill('#newRoleEmail', 'nuevo@x.com'); await p.selectOption('#newRoleSelect', 'tecnicoAdminEmails'); await p.waitForTimeout(80);
  check('al agregar un admin aparece "También maneja" (sin el área elegida)', await p.evaluate(() => !$('newRoleAlsoWrap').classList.contains('hidden') && $('newRoleAlsoWrap').querySelectorAll('input').length === 5 && !$('newRoleAlsoWrap').querySelector('input[value="tecnicoAdminEmails"]')));
  await p.check('#newRoleAlsoWrap input[value="acomodadoresAdminEmails"]'); await p.click('#addRoleBtn'); await p.waitForTimeout(120);
  check('se agrega en las dos áreas', await p.evaluate(() => data.settings.tecnicoAdminEmails.includes('nuevo@x.com') && data.settings.acomodadoresAdminEmails.includes('nuevo@x.com')));
  await p.click('#accAddToggle'); await p.selectOption('#newRoleSelect', 'viewerEmails'); await p.waitForTimeout(50);
  check('"Solo ver" no ofrece áreas', await p.evaluate(() => $('newRoleAlsoWrap').classList.contains('hidden')));
  check('sin errores (Acceso)', !p.errs.length, p.errs);
  await p.context().close();

  console.log('\nAcomodadores + Asignaciones');
  p = await abrir('multi@x.com');
  const st = await p.evaluate(() => ({ role: currentUserRole, areas: userAreas(), sub: !$('subtabsBar').classList.contains('hidden'), roles: rolesForCurrentUser('semana').map(r => r.key), esp: puedeEsp(), tec: verTecnico(), prog: verPrograma() }));
  check('rol "multi" con Acomodadores y Asignaciones', st.role === 'multi' && st.areas.join() === 'acomodadores,asignaciones', st);
  check('ve las dos subpestañas (Equipo técnico y Programa)', st.sub && st.tec && st.prog, st);
  check('la subpestaña de los puestos se llama "Acomodadores"', await p.evaluate(() => /Acomodadores/.test($('subtabTecnico').textContent)));
  check('en el Equipo técnico, solo los acomodadores', st.roles.length && st.roles.every(k => k.startsWith('usher')), st.roles);
  check('puede cargar la Semana especial', st.esp);
  await p.evaluate(() => switchTab('programa')); await p.click('#subtabPrograma'); await p.waitForTimeout(150);
  check('la subpestaña Programa muestra el programa', await p.evaluate(() => !$('programSection').classList.contains('hidden') && $('technicalSection').classList.contains('hidden')));
  await p.click('#subtabTecnico'); await p.waitForTimeout(150);
  check('y Equipo técnico, los acomodadores', await p.evaluate(() => !$('technicalSection').classList.contains('hidden') && $('programSection').classList.contains('hidden')));
  await p.screenshot({ path: SHOTS + '/37-multi.png' });
  check('sin Cronómetro, Hermanos ni Ajustes', (await tabs(p)).every(t => !['timer', 'hermanos', 'ajustes'].includes(t)), await tabs(p));
  await p.evaluate(() => { switchTab('panel'); panelRender(); }); await p.waitForTimeout(200);
  const pn = await p.evaluate(() => [...document.querySelectorAll('#panelRoot h4')].map(h => h.textContent));
  check('Panel: "Acomodadores y Programa"', pn.some(t => /Acomodadores y Programa/.test(t)), pn);
  await p.evaluate(() => { openRoleWelcome('multi'); }); await p.waitForTimeout(100);
  check('bienvenida "Admin — Acomodadores y Asignaciones"', await p.evaluate(() => /Admin — Acomodadores y Asignaciones/.test($('onbBody').innerText)));
  check('sin errores (varias áreas)', !p.errs.length, p.errs);
  await p.context().close();

  console.log('\nTerritorios + Mantenimiento');
  p = await abrir('ts@x.com');
  const t2 = await tabs(p);
  check('rol "multi": Territorios y Mantenimiento, sin Programa', await p.evaluate(() => currentUserRole === 'multi') && t2.includes('territorios') && t2.includes('salon') && !t2.includes('programa'), t2);
  check('sin errores (territorios y mantenimiento)', !p.errs.length, p.errs);
  await p.context().close();

  console.log('\nUna sola área: todo como antes');
  p = await abrir('martin@x.com');
  const s1 = await p.evaluate(() => ({ role: currentUserRole, sub: $('subtabsBar').classList.contains('hidden'), roles: rolesForCurrentUser('semana').every(r => r.key.startsWith('usher')) }));
  check('Admin — Acomodadores: rol "acomodadores", sin subpestañas, solo acomodadores', s1.role === 'acomodadores' && s1.sub && s1.roles, s1);
  await p.context().close();
  p = await abrir('tec@x.com');
  check('Admin — Equipo técnico: rol "tecnico", sin acomodadores ni Programa', await p.evaluate(() => currentUserRole === 'tecnico' && !rolesForCurrentUser('semana').some(r => r.key.startsWith('usher')) && !verPrograma()));
  await p.context().close();

  await b.close();
  console.log(`\n${ok} OK, ${bad} fallaron`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); console.log(`\n${ok} OK, ${bad + 1} fallaron`); process.exitCode = 1; });
