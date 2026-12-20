// Cambio de día u horario a partir de una fecha (Ajustes → Congregación): el fin de semana pasa del
// sábado 18:30 al domingo 09:30 desde el 1 de enero de 2027. Las reuniones de antes conservan su día;
// desde esa fecha, la tira, el título, el calendario y la semana especial usan el horario nuevo.
const { launch, FILE, SHOTS, fixture } = require('./_helper');
const C = require('../../salon-core.js');
const data = fixture();
Object.assign(data.settings, { congregationName: 'San Agustín', weekdaySemana: 4, weekdayFinde: 6, meetingTimeSemana: '20:00', meetingTimeFinde: '18:30' });
let ok = 0, bad = 0; const check = (l, c, x) => { if (c) { ok++; console.log('  ✅', l); } else { bad++; console.log('  ❌', l, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };

(async () => {
  console.log('\nsalon-core: horarioDe');
  const st = Object.assign({}, data.settings, { cambiosHorario: [{ id: 'a', desde: '2027-01-01', finde: { dia: 0, hora: '09:30' } }] });
  check('sábado 26/12 a las 18:30 (antes del cambio)', C.reunionDe({}, '2026-12-21', 'finde', st).fecha === '2026-12-26' && C.reunionDe({}, '2026-12-21', 'finde', st).hora === '18:30');
  check('domingo 3/1 a las 09:30 (primera con el horario nuevo)', C.reunionDe({}, '2026-12-28', 'finde', st).fecha === '2027-01-03' && C.reunionDe({}, '2026-12-28', 'finde', st).hora === '09:30');
  check('el historial no cambia (octubre sigue el sábado)', C.reunionDe({}, '2026-10-05', 'finde', st).fecha === '2026-10-10');

  console.log('\nEditor: programar el cambio en Ajustes');
  const b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript((d) => { if (!sessionStorage.getItem('__ini')) { localStorage.setItem('kh-schedule-data-v2', JSON.stringify(d)); sessionStorage.setItem('__ini', '1'); } }, data);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(FILE); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden')));
  await p.evaluate(() => { const x = [...document.querySelectorAll('[data-tab="ajustes"]')].find(y => y.offsetParent); x && x.click(); });
  await p.evaluate(() => { $('congCard').open = true; }); await p.waitForTimeout(150);
  check('sin cambios: botón "Programar un cambio de día u horario"', await p.isVisible('#hcAddBtn'));
  await p.click('#hcAddBtn'); await p.waitForTimeout(150);
  const m0 = await p.evaluate(() => ({ desde: $('hcDesde').value, fd: $('hcFinDia').value, fh: $('hcFinHora').value, sd: $('hcSemDia').value, aviso: $('hcAviso').checked, sum: $('hcSum').innerText }));
  check('la ventana empieza con el horario de ahora (jueves, sábado 18:30) y "Avisar" marcado', m0.fd === '6' && m0.fh === '18:30' && m0.sd === '4' && m0.aviso, m0);
  check('si no se cambia nada, lo dice', /no cambiaste nada/.test(m0.sum), m0.sum);
  await p.fill('#hcDesde', '2027-01-01'); await p.dispatchEvent('#hcDesde', 'change');
  await p.selectOption('#hcFinDia', '0');
  await p.fill('#hcFinHora', '09:30'); await p.dispatchEvent('#hcFinHora', 'change');
  const sum = await p.evaluate(() => $('hcSum').innerText.replace(/\s+/g, ' '));
  check('el resumen: última el sábado 26 de diciembre 18:30, primera el domingo 3 de enero 09:30', /sábado, 26 de diciembre, 18:30/.test(sum) && /domingo, 3 de enero, 09:30/.test(sum), sum);
  await p.screenshot({ path: SHOTS + '/36-modal.png' });
  await p.click('#hcSave'); await p.waitForTimeout(250);
  const ch = await p.evaluate(() => data.settings.cambiosHorario);
  check('se guarda solo lo que cambia: { desde, finde: { dia: 0, hora: 09:30 }, aviso }', ch.length === 1 && ch[0].desde === '2027-01-01' && JSON.stringify(ch[0].finde) === '{"dia":0,"hora":"09:30"}' && !ch[0].semana && ch[0].aviso === true, ch);
  check('Ajustes de antes quedan iguales (sábado 18:30)', await p.evaluate(() => data.settings.weekdayFinde === 6 && data.settings.meetingTimeFinde === '18:30'));
  const card = await p.evaluate(() => $('horarioCambiosBox').innerText.replace(/\s+/g, ' '));
  check('recuadro "Cambio programado desde el 1 de enero de 2027" con sábado 18:30 → domingo 09:30', /Cambio programado/.test(card) && /1 de enero de 2027/.test(card) && /Sábado 18:30 → Domingo 09:30/.test(card) && /domingo, 3 de enero, 09:30/.test(card), card);
  await p.screenshot({ path: SHOTS + '/36-ajustes.png', fullPage: true });

  console.log('\nLa tira y el título siguen al horario nuevo');
  await p.evaluate(() => { const x = [...document.querySelectorAll('[data-tab="programa"]')].find(y => y.offsetParent); x && x.click(); });
  await p.evaluate(() => goToMeeting('2027-01-03', 'finde')); await p.waitForTimeout(200);
  const t1 = await p.evaluate(() => ({ t: $('meetingTitle').textContent, h: $('meetingTime').textContent, tag: (document.querySelector('[data-ms-date="2027-01-03"] .ms-esp') || {}).textContent, sab: !!document.querySelector('[data-ms-date="2027-01-02"]') }));
  check('domingo 3 a las 09:30, marcado "📅 NUEVO" en la tira (y no hay sábado 2)', /^Domingo 3/.test(t1.t) && t1.h === '09:30' && /NUEVO/.test(t1.tag || '') && !t1.sab, t1);
  await p.evaluate(() => goToMeeting('2027-01-10', 'finde')); await p.waitForTimeout(150);
  check('el domingo 10 ya sin marca', await p.evaluate(() => !document.querySelector('[data-ms-date="2027-01-10"] .ms-esp')));
  await p.evaluate(() => goToMeeting('2026-12-26', 'finde')); await p.waitForTimeout(150);
  check('el sábado 26 de diciembre sigue igual, a las 18:30', await p.evaluate(() => /^Sábado 26/.test($('meetingTitle').textContent) && $('meetingTime').textContent === '18:30'));

  console.log('\nSemana especial encima del horario nuevo');
  await p.evaluate(() => goToMeeting('2027-01-17', 'finde')); await p.waitForTimeout(150);
  await p.click('#espAddBtn'); await p.waitForTimeout(150);
  await p.click('[data-esp-tipo="cambio"]'); await p.waitForTimeout(100);
  const em = await p.evaluate(() => ({ fd: $('espFinDia').value, fh: $('espFinHora').value, txt: $('espFinDia').selectedOptions[0].textContent }));
  check('la ventana parte del domingo 17 a las 09:30 (igual)', em.fd === '0' && em.fh === '09:30' && /Domingo 17 \(igual\)/.test(em.txt), em);
  await p.selectOption('#espFinDia', '6'); await p.click('#espSave'); await p.waitForTimeout(200);
  const e1 = await p.evaluate(() => data.weeks['2027-01-11'].especial);
  check('mover ese domingo al sábado 16 guarda solo el día', JSON.stringify(e1) === JSON.stringify({ tipo: 'cambio', finde: { dia: 6 } }), e1);
  check('la tira muestra el sábado 16', await p.evaluate(() => !!document.querySelector('[data-ms-date="2027-01-16"][data-ms-type="finde"]')));

  console.log('\nCambiar y quitar');
  await p.evaluate(() => { const x = [...document.querySelectorAll('[data-tab="ajustes"]')].find(y => y.offsetParent); x && x.click(); $('congCard').open = true; }); await p.waitForTimeout(150);
  await p.click('[data-hc-edit]'); await p.waitForTimeout(150);
  const ed = await p.evaluate(() => ({ desde: $('hcDesde').value, fd: $('hcFinDia').value, fh: $('hcFinHora').value }));
  check('"Cambiar" abre con lo guardado', ed.desde === '2027-01-01' && ed.fd === '0' && ed.fh === '09:30', ed);
  await p.fill('#hcFinHora', '10:00'); await p.click('#hcSave'); await p.waitForTimeout(200);
  check('se actualiza a las 10:00 (sigue habiendo uno solo)', await p.evaluate(() => data.settings.cambiosHorario.length === 1 && data.settings.cambiosHorario[0].finde.hora === '10:00'));
  await p.click('[data-hc-del]'); await p.waitForTimeout(200);
  check('"Quitar" lo borra y vuelve el botón', await p.evaluate(() => !data.settings.cambiosHorario.length) && await p.isVisible('#hcAddBtn'));
  check('sin errores en la página', errs.length === 0, errs);
  await b.close();
  console.log(`\n${ok} OK, ${bad} fallaron`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); console.log(`\n${ok} OK, ${bad + 1} fallaron`); process.exitCode = 1; });
