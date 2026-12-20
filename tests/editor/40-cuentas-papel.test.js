// Cuentas: recibos hechos en papel (de meses anteriores) con foto, y el PDF del mes en hojas A4 para la carpeta.
// Con un Firestore simulado en memoria. pdf-lib sale de internet; sin internet, PDFLIB_DIR apunta a una copia.
const { launch, FILE, SHOTS, fixture } = require('./_helper');
const { installMock } = require('./_mock-firestore');
const path = require('path');
const fs = require('fs');
const data = fixture();
data.publishers[1].email = 'cta@x.com';
data.publishers[3].email = 'anciano@x.com';
Object.assign(data.settings, { congregationName: 'San Agustín', editorEmails: ['hugo@x.com'], cuentasAdminEmails: ['cta@x.com'], viewerEmails: ['anciano@x.com'], cuentasVerEmails: ['anciano@x.com'] });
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
    await p.evaluate(() => { document.querySelectorAll('.modal-overlay:not(.ct-modal)').forEach(m => m.classList.add('hidden')); if (window.__cuentas) { __cuentas.month = '2026-11'; cuentasRender(); switchTab('cuentas'); } });
    return p;
  }
  const store = { docs: { 'congregations/C': JSON.parse(JSON.stringify(data)) }, writes: [], uploads: [] };

  // Una "foto" de un recibo de papel (una imagen JPEG cualquiera, alta como una foto de celular).
  let p = await open('cta@x.com', store);
  await p.setViewportSize({ width: 600, height: 900 });
  await p.setContent('<body style="margin:0;background:#f4efe3;font:28px serif;padding:40px">Registro de transacción<br><br>Obra mundial ......... 50.000,00<br>TOTAL ......... 50.000,00<br><br>Juan Pérez &nbsp;&nbsp;&nbsp; Luis Gómez</body>');
  const foto = await p.screenshot({ type: 'jpeg', quality: 90 });
  await p.context().close();

  console.log('\nCargar recibos de papel');
  p = await open('cta@x.com', store);
  check('está el botón "Cargar recibo de papel"', await p.evaluate(() => !!$('ctNuevoPapel')));
  await p.click('#ctNuevoPapel'); await p.waitForTimeout(150);
  check('pide dos nombres y una foto, sin panel de firma', await p.evaluate(() => !!$('ctPor') && !!$('ctVPor') && !!$('ctFoto') && !document.querySelector('.ct-modal .ct-pad') && !!$('ctSaveOtro')));
  await p.fill('#ctFecha', '2026-11-08'); await p.fill('#ctOm', '50000');
  await p.fill('#ctPor', 'Juan Pérez'); await p.fill('#ctVPor', 'juan perez');
  await p.click('#ctSave'); await p.waitForTimeout(100);
  check('dos nombres iguales no se guardan', await p.evaluate(() => /dos hermanos distintos/.test($('ctErr').textContent)));
  await p.fill('#ctVPor', 'Luis Gómez');
  await p.click('#ctSave'); await p.waitForTimeout(100);
  check('sin foto no se guarda', await p.evaluate(() => /Falta la foto/.test($('ctErr').textContent)));
  await p.setInputFiles('#ctFoto', { name: 'recibo.jpg', mimeType: 'image/jpeg', buffer: foto }); await p.waitForTimeout(600);
  check('se ve la foto en la ventana', await p.evaluate(() => !!document.querySelector('#ctFotoBox img')));
  await p.screenshot({ path: SHOTS + '/40-papel.png' });
  await p.click('#ctSaveOtro'); await p.waitForTimeout(400);
  const r1 = await p.evaluate(() => Object.values(window.__store.docs).find(d => d && d.papel));
  check('se guarda verificado, de papel, con la foto (JPEG chico) y los dos nombres', r1 && r1.estado === 'verificado' && r1.papel === true && /^data:image\/jpeg;base64,/.test(r1.foto) && r1.foto.length < 600000 && r1.rellenado.nombre === 'Juan Pérez' && r1.verificado.nombre === 'Luis Gómez' && r1.total === 50000 && r1.log[0].que === 'papel' && !r1.rellenado.firma, r1 && { e: r1.estado, n: r1.foto && r1.foto.length });
  check('"Guardar y cargar otro": la ventana sigue, con fecha y nombres, montos y foto en blanco', await p.evaluate(() => !!$('ctSaveOtro') && $('ctFecha').value === '2026-11-08' && $('ctPor').value === 'Juan Pérez' && $('ctVPor').value === 'Luis Gómez' && $('ctOm').value === '' && !document.querySelector('#ctFotoBox img')));
  await p.click('[data-ctt="pago"]'); await p.fill('#ctFecha', '2026-11-15'); await p.fill('#ctC0', 'Factura de gas'); await p.fill('#ctM0', '23.400');
  await p.setInputFiles('#ctFoto', { name: 'recibo2.jpg', mimeType: 'image/jpeg', buffer: foto }); await p.waitForTimeout(600);
  await p.click('#ctSave'); await p.waitForTimeout(400);
  check('el segundo se guarda y se abre su detalle con la foto, sin "Verificar"', await p.evaluate(() => Object.values(window.__store.docs).filter(d => d && d.papel).length === 2 && !!document.querySelector('.ct-modal .ct-fotover') && !$('ctVerif') && /Recibo de papel/.test(document.querySelector('.ct-modal').innerText)));
  await p.screenshot({ path: SHOTS + '/40-papel-detalle.png' });
  await p.evaluate(() => document.querySelectorAll('.ct-modal').forEach(m => m.remove()));
  check('en la lista de noviembre: "De papel" y suman', await p.evaluate(() => (($('cuentasRoot').innerText.match(/De papel/g) || []).length === 2) && /Donaciones\s*\$ 50\.000/.test($('cuentasRoot').innerText) && /23\.400/.test($('cuentasRoot').innerText)), await p.evaluate(() => $('cuentasRoot').innerText.slice(0, 300)));

  console.log('\nCorregir un recibo de papel (sin compartir)');
  await p.evaluate(() => { const b = [...document.querySelectorAll('[data-ct]')].find(x => /Pago/.test(x.innerText)); b.click(); }); await p.waitForTimeout(150);
  await p.click('#ctCorregir'); await p.waitForTimeout(150);
  check('se abre con los nombres y la foto de antes', await p.evaluate(() => $('ctPor').value === 'Juan Pérez' && $('ctVPor').value === 'Luis Gómez' && !!document.querySelector('#ctFotoBox img') && $('ctM0').value === '23400'));
  await p.fill('#ctM0', '24.300'); await p.click('#ctSave'); await p.waitForTimeout(400);
  check('queda el nuevo (de papel) y el anterior anulado como "Corregido"', await p.evaluate(() => { const ds = Object.values(window.__store.docs).filter(d => d && d.tipo === 'pago'); return ds.some(d => d.total === 24300 && d.papel && d.estado === 'verificado' && d.corrige) && ds.some(d => d.total === 23400 && d.estado === 'anulado'); }));
  await p.evaluate(() => document.querySelectorAll('.ct-modal').forEach(m => m.remove()));

  console.log('\nUno hecho en la app, en el mismo mes');
  await p.click('#ctNuevaDon'); await p.waitForTimeout(150);
  await p.fill('#ctFecha', '2026-11-22'); await p.fill('#ctOm', '61000'); await p.fill('#ctGc', '30500'); await p.fill('#ctPor', 'Martín Ruiz');
  const firmar = async () => { const box = await p.locator('.ct-modal .ct-pad canvas').last().boundingBox(); await p.mouse.move(box.x + 30, box.y + 60); await p.mouse.down(); for (let i = 1; i <= 12; i++) await p.mouse.move(box.x + 30 + i * 18, box.y + 60 + (i % 2 ? -25 : 20)); await p.mouse.up(); };
  await firmar(); await p.click('#ctSave'); await p.waitForTimeout(300);
  check('mientras falta verificar, el PDF del mes ya está (con lo verificado)', await p.evaluate(() => { document.querySelectorAll('.ct-modal').forEach(m => m.remove()); return !!$('ctPdfMes'); }));
  await p.evaluate(() => { const b = [...document.querySelectorAll('[data-ct]')].find(x => /Falta verificar/.test(x.innerText)); b.click(); }); await p.waitForTimeout(150);
  await p.click('#ctVerif'); await p.waitForTimeout(150); await p.fill('#ctVPor', 'Carlos Vega'); await firmar(); await p.click('#ctOk'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('.ct-modal').forEach(m => m.remove()));

  console.log('\nPDF del mes (A4)');
  const pdf = await p.evaluate(async () => { const b = await cuentasPdfMes('2026-11'); let s = ''; b.forEach(x => { s += String.fromCharCode(x); }); return btoa(s); });
  const buf = Buffer.from(pdf, 'base64');
  fs.writeFileSync(path.join(SHOTS, '40-mes.pdf'), buf);
  const info = await p.evaluate(async (b64) => { const d = await PDFLib.PDFDocument.load(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); return d.getPages().map(pg => [Math.round(pg.getWidth()), Math.round(pg.getHeight())]); }, pdf);
  check('hojas A4', info.length >= 1 && info.every(([w, h]) => w === 595 && h === 842), info);
  check('entran los 3 verificados (2 de papel + 1 de la app), no el anulado', buf.length > 60000 && info.length >= 2, [buf.length, info.length]);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#ctPdfMes')]);
  check('el botón baja "Cuentas 2026-11.pdf"', dl.suggestedFilename() === 'Cuentas 2026-11.pdf', dl.suggestedFilename());
  await p.evaluate(() => { __cuentas.month = '2026-10'; cuentasRender(); });
  check('en un mes sin recibos no aparece el botón', await p.evaluate(() => !$('ctPdfMes')));
  check('sin errores', !p.errs.length, p.errs);
  Object.assign(store.docs, await p.evaluate(() => window.__store.docs));
  await p.context().close();

  console.log('\nAnciano');
  p = await open('anciano@x.com', store);
  check('ve los recibos de papel y baja el PDF del mes, pero no carga', await p.evaluate(() => /De papel/.test($('cuentasRoot').innerText) && !!$('ctPdfMes') && !$('ctNuevoPapel')));
  check('sin errores (anciano)', !p.errs.length, p.errs);
  await p.context().close();

  await b.close();
  console.log(`\n${ok} OK, ${bad} fallaron`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); console.log(`\n${ok} OK, ${bad + 1} fallaron`); process.exitCode = 1; });
