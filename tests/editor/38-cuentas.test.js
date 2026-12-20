// Cuentas: registros de transacción (S-24). Cargar una donación con firma, verificarla con la firma de OTRO
// hermano, el PDF sobre el S-24 original, anular con motivo, quién ve qué (Super Admin, Admin de Cuentas,
// anciano con "Ver Cuentas", hermano con "Solo ver") y "Ver Cuentas" en Ajustes → Acceso.
// Con un Firestore simulado en memoria. pdf-lib sale de internet; sin internet, PDFLIB_DIR apunta a una copia.
const { launch, FILE, SHOTS, fixture } = require('./_helper');
const { installMock } = require('./_mock-firestore');
const path = require('path');
const fs = require('fs');
const data = fixture();
data.publishers[1].email = 'cta@x.com';
data.publishers[3].email = 'anciano@x.com';
Object.assign(data.settings, { editorEmails: ['hugo@x.com'], cuentasAdminEmails: ['cta@x.com'], viewerEmails: ['ver@x.com', 'anciano@x.com'], cuentasVerEmails: ['anciano@x.com'] });
const S24 = fs.readFileSync(path.join(__dirname, '../../cuentas/S-24-S.pdf')).toString('base64');
let ok = 0, bad = 0; const check = (l, c, x) => { if (c) { ok++; console.log('  ✅', l); } else { bad++; console.log('  ❌', l, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };

(async () => {
  const b = await launch();
  async function open(email, store) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
    const pd = process.env.PDFLIB_DIR;
    if (pd) await ctx.route(/pdf-lib\.min\.js/, r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(pd, 'pdf-lib.min.js')) }));
    await ctx.addInitScript(({ d, s24 }) => {
      localStorage.setItem('kh-schedule-data-v2', JSON.stringify(d));
      ['cuentas', 'cuentasver', 'multi'].forEach(r => localStorage.setItem('kh-welcome-' + r, '1'));
      // La página se abre como archivo: el S-24 se sirve desde acá.
      const f0 = window.fetch;
      window.fetch = (u, o) => (/S-24-S\.pdf$/.test(String(u)) ? Promise.resolve(new Response(Uint8Array.from(atob(s24), c => c.charCodeAt(0)), { status: 200 })) : f0(u, o));
    }, { d: data, s24: S24 });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(FILE); await p.waitForTimeout(700);
    await p.evaluate(async ({ store, email, mock }) => {
      document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
      window.__store = store;
      eval('(' + mock + ')')(store, email);
      await startSync('C');
    }, { store, email, mock: installMock.toString() });
    await p.waitForTimeout(400);
    await p.evaluate(() => { document.querySelectorAll('.modal-overlay:not(.ct-modal)').forEach(m => m.classList.add('hidden')); if (window.__cuentas) { __cuentas.month = '2026-12'; cuentasRender(); } });
    return p;
  }
  const firmar = async (p) => {
    const box = await p.locator('.ct-modal .ct-pad canvas').last().boundingBox();
    await p.mouse.move(box.x + 30, box.y + 60); await p.mouse.down();
    for (let i = 1; i <= 12; i++) await p.mouse.move(box.x + 30 + i * 18, box.y + 60 + (i % 2 ? -25 : 20));
    await p.mouse.up();
  };
  const tabs = (p) => p.evaluate(() => [...document.querySelectorAll('.bottom-tabs .tab-btn')].filter(x => !x.classList.contains('hidden')).map(x => x.dataset.tab));
  const store = { docs: { 'congregations/C': JSON.parse(JSON.stringify(data)) }, writes: [], uploads: [] };

  console.log('\nMontos');
  let p = await open('hugo@x.com', store);
  const pm = await p.evaluate(() => ['85000', '85.000', '85.000,50', '85000.5', '$ 1.234,5', '', 'abc', '-3'].map(x => cuentasParseMonto(x)));
  check('85000 · 85.000 · 85.000,50 · 85000.5 · $ 1.234,5 · vacío · abc · -3', JSON.stringify(pm) === JSON.stringify([85000, 85000, 85000.5, 85000.5, 1234.5, 0, null, null]), pm);

  console.log('\nSuper Admin: cargar una donación');
  check('ve la pestaña Cuentas', (await tabs(p)).includes('cuentas'), await tabs(p));
  await p.evaluate(() => switchTab('cuentas')); await p.waitForTimeout(200);
  check('mes vacío con los dos botones', await p.evaluate(() => /No hay registros/.test($('cuentasRoot').innerText) && !!$('ctNuevaDon') && !!$('ctNuevoMov')));
  await p.click('#ctNuevaDon'); await p.waitForTimeout(150);
  check('empieza en "Donación", con hoy y el nombre para escribir (no una lista)', await p.evaluate(() => document.querySelector('[data-ctt="donacion"]').classList.contains('on') && $('ctPor').tagName === 'INPUT' && $('ctPor').type === 'text' && $('ctPor').value === '' && /^\d{4}-\d{2}-\d{2}$/.test($('ctFecha').value)));
  await p.fill('#ctFecha', '2026-12-20');
  await p.click('#ctSave'); await p.waitForTimeout(100);
  check('sin montos no guarda', await p.evaluate(() => /al menos un monto/.test($('ctErr').textContent)));
  await p.fill('#ctOm', '85000'); await p.fill('#ctGc', '42.500');
  check('el total se calcula solo', await p.evaluate(() => /127\.500,00/.test($('ctTotal').textContent)), await p.evaluate(() => $('ctTotal').textContent));
  await p.click('#ctSave'); await p.waitForTimeout(100);
  check('sin nombre no guarda', await p.evaluate(() => /nombre y apellido/.test($('ctErr').textContent)));
  await p.fill('#ctPor', '  hugo   escalda ');
  await p.click('#ctSave'); await p.waitForTimeout(100);
  check('sin firma no guarda', await p.evaluate(() => /Falta la firma/.test($('ctErr').textContent)));
  await firmar(p);
  await p.focus('#ctPor');
  const box0 = await p.locator('.ct-pad canvas').boundingBox();
  await p.mouse.click(box0.x + 5, box0.y + 5);
  check('al tocar el panel de firma se suelta el nombre (se cierra el teclado)', await p.evaluate(() => document.activeElement === document.body || document.activeElement.tagName === 'CANVAS' || !document.activeElement.matches('input,textarea,select')));
  await p.fill('#ctPor', 'Hugo Escalda');
  await p.screenshot({ path: SHOTS + '/38-nuevo.png' });
  await p.click('#ctSave'); await p.waitForTimeout(300);
  const id = Object.keys(store.docs).length ? await p.evaluate(() => Object.keys(window.__store.docs).find(k => k.startsWith('congregations/C/cuentas/'))) : null;
  const r1 = await p.evaluate((k) => window.__store.docs[k], id);
  check('se guarda pendiente, con montos, total, quien lo rellenó y su firma', r1 && r1.estado === 'pendiente' && r1.om === 85000 && r1.gc === 42500 && r1.total === 127500 && r1.tipo === 'donacion'
    && r1.rellenado.pubId === 'p0' && r1.rellenado.nombre === 'Hugo Escalda' && /^data:image\/png;base64,/.test(r1.rellenado.firma) && r1.creadoPor === 'hugo@x.com' && r1.log.length === 1, r1 && Object.assign({}, r1, { rellenado: r1.rellenado && { pubId: r1.rellenado.pubId } }));
  check('se abre el detalle: "Falta que otro hermano lo verifique" con "Verificar y firmar"', await p.evaluate(() => /Falta que otro hermano/.test(document.querySelector('.ct-modal').innerText) && !!$('ctVerif')));
  await p.click('#ctClose'); await p.waitForTimeout(150);
  const lista = await p.evaluate(() => $('cuentasRoot').innerText.replace(/\s+/g, ' '));
  check('en la lista: diciembre, "Falta verificar", total y donaciones del mes', /Diciembre 2026/.test(lista) && /Falta verificar/.test(lista) && /127\.500/.test(lista) && /esperando la firma/.test(lista), lista);

  console.log('\nVerificar');
  await p.click('[data-ct]'); await p.waitForTimeout(150);
  await p.click('#ctVerif'); await p.waitForTimeout(150);
  check('quien verifica escribe su nombre', await p.evaluate(() => $('ctVPor').tagName === 'INPUT' && $('ctVPor').value === ''));
  await p.fill('#ctVPor', 'HUGO ESCALDA'); await firmar(p);
  await p.click('#ctOk'); await p.waitForTimeout(100);
  check('el mismo que lo rellenó no puede verificar (aunque cambie mayúsculas)', await p.evaluate(() => /otro hermano/.test($('ctErr').textContent)));
  await p.evaluate(() => document.querySelectorAll('.ct-modal').forEach(m => m.remove()));
  await p.click('[data-ct]'); await p.waitForTimeout(150);
  await p.click('#ctVerif'); await p.waitForTimeout(150);
  await p.fill('#ctVPor', 'Carlos Vega');
  await p.click('#ctOk'); await p.waitForTimeout(100);
  check('sin firma no verifica', await p.evaluate(() => /Falta la firma/.test($('ctErr').textContent)));
  await firmar(p);
  await p.screenshot({ path: SHOTS + '/38-verificar.png' });
  await p.click('#ctOk'); await p.waitForTimeout(300);
  const r2 = await p.evaluate((k) => window.__store.docs[k], id);
  check('queda verificado por Carlos Vega, con su firma, y el historial crece', r2.estado === 'verificado' && r2.verificado.pubId === 'p3' && r2.verificado.nombre === 'Carlos Vega' && /^data:image\/png/.test(r2.verificado.firma) && r2.log.length === 2 && r2.total === 127500);
  check('el detalle muestra las dos firmas y no ofrece verificar de nuevo', await p.evaluate(() => document.querySelectorAll('.ct-modal .ct-firma').length === 2 && !$('ctVerif')));
  await p.screenshot({ path: SHOTS + '/38-detalle.png' });

  console.log('\nEl PDF (S-24 original)');
  const pdf = await p.evaluate(async (k) => { const b = await cuentasPdf(k.split('/').pop()); let s = ''; b.forEach(x => { s += String.fromCharCode(x); }); return btoa(s); }, id);
  const buf = Buffer.from(pdf, 'base64');
  fs.writeFileSync(path.join(SHOTS, '38-s24.pdf'), buf);
  const pags = await p.evaluate(async (b64) => (await PDFLib.PDFDocument.load(Uint8Array.from(atob(b64), c => c.charCodeAt(0)))).getPageCount(), pdf);
  check('se genera un PDF de una página sobre el S-24 (con las firmas adentro)', buf.slice(0, 5).toString() === '%PDF-' && buf.length > 20000 && pags === 1, [buf.length, pags]);
  await p.click('#ctPdf'); await p.waitForTimeout(600);
  const r3 = await p.evaluate((k) => window.__store.docs[k], id);
  check('bajar el PDF queda en el historial', r3.log.length === 3 && r3.log[2].que === 'descargado', r3.log.map(l => l.que));
  await p.click('#ctClose'); await p.waitForTimeout(100);

  console.log('\nAnular (ya compartido: solo coordinador o secretario)');
  check('al bajarlo queda marcado como compartido', r3.compartido === true);
  await p.click('[data-ct]'); await p.waitForTimeout(150);
  check('ya compartido: el Super Admin no puede anular ni corregir, y se le explica', await p.evaluate(() => !$('ctAnular') && !$('ctCorregir') && /solo el coordinador o el secretario/.test(document.querySelector('.ct-modal').innerText)));
  await p.click('#ctClose'); await p.waitForTimeout(100);
  await p.evaluate(() => { data.settings.cuentasJefesEmails = ['hugo@x.com']; });
  await p.click('[data-ct]'); await p.waitForTimeout(150);
  check('marcado como coordinador o secretario, sí puede', await p.evaluate(() => !!$('ctAnular')));
  await p.click('#ctAnular'); await p.waitForTimeout(150);
  await p.click('.ct-modal #ctOk'); await p.waitForTimeout(100);
  check('sin motivo no anula', await p.evaluate(() => /motivo/.test($('ctErr').textContent)));
  await p.fill('#ctMot', 'Monto mal cargado'); await p.click('.ct-modal #ctOk'); await p.waitForTimeout(300);
  const r4 = await p.evaluate((k) => window.__store.docs[k], id);
  check('queda anulado con el motivo (no se borra) y no cambian los montos', r4.estado === 'anulado' && r4.anulado.motivo === 'Monto mal cargado' && r4.total === 127500 && r4.verificado.nombre === 'Carlos Vega');
  check('en la lista aparece "Anulado" y no suma a las donaciones', await p.evaluate(() => /Anulado/.test($('cuentasRoot').innerText) && /Donaciones\s*\$ 0/.test($('cuentasRoot').innerText)), await p.evaluate(() => $('cuentasRoot').innerText.slice(0, 200)));

  console.log('\nUn pago con otro concepto');
  await p.click('#ctNuevoMov'); await p.waitForTimeout(150);
  check('"+ Pago u otro movimiento" empieza en "Pago"', await p.evaluate(() => document.querySelector('[data-ctt="pago"]').classList.contains('on')));
  const vis = (id) => p.evaluate((id) => $(id).closest('.ct-amt').style.display !== 'none', id);
  check('en "Pago" no están Obra mundial ni Gastos, sí los conceptos', !(await vis('ctOm')) && !(await vis('ctGc')) && await vis('ctM0'));
  await p.click('[data-ctt="donacion"]');
  check('en "Donación" solo Obra mundial y Gastos', await vis('ctOm') && await vis('ctGc') && !(await vis('ctM0')) && !(await vis('ctC2')));
  await p.fill('#ctOm', '999'); await p.click('[data-ctt="pago"]');
  check('lo cargado en otro tipo no suma', await p.evaluate(() => /\$ 0,00/.test($('ctTotal').textContent)), await p.evaluate(() => $('ctTotal').textContent));
  await p.fill('#ctFecha', '2026-12-17'); await p.fill('#ctM0', '58000'); await p.fill('#ctPor', 'Hugo Escalda'); await firmar(p);
  await p.click('#ctSave'); await p.waitForTimeout(100);
  check('un monto sin concepto no se guarda', await p.evaluate(() => /concepto/.test($('ctErr').textContent)));
  await p.fill('#ctC0', 'Factura de luz'); await p.click('#ctSave'); await p.waitForTimeout(300);
  check('se guarda el pago con su concepto', await p.evaluate(() => Object.values(window.__store.docs).some(d => d && d.tipo === 'pago' && d.otros && d.otros[0].c === 'Factura de luz' && d.total === 58000)));

  console.log('\nCorregir (sin compartir todavía)');
  check('sin compartir: se ofrece "Corregir" y "Anular"', await p.evaluate(() => !!$('ctCorregir') && !!$('ctAnular')));
  await p.click('#ctCorregir'); await p.waitForTimeout(150);
  check('se abre con los datos cargados y los nombres y firmas en blanco', await p.evaluate(() => $('ctM0').value === '58000' && $('ctC0').value === 'Factura de luz' && $('ctFecha').value === '2026-12-17' && document.querySelector('[data-ctt="pago"]').classList.contains('on') && $('ctPor').value === '' && /Corregir/.test(document.querySelector('.ct-modal h3').textContent)));
  await p.fill('#ctM0', '60.000'); await p.fill('#ctPor', 'Hugo Escalda'); await firmar(p);
  await p.click('#ctSave'); await p.waitForTimeout(400);
  const cor = await p.evaluate(() => { const ds = Object.entries(window.__store.docs).filter(([k, d]) => k.includes('/cuentas/') && d.tipo === 'pago'); const viejo = ds.find(([, d]) => d.total === 58000), nuevo = ds.find(([, d]) => d.total === 60000); return { viejo: viejo && viejo[1], nuevo: nuevo && nuevo[1], idViejo: viejo && viejo[0].split('/').pop(), idNuevo: nuevo && nuevo[0].split('/').pop() }; });
  check('queda uno nuevo pendiente (60.000) que apunta al anterior', cor.nuevo && cor.nuevo.estado === 'pendiente' && cor.nuevo.corrige === cor.idViejo, cor.nuevo);
  check('el anterior queda anulado como "Corregido", apuntando al nuevo', cor.viejo && cor.viejo.estado === 'anulado' && /Corregido/.test(cor.viejo.anulado.motivo) && cor.viejo.reemplazadoPor === cor.idNuevo && cor.viejo.log.some(l => l.que === 'corregido'), cor.viejo && cor.viejo.anulado);
  await p.evaluate(() => document.querySelectorAll('.ct-modal').forEach(m => m.remove()));
  await p.evaluate(() => { const b = [...document.querySelectorAll('[data-ct]')].find(x => x.classList.contains('anul') && /Corregido/.test(x.innerText)); if (b) b.click(); }); await p.waitForTimeout(150);
  check('desde el anulado se llega al corregido', await p.evaluate(() => !!$('ctVerNuevo')));
  await p.click('#ctVerNuevo'); await p.waitForTimeout(150);
  check('el nuevo avisa que corrige uno anterior', await p.evaluate(() => /Corrige un registro anterior/.test(document.querySelector('.ct-modal').innerText)));
  await p.evaluate(() => document.querySelectorAll('.ct-modal').forEach(m => m.remove()));
  check('sin errores (Super Admin)', !p.errs.length, p.errs);
  Object.assign(store.docs, await p.evaluate(() => window.__store.docs));   // lo guardado sigue en la próxima sesión
  await p.context().close();

  console.log('\nAdmin de Cuentas (solo esa área)');
  p = await open('cta@x.com', store);
  check('rol "cuentas": solo la pestaña Cuentas', await p.evaluate(() => currentUserRole === 'cuentas') && JSON.stringify(await tabs(p)) === '["cuentas"]', await tabs(p));
  check('carga y verifica', await p.evaluate(() => !!$('ctNuevaDon')));
  await p.evaluate(() => document.querySelectorAll('[data-ct]').forEach(x => { if (/Pago/.test(x.innerText) && !x.classList.contains('anul')) x.click(); })); await p.waitForTimeout(150);
  await p.click('#ctVerif'); await p.waitForTimeout(150);
  check('para verificar escribe su nombre', await p.evaluate(() => $('ctVPor').tagName === 'INPUT'));
  await p.evaluate(() => document.querySelectorAll('.ct-modal').forEach(m => m.remove()));
  check('sin errores (Admin de Cuentas)', !p.errs.length, p.errs);
  Object.assign(store.docs, await p.evaluate(() => window.__store.docs));   // lo guardado sigue en la próxima sesión
  await p.context().close();

  console.log('\nAnciano: "Solo ver" + "Ver Cuentas"');
  p = await open('anciano@x.com', store);
  check('no lo manda a la vista: entra solo a Cuentas', await p.evaluate(() => currentUserRole === 'cuentasver' && !document.getElementById('viewerRedirect')) && JSON.stringify(await tabs(p)) === '["cuentas"]', await tabs(p));
  check('ve los registros, sin botones para cargar', await p.evaluate(() => document.querySelectorAll('[data-ct]').length === 3 && !$('ctNuevaDon')));
  await p.click('[data-ct]'); await p.waitForTimeout(150);
  check('en el detalle: PDF y Compartir, sin Verificar ni Anular', await p.evaluate(() => !!$('ctPdf') && !!$('ctShare') && !$('ctVerif') && !$('ctAnular')));
  await p.screenshot({ path: SHOTS + '/38-anciano.png' });
  check('sin errores (anciano)', !p.errs.length, p.errs);
  Object.assign(store.docs, await p.evaluate(() => window.__store.docs));   // lo guardado sigue en la próxima sesión
  await p.context().close();

  console.log('\nHermano con "Solo ver"');
  p = await open('ver@x.com', store);
  check('no ve Cuentas: va a la vista', await p.evaluate(() => currentUserRole === 'viewer' && !!document.getElementById('viewerRedirect')));
  Object.assign(store.docs, await p.evaluate(() => window.__store.docs));   // lo guardado sigue en la próxima sesión
  await p.context().close();

  console.log('\nAjustes → Acceso: "Ver Cuentas" y el área Cuentas');
  p = await open('hugo@x.com', store);
  await p.evaluate(() => { switchTab('ajustes'); renderAccessLists(); openAccMenu('ver@x.com', false); }); await p.waitForTimeout(150);
  check('un hermano con "Solo ver" tiene el interruptor "Puede ver Cuentas"', await p.evaluate(() => !!document.querySelector('[data-cta-ver="ver@x.com"]')));
  check('y el de "Coordinador o secretario"', await p.evaluate(() => !!document.querySelector('[data-cta-jefe="ver@x.com"]')));
  await p.click('[data-cta-jefe="ver@x.com"]'); await p.waitForTimeout(120);
  check('prenderlo lo suma a cuentasJefesEmails', await p.evaluate(() => (data.settings.cuentasJefesEmails || []).includes('ver@x.com')));
  await p.evaluate(() => openAccMenu('ver@x.com', false)); await p.waitForTimeout(120);
  await p.click('[data-cta-ver="ver@x.com"]'); await p.waitForTimeout(120);
  check('prenderlo lo suma a cuentasVerEmails', await p.evaluate(() => data.settings.cuentasVerEmails.includes('ver@x.com')));
  await p.evaluate(() => openAccMenu('cta@x.com', false)); await p.waitForTimeout(120);
  check('el Admin de Cuentas: área "Cuentas" marcada, sin "Ver Cuentas" pero con "Coordinador o secretario"', await p.evaluate(() => document.querySelector('[data-acc-area="cuentasAdminEmails"]').classList.contains('on') && !document.querySelector('[data-cta-ver]') && !!document.querySelector('[data-cta-jefe="cta@x.com"]')));
  check('sin errores (Acceso)', !p.errs.length, p.errs);
  Object.assign(store.docs, await p.evaluate(() => window.__store.docs));   // lo guardado sigue en la próxima sesión
  await p.context().close();

  await b.close();
  console.log(`\n${ok} OK, ${bad} fallaron`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); console.log(`\n${ok} OK, ${bad + 1} fallaron`); process.exitCode = 1; });
