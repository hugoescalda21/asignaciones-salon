/**
 * Lógica pura de las funciones en la nube (sin Firebase): se puede probar con
 * `npm test` sin conexión ni credenciales.
 */
const crypto = require('crypto');

const PROGRAM_SIMPLE_FIELDS = [
  'presidente', 'oracionInicial', 'oracionFinal', 'consejeroAux',
  'tesoros', 'perlas', 'lectura', 'lecturaAux',
  'estudioConductor', 'estudioLector',
  'oradorPublico', 'atalayaConductor', 'atalayaLector'
];

const ROLES_MAP = {
  presidente: 'Presidente',
  oracionInicial: 'Oración Inicial',
  oracionFinal: 'Oración Final',
  consejeroAux: 'Consejero Auxiliar',
  tesoros: 'Tesoros de la Biblia',
  perlas: 'Perlas escondidas',
  lectura: 'Lectura de la Biblia',
  lecturaAux: 'Lectura de la Biblia (Aux)',
  estudioConductor: 'Conductor Estudio Bíblico',
  estudioLector: 'Lector Estudio Bíblico',
  oradorPublico: 'Discurso Público',
  atalayaConductor: 'Conductor de La Atalaya',
  atalayaLector: 'Lector de La Atalaya',
  // Equipo técnico — las claves son las que guarda la app (sonido, video,
  // mic1, mic2..., plataforma, usher1..., cronometrista) y los nombres, los
  // que ve la persona en la app.
  sonido: 'Consola de audio',
  video: 'Video y Zoom',
  plataforma: 'Acomodador de plataforma',
  cronometrista: 'Cronometrista',
  estudiante: 'Asignación Estudiantil',
  ayudante: 'Ayudante',
  estudianteAux: 'Asig. Estudiantil (Aux)',
  ayudanteAux: 'Ayudante (Aux)',
  presentador: 'Nuestra Vida Cristiana'
};

// Micrófonos y acomodadores tienen cantidad configurable (mic1, mic2, ...,
// usher1, usher2, ...), así que se arma el nombre a partir del número.
function roleLabel(key) {
  if (ROLES_MAP[key]) return ROLES_MAP[key];
  let m = /^mic(\d+)$/.exec(key);
  if (m) return 'Micrófono de pasillo ' + m[1];
  m = /^usher(\d+)$/.exec(key);
  if (m) return 'Acomodador ' + m[1];
  return 'Asignación';
}

function collectNewlyAssignedIds(beforeWeek, afterWeek, meetingType, monday) {
  const assignmentsByPub = {};
  
  function addAssignment(id, label) {
    if (!id) return;
    if (!assignmentsByPub[id]) assignmentsByPub[id] = [];
    assignmentsByPub[id].push({ label, meetingType, monday });
  }

  const beforeRoles = (beforeWeek && beforeWeek.roles) || {};
  const afterRoles = (afterWeek && afterWeek.roles) || {};
  Object.keys(afterRoles).forEach((roleKey) => {
    const id = afterRoles[roleKey];
    if (id && beforeRoles[roleKey] !== id) {
      addAssignment(id, roleLabel(roleKey));
    }
  });

  const beforeProgram = (beforeWeek && beforeWeek.program) || {};
  const afterProgram = (afterWeek && afterWeek.program) || {};

  PROGRAM_SIMPLE_FIELDS.forEach((field) => {
    const id = afterProgram[field];
    if (id && beforeProgram[field] !== id) {
      addAssignment(id, ROLES_MAP[field] || 'Asignación');
    }
  });

  (afterProgram.estudiantes || []).forEach((student, i) => {
    const beforeStudent = (beforeProgram.estudiantes || [])[i] || {};
    ['estudiante', 'ayudante', 'estudianteAux', 'ayudanteAux'].forEach((sub) => {
      const id = student[sub];
      if (id && beforeStudent[sub] !== id) {
        addAssignment(id, ROLES_MAP[sub] || 'Asignación');
      }
    });
  });

  (afterProgram.vidaCristiana || []).forEach((entry, i) => {
    const beforeEntry = (beforeProgram.vidaCristiana || [])[i] || {};
    const id = entry.presentador;
    if (id && beforeEntry.presentador !== id) {
      addAssignment(id, ROLES_MAP.presentador || 'Nuestra Vida Cristiana');
    }
  });

  return assignmentsByPub;
}

function avisoPreview(text, max) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t;
}

// Anuncios nuevos de un guardado: los que no estaban antes, con "Avisar por
// notificación" marcado y que todavía no vencieron.
function selectNewAvisos(before, after, nowMs) {
  const beforeIds = new Set(((before && before.anuncios) || []).map((a) => a && a.id));
  return ((after && after.anuncios) || []).filter((a) =>
    a && a.id && !beforeIds.has(a.id) && a.notify === true &&
    !(a.expiresIso && new Date(a.expiresIso).getTime() < nowMs));
}

// Compone el título y cuerpo de la notificación push de anuncios nuevos. Si el
// anuncio tiene título (campo opcional), se usa como título de la notificación.
function notificationForNewAvisos(nuevos) {
  const first = nuevos[0];
  if (nuevos.length === 1) {
    const title = first.title
      ? '📢 ' + first.title
      : '📢 Nuevo anuncio' + (first.attachmentUrl ? ' · 📎 con archivo adjunto' : '');
    const body = avisoPreview(first.text, 90) || 'Toca para ver el archivo adjunto.';
    return { title, body };
  }
  return {
    title: `📢 ${nuevos.length} nuevos anuncios`,
    body: avisoPreview(first.text, 90) || 'Toca para verlos.'
  };
}

// Recordatorios ("Recordar 1 / 3 días antes"): valida lo que manda el celular.
const REMINDER_DAYS = { 'remind-1d': 1, 'remind-3d': 3 };
function validateReminder(action, payload, now) {
  const daysBefore = REMINDER_DAYS[action];
  if (!daysBefore) return { ok: false, error: 'Acción no válida' };
  if (!payload || typeof payload !== 'object') return { ok: false, error: 'Datos no válidos' };
  const { token, code, pubId, meetingDateIso } = payload;
  if (typeof token !== 'string' || token.length < 20 || token.length > 4096) return { ok: false, error: 'Token no válido' };
  if (typeof code !== 'string' || !/^[A-Z0-9]{3,40}$/.test(code)) return { ok: false, error: 'Código no válido' };
  if (typeof pubId !== 'string' || !pubId || pubId.length > 100) return { ok: false, error: 'Publicador no válido' };
  const meeting = typeof meetingDateIso === 'string' ? new Date(meetingDateIso) : null;
  if (!meeting || isNaN(meeting.getTime())) return { ok: false, error: 'Fecha no válida' };
  const diffDays = (meeting.getTime() - now.getTime()) / 86400000;
  if (diffDays < -1 || diffDays > 120) return { ok: false, error: 'Fecha fuera de rango' };
  const remindAt = new Date(meeting.getTime());
  remindAt.setUTCDate(remindAt.getUTCDate() - daysBefore);
  remindAt.setUTCHours(8, 0, 0, 0);
  return { ok: true, value: { token, code, pubId, meetingDateIso: meeting.toISOString(), daysBefore, remindAtIso: remindAt.toISOString() } };
}
// Mismo recordatorio (celular + reunión + anticipación) = mismo documento: repetir el toque no duplica.
function reminderDocId(token, meetingDateIso, daysBefore) {
  return crypto.createHash('sha256').update([token, meetingDateIso, daysBefore].join('|')).digest('hex').slice(0, 40);
}

// ---------------------------------------------------------------------------
// Recordatorios automáticos (el día anterior / a la mañana / unas horas antes)
// ---------------------------------------------------------------------------
// Argentina no usa horario de verano: UTC-3 fijo.
const AR_OFFSET_MIN = -180;
const DAY_BEFORE_AT = 20 * 60;   // 20:00
const MORNING_AT = 8 * 60;       // 08:00
const DEFAULT_REMINDER_PREFS = { dayBefore: true, morning: false, hoursBefore: 0 };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// Fecha (AAAA-MM-DD) y minutos desde la medianoche, en hora argentina.
function arParts(date) {
  const t = new Date(date.getTime() + AR_OFFSET_MIN * 60000);
  return { dateIso: t.toISOString().slice(0, 10), minutes: t.getUTCHours() * 60 + t.getUTCMinutes() };
}
function addDaysIso(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
// "19:30" -> 1170. Cualquier otra cosa -> null.
function parseHHMM(v) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(v || ''));
  if (!m) return null;
  const h = +m[1], mi = +m[2];
  return h < 24 && mi < 60 ? h * 60 + mi : null;
}
function fmtHHMM(min) { return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }

// Mismo cálculo que ver.html (dateForType): lunes de la semana + día configurado.
// Con weeks, sigue a una semana especial (visita del superintendente, asamblea…): ver salon-core.js → reunionDe.
function meetingDateFor(monday, type, settings, weeks) {
  if (weeks) return SC.reunionDe(weeks, monday, type, settings).fecha;
  const dow = SC.horarioDe(settings, monday, type).dia;   // con un cambio de día programado en Ajustes, si ya empezó
  return addDaysIso(monday, (dow - 1 + 7) % 7);
}
function meetingTimeFor(type, settings, weeks, monday) {
  if (weeks && monday) return parseHHMM(SC.reunionDe(weeks, monday, type, settings).hora);
  if (monday) return parseHHMM(SC.horarioDe(settings, monday, type).hora);
  const s = settings || {};
  return parseHHMM(type === 'semana' ? s.meetingTimeSemana : s.meetingTimeFinde);
}

// Qué le toca a un hermano en una reunión (equipo técnico + programa), con los
// mismos nombres que ve en la app.
function assignmentLabels(week, type, settings, pubId, esp) {
  const vis = !!(esp && esp.tipo === 'visita');   // en la visita no hay discurso público de acá ni Estudio bíblico
  const out = [];
  if (!week || !pubId) return out;
  const s = settings || {};
  const roles = week.roles || {};
  const keys = ['sonido', 'video'];
  for (let i = 1; i <= (s.micCount || 2); i++) keys.push('mic' + i);
  keys.push('plataforma');
  for (let i = 1; i <= (s.usherCount || 2); i++) keys.push('usher' + i);
  if (type !== 'finde') keys.push('cronometrista');
  keys.forEach((k) => { if (roles[k] === pubId) out.push(roleLabel(k)); });

  const p = week.program;
  if (!p) return out;
  const chk = (id, label) => { if (id === pubId) out.push(label); };
  const chkPair = (a, b, label) => { if (a === pubId || b === pubId) out.push(label); };
  chk(p.presidente, 'Presidente');
  chk(p.oracionInicial, 'Oración inicial');
  if (type === 'finde') {
    if (!vis) chk(p.oradorPublico, 'Discurso público');
    chk(p.atalayaConductor, 'Atalaya — Conductor');
    chk(p.atalayaLector, 'Atalaya — Lector');
    chk(p.oracionFinal, 'Oración final');
    return out;
  }
  chk(p.consejeroAux, 'Consejero sala aux.');
  chk(p.tesoros, 'Tesoros de la Biblia');
  chk(p.perlas, 'Perlas escondidas');
  chk(p.lectura, 'Lectura de la Biblia');
  chk(p.lecturaAux, 'Lectura (sala auxiliar)');
  (p.estudiantes || []).forEach((st) => {
    if (!st) return;
    const base = st.tema || 'Seamos mejores maestros';
    chkPair(st.estudiante, st.ayudante, base);
    chkPair(st.estudianteAux, st.ayudanteAux, base + ' (sala aux.)');
  });
  (p.vidaCristiana || []).forEach((v) => { if (v) chk(v.presentador, v.tema || 'Nuestra Vida Cristiana'); });
  if (!vis) chkPair(p.estudioConductor, p.estudioLector, 'Estudio bíblico');
  chk(p.oracionFinal, 'Oración final');
  return out;
}

// Todas las asignaciones de un hermano en una fecha: [{ type, labels, timeMin }]
function assignmentsOnDate(cong, pubId, dateIso) {
  const settings = (cong && cong.settings) || {};
  const weeks = (cong && cong.weeks) || {};
  const out = [];
  ((cong && cong.__salon) || []).forEach((s) => {
    if (s.pubId === pubId && s.dateIso === dateIso) out.push({ type: 'salon', labels: [s.label], timeMin: s.timeMin });
  });
  ((cong && cong.__salidas) || []).forEach((s) => {
    if (s.pubId === pubId && s.dateIso === dateIso) out.push({ type: 'salida', labels: ['Conducir la salida' + (s.lugarName ? ' (' + s.lugarName + ')' : '')], timeMin: s.timeMin });
  });
  Object.keys(weeks).forEach((monday) => {
    ['semana', 'finde'].forEach((type) => {
      const week = weeks[monday] && weeks[monday][type];
      if (!week) return;
      const r = SC.reunionDe(weeks, monday, type, settings);
      if (r.sin || r.fecha !== dateIso) return;
      const labels = assignmentLabels(week, type, settings, pubId, r.especial);
      if (labels.length) out.push({ type, labels, timeMin: parseHHMM(r.hora) });
    });
  });
  return out;
}

function normalizeReminderPrefs(p) {
  const src = p && typeof p === 'object' ? p : {};
  const hb = Number(src.hoursBefore);
  return {
    dayBefore: typeof src.dayBefore === 'boolean' ? src.dayBefore : DEFAULT_REMINDER_PREFS.dayBefore,
    morning: typeof src.morning === 'boolean' ? src.morning : DEFAULT_REMINDER_PREFS.morning,
    hoursBefore: [1, 2, 3].includes(hb) ? hb : 0
  };
}

// Qué recordatorios le corresponden a un celular en esta franja de media hora.
// Se calcula siempre con los datos ACTUALES: si le sacaron la asignación, no se avisa.
function remindersDue(cong, sub, slotStart, slotMinutes) {
  const len = slotMinutes || 30;
  const prefs = normalizeReminderPrefs(sub && sub.reminderPrefs);
  const pubId = sub && sub.pubId;
  if (!pubId) return [];
  const { dateIso: today, minutes: now } = arParts(slotStart);
  const inSlot = (m) => m >= now && m < now + len;
  const due = [];

  if (prefs.hoursBefore) {
    assignmentsOnDate(cong, pubId, today).forEach((a) => {
      if (a.timeMin == null) return;
      const target = a.timeMin - prefs.hoursBefore * 60;
      if (target >= 0 && inSlot(target)) due.push({ kind: 'hours', dateIso: today, items: [a], hours: prefs.hoursBefore });
    });
  }
  if (prefs.morning && inSlot(MORNING_AT) && !due.some((d) => d.dateIso === today)) {
    const items = assignmentsOnDate(cong, pubId, today);
    if (items.length) due.push({ kind: 'morning', dateIso: today, items });
  }
  if (prefs.dayBefore && inSlot(DAY_BEFORE_AT)) {
    const tomorrow = addDaysIso(today, 1);
    const items = assignmentsOnDate(cong, pubId, tomorrow);
    if (items.length) due.push({ kind: 'dayBefore', dateIso: tomorrow, items });
  }
  return due;
}

// Texto de la notificación: dice qué asignación es y a qué hora.
function reminderMessage(due) {
  const labels = [];
  due.items.forEach((a) => a.labels.forEach((l) => { if (!labels.includes(l)) labels.push(l); }));
  const first = due.items[0];
  const time = first && first.timeMin != null ? fmtHHMM(first.timeMin) : '';
  const d = new Date(due.dateIso + 'T00:00:00Z');
  const dia = DIAS[d.getUTCDay()] + ' ' + d.getUTCDate();
  const reunion = first && first.type === 'salida' ? 'Salida al servicio' : first && first.type === 'salon' ? 'Salón del Reino' : first && first.type === 'finde' ? 'Reunión del fin de semana' : 'Reunión entre semana';
  const aLas = time ? ' a las ' + time : '';
  const n = labels.length;

  if (due.kind === 'hours') {
    const en = due.hours === 1 ? 'en 1 hora' : `en ${due.hours} horas`;
    return n === 1
      ? { title: `Hoy a las ${time}: ${labels[0]}`, body: `${reunion} · ${en}` }
      : { title: `Hoy a las ${time} tenés ${n} asignaciones`, body: `${labels.join(' · ')} — ${en}` };
  }
  const cuando = due.kind === 'dayBefore' ? 'Mañana' : 'Hoy';
  return n === 1
    ? { title: `${cuando}: ${labels[0]}`, body: `${reunion} · ${dia}${aLas}` }
    : { title: `${cuando} tenés ${n} asignaciones`, body: `${labels.join(' · ')} — ${dia}${aLas}` };
}

// Un mismo aviso (celular + tipo + fecha) se manda una sola vez.
function sentReminderId(token, kind, dateIso) {
  return crypto.createHash('sha256').update(['auto', token, kind, dateIso].join('|')).digest('hex').slice(0, 40);
}

/* ---------- Control de permisos por rol (función guardRoles) ----------
   Las reglas de Firestore no pueden revisar tan adentro del documento: para un Admin
   dejan cambiar "weeks" completo. Esta lógica mira, hoja por hoja, qué cambió dentro de
   las semanas y marca lo que no corresponde al rol de quien guardó, para deshacerlo. */
const ADMIN_FIELDS = { tecnico: 'tecnicoAdminEmails', acomodadores: 'acomodadoresAdminEmails', asignaciones: 'asignacionesAdminEmails' };
// Áreas que puede tocar un email: null = todo (Super Admin); [] = nada dentro de las semanas.
function roleAreasFor(settings, email) {
  const s = settings || {};
  const inList = (f) => Array.isArray(s[f]) && s[f].includes(email);
  if (!email) return [];
  if (inList('editorEmails') || !(s.editorEmails || []).length) return null;
  return Object.keys(ADMIN_FIELDS).filter(r => inList(ADMIN_FIELDS[r]));
}
function isPlainObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && typeof v.toDate !== 'function'; }
function isEmptyDeep(v) {
  if (v === null || v === undefined || v === '' || v === false) return true;
  if (Array.isArray(v)) return v.every(isEmptyDeep);
  if (isPlainObj(v)) return Object.keys(v).every(k => isEmptyDeep(v[k]));
  return false;
}
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (isPlainObj(v)) return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
// Hojas de un objeto: { 'a\u0000b': valor }. Las listas son hojas; los objetos vacíos no cuentan.
function leaves(obj, prefix, out) {
  out = out || {};
  Object.keys(obj || {}).forEach((k) => {
    const path = prefix.concat(k);
    const v = obj[k];
    if (isPlainObj(v)) leaves(v, path, out);
    else out[path.join('\u0000')] = { path, v };
  });
  return out;
}
// ¿A qué área pertenece una hoja de weeks? [monday, type, campo, ...]
function weekLeafArea(path) {
  if (path[1] === 'especial') return 'asignaciones';   // la semana especial (visita, asamblea…) la carga quien hace el Programa
  const field = path[2], key = path[3];
  if (field === 'roles') return /^usher/.test(key || '') ? 'acomodadores' : 'tecnico';
  if (field === 'program') return 'asignaciones';
  return null;   // excluded, topic y lo que no es de un área: cualquiera de los Admin
}
// Cambios dentro de "weeks" que no le corresponden a esas áreas.
// Devuelve [{ path, before, after, area }] con path relativo a weeks.
function disallowedWeekChanges(beforeWeeks, afterWeeks, areas) {
  if (areas === null) return [];
  const a = leaves(beforeWeeks || {}, []), b = leaves(afterWeeks || {}, []);
  const keys = new Set(Object.keys(a).concat(Object.keys(b)));
  const out = [];
  keys.forEach((k) => {
    const before = a[k] ? a[k].v : undefined, after = b[k] ? b[k].v : undefined;
    if (canon(before) === canon(after)) return;
    if (isEmptyDeep(before) && isEmptyDeep(after)) return;   // p. ej. una semana nueva, en blanco
    const path = (a[k] || b[k]).path;
    const area = weekLeafArea(path);
    if (area && !areas.includes(area)) out.push({ path, before, after, area });
  });
  return out;
}
const AREA_LABEL = { tecnico: 'Equipo técnico', acomodadores: 'Acomodadores', asignaciones: 'Programa' };
function guardSummary(email, changes) {
  const byMeeting = {};
  changes.forEach((c) => {
    const k = c.path[0] + ' ' + (c.path[1] === 'finde' ? 'fin de semana' : 'entre semana');
    (byMeeting[k] = byMeeting[k] || new Set()).add(AREA_LABEL[c.area] || c.area);
  });
  const partes = Object.keys(byMeeting).sort().map(k => `${[...byMeeting[k]].join(' y ')} (semana del ${k})`);
  return `${email} cambió ${partes.join(', ')}, que no corresponde a su rol. Se deshizo automáticamente.`;
}

// Aviso al Super Admin cuando alguien pide acceso (si hay varios pendientes, se agrupan).
function accessRequestMessage(name, pending) {
  const n = Math.max(1, pending || 1);
  const who = String(name || 'Alguien').trim().slice(0, 60) || 'Alguien';
  if (n === 1) return { title: 'Nueva solicitud de acceso', body: `${who} quiere entrar a la app. Tocá para aprobarla.` };
  return { title: `${n} solicitudes de acceso`, body: `${who} y ${n - 1 === 1 ? 'otra persona esperan' : (n - 1) + ' personas más esperan'} tu aprobación.` };
}

/* ---------- Salidas al servicio (congregations/{código}/salidas/{grupo}) ---------- */
function mondayOfIsoLib(iso) { const d = new Date(iso + 'T12:00:00Z'); const w = d.getUTCDay(); return addDaysIso(iso, w === 0 ? -6 : 1 - w); }
// Las salidas de una semana de un documento de grupo, con los cambios de esa semana.
function salidaInstances(doc, monday) {
  const out = [];
  const sem = ((doc && doc.semanas) || {})[monday] || {};
  const cambios = sem.cambios || {};
  Object.values((doc && doc.plantilla) || {}).forEach((p) => {
    if (!p || !p.id || (p.desde && p.desde > monday)) return;
    const c = cambios[p.id] || {};
    out.push({ id: p.id, dateIso: addDaysIso(monday, (p.dia || 1) - 1), hora: p.hora || '', lugar: p.lugar || '',
      conductor: c.conductor !== undefined ? c.conductor : (p.conductor || null), cancelada: !!c.cancelada });
  });
  Object.values(sem.extra || {}).forEach((x) => {
    if (x && x.id) out.push({ id: x.id, dateIso: addDaysIso(monday, (x.dia || 1) - 1), hora: x.hora || '', lugar: x.lugar || '', conductor: x.conductor || null, cancelada: false });
  });
  return out;
}
// Salidas que conduce cada hermano entre dos fechas: [{ pubId, dateIso, timeMin, lugar }].
function conductorAssignments(salidasDocs, fromIso, toIso) {
  const out = [];
  Object.keys(salidasDocs || {}).forEach((gid) => {
    for (let m = mondayOfIsoLib(fromIso); m <= toIso; m = addDaysIso(m, 7)) {
      salidaInstances(salidasDocs[gid], m).forEach((s) => {
        if (s.conductor && !s.cancelada && s.dateIso >= fromIso && s.dateIso <= toIso) out.push({ pubId: s.conductor, dateIso: s.dateIso, timeMin: parseHHMM(s.hora), lugar: s.lugar, gid, id: s.id });
      });
    }
  });
  return out;
}
// Conductores nuevos en un guardado de salidas (para avisarles): los que antes no estaban en esa salida y fecha.
function newConductors(beforeDoc, afterDoc, todayIso, days) {
  const to = addDaysIso(todayIso, days || 56);
  const key = (a) => `${a.id}|${a.dateIso}|${a.pubId}`;
  const before = new Set(conductorAssignments({ g: beforeDoc || {} }, todayIso, to).map(key));
  const seen = new Set();
  return conductorAssignments({ g: afterDoc || {} }, todayIso, to).filter((a) => {
    if (before.has(key(a))) return false;
    if (seen.has(a.pubId)) return false;   // uno por hermano (el primero que viene)
    seen.add(a.pubId); return true;
  }).sort((a, b) => a.dateIso.localeCompare(b.dateIso));
}
function conductorMessage(first, pubFirstName, lugarName) {
  const d = new Date(first.dateIso + 'T00:00:00Z');
  const dia = DIAS[d.getUTCDay()] + ' ' + d.getUTCDate();
  const hora = first.timeMin != null ? ' · ' + fmtHHMM(first.timeMin) : '';
  return { title: `${pubFirstName ? 'Hola ' + pubFirstName + ', conducís' : 'Conducís'} la salida del ${dia}`, body: `${lugarName || 'Salida al servicio'}${hora}` };
}
// Territorios recién asignados (a un hermano o a un grupo) en un guardado de terr/territorios.
function newTerritoryAssignments(beforeList, afterList) {
  const out = [];
  Object.keys(afterList || {}).forEach((id) => {
    const a = afterList[id] && afterList[id].asignado;
    const b = beforeList && beforeList[id] && beforeList[id].asignado;
    if (!a || !a.id) return;
    if (b && b.id === a.id && b.tipo === a.tipo && b.desde === a.desde) return;
    out.push({ id, num: afterList[id].num, nombre: afterList[id].nombre || '', tipo: a.tipo, to: a.id });
  });
  return out;
}

/* ---------- Copias de seguridad ----------
   Una copia es un JSON con el documento de la congregación y sus colecciones de
   territorios y salidas. Se guardan en Storage: backups/{código}/{fecha}_{hora}-{tipo}.json
   (tipo: auto | manual | previa, la que se hace antes de restaurar). */
const BACKUP_SUBS = ['terr', 'salidas', 'terminados'];
const SALON_SUBS = ['salon', 'salonAnotados', 'salonFichas'];   // se restauran aparte ("Salón")
const ALL_SUBS = BACKUP_SUBS.concat(SALON_SUBS);
const BACKUP_KINDS = { auto: 'Automática', manual: 'Manual', previa: 'Antes de restaurar' };
function backupName(code, when, kind) {
  const p = arParts(when);
  const hhmm = String(Math.floor(p.minutes / 60)).padStart(2, '0') + String(p.minutes % 60).padStart(2, '0');
  return `backups/${code}/${p.dateIso}_${hhmm}-${BACKUP_KINDS[kind] ? kind : 'manual'}.json`;
}
function parseBackupName(name) {
  const m = String(name || '').match(/(?:^|\/)(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})-(auto|manual|previa)\.json$/);
  if (!m) return null;
  return { file: name.split('/').pop(), dateIso: m[1], time: `${m[2]}:${m[3]}`, kind: m[4], label: BACKUP_KINDS[m[4]] };
}
function buildBackup(code, main, subs, when) {
  const out = { app: 'asignaciones-salon', version: 1, code, createdAt: when.toISOString(), main: main || {} };
  ALL_SUBS.forEach((c) => { out[c] = (subs && subs[c]) || {}; });
  return out;
}
// Qué copias borrar: se guardan todas las de las últimas 8 semanas; de ahí hasta un año,
// solo la primera automática de cada mes; más viejas, ninguna.
function backupsToPrune(names, todayIso) {
  const today = Date.parse(todayIso + 'T00:00:00Z');
  const items = names.map(n => ({ n, b: parseBackupName(n) })).filter(x => x.b)
    .map(x => Object.assign(x, { age: Math.round((today - Date.parse(x.b.dateIso + 'T00:00:00Z')) / 86400000) }))
    .sort((a, b) => a.n.localeCompare(b.n));
  const firstOfMonth = new Set();
  const seen = new Set();
  items.forEach((x) => { const mk = x.b.dateIso.slice(0, 7); if (x.b.kind === 'auto' && !seen.has(mk)) { seen.add(mk); firstOfMonth.add(x.n); } });
  return items.filter(x => !(x.age <= 56 || (x.age <= 366 && firstOfMonth.has(x.n)))).map(x => x.n);
}
// Qué escribir para restaurar. parts: ['programa'] y/o ['territorios'].
// current: { terr: [ids], salidas: [ids], terminados: [ids] } — lo que hay ahora (lo que no está en la copia se borra).
// Quien restaura sigue siendo Super Admin aunque en la copia no lo fuera.
function restorePlan(backup, parts, current, email, nowIso) {
  const plan = { main: null, docs: [] };
  if (!backup || !backup.main) throw new Error('La copia no es válida');
  if (parts.includes('programa')) {
    const main = JSON.parse(JSON.stringify(backup.main));
    main.settings = main.settings || {};
    const eds = (main.settings.editorEmails || []).map(String);
    if (email && !eds.map(e => e.toLowerCase()).includes(String(email).toLowerCase())) eds.push(email);
    main.settings.editorEmails = eds;
    delete main._guard;
    main._restoredAt = nowIso;
    plan.main = main;
  }
  const restoreSubs = (list) => list.forEach((c) => {
    const want = backup[c] || {};
    Object.keys(want).forEach((id) => plan.docs.push({ col: c, id, data: Object.assign({}, want[id], { _restoredAt: nowIso }) }));
    ((current && current[c]) || []).filter(id => !(id in want)).forEach((id) => plan.docs.push({ col: c, id, data: null }));
  });
  if (parts.includes('territorios')) restoreSubs(BACKUP_SUBS);
  // Las copias viejas (de antes del Salón) no traen esta parte: no se toca nada.
  if (parts.includes('salon') && SALON_SUBS.some(c => c in backup)) restoreSubs(SALON_SUBS);
  return plan;
}
/* ---------- Salón: avisos y recordatorios ---------- */
const SC = require('./salon-core');
// Lo que tiene cada hermano en el Salón entre dos fechas (para los recordatorios): [{ pubId, dateIso, timeMin, label }]
function salonAssignments(cong, trabajos, anotados, limpieza, grupos, fromIso, toIso, externos) {
  const out = [];
  // Voluntarios del salón de otra congregación (entran a la vista con su email): sus trabajos también tienen recordatorio.
  Object.values(externos || {}).filter((x) => x && x.id && (x.vol || x.comite) && x.email).forEach((x) => {
    SC.asignacionesSalon('x:' + x.id, trabajos, anotados, null, null, null, fromIso, toIso).forEach((a) => {
      out.push({ pubId: 'x:' + x.id, dateIso: a.fecha, timeMin: a.hora ? parseHHMM(a.hora) : null, label: a.label });
    });
  });
  const grupoDe = (pid) => { const g = Object.values(grupos || {}).find(x => x && ((x.miembros || []).includes(pid) || x.encargado === pid || x.auxiliar === pid)); return g ? g.id : null; };
  ((cong && cong.publishers) || []).forEach((p) => {
    SC.asignacionesSalon(p.id, trabajos, anotados, limpieza, Object.assign({}, cong.settings, { weeks: cong.weeks || {} }), grupoDe, fromIso, toIso).forEach((a) => {
      out.push({ pubId: p.id, dateIso: a.fecha, timeMin: a.hora ? parseHHMM(a.hora) : null, label: a.label });
    });
  });
  return out;
}
// Responsables, auxiliares y voluntarios agregados a mano que son nuevos en esta escritura.
function newSalonAssignments(beforeLista, afterLista, todayIso) {
  const out = [];
  Object.values(afterLista || {}).forEach((t) => {
    if (!t || !t.id) return;
    const b = (beforeLista || {})[t.id] || {};
    if (t.soloMes) return;   // sin día todavía: se avisa cuando le pongan el día
    const next = SC.fechasDe(t, todayIso, SC.addDays(todayIso, 120))[0];
    if (!next) return;
    const recienConDia = !!(b.id && (b.soloMes || !b.fecha));   // tenía solo el mes o estaba pendiente
    if (t.resp && (t.resp !== b.resp || recienConDia)) out.push({ pubId: t.resp, rol: 'responsable', t, fecha: next });
    if (t.aux && (t.aux !== b.aux || recienConDia)) out.push({ pubId: t.aux, rol: 'auxiliar', t, fecha: next });
    Object.keys(t.ocurr || {}).forEach((f) => {
      if (f < todayIso) return;
      const antes = (((b.ocurr || {})[f]) || {}).vols || [];
      ((t.ocurr[f] || {}).vols || []).filter(pid => !antes.includes(pid)).forEach(pid => out.push({ pubId: pid, rol: 'voluntario', t, fecha: f }));
    });
  });
  return out;
}
// Trabajos que pasan a verse en la vista y piden voluntarios (en los próximos 30 días): uno por trabajo,
// la primera vez que se publica. Así no llega un aviso por cada fecha de los que se repiten.
function newPublished(beforeLista, afterLista, todayIso) {
  const out = [];
  const hasta = SC.addDays(todayIso, 30);
  Object.values(afterLista || {}).forEach((t) => {
    if (!t || !t.id || !(Number(t.cupo) > 0)) return;
    const b = (beforeLista || {})[t.id];
    const f = SC.fechasDe(t, todayIso, hasta).find((x) => {
      const o = ((t.ocurr || {})[x]) || {};
      return !o.cancelada && o.estado !== 'hecho' && SC.publicado(t, x) && !(b && SC.publicado(b, x));
    });
    if (f) out.push({ t, fecha: f });
  });
  return out;
}
function publishedMessage(p) {
  return { title: 'Se buscan voluntarios para el Salón', body: `${p.t.titulo || 'Trabajo de mantenimiento'} · ${diaTxt(p.fecha)}${p.t.hora ? ' a las ' + p.t.hora : ''}. Si podés ir, tocá "Me sumo".` };
}
// Ficha completada desde el celular → aviso al comité: cuando empieza y cuando la termina.
function fichaCambio(before, after) {
  if (!after) return null;
  if (after.estado === 'hecho' && (!before || before.estado !== 'hecho')) return 'termino';
  if (!before) return 'empezo';
  return null;
}
function fichaMessage(kind, f, t) {
  const tareas = ((t && t.tareas) || []).filter((x) => !(String(x).replace(/[^\p{L}]/gu, '').length >= 2 && String(x).length <= 60 && x === String(x).toUpperCase()));
  const n = Object.keys(f.tareas || {}).length;
  const titulo = (t && t.titulo) || 'un trabajo';
  if (kind === 'termino') {
    const parts = [];
    if (tareas.length) parts.push(`${n} de ${tareas.length} tareas`);
    if (f.nota) parts.push(`"${String(f.nota).slice(0, 90)}"`);
    return { title: `${f.nombre || 'El responsable'} terminó «${titulo}»`, body: parts.join(' · ') || 'Se marcó como terminado desde el celular' };
  }
  return { title: `${f.nombre || 'El responsable'} empezó «${titulo}»`, body: tareas.length ? `Ya tildó ${n} de ${tareas.length} tareas` : 'Lo está completando desde el celular' };
}
// Quiénes reciben el aviso de las fichas: Super Admin, Admin del Salón y los integrantes del comité
// que son de otra congregación (menos quien la completó).
function comiteIds(cong, menos, externos) {
  const s = (cong && cong.settings) || {};
  const mails = [].concat(s.editorEmails || [], s.salonAdminEmails || []).map((e) => String(e).toLowerCase());
  const ids = ((cong && cong.publishers) || []).filter((p) => p.email && mails.includes(String(p.email).toLowerCase()) && p.id !== menos).map((p) => p.id);
  Object.values(externos || {}).forEach((x) => { if (x && x.id && x.comite && x.email && 'x:' + x.id !== menos) ids.push('x:' + x.id); });
  return ids;
}
const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function diaTxt(iso) { const d = new Date(iso + 'T00:00:00Z'); return DIAS_L[d.getUTCDay()] + ' ' + d.getUTCDate(); }
function salonAssignMessage(a, nombre) {
  const quien = nombre ? `Hola ${nombre}, ` : '';
  const que = a.rol === 'voluntario' ? 'te anotaron para' : `sos el ${a.rol} de`;
  return { title: `${quien}${que} un trabajo en el Salón`, body: `${a.t.titulo || 'Trabajo'} · ${diaTxt(a.fecha)}${a.t.hora ? ' a las ' + a.t.hora : ''}` };
}
// "Me sumo" / "Ya no puedo ir" → aviso al responsable y al auxiliar.
function anotadoMessage(r, t, alta, van, cupo) {
  const n = (r.nombre || '') + (r.nombre && r.cong ? ` (Cong. ${r.cong})` : '');
  if (alta) return { title: `${n || 'Un hermano'} se sumó a ${t.titulo || 'un trabajo'}`, body: `${diaTxt(r.fecha)} · van ${van}${cupo ? ' de ' + cupo : ''}${r.comentario ? ' · "' + r.comentario + '"' : ''}` };
  return { title: `${n || 'Un hermano'} ya no va a ${t.titulo || 'un trabajo'}`, body: `${diaTxt(r.fecha)} · van ${van}${cupo ? ' de ' + cupo : ''}${cupo && van < cupo ? ' · se liberó un lugar' : ''}` };
}

/* ---------- Aviso de una semana especial (unos días antes) ---------- */
// Se manda a todos los hermanos de la congregación AVISO_ESP_DIAS días antes de la primera reunión que cambia
// (la de antes o la nueva, la que venga primero). null si hoy no toca.
const AVISO_ESP_DIAS = 3;
function avisoEspecial(cong, hoyIso) {
  const weeks = (cong && cong.weeks) || {}, st = (cong && cong.settings) || {};
  for (const m of [mondayOfIsoLib(hoyIso), addDaysIso(mondayOfIsoLib(hoyIso), 7)]) {
    const e = SC.especialDe(weeks, m);
    if (!e) continue;
    const rs = ['semana', 'finde'].map((t) => Object.assign({ t }, SC.reunionDe(weeks, m, t, st)));
    const cambia = rs.filter((r) => r.sin || r.movida || (r.hora && r.hora !== (SC.horarioDe(st, m, r.t).hora || '')));
    const base = (cambia.length ? cambia : rs).map((r) => (r.sin || r.fecha > r.fechaNormal ? r.fechaNormal : r.fecha)).sort()[0];
    if (addDaysIso(base, -AVISO_ESP_DIAS) !== hoyIso) continue;
    const dia = (iso) => DIAS[new Date(iso + 'T00:00:00Z').getUTCDay()].toLowerCase() + ' ' + Number(iso.slice(8));
    const partes = cambia.map((r) => {
      const nom = r.t === 'finde' ? 'del fin de semana' : 'de entre semana';
      if (r.sin) return `no hay reunión ${nom}`;
      if (r.movida) return `la reunión ${nom} es el ${dia(r.fecha)}${r.hora ? ' a las ' + r.hora : ''} (no el ${dia(r.fechaNormal)})`;
      return `la reunión ${nom} es a las ${r.hora}`;
    });
    const titulo = e.tipo === 'visita' ? (m === mondayOfIsoLib(hoyIso) ? 'Esta semana nos visita el superintendente de circuito' : 'La semana que viene nos visita el superintendente de circuito')
      : e.tipo === 'asamblea' ? 'Semana de asamblea' : 'Cambio de día de reunión';
    const body = partes.length ? partes.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.' : 'Las reuniones siguen en sus días de siempre.';
    return { title: titulo, body, dateIso: base, monday: m };
  }
  return null;
}

/* ---------- Aviso de un cambio de día u horario programado en Ajustes (unos días antes) ---------- */
// Se manda a todos los hermanos AVISO_ESP_DIAS días antes de la primera reunión con el horario nuevo,
// salvo que al programarlo se haya desmarcado "Avisar a los hermanos" (aviso: false). null si hoy no toca.
function avisoCambioHorario(cong, hoyIso) {
  const st = (cong && cong.settings) || {};
  for (const c of SC.cambiosHorario(st)) {
    if (c.aviso === false) continue;
    const res = SC.resumenCambio(st, c);
    if (!res.length) continue;
    const primera = res.map((r) => r.despues.fecha).sort()[0];
    if (addDaysIso(primera, -AVISO_ESP_DIAS) !== hoyIso) continue;
    const dia = (iso) => DIAS[new Date(iso + 'T00:00:00Z').getUTCDay()] + ' ' + Number(iso.slice(8));
    const partes = res.map((r) => {
      const nom = r.t === 'finde' ? 'del fin de semana' : 'de entre semana';
      const plural = DIAS[r.despues.dia].endsWith('s') ? DIAS[r.despues.dia] : DIAS[r.despues.dia] + 's';   // los martes, los domingos
      return `desde el ${dia(r.despues.fecha)}, la reunión ${nom} es los ${plural}${r.despues.hora ? ' a las ' + r.despues.hora : ''}`;
    });
    return { title: 'Cambia el horario de la reunión', body: partes.join('; ').replace(/^./, (x) => x.toUpperCase()) + '.', dateIso: primera, id: c.id || c.desde };
  }
  return null;
}

/* ---------- Resumen semanal para el Super Admin (lunes a la mañana) ---------- */
// Puestos del Equipo técnico sin asignar en las reuniones que quedan esta semana.
function faltantesSemana(cong, todayIso) {
  const st = (cong && cong.settings) || {};
  const monday = mondayOfIsoLib(todayIso);
  const w = ((cong && cong.weeks) || {})[monday];
  const out = [];
  ['semana', 'finde'].forEach((type) => {
    const r = SC.reunionDe((cong && cong.weeks) || {}, monday, type, st);
    const fecha = r.fecha;
    if (fecha < todayIso || r.sin) return;
    const roles = (w && w[type] && w[type].roles) || {};
    const keys = ['sonido', 'video'];
    for (let i = 1; i <= (st.micCount || 2); i++) keys.push('mic' + i);
    keys.push('plataforma');
    for (let i = 1; i <= (st.usherCount || 2); i++) keys.push('usher' + i);
    if (type !== 'finde') keys.push('cronometrista');
    const n = keys.filter((k) => !roles[k]).length;
    if (n && w) out.push({ type, fecha, n });
  });
  return out;
}
// Texto del aviso. null si no hay nada que contar.
function resumenSemanal(cong, todayIso, extras) {
  const x = extras || {};
  const partes = [];
  const falt = faltantesSemana(cong, todayIso);
  const nF = falt.reduce((n, f) => n + f.n, 0);
  if (nF) partes.push(`${nF} ${nF === 1 ? 'puesto sin asignar' : 'puestos sin asignar'} (${falt.map((f) => DIAS[new Date(f.fecha + 'T00:00:00Z').getUTCDay()].slice(0, 3) + ' ' + Number(f.fecha.slice(8))).join(' y ')})`);
  if (x.solicitudes) partes.push(`${x.solicitudes} ${x.solicitudes === 1 ? 'solicitud de acceso' : 'solicitudes de acceso'}`);
  if (x.terminados) partes.push(`${x.terminados} "Lo terminé" para confirmar`);
  if (x.buscan) partes.push(`${x.buscan} ${x.buscan === 1 ? 'trabajo busca' : 'trabajos buscan'} voluntarios`);
  const limpia = x.limpia ? `Limpia: ${x.limpia}.` : '';
  if (!partes.length && !limpia) return null;
  return {
    title: partes.length ? `Esta semana: ${partes.length === 1 ? 'hay 1 cosa' : 'hay ' + partes.length + ' cosas'} para resolver` : 'Esta semana está todo al día',
    body: [partes.join(' · '), limpia].filter(Boolean).join(' — ')
  };
}

// ¿Esta escritura es una restauración? (los avisos de "te asignaron" no se mandan en ese caso)
function isRestoreWrite(before, after) {
  return !!(after && after._restoredAt && (!before || before._restoredAt !== after._restoredAt));
}

/* ---------- Hermanos de otra congregación: invitación por enlace y voluntarios del salón ---------- */
const normTxt = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
// El voluntario del salón (de la lista de hermanos de otra congregación) que entra con ese email.
function extVoluntario(externos, email) {
  const e = normTxt(email);
  if (!e) return null;
  return Object.values(externos || {}).find((x) => x && x.id && (x.vol || x.comite) && normTxt(x.email) === e) || null;
}
// El mismo hermano si ya estaba en la lista (mismo nombre y congregación, sin importar tildes ni mayúsculas).
function extBuscar(externos, nombre, cong) {
  const n = normTxt(nombre), c = normTxt(cong);
  return Object.values(externos || {}).find((x) => x && x.id && normTxt(x.nombre) === n && normTxt(x.cong) === c) || null;
}
// Si la invitación sirve todavía: 'ok', 'anulada', 'vencida' (pasó el día, se suspendió, se hizo o se ocultó) o 'nohay'.
function estadoInvitacion(inv, trabajos, hoyIso) {
  if (!inv || !inv.tid || !inv.fecha) return { estado: 'nohay' };
  if (inv.anulada) return { estado: 'anulada' };
  const t = (trabajos || {})[inv.tid];
  if (!t) return { estado: 'nohay' };
  if (inv.fecha < hoyIso) return { estado: 'vencida', t };
  const o = SC.trabajosEntre({ [t.id]: t }, inv.fecha, inv.fecha)[0];
  if (!o || o.cancelada || o.estado === 'hecho' || o.sinDia || !o.pub || !(Number(t.cupo) > 0)) return { estado: 'vencida', t };
  return { estado: 'ok', t };
}
// Cuántos se pueden anotar todavía con esa invitación: lo que falta del cupo, y el tope de lugares que les dejó el comité.
function lugaresInvitacion(inv, t, anotados) {
  const ci = SC.cupoInfo(t, inv.fecha, anotados);
  const usados = Object.values(anotados || {}).filter((a) => a && a.inv === inv.k && a.tid === inv.tid && a.fecha === inv.fecha).length;
  const tope = Number(inv.lugares) > 0 ? Math.max(0, Number(inv.lugares) - usados) : Infinity;
  return Math.min(ci.faltan, tope);
}
// Qué trabajos ve un voluntario del salón: los publicados que piden voluntarios (próximos 60 días) y los suyos.
function occVoluntario(trabajos, anotados, extId, hoyIso) {
  const pid = 'x:' + extId;
  return SC.trabajosEntre(trabajos, hoyIso, SC.addDays(hoyIso, 60))
    .filter((o) => !o.cancelada && o.estado !== 'hecho' && !o.sinDia &&
      ((o.pub && Number(o.t.cupo) > 0) || o.t.resp === pid || o.t.aux === pid || SC.voluntarios(o.t, o.fecha, anotados).some((v) => v.pubId === pid)))
    .map((o) => ({ tid: o.t.id, fecha: o.fecha }));
}
// Qué ve un integrante del comité de otra congregación: todo el cronograma (también lo que ve solo el comité),
// desde un mes atrás hasta tres meses adelante. Los ya hechos, solo los de las últimas dos semanas.
function occComite(trabajos, hoyIso) {
  const desde = SC.addDays(hoyIso, -30), hechosDesde = SC.addDays(hoyIso, -14);
  return SC.trabajosEntre(trabajos, desde, SC.addDays(hoyIso, 90))
    .filter((o) => !o.cancelada && !o.sinDia && (o.estado !== 'hecho' || o.fecha >= hechosDesde))
    .map((o) => ({ tid: o.t.id, fecha: o.fecha }));
}
// Si ese hermano de afuera puede completar la ficha: del comité, o responsable o auxiliar de ese trabajo.
function puedeFichaExt(ext, t) {
  if (!ext || !t) return false;
  const pid = 'x:' + ext.id;
  return !!ext.comite || t.resp === pid || t.aux === pid;
}
// Lo que manda desde el celular al completar la ficha (tareas y materiales tildados, nota, estado).
function fichaDeExt(body, ext, email, ahoraIso) {
  const marcas = (m) => { const o = {}; Object.keys((m && typeof m === 'object') ? m : {}).slice(0, 200).forEach((k) => { if (/^\d{1,3}$/.test(k) && m[k]) o[k] = true; }); return o; };
  const estado = body && body.estado === 'hecho' ? 'hecho' : 'curso';
  const d = { tid: String(body.tid || '').slice(0, 40), fecha: String(body.fecha || '').slice(0, 10), tareas: marcas(body.tareas), mats: marcas(body.mats),
    nota: String((body && body.nota) || '').slice(0, 1000), estado, pubId: 'x:' + ext.id, nombre: String(ext.nombre || '').slice(0, 80), email: String(email || ''), at: ahoraIso };
  if (estado === 'hecho') d.terminadoAt = String(body.terminadoAt || ahoraIso).slice(0, 30);
  return d;
}
// Lo que se manda al celular del hermano de afuera: solo esos trabajos, con los nombres que hacen falta.
// Nada de emails, teléfonos, programa, territorios ni del resto de la congregación.
const CAMPOS_EXT = ['id', 'titulo', 'tipo', 'clase', 'fichaCod', 'fecha', 'hora', 'repite', 'cada', 'unidad', 'hasta', 'resp', 'aux', 'cupo', 'vista', 'materiales', 'tareas', 'notas', 'soloMes'];
function proyeccionExterno(occ, trabajos, anotados, fichas, publishers, miUid, comite) {
  const claves = new Set(occ.map((o) => o.tid + '__' + o.fecha));
  const lista = {}, ids = new Set();
  [...new Set(occ.map((o) => o.tid))].forEach((id) => {
    const t = (trabajos || {})[id]; if (!t) return;
    const c = {};
    CAMPOS_EXT.forEach((k) => { if (t[k] !== undefined) c[k] = t[k]; });
    c.ocurr = {};
    Object.keys(t.ocurr || {}).forEach((f) => {
      if (!claves.has(id + '__' + f)) return;
      const o = t.ocurr[f] || {}, x = {};
      ['estado', 'cancelada', 'pub', 'vols'].concat(comite ? ['nota', 'tareas', 'mats'] : []).forEach((k) => { if (o[k] !== undefined) x[k] = o[k]; });
      c.ocurr[f] = x;
      (o.vols || []).forEach((p) => ids.add(p));
    });
    c.externos = {};
    Object.keys(t.externos || {}).forEach((k) => { const x = t.externos[k] || {}; c.externos[k] = { nombre: x.nombre || '', cong: x.cong || '' }; });
    lista[id] = c;
    [t.resp, t.aux].forEach((p) => { if (p) ids.add(p); });
  });
  const an = {}; let i = 0;
  Object.keys(anotados || {}).forEach((aid) => {
    const a = anotados[aid];
    if (!a || !claves.has(a.tid + '__' + a.fecha)) return;
    const mio = !!miUid && a.uid === miUid;
    const x = { tid: a.tid, fecha: a.fecha, pubId: a.pubId || '', nombre: a.nombre || '', comentario: a.comentario || '' };
    if (a.cong) x.cong = a.cong;
    if (mio) x.uid = a.uid;
    an[mio ? aid : 'a' + (i++)] = x;
  });
  const fi = {};
  Object.keys(fichas || {}).forEach((fid) => {
    const f = fichas[fid];
    if (!f || !claves.has(fid)) return;
    fi[fid] = { tid: f.tid, fecha: f.fecha, tareas: f.tareas || {}, mats: f.mats || {}, nota: f.nota || '', estado: f.estado || 'curso', nombre: f.nombre || '' };
    if (f.terminadoAt) fi[fid].terminadoAt = f.terminadoAt;
  });
  const pubs = (publishers || []).filter((p) => p && ids.has(p.id)).map((p) => ({ id: p.id, name: p.name || '' }));
  return { trabajos: lista, anotados: an, fichas: fi, pubs, occ };
}
// Datos que escribe el hermano invitado: nombre y apellido, congregación, teléfono y comentario (opcionales).
function datosInvitado(b) {
  const limpio = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const nombre = limpio(b && b.nombre, 60), cong = limpio(b && b.cong, 40).replace(/^cong(regaci[oó]n)?\.?\s+/i, '');
  const tel = limpio(b && b.tel, 25).replace(/[^0-9+()\- ]/g, ''), comentario = limpio(b && b.comentario, 80);
  if (nombre.length < 3 || ![...nombre].some((c) => /\p{L}/u.test(c))) return { error: 'Escribí tu nombre y apellido.' };
  if (!cong) return { error: 'Escribí tu congregación.' };
  return { nombre, cong, tel, comentario };
}

// La limpieza del Salón para mirar desde afuera (enlace de la limpieza o comité de otra congregación):
// los tipos, las congregaciones con sus grupos (sin teléfonos) y las semanas cercanas. Sin el enlace.
function limpiezaExterna(L, grupos, settings, congName, hoyIso, weeks) {
  const c = L || {};
  const desde = SC.addDays(SC.mondayOf(hoyIso), -35), hasta = SC.addDays(hoyIso, 130);
  const semanas = {};
  Object.keys(c.semanas || {}).forEach((m) => { if (m >= desde && m <= hasta) semanas[m] = c.semanas[m]; });
  const out = {
    tipos: SC.tiposLimpieza(c).map((t) => { const o = { id: t.id, nombre: t.nombre || '', modo: t.modo, dia: t.dia, hora: t.hora || '', tareas: t.tareas || [], mismoGrupo: !!t.mismoGrupo }; if (t.turno) o.turno = t.turno; if (t.porReunion) o.porReunion = true; return o; }),
    congs: SC.congsSalon(c).map((x) => ({ id: x.id, nombre: x.nombre || '', color: x.color || '', dias: x.dias || {}, porReunion: !!x.porReunion, grupos: (x.grupos || []).map((g) => { const o = { id: g.id, nombre: g.nombre || '' }; if (g.encargado) o.encargado = g.encargado; return o; }) })),
    semanas, otra: c.otra || [], otraNombre: c.otraNombre || '', rotacion: c.rotacion || [],
    local: congName || '', grupos: {}, settings: { weekdaySemana: (settings || {}).weekdaySemana, weekdayFinde: (settings || {}).weekdayFinde, cambiosHorario: SC.cambiosHorario(settings || {}).map((x) => ({ desde: x.desde, semana: x.semana, finde: x.finde })) }
  };
  // Las semanas especiales de esta congregación (visita, asamblea…): mueven su limpieza después de las reuniones.
  const esp = {};
  Object.keys(weeks || {}).forEach((m) => { if (m >= desde && m <= hasta && SC.especialDe(weeks, m)) esp[m] = { especial: weeks[m].especial }; });
  if (Object.keys(esp).length) out.settings.weeks = esp;
  if (c.inicio) out.inicio = c.inicio;
  Object.values(grupos || {}).forEach((g) => { if (g && g.id) out.grupos[g.id] = g.nombre || ''; });
  return out;
}
// La congregación del Salón de ese hermano de afuera (por el nombre de su congregación).
function congDeExt(L, ext) {
  if (!ext) return null;
  return SC.congsSalon(L).find((c) => normTxt(c.nombre) === normTxt(ext.cong)) || null;
}
// Lo que puede guardar el comité de otra congregación en la limpieza: el grupo de SU congregación una semana.
function grupoLimpiezaValido(L, ext, body) {
  const cg = congDeExt(L, ext);
  if (!ext || !ext.comite || !cg) return { error: 'Solo el comité de esa congregación puede elegir sus grupos.' };
  const m = String((body && body.m) || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m) || SC.mondayOf(m) !== m) return { error: 'Semana no válida.' };
  const g = String((body && body.g) || '');
  if (g && g !== 'nadie' && !(cg.grupos || []).some((x) => x.id === g)) return { error: 'Ese grupo no es de tu congregación.' };
  const parte = body && body.parte === 'sem' ? 'sem' : cg.porReunion && body && body.parte === 'finde' ? 'finde' : '';
  return parte ? { m, cong: cg.id, g, parte } : { m, cong: cg.id, g };
}

module.exports = {
  limpiezaExterna, congDeExt, grupoLimpiezaValido,
  normTxt, occComite, puedeFichaExt, fichaDeExt, extVoluntario, extBuscar, estadoInvitacion, lugaresInvitacion, occVoluntario, proyeccionExterno, datosInvitado,
  faltantesSemana, resumenSemanal,
  salonAssignments, newSalonAssignments, salonAssignMessage, newPublished, publishedMessage, fichaCambio, fichaMessage, comiteIds, anotadoMessage, SALON_SUBS, ALL_SUBS,
  BACKUP_SUBS, BACKUP_KINDS, backupName, parseBackupName, buildBackup, backupsToPrune, restorePlan, isRestoreWrite,
  salidaInstances, conductorAssignments, newConductors, conductorMessage, newTerritoryAssignments, mondayOfIsoLib,
  accessRequestMessage,
  roleAreasFor, isEmptyDeep, leaves, weekLeafArea, disallowedWeekChanges, guardSummary,
  PROGRAM_SIMPLE_FIELDS, ROLES_MAP, roleLabel, collectNewlyAssignedIds,
  avisoPreview, selectNewAvisos, notificationForNewAvisos, validateReminder, reminderDocId,
  arParts, addDaysIso, parseHHMM, fmtHHMM, meetingDateFor, meetingTimeFor, assignmentLabels, assignmentsOnDate, avisoEspecial, avisoCambioHorario, AVISO_ESP_DIAS,
  normalizeReminderPrefs, remindersDue, reminderMessage, sentReminderId, DEFAULT_REMINDER_PREFS
};
