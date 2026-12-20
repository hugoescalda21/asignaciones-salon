# Registro de cambios — Asignaciones del Salón del Reino

Cada versión corresponde al número que también aparece dentro de
`service-worker.js` (CACHE_NAME). Si algo falla después de una
actualización, revisá primero qué se agregó en la versión más reciente.

---

## Cuentas: recibos de papel, PDF del mes y cada tipo con lo suyo — 20 dic 2026 (caché asignaciones-salon-v72, app Cuentas cuentas-v2)

- **"📄 Cargar recibo de papel"**: para los S-24 hechos a mano (por ejemplo, de meses anteriores). Se copian los montos, se escriben los nombres de los dos que firmaron el papel y se agrega **una foto del recibo (obligatoria)**; se guarda ya verificado y en la lista dice "📄 De papel". "Guardar y cargar otro" deja la ventana abierta con la misma fecha y los mismos nombres. Se corrige y se anula igual que los demás. La foto se achica a JPEG (< 600 KB) y va dentro del registro.
- **"🖨 PDF del mes para la carpeta (A4)"**: los recibos verificados del mes, por fecha, "pegados" en hojas A4 al tamaño real del S-24 (los de papel, con su foto), con los totales arriba y "hoja n de N" abajo. No incluye los sin verificar ni los anulados. Lo bajan también los que solo miran.
- **Cada tipo muestra solo lo suyo**: en Donación, Obra mundial y Gastos de la congregación; en Pago, Depósito y Adelanto, los conceptos. Lo que se haya escrito en otro tipo no cuenta.
- Reglas: se acepta crear un registro "verificado" solo si es de papel, con foto y dos nombres distintos.
- Pruebas: `tests/editor/40-cuentas-papel.test.js` (19), 38 (53) y reglas 9b (+5).

## Cuentas: app aparte, nombres escritos, corregir y anular — 20 dic 2026 (caché asignaciones-salon-v71, app Cuentas cuentas-v1)

- **App de Cuentas aparte**, con su propio ícono (`cuentas/`): se instala desde Ajustes → Compartir la app → "🧾 Para Cuentas". Entra con la misma cuenta y el mismo código (si no lo tiene guardado, lo pide) y muestra solo Cuentas. Entran el Super Admin, el área Cuentas, los que tienen "Ver Cuentas" y el coordinador o secretario; a los demás les dice "No tenés acceso a Cuentas". La notificación de "falta verificar" abre esta app.
- **Nombres escritos a mano**: el que rellena y el que verifica escriben su nombre y apellido (ya no se elige de una lista). El que verifica no puede tener el mismo nombre que el que rellenó (sin importar mayúsculas ni tildes); el servidor también lo controla.
- **Al tocar el panel de firma se cierra el teclado.**
- **Compartido = cerrado**: al compartir o bajar el PDF, el registro queda marcado `compartido`. Desde ahí **solo el coordinador o el secretario** lo pueden anular (o corregir). Se marcan en Ajustes → Acceso con el interruptor "🛡 Coordinador o secretario" (`settings.cuentasJefesEmails`); lo puede tener cualquiera, también un anciano que solo mira Cuentas.
- **Corregir** (mientras no se compartió): abre el formulario con los datos cargados; se guarda como un registro nuevo que vuelven a firmar los dos, y el anterior queda anulado como "Corregido" (`reemplazadoPor` / `corrige`), con un botón para ir del uno al otro. Nada se borra.
- Reglas: lectura y anulación para `cuentasJefesEmails`; anular un compartido solo ellos; `compartido` no se desmarca; nombres obligatorios.
- Pruebas: `tests/editor/38-cuentas.test.js` (50), nueva `39-app-cuentas.test.js` (18) y reglas 9b ampliadas.
- Hay que publicar reglas y funciones (lo hace `publicar.bat`).

## Cuentas: registros de transacción (S-24) — 20 dic 2026 (caché asignaciones-salon-v70)

- Pestaña nueva **Cuentas** para cargar las **donaciones de las cajas de contribución**, los **pagos**, los **depósitos en la caja de efectivo** y los **adelantos de efectivo**: fecha, Obra mundial, Gastos de la congregación y hasta 3 conceptos más; el total se calcula solo.
- **Dos firmas**: lo rellena un hermano (elige su nombre y firma con el dedo) y lo **verifica otro hermano** (no puede ser el mismo), en el mismo celular o desde el suyo. A los de Cuentas les llega un aviso cuando hay un registro para verificar.
- **El S-24 original completo** (`cuentas/S-24-S.pdf`) con la fecha, la casilla, los montos, el total y las dos firmas: se comparte por WhatsApp con el menú del celular (o se descarga). Si está anulado o pendiente, el PDF lo dice.
- **El registro queda guardado** (`congregations/{código}/cuentas`), por mes con los totales de donaciones y de pagos. Una vez verificado **no se edita**; si hubo un error se **anula con un motivo** (queda a la vista). **Nadie lo borra.** El historial anota quién lo rellenó, verificó, compartió o anuló.
- **Quién**: área nueva **Cuentas** en Ajustes → Acceso (carga, verifica, anula); el interruptor **"Puede ver Cuentas"** para los ancianos (ven todo y bajan el PDF, sin cambiar nada; si tienen "Solo ver", entran a la app solo a Cuentas). El Super Admin también. Los demás hermanos no la ven.
- **Reglas del servidor** nuevas para los registros (sin editar lo verificado, sin borrar, verificación por otro hermano). Hay que publicar reglas y funciones (`publicar.bat` lo hace solo, y ahora corre también las pruebas de las reglas cuando cambian).
- Pruebas: `tests/editor/38-cuentas.test.js` (36), 24 de reglas en `pruebas-reglas`; editor 1048 OK.

## Un mismo hermano admin de varias áreas — 20 dic 2026 (caché asignaciones-salon-v69)

- En **Ajustes → Acceso**, el menú de cada persona ahora tiene **Tipo de acceso** (Super Admin, Admin, Solo anuncios, Solo ver) y, si es Admin, **Áreas que maneja**, donde se pueden marcar varias: Equipo técnico, Acomodadores, Asignaciones, Territorios y Mantenimiento. Si se desmarcan todas, pasa a "Solo ver". "Quitar acceso" lo saca de todas (y "Deshacer" lo devuelve a todas).
- En la lista de Acceso aparece una sola vez, con sus áreas: "Acomodadores + Asignaciones". Al agregar a alguien como admin, "También maneja" permite sumar otras áreas de entrada.
- En la app ve y edita lo de todas sus áreas: por ejemplo, con Acomodadores y Asignaciones tiene las dos subpestañas (la de los puestos se llama "Acomodadores"), puede cargar la Semana especial, y su Panel junta lo que falta de las dos ("Acomodadores y Programa"). Con Territorios y Mantenimiento, ve esas dos pestañas y no Programa. La bienvenida resume sus áreas.
- Los que tienen una sola área siguen exactamente igual. El servidor ya revisaba cada área por separado (reglas de Firestore y control de permisos), así que la seguridad no cambia.
- Pruebas: `tests/editor/37-varias-areas.test.js` (28) y 2 de las funciones; `10-acceso` actualizada al menú nuevo.

## Cambio de día u horario a partir de una fecha — 20 dic 2026 (caché asignaciones-salon-v68 y ver-salon-v54)

- En **Ajustes → Congregación**, debajo del día y la hora de las reuniones, **"📅 Programar un cambio de día u horario"**: se elige *a partir de qué fecha* y el día y la hora nuevos de cada reunión (por ejemplo, el fin de semana pasa del sábado 18:30 al domingo 09:30 desde el 1 de enero). La ventana muestra cuál es la última reunión con el horario de ahora y la primera con el nuevo.
- Hasta esa fecha todo sigue igual; desde ahí la tira, el título, el calendario, la lista del mes, el PDF, la vista, los recordatorios y la limpieza "después de las reuniones" (también la de la otra congregación) usan el día y la hora nuevos. **Las semanas de antes conservan sus días**: el historial y los reportes no se mueven.
- Las asignaciones y el programa ya cargados no se tocan: solo cambia el día de la reunión.
- La primera reunión con el horario nuevo se marca "📅 NUEVO" en la tira y "📅 HORARIO NUEVO" en el calendario y en la vista.
- Con "Avisar a los hermanos" (marcado de entrada): en la vista, desde 3 semanas antes, un cartel "Desde el … cambia el horario"; y **3 días antes** de la primera reunión nueva, una notificación a todos (a las 10:00).
- El recuadro del cambio tiene "Cambiar" y "Quitar" (con deshacer). Se pueden programar varios cambios con fechas distintas.
- La **Semana especial** sigue funcionando encima: parte del horario que corresponde a esa semana.
- Se guarda en `settings.cambiosHorario` (lo cuenta `salon-core.js → horarioDe`, igual en el editor, la vista y las funciones).
- Pruebas nuevas: `tests/editor/36-cambio-horario.test.js` (20), vista (8) y funciones (6).
- Hay que publicar las funciones: `firebase deploy --only functions`.

## Tema de los discursos del superintendente — 12 oct 2026 (caché asignaciones-salon-v67 y ver-salon-v53)

- En la semana de la visita, el **Discurso de servicio** y el **Discurso de conclusión** tienen su campo "Tema del discurso" (opcional), dentro de su recuadro en Programa. El del discurso público sigue en "Tema del discurso", debajo del recuadro.
- Los temas salen en la vista, la lista del mes, el PDF y WhatsApp.

## Semana especial: visita del superintendente de circuito, asamblea y cambios de día — 12 oct 2026 (caché asignaciones-salon-v66 y ver-salon-v52)

- En Programa, debajo del título de la reunión, **"🧳 Semana especial"** abre una ventana para esa semana: *Visita del superintendente de circuito*, *Asamblea* u *Otro cambio de día*, con el día y la hora de cada reunión y el nombre del superintendente (opcional). "Cambiar" la edita y "Quitar" la vuelve normal.
- **Visita**: la reunión de entre semana pasa al martes (el fin de semana queda igual, se puede cambiar). La tira, el calendario, la lista del mes, el PDF, el cronómetro y la vista usan el día nuevo, con la marca "🧳 VISITA".
- El programa se acomoda: entre semana, el Estudio bíblico pasa a ser el **Discurso de servicio del superintendente** (no se asigna conductor ni lector); el fin de semana, el **discurso público** lo da él (no se asigna orador), **La Atalaya dura 30 min** y se agrega el **discurso de conclusión**.
- **Asamblea**: por defecto no hay reunión del fin de semana (sale de la tira, la vista y los recordatorios); la de entre semana se puede sacar también.
- Recordatorios, el resumen del lunes y la limpieza "después de las reuniones" de esa semana siguen al día nuevo (también en el enlace y la vista de la otra congregación).
- La vista de los hermanos muestra arriba "Esta semana nos visita el superintendente de circuito…" y, **3 días antes**, a todos les llega una notificación con el cambio (a las 10:00).
- La semana especial la cargan quienes manejan el Programa (Admin general o Admin de Asignaciones).
- Hay que publicar las funciones: `firebase deploy --only functions`.

## Limpieza semanal que se turnan: grupos en su propio orden — 8 oct 2026 (caché asignaciones-salon-v65 y ver-salon-v51)

- La limpieza que se turnan las congregaciones ya no la hace "el grupo de las reuniones de esa semana". Cada congregación la hace con **sus grupos en orden** (1, 2, 3, 4…), aparte de la limpieza de reuniones, solo las semanas que le tocan.
- "✨ Sugerir" sigue ese orden: en San Agustín, el que hace más tiempo que no hizo la semanal; en Norte, lo mismo con sus grupos. "Copiar el mes anterior" no la copia, para no romper el orden.
- Tocando la línea de la semanal se elige la congregación y, con "Elegir el grupo de…", el grupo de esa vez. El comité de Norte también elige su grupo de la semanal desde la vista.
- Hay que publicar las funciones: `firebase deploy --only functions`.

## Limpieza semanal: elegir qué congregación la hace — 8 oct 2026 (caché asignaciones-salon-v64 y ver-salon-v50)

- Con otra congregación cargada en el Salón, tocando la línea de una limpieza de un día por semana (la semanal) se elige **qué congregación la hace esa semana**, aunque no esté tildado "Se turnan". Con "Volver a…" queda como antes.
- Si se turnan siempre, en Ajustes se tilda "Se turnan las congregaciones" y se arma sola.
- Si la otra congregación todavía no está cargada en "Congregaciones que usan el Salón", el mes lo avisa.

## Limpieza: un grupo por reunión — 8 oct 2026 (caché asignaciones-salon-v63 y ver-salon-v49)

- En la limpieza "Después de cada reunión", la opción **"Un grupo por reunión"**: un grupo limpia después de la reunión de entre semana y otro después de la del fin de semana. Los días siguen saliendo de Ajustes.
- También para cada otra congregación del Salón, por separado (en sus ajustes, con sus propios días).
- En el mes, cada semana muestra "Reunión jue" y "Reunión dom" (o los días que correspondan) con su grupo. "✨ Sugerir" no repite el mismo grupo en la semana y cuenta las dos reuniones para ver quién hace más que no limpia.
- Las limpiezas que van "con el mismo grupo" (por ejemplo la semanal) las hace el grupo de la reunión del fin de semana. Cuando le toca a la otra congregación, la hace el suyo.
- Cada hermano ve y recibe el recordatorio solo del día de su grupo. El PDF tiene una columna por reunión.
- Hay que publicar las funciones: `firebase deploy --only functions`.
- Pruebas: 9 más en `34-limpieza-salon`, 3 en las funciones.

## Limpieza del Salón con las dos congregaciones — 8 oct 2026 (caché asignaciones-salon-v62 y ver-salon-v48)

- **Ajustes de la limpieza › Congregaciones que usan el Salón:** la de acá (grupos de Territorios) y las otras, cargadas a mano con sus días de reunión, su color y sus grupos (nombre, encargado y teléfono). No hace falta que usen la app.
- **Cada congregación limpia después de sus propias reuniones**, con un grupo por semana. La limpieza de un día por semana puede tener **"Se turnan las congregaciones"**: una semana cada una, en orden, desde la semana que elijas. La hace el grupo que esa semana tiene la limpieza de reuniones. Se puede cambiar el turno solo una semana.
- **El mes:** cada semana muestra la línea de cada congregación y la de la semanal. "✨ Sugerir" y "Copiar el mes anterior" también completan los grupos de las otras congregaciones. Al elegir el grupo de otra congregación se le puede mandar el aviso por WhatsApp al encargado.
- **🔗 Enlace para la otra congregación:** sin cuenta y solo para mirar. Muestra esta semana, el mes (todas o solo una congregación), las tareas y el PDF. Se actualiza solo y se puede cambiar si llega a quien no corresponde.
- **El comité de la otra congregación** ve la limpieza en la vista, arriba de los trabajos, y elige los grupos de su congregación.
- **PDF del mes** con las dos congregaciones, cada una con su color.
- Los hermanos de acá, la semana que la semanal le toca a la otra congregación, no reciben ese recordatorio.
- Hay que publicar las funciones: `firebase deploy --only functions`.
- Pruebas: `34-limpieza-salon` (nueva), 6 en las funciones.

## Comité de mantenimiento con hermanos de otra congregación — 5 oct 2026 (caché asignaciones-salon-v61 y ver-salon-v47)

- En la lista de hermanos de otra congregación, la tilde nueva **"Integrante del comité de mantenimiento"** (con su email). Entra a la vista y ve **solo Mantenimiento**, pero con todo el cronograma: atrasados, próximos (también los que ve solo el comité) y los hechos de las últimas dos semanas.
- Completa la ficha de cualquier trabajo (también los que no tienen tareas) y marca **Terminé**: queda hecho en la app, con su nombre. Le llegan los avisos del comité (fichas que empiezan o terminan, quién se anota de otra congregación).
- Crear y editar trabajos sigue siendo solo para los de la congregación. No ve nada más de la congregación.
- Ahora también un voluntario de afuera que es **responsable o auxiliar** de un trabajo puede completar su ficha desde el celular.
- Hay que publicar las funciones: `firebase deploy --only functions`.
- Pruebas: 8 más en `33-otra-congregacion`, 3 en las funciones.

## Hermanos de otra congregación en los trabajos — 5 oct 2026 (caché asignaciones-salon-v60 y ver-salon-v46)

- **Invitación por enlace:** en el detalle de un trabajo publicado que pide voluntarios, **"🔗 Invitar a otra congregación"**: para qué congregación, cuántos lugares les dejás y si se les pide el teléfono. Se manda por WhatsApp o se copia. El hermano abre el enlace **sin cuenta**, ve solo ese trabajo y su ficha (sin poder tildarla), toca **Me anoto** con su nombre y su congregación, y queda anotado. El teléfono recuerda que se anotó (para darse de baja). El enlace sirve hasta el día del trabajo, hasta que se llenan los lugares o hasta que se anula. Se guarda en `salon/invitaciones`.
- Quien se anota con el enlace se agrega solo a la lista de hermanos de otra congregación (si ya estaba, se reconoce por nombre y congregación). En el detalle figura con su congregación y "Se anotó con la invitación".
- **Voluntario del salón:** en la lista de hermanos de otra congregación (Mantenimiento › Limpieza › Ajustes), cada uno puede tener **email** y la tilde **"Voluntario del salón"**. Con eso entra a la vista con su email y ve **solo Mantenimiento**: los trabajos publicados que piden voluntarios y los suyos, con "Me sumo", la ficha y los avisos (trabajo nuevo publicado y la víspera). No ve el programa, las asignaciones, los territorios, los anuncios ni los datos de los hermanos.
- Los dos pasan por una función nueva, **salonExterno**, que solo devuelve esos trabajos (sin emails, teléfonos ni notas). No tienen acceso a la base de la congregación.
- **Avisos:** cuando se anota alguien de otra congregación le llega al responsable, al auxiliar y al comité, con su congregación. Los voluntarios de afuera no reciben los anuncios.
- Hay que publicar las reglas y las funciones: `firebase deploy --only firestore:rules,functions`.
- Pruebas: `33-otra-congregacion` (nueva), 8 en las funciones, 5 en las reglas.

## Panel del Super Admin y "Ver como un hermano" — 3 oct 2026 (caché asignaciones-salon-v52 y ver-salon-v43)

- **Panel** (archivo nuevo `panel.js`): primera pestaña del Super Admin y con la que abre la app (en el celular, ícono ▦ arriba). Arriba, **"Para resolver"**: puestos sin asignar en las próximas reuniones (con **✨ Sugerir**, que completa como "Auto-asignar" y se puede deshacer, y "Asignar ›"), solicitudes de acceso, avisos de "Lo terminé", limpieza sin cargar, errores nuevos y copia de seguridad vieja. Si no hay nada: **"✓ Todo al día"**. Abajo, tarjetas: reuniones de las próximas 4 semanas (semáforo), hermanos y acceso, territorios, mantenimiento.
- **Hermanos con email pero sin avisos:** en el Panel, con **"💬 Mandar link"** (WhatsApp con el link de la vista y cómo activar los avisos).
- **Ver como un hermano:** desde el Panel o desde la ficha del hermano (pestaña Hermanos, "👁 Ver como él") se abre la vista como la ve él (`?como=`), con una franja "Estás viendo como…" y "Salir". Solo para mirar: no se anota, no se tildan tareas, no se registran avisos. Solo funciona para un Super Admin.
- **Resumen semanal:** los lunes a las 7:50 le llega al Super Admin un aviso con lo que hay para resolver esa semana y quién limpia; abre el Panel. Hay que publicar las funciones.
- Pruebas: `31-panel` (nueva), 7 en `30-vista-salon`, 1 en las funciones.

## Corrección: calendario de Mantenimiento en la computadora — 3 oct 2026 (caché asignaciones-salon-v51)

- Un trabajo con título largo ensanchaba su columna y desarmaba el calendario (los días se corrían y se pisaban con "Esta semana"). Ahora las 7 columnas son siempre iguales y el título se corta con "…" (pasando el mouse se ve completo). Prueba agregada en `29-salon`.

## Mantenimiento aparte de las reuniones — 2 oct 2026 (caché asignaciones-salon-v50 y ver-salon-v42)

- **Vista:** la limpieza y los trabajos salen de Inicio y van a una pestaña nueva, **"Mantenimiento"** (ícono de herramienta, entre Calendario y Territorios): la limpieza del grupo con sus tareas, los trabajos con "Me sumo" y las próximas limpiezas. Aparece solo si la congregación cargó algo.
- **Inicio** queda para las reuniones y las salidas: "Tu próxima asignación" y "Tus otras asignaciones" ya no traen limpieza ni trabajos. Del mantenimiento queda una sola línea ("Esta semana limpia tu grupo · …", "estás en …", "N trabajos buscan voluntarios") que lleva a la pestaña. Un puntito naranja en la pestaña avisa cuando a tu grupo le toca o estás en un trabajo.
- **Avisos:** los recordatorios que son solo de mantenimiento y el aviso de "te asignaron un trabajo" abren directo esa pestaña (`?tab=salon` o `?tab=mantenimiento`). Hay que publicar las funciones.
- **App de asignaciones:** la pestaña "Salón" pasa a llamarse **Mantenimiento** y el rol, **Admin — Mantenimiento** (por dentro sigue siendo el mismo, no hay que volver a asignarlo).

## Salón: limpieza semana por semana, dos limpiezas, PDF y vista para computadora — 1 oct 2026 (caché asignaciones-salon-v49 y ver-salon-v41)

- **Limpieza a mano:** el mes semana por semana; tocando una semana se elige el grupo (cada uno dice hace cuánto limpió y ✨ marca el sugerido), la otra congregación o "Sin limpieza". Lo cargado a mano queda fijo. También se pueden cambiar los días solo esa semana.
- **✨ Sugerir** completa las semanas vacías del mes, parejo (el grupo que hace más que no limpia; a igualdad, el orden de la lista), con **Deshacer**. **Copiar** trae el mes anterior a las semanas vacías.
- **Varias limpiezas** en ⚙ Ajustes: "Después de las reuniones" y, por ejemplo, "Limpieza general" el sábado 9:00, cada una con sus tareas. Con **"La hace el mismo grupo"** (hoy) la semana tiene un grupo para las dos; si se apaga, cada una tiene su propio grupo y su renglón.
- **📄 Compartir:** PDF de 1, 2 o 3 meses con la limpieza (semana, días, grupo), opcionalmente los trabajos del Salón y las tareas; si faltan semanas, ofrece sugerirlas antes.
- **Vista:** el grupo ve sus limpiezas de la semana (con día, hora y sus tareas para tildar), en "Tus asignaciones" y con recordatorio de la víspera (la general, con su hora).
- **Computadora:** el calendario del Salón ocupa el ancho (con el nombre de cada trabajo y de quién limpia en cada día) y lo de la semana va al costado; la limpieza muestra al costado el resumen de cada grupo; los ajustes en dos columnas.
- Compatibilidad: si ya se había armado la rotación con semana de inicio, se sigue mostrando hasta que se cargue la primera semana. Funciones: hay que publicarlas (`firebase deploy --only functions`) para los recordatorios de la limpieza general.

## Salón: buscador para elegir responsable y auxiliar — 30 sep 2026 (caché asignaciones-salon-v48)

- Responsable y auxiliar ya no usan la lista desplegable del celular (con 300 hermanos no se encontraba a nadie): tocan un botón que abre la misma ventana que "＋ Agregar hermano", con **buscador** (sin importar acentos) y las pestañas de tu congregación y de la otra. Ahí mismo se agrega un hermano nuevo de la otra congregación.
- El que ya es responsable no aparece para auxiliar (y al revés). Con "Quitar" se deja vacío.
- Corregido: Escape en esa ventana cerraba también el formulario de abajo.

## Salón compartido: nombre de la otra congregación — 30 sep 2026 (caché asignaciones-salon-v47 y ver-salon-v40)

- En **Salón → Limpieza → Salón compartido** se escribe una vez el nombre de la otra congregación (por ejemplo "Paraná Sur").
- Se usa en la limpieza ("Le toca a Paraná Sur", en la app y en la vista, en vez de "Otra congregación"), en el calendario, en el selector de responsable y auxiliar, en la pestaña de "＋ Agregar hermano" y viene ya escrito al cargar un hermano de esa congregación.

## Salón compartido: hermanos de otra congregación — 30 sep 2026 (caché asignaciones-salon-v46 y ver-salon-v39)

- Para salones que comparten dos congregaciones cuando la otra no usa la app: en **Salón → Limpieza → Hermanos de otra congregación** se cargan con nombre, congregación y teléfono (opcional).
- Se pueden elegir como **responsable o auxiliar** (el selector tiene el grupo "Otra congregación" y "＋ Agregar…") y como **voluntarios** ("＋ Agregar hermano" tiene las pestañas de tu congregación y de la otra).
- En el detalle del trabajo se ven con la marca "Cong. Sur"; con teléfono cargado aparece **"💬 Avisar"**, que abre WhatsApp a su número con el trabajo. No reciben avisos de la app.
- En la vista, los hermanos ven quiénes van de las dos congregaciones ("Sosa y Ramírez (Cong. Sur)").
- **Datos:** la lista con teléfonos (`salon/externos`) solo la ven el Super Admin y el Admin — Salón; en cada trabajo queda solo el nombre y la congregación. Hay que publicar las reglas: `firebase deploy --only firestore:rules`.
- Pruebas: 8 nuevas en `29-salon` y `30-vista-salon`, 4 reglas nuevas.

## Corrección: error al abrir un trabajo del Salón — 30 sep 2026 (caché asignaciones-salon-v45)

- Al abrir el detalle de un trabajo quedaba anotado "Cannot read properties of null (reading 'querySelector')" en el Registro de errores: el cambio de clase de esa ventana (sin id) hacía que la app buscara dónde poner el foco y no la encontraba. No afectaba el uso, pero ya no pasa. Prueba agregada en `29-salon`.

## Salón: calendario de trabajos y limpieza por grupos — 30 sep 2026 (caché asignaciones-salon-v44 y ver-salon-v38)

- **Pestaña nueva "Salón"** (Super Admin y el rol nuevo **Admin — Salón**, que ve solo esa pestaña). Sin fichas de mantenimiento y sin conectarse con Salón al Día.
- **Calendario:** el mes con los trabajos de mantenimiento (pintura, reparación, jardín, limpieza profunda, otro), cada tipo con su color, y las semanas de limpieza; arriba lo de esta semana y abajo los próximos trabajos.
- **Cada trabajo:** qué hay que hacer, tipo, día y hora, **responsable y auxiliar (obligatorios y distintos)**, cuántos voluntarios más hacen falta, si se repite (cada 15 días, cada mes, cada 3 meses), qué llevar y si se muestra en la vista. En el detalle: estado (Programado, En curso, Hecho), quiénes van (con su comentario), agregar o quitar a alguien, pedir voluntarios por WhatsApp con el link de la vista, tildar los materiales, una nota y "Suspender esta vez" en los que se repiten.
- **Limpieza por grupos** (sin responsable ni auxiliar): después de cada reunión o un día fijo, la rotación con los grupos de Territorios, las semanas de cada mes que limpia otra congregación (no cuentan en la rotación), las tareas y cómo quedan las próximas semanas.
- **Vista → Inicio, "En el Salón":** a qué grupo le toca limpiar (si es el suyo, con las tareas para tildar) y los trabajos con **"Me sumo"**: hoja de confirmación ("Te anotás como…", comentario opcional), "✓ Anotado" (agregar al calendario, cambiar el comentario, "Ya no puedo ir"), "Completo" cuando no hay lugar. Si el email no está vinculado, se lo explica. Los trabajos y la limpieza aparecen en "Tus asignaciones".
- **Avisos:** al responsable y al auxiliar cuando alguien se suma o se baja; al que asignan como responsable, auxiliar o voluntario; y recordatorio de la víspera (y los demás que elija cada uno) para los trabajos y la limpieza del grupo.
- **Copias de seguridad:** incluyen el Salón y se restaura como parte aparte ("Salón").
- **Reglas:** `salon/{trabajos|limpieza}` los cambian el Super Admin y el Admin del Salón; `salonAnotados` cada hermano solo lo suyo (con su uid en el id). Hay que publicar reglas y funciones: `firebase deploy --only firestore:rules,functions`.
- Archivos nuevos: `salon-core.js` (lógica compartida, con copia idéntica en `functions/`), `salon.js`, `ver/salon-ver.js`. Pruebas: `29-salon`, `30-vista-salon`, 20 reglas nuevas y 6 de funciones.

## Pruebas de las reglas de seguridad — 28 sep 2026

- Nueva carpeta `push-salon-2026/pruebas-reglas`: 86 pruebas que comprueban, contra los **emuladores de Firebase** (en la PC, sin tocar la base real), quién puede ver y cambiar cada cosa: la congregación por rol, registro de errores, territorios, salidas, "Lo terminé", solicitudes de acceso, avisos push y archivos (adjuntos, fotos de territorios y copias de seguridad).
- Cómo correrlas: `cd push-salon-2026/pruebas-reglas`, `npm install` (una vez) y `npm test`. Hace falta Java 21.
- `firebase.json` ahora tiene la configuración de los emuladores (no cambia nada al publicar).
- Primera corrida en la PC: 84 de 85; la que falló era un error de la prueba (un guardado que no cambiaba nada), corregido.
- **Reglas:** se cerró la excepción de "congregación sin Super Admin" (de antes del login): antes cualquiera con sesión podía abrirla y tomarla. Hay que publicar: `firebase deploy --only firestore:rules`.

## App de asignaciones: estilos de color — 28 sep 2026 (caché asignaciones-salon-v43)

- **Ajustes → Apariencia** suma los 4 estilos (Clásico, Moderno azul, Cálido, Vibrante) junto a Claro / Oscuro / Automático. Cambia al instante y se guarda en el dispositivo; es la misma elección que la vista (si lo elegís en una, la otra lo toma en ese celular).
- Cambian el encabezado (a color), los botones principales, la tira de reuniones, la pestaña activa, los filtros elegidos y las formas. Los colores de aviso (rojo, amarillo, verde) y los del cronómetro no cambian, a propósito.
- Quien ya usaba la app sigue en Clásico; quien empieza de cero arranca con Moderno azul.
- Corregido: en modo oscuro, el filtro elegido de Hermanos ("Todos") no se leía.
- Archivo nuevo: `paletas-asignaciones.css`. Pruebas: `28-colores-asignaciones`.

## Vista: todas las pantallas con los colores del estilo — 28 sep 2026 (caché ver-salon-v37)

- Revisadas todas las pantallas de la vista en los 4 estilos, en claro y oscuro (Inicio, Calendario, Anuncios, Territorios, detalle de la reunión, guía y bienvenida).
- **Anuncios:** el recuadro de la fecha del evento tenía colores fijos claros; ahora sigue el tema (en modo oscuro se veía un recuadro blanco).
- **Bienvenida:** la tarjeta de ejemplo, el botón "Siguiente" y los puntitos toman el color del estilo.
- **Botones de acción** ("Lo terminé", "Activar avisos", confirmar) e **interruptores**: con el color del estilo (en el Clásico siguen verdes).
- **Mis territorios en modo oscuro:** los avisos de fecha ("se pasó la fecha", "Avisaste que lo terminaste") ahora se leen bien.

## Vista: fecha del anuncio en Inicio y campanita con el color del estilo — 28 sep 2026 (caché ver-salon-v36)

- La tarjeta del anuncio en Inicio (fijado o nuevo), si el anuncio tiene fecha de evento, muestra un **mini calendario** (OCT / 6) y la línea **"Martes 6 · 9:00 · faltan 8 días"** ("mañana", "hoy"). Cuando la fecha pasa, vuelve al ícono de siempre.
- La campanita de **Recordatorios** ahora es un dibujo con el color del estilo elegido (antes era un emoji sobre un cuadrado oscuro fijo).
- Pruebas: 3 más en la vista (80).

## Vista: el Calendario muestra la próxima reunión aunque sea del mes que viene — 28 sep 2026 (caché ver-salon-v35)

- El Calendario de la vista abre en el **mes de la próxima reunión**. Antes elegía el mes según el lunes de la semana: a fin de septiembre, la reunión del jueves 1 de octubre no aparecía hasta tocar ›.
- Las flechas ‹ › pasan **de a un mes** (antes saltaban de a 28 días y a veces repetían un mes).
- Usa la fecha de Argentina (a la noche ya no se adelanta un día).
- Corregido "reuniónes" → "reuniones ya pasadas".
- Pruebas: `27-calendario-mes` (580 en total).

## Copias de seguridad automáticas en la nube — 28 sep 2026 (caché asignaciones-salon-v42)

- **Todos los domingos a las 3:30** el servidor guarda sola una copia de cada congregación: programa, hermanos, anuncios, ajustes, territorios (con su historial), grupos, lugares, campañas, salidas y avisos de "Lo terminé". Van a Storage (`backups/{código}/`), donde solo entra el servidor.
- Se guardan todas las de las **últimas 8 semanas** y **una por mes durante un año**; las demás se borran solas.
- **Ajustes → Copia de seguridad** (solo Super Admin): la lista de copias, **Hacer una copia ahora**, **Descargar** (⬇) y **Restaurar**, eligiendo qué: "Programa, hermanos, anuncios y ajustes" y/o "Territorios y salidas". Antes de restaurar se guarda una copia "Antes de restaurar" para poder volver atrás, y quien restaura sigue siendo Super Admin. Restaurar no les manda avisos a los hermanos.
- "Importar copia (.json)" también acepta el archivo descargado de la nube (importa el programa).
- Con la app conectada a la nube ya no aparece el cartel "Todavía no hiciste ninguna copia de seguridad".
- Funciones nuevas: `weeklyBackups` y `backups`. Reglas de Storage: `backups/` cerrado para la app. Hay que publicar: `firebase deploy --only functions,storage`.
- Pruebas: `26-copias-nube` y 5 más del servidor (574 del editor, 66 del servidor).

## Código mal escrito: ya no crea una congregación vacía — 28 sep 2026 (caché asignaciones-salon-v41)

- Al conectar con un código que **no existe**, la app ya no crea sola una congregación nueva y vacía: avisa "No encontramos esa congregación" y ofrece **Revisar el código** (vuelve al cuadro con el código escrito) o **Crear una nueva** (con confirmación).
- "Generar uno nuevo" sigue creando la congregación directo, sin preguntar.
- Sin conexión no se toma ninguna decisión (no se sabe si el código existe).
- Pruebas: `25-codigo-inexistente` (561 en total).

## Sin cartel rojo por "Script error." — 28 sep 2026 (caché asignaciones-salon-v40)

- El cartel "Ocurrió un error inesperado" ya no aparece por un **"Script error."**: es un aviso sin detalle que tira un script de otro sitio (Firebase o Google), por ejemplo después de borrar los permisos del navegador, y no rompe nada. Los errores reales de la app se siguen mostrando.
- Pruebas: `24-errores-banner` (554 en total).

## Vista: cada hermano elige sus colores — 28 sep 2026 (caché ver-salon-v34)

- Botón **🎨** en el encabezado de la vista: hoja con 4 estilos (**Clásico**, **Moderno azul**, **Cálido**, **Vibrante**) y el modo (**Claro**, **Oscuro**, **Como el celular**). Cambia al instante y se guarda en ese celular.
- Los que llegan nuevos arrancan con **Moderno azul**; los que ya usaban la app siguen con el Clásico y ven una vez el aviso "Nuevo: elegí tus colores" en Inicio.
- El modo oscuro ya no depende solo del celular: ahora lo pone `html.dk` según lo que elija cada uno. La barra del celular toma el color del encabezado.
- Archivos nuevos: `ver/paletas.css` (colores de cada estilo) y `ver/colores.js` (la hoja y el aviso). Con `?paleta=a|b|c|actual` en el link se puede forzar uno.
- Pruebas: `23-colores-vista` (551 en total).

## Confirmar "Lo terminé" más fácil — 28 sep 2026 (caché asignaciones-salon-v39)

- Los avisos de "Lo terminé" de territorios **sin ficha de asignación** (por ejemplo, trabajados en una salida) ahora también aparecen para confirmar; al confirmarlos queda en el historial quién lo hizo y la fecha.
- **Globito rojo** en la pestaña Territorios con los avisos por confirmar, y un cartel en **Salidas** que lleva directo a la tarjeta "Avisaron que lo terminaron".
- La notificación push abre la app en esa tarjeta (`#terminados`). Hace falta `firebase deploy --only functions`.
- Pruebas: 4 más en `20-territorios`.

## Territorios etapa C: mapa, campañas y registro en PDF — 24 sep 2026 (cachés asignaciones-salon-v38, ver-salon-v32)

- **Dibujar los límites** de cada territorio sobre el mapa (OpenStreetMap, gratis y sin cuentas): desde la ficha → "Dibujar los límites en el mapa". Se tocan las esquinas, los puntos se arrastran para acomodarlos, hay "Deshacer", buscador de calles y la foto de la tarjeta al lado como guía. Los demás territorios se ven de fondo para no superponerlos.
- **Mapa de todos los territorios** (Territorios → 🗺 Mapa), coloreados por el semáforo; tocando uno se abre su ficha. Dice cuáles faltan dibujar.
- **Campañas** (🗓 Campañas): nombre, fechas y territorios ("Todos los disponibles" de un toque). Se asignan varios juntos a un grupo o hermano, y muestra cuántos se cubrieron (terminados dentro de las fechas), con resumen por WhatsApp.
- **Registro de asignación de territorios en PDF** (📄 Registro PDF), por año de servicio (septiembre a agosto): cada territorio con la última vez que se terminó antes del año y cada asignación del año (a quién, desde, terminado). Se conserva la fecha del registro en papel aunque después se termine en la app.
- **Vista, Mis territorios:** si el territorio tiene límites, se ve el **mapa** con el territorio marcado, **"📍 Mi ubicación"** (punto azul que sigue al celular), **"Cómo llegar"** y **"Mapa grande"**; la foto de la tarjeta queda a un toque.
- Leaflet (licencia BSD-2) va copiado en `vendor/leaflet`, así no depende de otro servicio. No hace falta publicar nada en Firebase.
- Pruebas: `22-territorios-mapa` y más en `21-vista-territorios` (528 en total).

## Mis territorios: también los de la salida que conducís — 24 sep 2026 (cachés asignaciones-salon-v37, ver-salon-v31)

- En la vista, la pestaña **Territorios** muestra también los territorios de las salidas que la persona **conduce** en los próximos días ("Para la salida que conducís el sábado 26 · 09:30 · …"), con la tarjeta y "Lo terminé". Antes solo aparecían los asignados a ella o a su grupo desde la ficha del territorio.
- En "Salidas al servicio", cada territorio se puede **tocar para ver su tarjeta** (foto y notas).
- Un territorio sin nombre ya no muestra "1 ·".

## Territorios etapa B: lo que ve cada hermano — 24 sep 2026 (cachés asignaciones-salon-v36, ver-salon-v30)

- **Vista, Inicio → "Salidas al servicio":** las de los próximos 7 días de su grupo y de toda la congregación ("Todas" muestra también las de los otros grupos), con lugar, dirección, quién conduce, territorios y **"Cómo llegar"** (Google Maps). Si no tiene grupo, ve todas.
- **La salida que conduce es una asignación suya:** aparece en "Tu próxima asignación" y en sus asignaciones, con Google Calendar; tocándola va a la tarjeta de esa salida. Le llega un **aviso** cuando se la asignan y **recordatorios** como los de la reunión (según lo que eligió en Recordatorios).
- **Pestaña "Territorios" en la vista** (solo si tiene alguno): sus territorios y los de su grupo, con la foto de la tarjeta, notas y hasta cuándo tiene para terminarlo. **"Lo terminé"** le avisa al encargado (lo pueden tocar quien lo tiene y el encargado o auxiliar del grupo).
- **App de asignaciones → Territorios:** arriba aparecen los avisos "Lo terminé" para **Confirmar** (lo marca terminado en esa fecha) o **Descartar**; contador en la sección.
- **Avisos push nuevos:** conductor de una salida, territorio asignado (al hermano, o al encargado y auxiliar si es de un grupo) y "Lo terminé" (al Super Admin y los Admin de Territorios).
- Servidor: los territorios los puede leer cualquiera con acceso (para ver los suyos); nueva colección `terminados`; funciones `onSalidasWrite`, `onTerritoriosWrite`, `onTerminado` y recordatorios de salidas. **Requiere `firebase deploy --only firestore:rules,functions`.**
- Pruebas: `21-vista-territorios` y una más en `20-territorios` (502 en total), 7 nuevas en las funciones (61).

## Territorios y programa de salidas (etapa A) — 24 sep 2026 (caché asignaciones-salon-v35)

- **Pestaña nueva "Territorios"** en la app de asignaciones, con cuatro secciones:
  - **Salidas:** el programa de salidas al servicio de cada semana: día, hora, lugar de encuentro, quién conduce y qué territorios; cada salida es de un **grupo de predicación** o de **toda la congregación**. Las fijas se repiten solas cada semana (se cambia el conductor o se suspende solo esa semana). **Auto-asignar conductores** reparte parejo entre los que pueden conducir, y **Compartir** manda la semana por WhatsApp.
  - **Territorios:** cada uno con número, zona, tipo, **foto de la tarjeta** (se achica antes de subirla), notas y la última fecha en que se terminó. **Semáforo:** disponibles, asignados, vencidos (más de 4 meses) y "+1 año sin trabajar"; "Para dar primero" los ordena por el que hace más que no se trabaja. Se asigna a un hermano o a un grupo, se marca terminado y queda el historial.
  - **Grupos:** encargado, auxiliar, hermanos (cada uno en un solo grupo) y quiénes pueden conducir. Aparte, los conductores de las salidas de congregación.
  - **Lugares:** casas, esquinas o el Salón, con dirección ("Ver en el mapa").
- **Roles:** nuevo **"Admin — Territorios"** en Acceso (solo ve esta pestaña, y Anuncios si tiene el permiso). El **encargado y el auxiliar de cada grupo** entran a la app aunque tengan "Solo ver" y organizan solo las salidas de su grupo (necesitan el email vinculado).
- Los datos van aparte del documento de la congregación (`terr/grupos`, `terr/lugares`, `terr/territorios`, `salidas/{grupo}`), con reglas propias. **Requiere `firebase deploy --only firestore:rules,storage,functions`.**
- A quien no es Super Admin ya no se le recuerda hacer la copia de seguridad.
- Pruebas: `20-territorios` (485 en total).

## Compartir la app: links y códigos QR — 24 sep 2026 (caché asignaciones-salon-v34)

- Ajustes → **Compartir la app** (Super Admin): el link **para los hermanos** (la vista, donde piden acceso) y el link **para los admins** (la app de asignaciones), cada uno con **WhatsApp** (mensaje listo), **Copiar link** y **Código QR**. El QR se puede **descargar para imprimir**, con título e indicación ("Escaneá con la cámara del celular"), por ejemplo para el tablero de anuncios del salón.
- Acceso → menú de cada persona → **Mandarle el link por WhatsApp**: a quien tiene "Solo ver" le manda el de la vista; a los admins, el de la app de asignaciones.
- El link para admins trae el código de la congregación (`?codigo=`): quien lo abre ya no tiene que escribirlo.
- El QR se genera en el propio celular con `vendor/qrcode.js` (qrcode-generator, licencia MIT), sin servicios externos.
- Pruebas: `19-compartir-app` (446 en total).

## Página para pedir acceso — 24 sep 2026 (cachés asignaciones-salon-v33, ver-salon-v29)

- **Un solo link para toda la congregación.** La vista explica qué es la app antes de iniciar sesión. Quien entra sin estar autorizado ya no ve "Sin acceso todavía, copiá tu email": escribe su nombre y toca **Pedir acceso** (el email lo pone el inicio de sesión, ya comprobado).
- **Mientras espera:** "¡Pedido enviado!", con la opción de instalar la app y de corregir el nombre. Si vuelve más tarde (por el link o por la app instalada), ve el estado de su pedido; si lo rechazaron, lo dice. Cuando lo aprobás, si tiene la página abierta entra sola; si no, al volver ya está adentro, con la bienvenida y los avisos.
- **Super Admin:** arriba de Ajustes → Acceso aparecen las **Solicitudes de acceso**, con numerito en la pestaña Ajustes. Cada pedido trae **sugerido el hermano** que coincide por nombre (sin importar tildes ni mayúsculas); si hay dos parecidos se elige, y si no coincide con nadie hay que elegirlo antes de aprobar. **Aprobar** le da "Solo ver" y lo vincula a ese hermano; **Rechazar** lo deja en "Rechazados" (Borrar le permite volver a pedir).
- **Aviso al celular** de los Super Admin cuando alguien pide acceso (si hay varios, se agrupan). Tocándolo abre la app en Acceso.
- La vista guarda el código de la congregación apenas se abre el link, así la app instalada funciona aunque la persona todavía esté esperando.
- Servidor: reglas nuevas para `congregations/{código}/solicitudes` (un pedido por cuenta, con su propio email) y función `onAccessRequest`. **Requiere `firebase deploy --only firestore:rules,functions`.**
- Pruebas: `18-solicitudes` (436 en total), 6 nuevas en la vista (78) y 2 en las funciones (54).

## Permisos por rol controlados por el servidor — 24 sep 2026 (caché asignaciones-salon-v32)

- **Reglas de Firestore:** un Admin (Equipo técnico, Acomodadores, Asignaciones) ahora solo puede guardar cambios en las reuniones (`weeks`), y en los anuncios si tiene el permiso. Ajustes, accesos, hermanos y el historial del cronómetro quedan solo para el Super Admin. Antes, un Admin podía cambiar cualquier cosa menos los accesos si lo intentaba por fuera de la app.
- **Función nueva `guardRoles`:** dentro de cada reunión, revisa que cada Admin toque solo su área (Equipo técnico, Acomodadores o Programa). Si no, **lo deshace al instante**, le avisa a esa persona ("Ese cambio no corresponde a tu rol y se deshizo") y lo anota en Ajustes → Registro de errores como "🔒 Control de permisos". La corrección no manda avisos push a nadie.
- **Tema claro/oscuro:** ahora es de cada celular. Antes se guardaba en la congregación y el cambio de uno le cambiaba el tema a todos (y un Admin ya no puede tocar los Ajustes).
- **Requiere:** `firebase deploy --only firestore:rules,functions` (desde push-salon-2026).
- Pruebas: `17-permisos-servidor` (417 en total) y 8 nuevas en las funciones (`npm test`, 52).

## Pantallas de bienvenida — 23 sep 2026 (cachés asignaciones-salon-v31, ver-salon-v28)

- **Vista de la congregación:** la primera vez aparecen tres pantallas que se pasan deslizando, con "Saltar" siempre a mano: (1) "Hola, Rebeca" con su próxima asignación (o, si su email no está vinculado, le explica que se lo pida al administrador); (2) Calendario y anuncios; (3) Avisos: "Activar avisos" pide el permiso, manda el aviso de prueba y pregunta "¿Te apareció?" (el mismo paso de la versión anterior). Si la abrió desde Chrome y se puede instalar, antes ofrece **Instalar la app**; en iPhone explica cómo (Compartir → Agregar a inicio). Se vuelve a ver desde el "?".
- **App de asignaciones:** reemplaza el "¡Bienvenido!" viejo por una pantalla según el rol, con los tres consejos que más le sirven (Equipo técnico, Acomodadores, Asignaciones y Solo anuncios). Aparece una vez por celular y por rol; se vuelve a ver desde el "?" → "Ver la bienvenida otra vez".
- **Super Admin → Puesta en marcha:** lista con tildes que se completan solas según los datos reales: nombre y horario de las reuniones, hermanos cargados, accesos dados, emails vinculados y avisos activados por los hermanos (se tilda cuando al menos la mitad de los hermanos con email los tiene). Cada punto lleva a donde se resuelve (por ejemplo Acceso filtrado por "Sin vincular"). Queda también en Ajustes, primera tarjeta.
- Pruebas: `16-bienvenida` y 13 nuevas en la vista pública (405 + 72 en total).

## Bienvenida de la app instalada: activar y comprobar los avisos — 23 sep 2026 (caché ver-salon-v27)

- Android trata la app instalada "Ver Asignaciones" como una app aparte, con su propio permiso de notificaciones: si los avisos se habían activado en Chrome antes de instalarla, a la app instalada le podían quedar apagados y los avisos no aparecían.
- Ahora, la primera vez que se abre la app **instalada**, aparece una bienvenida: **Activar avisos** (pide el permiso desde la propia app) y enseguida manda un aviso de prueba ("✓ Avisos activados") y pregunta "¿Te apareció?". Si no apareció o están bloqueados, explica paso a paso dónde activarlos en los ajustes del teléfono (Android o iPhone).
- Si ya tenía permiso, la bienvenida solo comprueba con el aviso de prueba. "Ahora no" la vuelve a ofrecer a la semana; una vez comprobado, no aparece más en ese celular.

## "Probar en este celular" en la vista de la congregación — 23 sep 2026 (caché ver-salon-v26)

- En la vista de la congregación → Recordatorios → "Cambiar", abajo: **🔔 Probar en este celular**. Manda dos avisos: uno sale del propio celular al instante (prueba que el teléfono muestra los avisos de la app) y otro desde la nube a los 10 segundos (prueba el camino completo, igual que una asignación). Según cuál llegue, explica qué ajustar: permiso de notificaciones de la app en Android/iPhone, ahorro de batería, o "Volver a registrar este celular".
- Si las notificaciones están bloqueadas en la app instalada, el mensaje ahora indica dónde activarlas (Ajustes del teléfono → Aplicaciones → Ver Asignaciones), en lugar del ícono de la barra de direcciones que la app instalada no tiene.
- Nueva función en la nube `testMyDevice` (cualquier persona con acceso a la congregación, solo para su propio celular). **Requiere `firebase deploy --only functions`.**

## Ver qué celulares reciben las notificaciones — 23 sep 2026 (cachés asignaciones-salon-v30, ver-salon-v25)

- Ajustes → **Notificaciones de los hermanos** (Super Admin): lista de los celulares con los avisos activados, agrupados por hermano, con el tipo de celular, cuándo se activó, qué recordatorios eligió y cómo salió el último aviso (✓ enviado / ⚠ falló y por qué). Los que tienen problemas van primero.
- Botón **Enviar prueba** por celular (manda "🔔 Prueba de notificación") y ✕ para quitar un celular viejo o repetido.
- Lista aparte: hermanos con email vinculado que **todavía no activaron** las notificaciones.
- Funciones en la nube: nueva función `devices` (solo Super Admin, con la sesión de Firebase), y cada envío (asignación, anuncio, recordatorio, prueba) deja anotado su resultado en el registro del celular. **Requiere `firebase deploy --only functions`.**
- Vista de la congregación: al activar los avisos se guarda también el tipo de celular (por ejemplo "Android · Chrome · instalada").
- Pruebas: `15-notificaciones` (371 en total).

## Arreglo urgente: la app no se conectaba a la nube — 23 sep 2026 (caché asignaciones-salon-v29)

- **Qué pasaba:** con el guardado por partes, al cargar algo en una semana nueva solo en el Programa, la semana llegaba a la nube sin la parte de Equipo técnico ("roles"). Al abrir la app, un cálculo que recorre todas las semanas fallaba con ese dato incompleto ("Cannot read properties of undefined (reading 'sonido')"), y como eso pasaba antes de conectarse, la app quedaba sin sincronizar.
- **Arreglo:** (1) una semana nueva se sube a la nube completa, con toda su estructura; (2) al abrir, la app completa cualquier semana a la que le falte algo (así se reparan solas las que ya quedaron incompletas, sin perder lo cargado); (3) si algo falla al dibujar la pantalla, la app igual se conecta a la nube y sigue sincronizando.
- El cartel de error ahora muestra el detalle, y los errores quedan guardados en el teléfono aunque no haya conexión (Ajustes → Registro de errores).
- Pruebas: `14-datos-incompletos` (reproduce el caso) y un caso nuevo en `11-guardado-nube` — 359 en total.

## Cronómetro: a qué hora termina la reunión — 23 sep 2026 (caché asignaciones-salon-v27)

- La barra de arriba ya no suma solo las partes terminadas ("1:40 atrasada"): calcula con el reloj real **a qué hora termina la reunión** ("Termina ~21:19 · 4 min tarde"). Suma lo que le queda a la parte en curso (en vivo), las partes que faltan, 20 s por cada cambio de parte, los cánticos con oración, las palabras de conclusión, y lo compara con el fin previsto (hora de inicio de Ajustes + duración). Muestra también cuándo empezó (aprox.).
- Antes de empezar dice "Empieza 19:30 · termina 21:15". Verde a horario (±1 min), rojo si va tarde.
- Si va tarde, una ayuda para el conductor: cuánto debería durar la parte que falta, o cuánto menos cada una si faltan varias (o que ya no se llega).
- Tocando la barra se ve la cuenta completa y se ajustan la duración de la reunión (entre semana y fin de semana por separado) y el tiempo de cada cántico con oración.
- En pantalla completa, debajo del reloj: "Fin ~21:19 · +4 min".
- Arreglo: después de las 21 h (ya otro día en hora UTC), las partes tomadas dejaban de verse como tomadas y el ritmo se reiniciaba. Ahora se usa la fecha local en el cronómetro y en el resto de la app.
- Pruebas: `tests/editor/13-fin-estimado` (351 pruebas en total).

## Registro de errores, pruebas del editor y documentación al día — 23 sep 2026 (cachés asignaciones-salon-v26, ver-salon-v24)

- **Registro de errores:** si algo falla en la app de asignaciones o en la vista de la congregación, queda anotado en la nube (sin datos personales: qué pasó, dónde, rol y tipo de teléfono; máximo 10 por sesión, sin repetir). El Super Admin lo ve en Ajustes → Registro de errores, y la app le avisa cuando hay errores nuevos. Se guardan 30 días. **Requiere publicar las reglas:** `firebase deploy --only firestore:rules` desde `push-salon-2026`.
- **Pruebas del editor:** nuevas en `tests/editor/` (12 archivos, 325 pruebas) con reloj fijo para que den igual cualquier día; `node tests/editor/run.js`. Se borró `tests/app.test.js`, que era de antes del login.
- **Documentación:** README de pruebas, ROADMAP (lo hecho y lo pendiente) y la guía "?" del editor (nueva sección Anuncios, registro de errores y espacio en la nube).

## Guardado por partes: los cambios ya no se pisan — 23 sep 2026 (caché asignaciones-salon-v25)

- Antes, cada guardado subía la congregación completa. Si dos personas guardaban casi a la vez, lo del segundo podía borrar lo del primero; y si alguien editaba sin señal, al reconectarse su copia vieja pisaba todo lo que los demás habían cambiado mientras tanto.
- Ahora la app compara con la última copia recibida de la nube y sube **solo los campos que cambiaron** (por ejemplo, el Micrófono 2 del jueves 24). Dos personas pueden trabajar a la vez, incluso en la misma reunión, sin perder nada; solo si tocan exactamente el mismo puesto queda el último.
- No se sube nada "a ciegas" antes de recibir la copia de la nube, y los campos vacíos por defecto no se suben como si fueran cambios.
- Red de seguridad: si la nube rechazara el guardado por partes por un formato inesperado, se guarda completo como antes.
- Ajustes → Sincronización muestra el espacio que ocupan los datos en la nube (Firebase admite hasta 1 MB). Con el uso actual alcanza para varios años; si pasa del 70 %, al Super Admin le aparece un aviso para archivar los años viejos.
- Exportar CSV: se sacó la columna "Tema" que ya no se usa.

## Ajustes → Acceso para listas largas — 23 sep 2026 (caché asignaciones-salon-v24)

- La lista se agrupa por rol: Super Admin, Admins, Solo anuncios y Solo ver (este último plegado, con la cantidad).
- Buscador por nombre del hermano vinculado o por email (sin importar tildes), que resalta lo que coincide.
- Filtros con cantidad: Todos, Admins, Anuncios (los que pueden publicar), Solo ver y "Sin vincular" (emails que no están asociados a ningún hermano).
- Una línea por persona: nombre, rol y email; 📢 si puede publicar anuncios; botón "Vincular" si no tiene hermano asociado.
- Al tocar una persona se abre su menú: cambiar rol, permiso de anuncios, vincular / cambiar / desvincular hermano y quitar acceso (con Deshacer).
- "+ Agregar persona" pasó arriba y el rol por defecto es "Solo ver" (antes era Super Admin).

## Permiso para publicar anuncios — 23 sep 2026 (caché asignaciones-salon-v23)

- Ajustes → Acceso: cada Admin (Equipo técnico, Acomodadores, Asignaciones) tiene un interruptor "📢 Puede publicar anuncios". Los Super Admin siempre pueden. Al agregar a alguien se puede marcar "También puede publicar anuncios".
- Rol nuevo **Solo anuncios**: entra directo a la gestión de anuncios y no ve ni puede tocar nada más.
- Quien no tiene el permiso no ve la pestaña Anuncios (los sigue viendo en la vista de la congregación).
- Los Admin que ya existían arrancan **sin** el permiso: hay que prenderlo a los hermanos aprobados.
- **Reglas del servidor** (`push-salon-2026/firestore.rules` y `storage.rules`, que se mudaron a esa carpeta para poder publicarlas con la terminal): Firebase rechaza cambios en los anuncios de quien no tiene el permiso; "Solo anuncios" solo puede cambiar los anuncios; y las listas de acceso (roles y permiso de anuncios) solo las cambia un Super Admin, así nadie se da permisos a sí mismo. Adjuntos: solo los que pueden publicar anuncios suben o borran archivos. Hay que publicarlas con `firebase deploy --only firestore:rules,storage` desde `push-salon-2026`.

## "Solo ver" va directo a la vista de la congregación — 23 sep 2026 (caché asignaciones-salon-v22)

- Si alguien con rol "Solo ver" entraba a la app de asignaciones, veía todas las pantallas como Super Admin, aunque no podía guardar nada (Firebase lo bloqueaba y aparecía un error). Ahora ve un aviso breve ("Tu acceso es de solo lectura") y se lo lleva a la vista de la congregación con el código ya puesto.

## Anuncios: nueva gestión, fecha de evento y links — 23 sep 2026 (caché asignaciones-salon-v21, ver-salon-v23)

**Para quien publica (app de asignaciones)**
- Al entrar a Anuncios se ve primero la lista, separada en Fijados, Activos y Vencidos (plegados). El formulario se abre con "+ Nuevo anuncio".
- Cada anuncio tiene un menú ⋯ con Editar, Fijar, Duplicar y Borrar. Borrar ya no pide confirmación: aparece "Deshacer" unos segundos (y lo recuperado no vuelve a notificar).
- "Duplicar" abre una copia para cambiar fecha o texto; si tiene adjunto se reutiliza el mismo archivo, que no se borra mientras algún anuncio lo use.
- Los vencidos tienen "Volver a publicar 30 días" (sin notificar de nuevo).
- Fecha y hora del evento (opcional). "Mostrar hasta" ahora ofrece: Hasta el evento, 7 días, 30 días, Otra fecha… o Siempre. Con fecha de evento, por defecto se muestra hasta ese día.
- Vista previa antes de publicar: la notificación como llega al celular y la tarjeta como la ve la congregación.

**Para la congregación (vista pública)**
- Los anuncios con evento muestran un recuadro con el día, la hora, cuánto falta y el botón "+ Calendar" para Google Calendar. Al compartir, se incluye la fecha.
- Los links del texto se pueden tocar (los emails no se tocan).

## Tira de reuniones y sin "tema" — 23 sep 2026 (caché asignaciones-salon-v20, ver-salon-v22)

- Programa: en lugar de elegir semana y después "Entre semana / Fin de semana", arriba hay una tira con todas las reuniones del mes. Cada una muestra si está completa (✓), cuánto le falta o si está vacía; las pasadas se ven atenuadas y la próxima dice "PRÓXIMA".
- ‹ › cambian de mes; tocando el mes (📅) se abre un calendario con los días de reunión coloreados según su estado.
- La app abre directamente en la próxima reunión. Las subpestañas dicen cuánto falta en cada una ("Equipo técnico · faltan 2", "Programa · ✓").
- Se quitó el "tema de la reunión": ya no se carga ni aparece en listas, PDF, WhatsApp, cronómetro ni en la vista pública.

## Equipo técnico: compacto, selector con ayuda, conflictos de un toque — 23 de septiembre de 2026 (caché `asignaciones-salon-v19`)
- **Una fila por puesto** dentro de una sola lista, agrupada por sección y con sus colores (antes, tarjetas altas en dos columnas). El equipo completo entra en una pantalla del celular. Los puestos con conflicto quedan en rojo y dicen por qué.
- **Selector con ayuda:** solo los habilitados para ese puesto, agrupados en *Disponibles* (primero quien hace más tiempo que no lo hace: "micrófonos: hace 5 sem." / "nunca"), *Ya tienen algo en esta reunión* (con qué) y *No disponibles*. Al elegir, los demás selectores se actualizan.
- **Aviso de conflictos en una línea** ("⚠ 3 puestos a revisar") con **"Usar sugeridos"** (aplica todos los reemplazos, con Deshacer) y "Ver" para el detalle.
- **Menú ⋯ en cada puesto:** reemplazo sugerido ("Si no llega") con "Usar", "Elegir otro", "Ver sus próximas asignaciones" y "Quitar asignación" (con Deshacer). "Si no llega" queda a la vista solo en los puestos con conflicto.
- **Auto-asignar más justo:** evita repetir a quien hizo ese mismo puesto la semana anterior; después elige por menos veces en el puesto, hace más tiempo que no lo hace y menos carga total. Lo que completó queda resaltado con el motivo hasta cambiar de semana, y el aviso tiene **Deshacer**.
- **Tema de la reunión** en una barra "Tema" debajo de Entre semana / Fin de semana, visible en Equipo técnico y en Programa.

## Programa: orador visitante, selector que ayuda a elegir y privilegios — 23 de septiembre de 2026 (cachés `asignaciones-salon-v18` y `ver-salon-v21`)
- **Orador de otra congregación** (fin de semana): "+ Viene de otra congregación" abre dos campos, nombre y congregación. Se guarda en `program.oradorVisitante` y aparece como "Nombre (Congregación)" en la vista pública, WhatsApp, PDF, el resumen del mes y el cronómetro. "← Es de esta congregación" vuelve al selector.
- **Selector de hermanos con ayuda:** al elegir quién tiene una parte, la lista viene agrupada: *Disponibles* (primero quien hace más tiempo que no tiene una parte del programa, con "nunca tuvo parte" / "última: hace 3 sem."), *Ya tienen algo en esta reunión* (con qué), *Sin este privilegio marcado* y *No disponibles*. Al cambiar una asignación, los demás selectores se actualizan. Buscar por nombre sigue funcionando igual.
- **Privilegios del programa en Hermanos** (opcional): Presidente, Oraciones, Discursos, Lector, Estudiante. Si ningún hermano tiene nada marcado, no se filtra; si hay, los que no lo tienen van al grupo "Sin este privilegio marcado" (nunca se bloquea a nadie). Se muestran como etiquetas en la lista de Hermanos.
- **Temas sugeridos** en las partes de estudiante (Empiece conversaciones, Haga revisitas, Haga discípulos, Explique sus creencias, Discurso); se puede seguir escribiendo otro.
- **Minutos vacíos:** al lado del campo avisa "Sin cargar: el cronómetro usa 5 min" (15 en Vida Cristiana).
- **Cánticos:** el campo dice "N.°" (antes se cortaba) y abre el teclado numérico.
- ⚠ Hasta que todos los dispositivos que editan se actualicen, uno con la versión anterior podría borrar los privilegios del programa al guardar. Conviene cargarlos después de abrir la app actualizada en esos dispositivos.

## Cronómetro: el reloj vive en la tarjeta de la parte — 23 de septiembre de 2026 (caché `asignaciones-salon-v17`)
- Ya no hay un panel de reloj aparte arriba: la parte en curso se abre como reloj **dentro de la lista** (número, parte, quién la tiene, tiempo planeado, reloj grande y botón "Iniciar / Terminó"). Las demás quedan como filas chicas; las ya tomadas, compactas con ✓ y su diferencia.
- Al abrir la pestaña, la primera parte que falta tomar ya viene abierta. Al tocar "Terminó", se abre la siguiente y la pantalla se desplaza sola para dejarla a la vista. La línea "Reunión: … atrasada" queda fija arriba al desplazarse.
- El borde de la tarjeta cambia de color con el tiempo (verde, ámbar en el último minuto, rojo pasado). Tocar otra fila con el reloj quieto la abre; si está corriendo, avisa que primero hay que terminar o pausar.
- "Ajustar tiempo" cambia los minutos de la parte sin perderla. Elegir un tiempo estándar en "Otras partes" pone el reloj arriba, fuera de la lista.
- **Arreglo:** si llegaba un cambio de la nube en plena reunión (otro editor guardando algo, o tocar una opción del cronómetro), el reloj que estaba corriendo se reiniciaba. Ahora solo se reinicia si está quieto.
- El reloj ya no se pone ámbar antes de arrancar en las partes de 1 minuto (como el consejo).

## Cronómetro mejorado — 23 de septiembre de 2026 (caché `asignaciones-salon-v16`)
- **Un solo botón grande:** "▶ Iniciar" → "■ Terminó" (dice qué guarda y cuál sigue). Guarda el tiempo y deja lista la parte siguiente, sin arrancarla. En pausa pasa a "▶ Seguir" y aparece "Terminó" chico. "Pausar", "Reiniciar" y "Ajustar tiempo" (minutos a mano) quedan como botones chicos.
- **Cómo va la reunión:** arriba, "Reunión: 1:40 atrasada" / "adelantada" / "a tiempo", sumando las diferencias de las partes ya tomadas. Cada parte tomada muestra su diferencia (+0:50 / −0:10).
- **Pantalla completa:** reloj enorme con fondo verde, ámbar (último minuto) o rojo (pasado). Un toque pausa o sigue; ✕ o Escape sale. La pantalla no se apaga.
- **Vibración faltando 1 minuto** (se puede apagar).
- **Aviso de minutos faltantes:** si a una parte le faltan los minutos en el Programa, lo dice ("sin minutos cargados · usa 5") en vez de ponerlos en silencio.
- **Consejo opcional** (apagado por defecto, vale para toda la congregación): agrega "Consejo · 1 min" después de la Lectura de la Biblia y de cada parte de "Seamos mejores maestros", con el nombre del presidente. Se guarda en el historial como "Consejo (nombre de la parte)".
- Los botones de sonido, probar campanilla y modo flotante pasaron a una sección "Opciones" al final de la pestaña. Se actualizó la guía de uso.

## Hermanos: filtros como botoncitos — 22 de septiembre de 2026 (caché `asignaciones-salon-v15`)
- Completa lo que había quedado afuera del mockup: en el celular, el buscador y "PDF" van en un mismo renglón y los filtros son botoncitos deslizables (Todos, Audio, Video, Micrófonos, Plataforma, Acomodadores, Cronometrista, Sin email) en vez del desplegable. En la computadora sigue el desplegable.

## Mejoras del editor — 22 de septiembre de 2026 (caché `asignaciones-salon-v14`)
**Errores arreglados**
- Programa: los campos de cántico y de minutos se salían de la tarjeta en el celular y la pantalla se corría de costado. Ahora tienen el ancho justo.
- Hermanos en el celular: la tabla dejaba el email, "Este mes" y el botón de editar fuera de la pantalla. En pantallas angostas ahora cada hermano es una tarjeta con todo a la vista y "✎ Editar"; tocar la tarjeta también abre la edición. "+ Agregar hermano" queda flotando abajo. En la computadora sigue la tabla.
- Las hojas que suben desde abajo en el celular ("Compartir" y el nuevo "Más") quedaban tapadas en parte por la barra de pestañas. Ahora quedan por encima.

**Mejoras**
- Programa (celular): los botones entran en un renglón. "Copiar semana anterior" y "No disponibles hoy" pasaron al menú "Más ▾". En la computadora siguen igual.
- Resumen del mes plegable: cerrado de entrada en el celular y abierto en la computadora; recuerda lo que elegiste. La lista del mes usa filas desplegables con equipo técnico y programa juntos (como la vista pública) y avisa cuántos puestos faltan. La impresión del mes no cambia.
- Cronómetro: el reloj pasó arriba de todo y muestra la parte y quién la tiene. Debajo, las partes de la reunión en orden con su tiempo y el nombre (salen del Programa); tocar una la carga en el reloj. "Marcar fin y guardar" la marca con ✓ y deja lista la siguiente. Los tiempos estándar siguen en "Otras partes".
- Ajustes agrupados (Congregación, Avisos, Reportes y datos, Este dispositivo, Ayuda), todas las tarjetas cerradas y con una línea que dice qué hay adentro. Congregación va primero. "Recordatorio del día anterior" pasó a llamarse "Aviso de puestos sin cubrir".

## Pruebas de la vista pública guardadas en el proyecto — 22 de septiembre de 2026 (sin cambio de caché)
- Nuevo `tests/ver.test.js` (51 pruebas, sin dependencias): Google Calendar, recordatorios, calendario desplegable, Inicio, anuncios y estructura del HTML. Se corre con `node tests/ver.test.js`.
- `app.test.js` y su README pasaron a la carpeta `tests/`, donde el propio README decía que estaban (el script buscaba la app una carpeta más arriba). Se aclara que `app.test.js` quedó desactualizado desde que el editor pide login.
- Nuevo `README.md` en la raíz, con una descripción corta del proyecto (es lo que se ve al abrir el repositorio en GitHub).

## Mejoras en Inicio y Anuncios — 22 de septiembre de 2026 (caché `ver-salon-v20`)
**Inicio**
- "Próximas reuniones" usa el mismo formato que el Calendario: filas desplegables con técnico y programa juntos, la próxima abierta (o "HOY" si es hoy).
- Arriba de todo aparece una tarjeta con el anuncio nuevo ("Anuncio nuevo" / "3 anuncios nuevos"), o el fijado si no hay nada sin leer. "Ver" lleva a la pestaña Anuncios.
- Si alguien entra con un email que no está vinculado a ningún hermano, se le explica cómo pedir que lo vinculen (se puede cerrar).

**Anuncios**
- Fechas legibles: "Recién", "Hace 20 min", "Hace 3 h", "Ayer", "18 sept" (la fecha exacta queda al mantener el dedo o pasar el mouse). Si el anuncio vence, dice "Vence hoy / mañana / el sáb 26".
- Cada anuncio es una tarjeta propia; los fijados, con borde dorado. Se sacó el título "Tablero de Anuncios" (repetía el nombre de la pestaña). "Compartir" pasó abajo a la derecha.
- Si "Compartir" falla, aparece un aviso normal que se va solo ("No se pudo compartir este anuncio…") en vez del cartel con el detalle técnico, que queda solo en la consola.

## Calendario: Equipo técnico y Programa juntos — 22 de septiembre de 2026 (caché `ver-salon-v19`)
- Se sacó el interruptor "Equipo técnico / Programa" de la pestaña Calendario, que obligaba a mirar dos vistas para saber quién hacía qué.
- Ahora cada reunión es una fila que se despliega. La **próxima aparece abierta** (con la etiqueta "PRÓXIMA") y las demás cerradas, con una línea de resumen ("Presidente: …" o "Discurso: …"). Si tenés algo en esa reunión, la fila cerrada lo avisa ("Vos: Acomodador 1").
- Al abrir una reunión se ve todo junto, en formato puesto → nombre: el Equipo técnico en dos columnas y el Programa con sus secciones de colores. Tus asignaciones quedan resaltadas con ✓.
- Si está cargado el horario de la reunión, aparece al lado del tipo ("Entre semana · 19:30").
- El buscador, las reuniones pasadas plegadas y la ficha del día desde Inicio siguen igual. La guía de uso se actualizó.

## Google Calendar: se ve cuáles ya agregaste — 22 de septiembre de 2026 (caché `ver-salon-v18`)
- En "Tus otras asignaciones", después de tocar el botón de calendario de una asignación, el ícono pasa a un ✓ verde y queda así la próxima vez que abras la app. Se puede volver a tocar para agregarla otra vez.
- Límites: marca que se abrió Google Calendar, no que se guardó (Google no se lo avisa a la app), y queda guardado solo en ese celular. Las fechas pasadas se limpian solas.
- Se descartó la suscripción automática al calendario: con los recordatorios nuevos quedaba casi redundante, y Google puede tardar hasta un día en reflejar cambios. El mockup queda en `Claude outputs/mockup-suscripcion-calendario.html` por si se retoma.

## Recordatorios automáticos y horario de reunión — 22 de septiembre de 2026 (cachés `asignaciones-salon-v13` y `ver-salon-v17`) — **requiere `firebase deploy --only functions`**
- **Editor → Ajustes → Congregación:** dos campos nuevos y opcionales, "Hora — Entre semana" y "Hora — Fin de semana". Sin horario, todo sigue como antes.
- **Vista pública → Inicio:** nueva fila "🔔 Recordatorios" debajo de tus asignaciones. "Cambiar" abre una hoja con tres opciones combinables: el día anterior (20:00), el mismo día a la mañana (8:00) y unas horas antes (1, 2 o 3 h; solo aparece si hay horario cargado). Si las notificaciones no están activadas, la fila ofrece "Activar".
- **Automático para todos:** quien tiene las notificaciones activadas recibe el aviso del día anterior sin configurar nada.
- **El aviso dice qué asignación es y a qué hora** ("Mañana: Micrófono de pasillo 1 · jueves 24 a las 19:30"). Si hay varias el mismo día, llegan juntas.
- **Siempre con datos actuales:** nueva función `sendScheduledReminders` que corre cada media hora; si te sacaron una asignación, no te avisa. Cada aviso enviado se anota en `sentReminders` para no repetirlo (se limpia solo).
- Con horario cargado, la tarjeta de la próxima asignación muestra la hora y el botón de Google Calendar crea el evento de 19:30 a 21:15 en vez de todo el día.
- Se sacaron los botones "Recordar 1/3 días antes" de la notificación de asignación nueva. Los recordatorios que ya estaban pedidos con esos botones se siguen mandando hasta que se cumplan.

## Guía de uso: ícono "?" en la cabecera — 22 de septiembre de 2026 (caché `ver-salon-v16`)
- El link "Cómo usar esta app" al pie quedaba muy escondido (había que scrollear hasta el final). Ahora es un ícono **"?"** arriba a la derecha de la cabecera, siempre visible — el mismo patrón que ya usa el editor.
- Se sacó el link del pie (queda solo "Política de privacidad").
- La guía ahora se abre como **hoja desde abajo**, igual que la ficha del día, en vez de un cartel centrado. Se cierra con ✕, tocando afuera o con Escape.

## Guía de uso corta en la vista pública — 22 de septiembre de 2026 (caché `ver-salon-v15`)
- `ver.html` (lo que ve la congregación en general) no tenía ninguna explicación de cómo usarla. Se agregó un link "Cómo usar esta app" al pie, junto a "Política de privacidad", que abre una guía corta con secciones plegables: Inicio, Calendario, Anuncios, Notificaciones, Instalar en el celular, e Iniciar sesión.
- El editor (`asignaciones-salon.html`) ya tenía su propia guía (botón "?" del header y "Ajustes → Guía de uso") desde antes — esto solo cubre el lado que le faltaba, la vista pública.

## Ícono del Tablero de Anuncios — 22 de septiembre de 2026 (caché `ver-salon-v14`)
- El ícono junto a "Tablero de Anuncios" (una etiqueta/tag) se veía como un garabato poco reconocible. Se cambió por un megáfono, más claro para representar anuncios.
- Requiere subir `ver/ver.html` y `ver/service-worker.js` a GitHub.

## Arreglo de fondo: "Compartir" con imagen daba NotAllowedError en Android — 21 de septiembre de 2026 (caché `ver-salon-v13`)
- Causa real (gracias al detalle del error que mandó Hugo): en Android, `navigator.share()` solo funciona si se llama en el mismo instante sincrónico del toque — cualquier espera de por medio, aunque sea consultar la copia guardada en el celular, hace que deje de contar como un toque directo y tire `NotAllowedError: Permission denied` en silencio.
- Ahora la app mantiene en memoria las fotos y PDFs que ya guardó sola en segundo plano, y "Compartir" los usa directo, sin esperar nada. Si el archivo todavía no está en memoria (recién publicado), comparte el texto y el link al instante en vez de fallar, y lo va guardando para la próxima vez.
- El cartel de error en pantalla que se agregó recién queda por ahora, por las dudas.
- Requiere subir `ver/ver.html` y `ver/service-worker.js` a GitHub.

## Diagnóstico temporal: "Compartir" sigue sin hacer nada en algunas fotos — 21 de septiembre de 2026 (caché `ver-salon-v12`)
- El error real de "Compartir" estaba silenciado a propósito (para no mostrar nada cuando alguien cierra el cartel sin elegir). Como sigue fallando en algunos casos, ahora **muestra el error técnico en pantalla** (temporal, para diagnosticar) además de dejarlo en la consola. Sacar esto una vez identificada la causa real.
- Requiere subir `ver/ver.html` y `ver/service-worker.js` a GitHub.

## Arreglo: "Compartir" no hacía nada en anuncios con imagen recién cargada — 21 de septiembre de 2026 (caché `ver-salon-v10`)
- Cuando el anuncio tenía una imagen que todavía no se había guardado sola en el celular, "Compartir" se quedaba esperando bajarla de internet — y para cuando terminaba, el navegador ya no consideraba que fue un toque directo (sobre todo en iPhone) y bloqueaba el cartel de compartir sin avisar nada. Ahora "Compartir" nunca espera una descarga: usa solo la copia que la app ya guardó sola en segundo plano, y si todavía no está, comparte el texto y el link al instante (la imagen se sigue bajando sola para la próxima vez).
- De paso: si el anuncio tiene título, el cartel de compartir usa ese título en vez de uno genérico.
- Requiere subir `ver/ver.html` y `ver/service-worker.js` a GitHub.

## Tocar un PDF de un anuncio ya no lo descarga solo — 21 de septiembre de 2026 (caché `ver-salon-v9`)
- Antes, si el PDF ya estaba guardado en el dispositivo (lo más común, porque la app los guarda solos al entrar a Anuncios), tocarlo lo **descargaba** en vez de abrirlo para leerlo — comportamiento distinto según si estaba guardado o no. Ahora tocar un PDF siempre lo **abre para verlo** en una pestaña nueva. Para guardar una copia está el botón "Compartir" de cada anuncio (como ya funciona con las imágenes).
- Requiere subir `ver/ver.html` y `ver/service-worker.js` a GitHub.

## Título y edición de anuncios — 21 de septiembre de 2026 (cachés `asignaciones-salon-v12` y `ver-salon-v8`)
- Los anuncios ahora pueden tener un **título opcional** (se destaca en negrita arriba del mensaje, en la lista de gestión, en la vista pública y en la notificación push).
- Se puede **editar un anuncio ya publicado**: botón "✏️ Editar" en la lista de gestión, abre el mismo formulario precargado. Guardar cambios no crea un anuncio nuevo, mantiene la fecha de publicación original y **no vuelve a notificar**. Se puede cambiar el texto, el título, el vencimiento, si está fijado, y reemplazar o quitar el archivo adjunto.
- En la lista de gestión (solo para editores) se ve quién y cuándo editó cada anuncio. En la vista pública solo aparece "· editado", sin nombre.
- Requiere subir `asignaciones-salon.html`, `service-worker.js`, `ver/ver.html` y `ver/service-worker.js` a GitHub (no toca las funciones en la nube, no hace falta `firebase deploy`).

## Funciones en la nube: Node 22 y recordatorios protegidos — 21 de septiembre de 2026 (sin cambio de caché)
- **Node 20 → 22** (Node 20 deja de permitir despliegues el 30-oct-2026). `firebase-admin` 13.10 y `firebase-functions` 7.4. Hay que actualizar `firebase-tools` (`npm i -g firebase-tools@latest`), correr `npm install` dentro de `functions` y luego `firebase deploy --only functions`.
- **`saveReminder` ya no es público sin control**: solo acepta pedidos desde `hugoescalda21.github.io`, valida el formato (código, fecha entre ayer y +120 días, largo del token), exige que el celular ya esté registrado en `pushSubscriptions` con el mismo código y publicador, y guarda el recordatorio con un id fijo (tocar dos veces "Recordar" no lo duplica). Los errores ya no devuelven detalles internos.
- La lógica pura (qué asignaciones son nuevas, qué anuncios se notifican, validación de recordatorios) pasó a `functions/lib.js` y `npm test` (`test-diff.js`, 27 pruebas) la verifica sin conexión.

## Nombre "Anuncios" — 21 de septiembre de 2026 (cachés `asignaciones-salon-v11` y `ver-salon-v7`)
- Lo que antes se llamaba "Avisos" pasa a llamarse **Anuncios** en toda la interfaz (pestaña de la vista pública, Gestión de Anuncios, botones, mensajes y textos de las notificaciones). Los datos guardados no cambian. Las notificaciones abren la pestaña con `?tab=anuncios` (el enlace viejo `?tab=avisos` sigue funcionando). Requiere `firebase deploy --only functions`.

## Vista pública (`ver.html`), rediseño con pestañas — 21 de septiembre de 2026 (caché `ver-salon-v6`)
- **Barra de pestañas abajo**: Inicio, Calendario y Avisos. Cada pantalla tiene un solo trabajo y nada empuja al calendario hacia abajo.
- **Inicio**: tarjeta destacada con "tu próxima asignación" (con cuenta regresiva: hoy / mañana / en N días), tus otras asignaciones, y las próximas dos reuniones del Salón.
- **Calendario**: el mes completo con la búsqueda y el selector Equipo técnico / Programa (igual que antes, en su propia pestaña).
- **Avisos**: el tablero completo. La pestaña muestra un número rojo con los avisos que ese celular todavía no abrió (se guarda solo en el dispositivo).
- Las notificaciones de avisos abren directo en la pestaña Avisos (`?tab=avisos`). Requiere `firebase deploy --only functions`.
- Pulido visual: íconos propios en vez de emojis, áreas táctiles de 44 px, transiciones cortas, pantalla de carga con esqueletos y **modo oscuro** automático.

## Vista pública (`ver.html`) — 21 de septiembre de 2026 (caché `ver-salon-v5`)
- **Sin conexión**: la vista pública guarda una copia local de los datos y de los avisos vigentes (texto, imágenes y PDF), y muestra "Sin conexión · mostrando la última copia guardada". Los archivos de avisos que vencen se borran solos del dispositivo. Los archivos se guardan solo si el almacenamiento tiene CORS habilitado (ver instrucciones en la conversación / Cloud Shell).
- **Compartir un aviso** (botón en cada aviso y en la imagen ampliada): manda el archivo real (foto o PDF) más el texto por WhatsApp u otra app; si no se puede mandar el archivo, comparte el texto y el link a la app.
- **Imagen ampliada**: tocar la foto de un aviso la abre a pantalla completa, con zoom con dos dedos.

## v10 — 21 de septiembre de 2026
- **Avisos desde el celular**: nuevo botón "Avisos" en la barra inferior (antes solo estaba en la barra de arriba, que se oculta en pantallas angostas, así que solo se podía publicar desde la PC).
- **Fotos optimizadas antes de subir**: se reducen a 1600 px de lado (JPEG 85 %), pasan de varios MB a unos cientos de KB. Sube más rápido con datos móviles y ya no se rechazan fotos por pasar los 10 MB. Los PDF se suben tal cual.

## v9 — 21 de septiembre de 2026
- **Avisos con notificación**: al publicar un aviso hay un casillero "Avisar por notificación" (marcado por defecto). Si está marcado, les llega un push a todos los dispositivos suscriptos de la congregación ("📢 Nuevo aviso" + las primeras palabras; "📎 con archivo adjunto" si lo tiene). Borrar o fijar un aviso no notifica.
- **Vencimiento automático**: cada aviso tiene "Mostrar hasta" (7, 30 o 90 días, o sin vencimiento). Al vencer sale del tablero público; el editor lo sigue viendo en Gestión de Avisos, marcado, y puede borrarlo.
- **Fijar arriba** (📌): un aviso fijado queda primero aunque haya otros más nuevos; se puede fijar/quitar desde Gestión de Avisos.
- **Tablero público más compacto**: 3 avisos a la vista y el resto plegado en "Ver anteriores (N)"; imágenes en miniatura (160 px); PDF con el nombre cortado en una línea; texto largo recortado a 3 líneas con "Ver más"; etiqueta "nuevo" durante 48 horas.
- Requiere `firebase deploy --only functions` (push de avisos).

## v8 — 21 de septiembre de 2026
- **Avisos con archivo adjunto, arreglado**: la subida de fotos y PDF se quedaba en 0% porque Firebase Storage nunca se había iniciado en el proyecto. Ya está activo y funciona.
- La subida ya no se corta a los 15 segundos fijos: solo se cancela si pasa 45 segundos sin avanzar, así un PDF grande con datos móviles puede terminar.
- Los errores al publicar un aviso ahora dicen la causa real (sin permiso, sesión vencida, sin conexión, archivo muy pesado o de tipo no permitido) en vez de culpar siempre a CORS.
- Se valida antes de subir: solo fotos o PDF, hasta 10 MB.
- Nuevo `storage.rules` (hay que pegarlo a mano en Firebase → Storage → Reglas), y `firestore.rules` actualizado con el bloque de notificaciones push que ya estaba publicado en la consola.
- **Notificaciones push corregidas** (función en la nube, se publica aparte con `firebase deploy --only functions`): los avisos de equipo técnico decían "tienes una asignación: Asignación"; ahora dicen el puesto real (Consola de audio, Video y Zoom, Micrófono de pasillo N, Acomodador N, Cronometrista). Al tocar el aviso se abre la vista pública en vez de una página inexistente, y el ícono chico ya no apunta a una ruta rota.
- **Vista pública, suscripción que se repara sola:** si el permiso de notificaciones ya está concedido, cada vez que se abre `ver.html` se vuelve a guardar el registro del celular, así no hace falta volver a tocar "Sí, avisame" si el registro se perdió.
- **Vista pública, avisos con la app abierta:** el aviso de asignación nueva se muestra como cartel dentro de la página (antes en Android quedaba solo como una campanita en la barra de estado y, en algunos casos, no se veía).
- Nueva función `onPushSubscriptionDeleted` que deja anotado en los registros cuándo se borra el registro de un celular, para diagnosticar pérdidas de suscripción.

## v6 — 14 de septiembre de 2026
- **Login con Google** ("Continuar con Google"), junto al link por email — un toque, sin esperar el correo. Usa ventana emergente para evitar un problema conocido de Chrome con la redirección.
- **Reparación automática de asignaciones fantasma**: si borrabas a un hermano que ya tenía algo asignado, esa asignación quedaba "viva" pero invisible, y Auto-asignar la saltaba sin avisar. Ahora se limpia sola al cargar, y borrar a alguien de ahí en más limpia sus asignaciones viejas en el momento.
- **Auto-asignar ahora respeta el Programa**: evita poner en el equipo técnico a quien ya tiene una parte del Programa esa reunión.
- El aviso de doble asignación ahora **sugiere un reemplazo concreto** por cada puesto en conflicto (con botón "Usar"), y si no hay nadie libre, te dice en qué está ocupado cada capacitado.
- Las tarjetas en conflicto se ven **en rojo de verdad** (antes se confundían con el verde de "completo" por un problema de orden en el CSS).
- **"Equipo técnico" y "Programa" pasan a ser pestañas arriba de todo**, con un puntito de color que indica si esa sección está completa — separado de las pastillas de día, para que no se confundan.
- **Vista pública, rediseño completo**: los tres colores reales de sección (Tesoros de la Biblia, Seamos mejores maestros, Nuestra Vida Cristiana, sacados de la plantilla real de la congregación), íconos SVG en vez de emoji, el día queda fijo al costado mientras scrolleás esa reunión, la reunión ya pasada del mes arranca colapsada, y la barra de búsqueda queda flotando arriba sin duplicarse.

## v5 — 14 de septiembre de 2026 (cambio importante de infraestructura)
- **Acceso con cuenta real (Firebase Authentication)**, en reemplazo del código PIN de la versión anterior. Cada persona inicia sesión con su email — sin contraseña, le llega un link — y Firestore verifica del lado del servidor que esté autorizada antes de entregar cualquier dato. Esto sí es seguridad real, a diferencia del PIN anterior.
- Nueva pantalla **Ajustes → Acceso**, con dos listas separadas: quién puede **editar** y quién solo puede **ver**. Sacar a alguien de la lista le corta el acceso al instante.
- Quien crea una congregación nueva queda agregado solo como su primer editor.
- **`firestore.rules` nuevo** (hay que pegarlo a mano en la consola de Firebase — Anthropic no tiene acceso a ese proyecto) — exige sesión iniciada y email autorizado tanto para leer como para editar.
- La app principal y `ver.html` ahora piden iniciar sesión antes de mostrar nada, salvo que Firebase no esté disponible (por ejemplo, sin internet) — ahí siguen funcionando en modo local como siempre, para no perder esa resistencia.
- Se sacó el sistema de PIN de 4 dígitos de la versión anterior (quedó superado por este).

**Pendiente de tu lado, fuera de la app:** activar "Email link (passwordless)" en Firebase Authentication, agregar tu dominio de GitHub Pages a los dominios autorizados, y publicar `firestore.rules`. Sin esos tres pasos en la consola de Firebase, el login no va a funcionar todavía.

## v4 — 14 de septiembre de 2026
- **Acomodadores** como nuevo puesto del equipo técnico (cantidad configurable en Ajustes), integrado en tarjetas, calendario, auto-asignar, PDF, WhatsApp y CSV.
- **Programa completo de la reunión** (nueva subpestaña "Programa" dentro de cada reunión): Presidente, oraciones, Tesoros de la Biblia, Perlas escondidas, Lectura de la Biblia, partes de estudiante flexibles ("Seamos mejores maestros"), Nuestra Vida Cristiana (también flexible), Estudio bíblico de la congregación, y para Fin de semana: Discurso público con tema, Atalaya y oraciones.
- **Sala auxiliar activable** (Ajustes): duplica Lectura de la Biblia y las partes de estudiante en Auditorio principal / Sala auxiliar, y agrega Consejero de la sala auxiliar. Apagarla no borra lo ya cargado.
- **Minutos por parte** en Seamos mejores maestros y Nuestra Vida Cristiana, con acceso rápido en el Cronómetro ("Partes de esta semana") para no tipear el tiempo a mano.
- **Numeración automática** de las partes (1 al 10) igual que la guía oficial, recalculada sola según cuántas partes haya cargadas.
- **Tres cánticos** (inicial, intermedio, final) con su número, sin nombre de persona asociado.
- El Programa ahora aparece también en **WhatsApp** y el **PDF semanal**, con títulos de sección (Tesoros de la Biblia / Seamos mejores maestros / Nuestra Vida Cristiana) y cánticos incluidos.
- **Buscador de hermanos** en todos los campos de asignación (Equipo técnico y Programa), en reemplazo de la lista desplegable larga — escribís y filtra al toque, con navegación por teclado.
- Los campos ya asignados se marcan en **verde**, y las tarjetas totalmente completas quedan resaltadas.
- **Vista pública (`ver.html`)**: interruptor para ver "Equipo técnico" o "Programa"; la búsqueda por nombre ahora también encuentra asignaciones del Programa (mostrando estudiante y ayudante juntos cuando corresponde); se sumaron los Acomodadores, que faltaban ahí desde que se agregaron a la app principal.
- **Calendario mensual**: nuevo anillo violeta por día (hueco = Programa incompleto, relleno = completo), sin tocar los puntos de colores del equipo técnico.
- Corregido: cambiar algo en el Programa no refrescaba el calendario en vivo.
- Corregido: el fondo blanco de las tarjetas de "Seamos mejores maestros" y "Nuestra Vida Cristiana" no se veía bien en algunos estados.

## v3 — 12 de septiembre de 2026
- Aviso de "hay una versión nueva" cuando se actualiza la app.
- Recordatorio si pasaron 14 días sin exportar una copia de seguridad.
- Botón "Deshacer" al eliminar un hermano o al borrar el historial del cronómetro.
- Pantalla de bienvenida (3 pasos) la primera vez que se abre sin datos cargados.
- Se reemplazó la palabra "puesto" por "asignación" en toda la app.
- Menú "Compartir" que agrupa WhatsApp, PDF e Imprimir en un solo botón.
- Botón "Hoy" para volver rápido a la semana actual.
- Modo oscuro para la pantalla del Cronómetro (pensado para la cabina).
- Botón "Copiar semana anterior" para repetir asignaciones como punto de partida.
- Badge de "Completo" / "Faltan X asignaciones" en el navegador de semanas.
- PDF de "Hermanos por asignación" (quién puede cubrir cada puesto), descargable desde la pestaña Hermanos.
- El PDF semanal ahora muestra la semana en grande y qué asignaciones incluye, pensado para verse bien como archivo compartido en WhatsApp.
- Botón "No disponibles hoy" para excluir a alguien de una reunión puntual sin tocar su estado general.
- Cronómetro: al llegar a cero sigue contando para arriba (+MM:SS), con botón "Marcar fin y guardar" que registra el tiempo real contra el planificado, e historial descargable/compartible.

## v2 — instalación como PWA
- Se agregaron `manifest.json`, íconos y `service-worker.js` para poder instalar la app en la pantalla de inicio del celular y usarla sin conexión.
- Se cambió el guardado de datos a `localStorage` (antes no funcionaba fuera de la vista previa de Claude).

## v1 — primera versión
- App de una sola página: alta de publicadores, reuniones (Entre semana / Fin de semana), 6 asignaciones (Audio, Video, Micrófono 1, Micrófono 2, Plataforma, Cronometrista), detección de conflictos, auto-asignación equitativa, envío por WhatsApp, vista de impresión y copia de seguridad en `.json`.
