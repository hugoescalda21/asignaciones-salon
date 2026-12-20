// La app de Cuentas aparte (cuentas/index.html, con su propio ícono): manifiesto instalable, entra con la misma
// sesión y el mismo código, muestra solo Cuentas, quién entra (Admin de Cuentas, anciano, Super Admin) y quién no,
// y carga un registro igual que en la app de asignaciones. Con un Firestore simulado en memoria.
const { launch, fixture } = require('./_helper');
const { installMock } = require('./_mock-firestore');
const path = require('path');
const fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../../cuentas/index.html');
const data = fixture();
data.publishers[1].email = 'cta@x.com';
data.publishers[3].email = 'anciano@x.com';
Object.assign(data.settings, { congregationName: 'San Agustín', editorEmails: ['hugo@x.com'], cuentasAdminEmails: ['cta@x.com'], viewerEmails: ['ver@x.com', 'anciano@x.com'], cuentasVerEmails: ['anciano@x.com'] });
const S24 = fs.readFileSync(path.join(__dirname, '../../cuentas/S-24-S.pdf')).toString('base64');
let ok = 0, bad = 0; const check = (l, c, x) => { if (c) { ok++; console.log('  ✅', l); } else { bad++; console.log('  ❌', l, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };

(async () => {
  console.log('\nManifiesto e íconos');
  const man = JSON.parse(fs.readFileSync(path.join(__dirname, '../../cuentas/manifest-cuentas.json'), 'utf8'));
  check('nombre "Cuentas", abre solo, standalone', man.short_name === 'Cuentas' && man.start_url === './' && man.scope === './' && man.display === 'standalone');
  check('íconos 192, 512 y maskable', ['icon-192-cuentas.png', 'icon-512-cuentas.png', 'icon-512-maskable-cuentas.png'].every(f => man.icons.some(i => i.src === f) && fs.existsSync(path.join(__dirname, '../../cuentas', f))));
  check('el service worker guarda la app y el S-24', /cuentas\.js/.test(fs.readFileSync(path.join(__dirname, '../../cuentas/sw.js'), 'utf8')) && /S-24-S\.pdf/.test(fs.readFileSync(path.join(__dirname, '../../cuentas/sw.js'), 'utf8')));

  const b = await launch();
  async function open(email, store, code) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const pd = process.env.PDFLIB_DIR;
    if (pd) await ctx.route(/pdf-lib\.min\.js/, r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(pd, 'pdf-lib.min.js')) }));
    await ctx.addInitScript(({ store, email, mock, s24, code }) => {
      if (code) localStorage.setItem('kh-access-code', code);
      window.__store = store;
      eval('(' + mock + ')')(store, email);
      const user = email ? { email, getIdToken: async () => 't' } : null;
      Object.assign(window.firebase, { apps: [], initializeApp() { this.apps.push(1); },
        auth: Object.assign(() => ({ onAuthStateChanged: (cb) => setTimeout(() => cb(user), 0), isSignInWithEmailLink: () => false, getRedirectResult: () => Promise.resolve(), signOut: () => { window.__salio = true; } }), { GoogleAuthProvider: function () {} }) });
      const f0 = window.fetch;
      window.fetch = (u, o) => (/S-24-S\.pdf$/.test(String(u)) ? Promise.resolve(new Response(Uint8Array.from(atob(s24), c => c.charCodeAt(0)), { status: 200 })) : f0(u, o));
    }, { store, email, mock: installMock.toString(), s24: S24, code });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(APP); await p.waitForTimeout(600);
    await p.evaluate(() => { if (window.__cuentas) { __cuentas.month = '2026-12'; cuentasRender(); } });
    return p;
  }
  const visible = (p, id) => p.evaluate((id) => !document.getElementById(id).classList.contains('hidden'), id);
  const store = { docs: { 'congregations/C': JSON.parse(JSON.stringify(data)) }, writes: [], uploads: [] };

  console.log('\nSin sesión');
  let p = await open(null, store, 'C');
  check('pide entrar (Google o link al correo)', await visible(p, 'cxLogin') && !(await visible(p, 'panel-cuentas')));
  await p.context().close();

  console.log('\nAdmin de Cuentas');
  p = await open('cta@x.com', store, 'C');
  check('entra directo a Cuentas, con el nombre de la congregación', await visible(p, 'panel-cuentas') && await p.evaluate(() => $('cxCong').textContent === 'San Agustín' && currentUserRole === 'cuentas'));
  check('puede cargar', await p.evaluate(() => !!$('ctNuevaDon')));
  check('no muestra el aviso de "app aparte" (ya está en ella)', await p.evaluate(() => !/app aparte/.test($('cuentasRoot').innerText)));
  await p.click('#ctNuevaDon'); await p.waitForTimeout(150);
  await p.fill('#ctFecha', '2026-12-20'); await p.fill('#ctOm', '1000'); await p.fill('#ctPor', 'Martín Ruiz');
  const box = await p.locator('.ct-pad canvas').boundingBox();
  await p.mouse.move(box.x + 30, box.y + 50); await p.mouse.down(); for (let i = 1; i < 8; i++) await p.mouse.move(box.x + 30 + i * 25, box.y + 50 + (i % 2 ? -20 : 20)); await p.mouse.up();
  await p.click('#ctSave'); await p.waitForTimeout(300);
  check('carga un registro (con el nombre escrito: Martín Ruiz)', await p.evaluate(() => Object.values(window.__store.docs).some(d => d && d.estado === 'pendiente' && d.rellenado && d.rellenado.pubId === 'p1' && d.creadoPor === 'cta@x.com')));
  const id = await p.evaluate(() => Object.keys(window.__store.docs).find(k => k.includes('/cuentas/')).split('/').pop());
  const n = await p.evaluate(async (id) => (await cuentasPdf(id)).length, id);
  check('genera el S-24 desde la app aparte', n > 20000, n);
  await p.screenshot({ path: path.join(__dirname, 'capturas', '39-app-cuentas.png') });
  check('sin errores', !p.errs.length, p.errs);
  Object.assign(store.docs, await p.evaluate(() => window.__store.docs));
  await p.context().close();

  console.log('\nAnciano ("Ver Cuentas") y Super Admin');
  p = await open('anciano@x.com', store, 'C');
  check('el anciano entra, ve el registro y no carga', await visible(p, 'panel-cuentas') && await p.evaluate(() => currentUserRole === 'cuentasver' && document.querySelectorAll('[data-ct]').length === 1 && !$('ctNuevaDon')));
  await p.context().close();
  p = await open('hugo@x.com', store, 'C');
  check('el Super Admin entra', await visible(p, 'panel-cuentas') && await p.evaluate(() => currentUserRole === 'super'));
  await p.context().close();

  console.log('\nQuién no');
  p = await open('ver@x.com', store, 'C');
  check('un hermano con "Solo ver": "No tenés acceso a Cuentas" y puede salir', await visible(p, 'cxNo') && !(await visible(p, 'panel-cuentas')));
  await p.click('#cxNoSalir'); await p.waitForTimeout(100);
  check('"Entrar con otro email" cierra la sesión', await p.evaluate(() => window.__salio === true));
  await p.context().close();
  p = await open('cta@x.com', store, null);
  check('sin código guardado, lo pide', await visible(p, 'cxCodeBox'));
  await p.fill('#cxCode', 'xx'); await p.click('#cxCodeOk'); await p.waitForTimeout(200);
  check('un código que no existe avisa', await p.evaluate(() => /No existe/.test($('cxCodeErr').textContent)));
  await p.fill('#cxCode', 'c'); await p.click('#cxCodeOk'); await p.waitForTimeout(300);
  check('con el código bien, entra y lo recuerda', await visible(p, 'panel-cuentas') && await p.evaluate(() => localStorage.getItem('kh-access-code') === 'C'));
  check('sin errores', !p.errs.length, p.errs);
  await p.context().close();

  await b.close();
  console.log(`\n${ok} OK, ${bad} fallaron`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); console.log(`\n${ok} OK, ${bad + 1} fallaron`); process.exitCode = 1; });
