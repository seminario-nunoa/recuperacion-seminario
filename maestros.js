/* ============================================================
   Panel de maestros (Agu, 27 dic)
   Orden: jóvenes → un joven → sus libros → sus respuestas, fotos y audios.
   Aquí no hay nombres ni claves: la planilla revisa la entrada y entrega solo lo del barrio del maestro.
   maestros.html?ejemplo muestra el panel con jóvenes inventados, sin conectarse a nada.
   ============================================================ */
(() => {
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbypZ7tE8Ldmd-Umi1ZrmEOsA6CKqILwZ8QRbHNXbuuIn77Xoad4OoVaZSm_u68-OSU/exec";
  const EJEMPLO = new URLSearchParams(location.search).has("ejemplo");
  // "Tareas de 2027" (Agu, 28 dic): segunda parte del panel, aparte de graduación. Está en maestros-2027.js. ?ejemplo=2027 parte ahí (2027e: como estaca)
  const DEMO27 = /^2027/.test(new URLSearchParams(location.search).get("ejemplo") || "");
  let en27 = DEMO27, viejo = false; // viejo: en la otra parte se cambió de barrio y hay que volver a buscar a los jóvenes
  const LIBROS = { LDM: "Libro de Mormón", DYC: "Doctrina y Convenios", AT: "Antiguo Testamento", NT: "Nuevo Testamento" };
  const KSES = "seminario-maestro";
  const raiz = document.getElementById("panel");
  const $ = (s, r = raiz) => r.querySelector(s), $$ = (s, r = raiz) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // En la S4 los nombres van "Apellidos, Nombres"; aquí se leen al derecho
  const alDerecho = (n) => { const p = String(n).split(","); return p.length === 2 ? `${p[1].trim()} ${p[0].trim()}` : n; };
  const fecha = (ms) => ms ? new Date(ms).toLocaleDateString("es-CL", { day: "numeric", month: "long" }) : "";
  const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  let sesion = EJEMPLO ? "ejemplo" : sessionStorage.getItem(KSES) || "";
  const SIN_FILTRO = { libro: "", texto: "", revisar: false, orden: "revisar", baja: true, estado: "" }; // primero los que tienen tareas por revisar
  let filtro = { ...SIN_FILTRO }, aTareas = false; // aTareas: se entró con "Revisar", directo a sus respuestas
  let datos = null, barrio = "", actual = null, libro = "", solo = true, vista = "", parte = "respuestas", abre = "", urls = [], pedido = 0;

  // Los supervisores de Seminario ven lo mismo que los maestros y arriba cambian de barrio (Agu, 28 dic)
  // Parten en el resumen de la estaca. Graduación y Tareas de 2027 se ven solo dentro de cada barrio, en el mismo panel de sus maestros (Agu, 28 dic, 23:31)
  // enInicio: el lugar común de las dos partes, por donde se entra siempre (Agu, 28 dic)
  const PARTE = EJEMPLO ? "" : sessionStorage.getItem(KSES + "-parte") || ""; // al recargar sigue en la parte donde estaba
  let enInicio = !DEMO27 && !location.hash && !PARTE;
  if (PARTE === "27" && !location.hash) en27 = true;
  // Dentro de un barrio, "Graduación" y "Recuperar un año" van en pestañas separadas, cada una con su Elegir y su Seguimiento (Agu, 29 dic). rec: está en la segunda
  let rec = PARTE === "rec";
  // Los que ya pasaron su 4.º año (s5) van en Graduación, en su propio grupo, porque todavía se pueden graduar (Agu, 29 dic)
  const deRecuperar = (j) => !!j.otro && !j.s5, enParte = (j) => deRecuperar(j) === rec;
  const guardaParte = () => { if (EJEMPLO) return; if (enInicio) sessionStorage.removeItem(KSES + "-parte"); else sessionStorage.setItem(KSES + "-parte", en27 ? "27" : rec ? "rec" : "grad"); };
  let verBarrio = EJEMPLO ? "" : (sessionStorage.getItem(KSES + "-ver") || "").replace("estaca", ""); // vacío: toda la estaca
  // Los líderes de estaca ven dentro de un barrio lo mismo que sus maestros (Agu, 29 dic, 00:14), pero no cambian nada: edita() dice quién puede. La planilla también se lo rechaza.
  const edita = () => datos.elige && !datos.mira;
  const comoMaestro = (r) => { if (r.supervisor?.mira && r.supervisor.barrio) { r.mira = r.elige = true; r.quitados = r.jovenes.filter((j) => j.quitado).map((j) => ({ nombre: j.nombre, barrio: j.barrio, motivo: j.quitado.motivo })); r.jovenes = r.jovenes.filter((j) => !j.quitado); r.jovenes.forEach((j) => { j.mio = (j.con || []).length > 0; }); } return r; };
  const enEstaca = () => !!datos.supervisor && !datos.supervisor.barrio;
  const guardaBarrio = (b) => { verBarrio = b; if (!EJEMPLO) sessionStorage.setItem(KSES + "-ver", b); };
  // Si hay una versión más nueva de la página, se vuelve a abrir sola: el navegador guarda la anterior unos minutos
  const VERSION = document.currentScript.src.split("v=")[1] || "";
  const hayNueva = () => EJEMPLO ? "" : Promise.race([new Promise((si) => setTimeout(si, 4000, "")),
    fetch(location.pathname, { cache: "no-store" }).then((r) => r.text()).then((t) => { const v = (t.match(/maestros\.js\?v=(\w+)/) || [])[1]; return v && v !== VERSION && sessionStorage.getItem(KSES + "-version") !== v ? v : ""; }).catch(() => "")]);
  async function api(accion, cuerpo = {}) {
    if (verBarrio) cuerpo = { verBarrio, ...cuerpo };
    if (EJEMPLO) return window.EJEMPLO_MAESTROS(accion, cuerpo, lecturasDe);
    const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ accion, sesion, ...cuerpo }) });
    return r.json();
  }
  const MENSAJES = {
    clave: "La clave no está bien. Revísala e inténtalo de nuevo.",
    bloqueado: "Hubo muchos intentos con claves malas. Espera un rato y prueba otra vez, o avísale a la supervisora de Seminario.",
    sesion: "Pasó mucho rato y se cerró tu entrada. Vuelve a escribir tu clave."
  };
  const SIN_RED = "No se pudo conectar. Revisa tu internet e inténtalo de nuevo.";
  const aviso = EJEMPLO ? `<p class="pm-ejemplo"><b>Demo.</b> Los jóvenes, los maestros y las respuestas son inventados. Lo que marques aquí no se guarda. Ver como: <a href="?ejemplo">maestros de Grecia</a> · <a href="?ejemplo=nuevo">maestros que recién entran</a> · <a href="?ejemplo=supervisor">supervisores</a> · <a href="?ejemplo=2027">tareas de 2027</a> · <a href="?ejemplo=estaca">líderes de estaca</a></p>`.replace(/href="([^"]+)"/g, (x, u) => /[?&]pc\b/.test(location.search) ? `href="${u}&pc"` : x) : "";
  /* ---------- La flecha de atrás del navegador vuelve a la pantalla anterior del panel (Agu, 28 dic) ----------
     Cada pantalla nueva deja una entrada en el historial con lo necesario para volver a dibujarla. */
  const alturas = new Map();
  let huellaDe = "", volviendo = false;
  const sinHash = () => { if (location.hash) history.pushState(null, "", location.pathname + location.search); };
  const quienEntro = () => datos.supervisor ? "s " + (datos.supervisor.nombre || "") : datos.nombre;
  const foto = () => ({ de: quienEntro(), enInicio, en27, rec, vista, barrio, ver: verBarrio, quien: en27 && !enInicio ? window.PANEL27.quien() : null, hash: location.hash });
  function anotarPantalla(altura) {
    const f = foto(), k = JSON.stringify(f);
    if (huellaDe && huellaDe !== k && !volviendo) alturas.set(huellaDe, altura);
    if (k === huellaDe || volviendo || !history.state) history.replaceState(f, ""); else history.pushState(f, "");
    huellaDe = k; volviendo = false;
  }
  window.addEventListener("popstate", async (ev) => {
    const f = ev.state, d = document.querySelector(".pm-lado");
    if (!f || !datos) return; // sin datos guardados es un cambio de #, que se atiende más abajo
    if (d?.open) { // con una ventana abierta, la flecha cierra la ventana (o vuelve a la anterior) y no cambia de pantalla
      const antes = JSON.parse(huellaDe), atras = d.querySelector("[data-atras]");
      history.pushState(antes, "", location.pathname + location.search + antes.hash);
      return atras ? atras.click() : d.close();
    }
    if (f.de !== quienEntro()) return history.replaceState(foto(), "", location.pathname + location.search);
    alturas.set(huellaDe, scrollY);
    const r = /^#joven-/.test(f.hash) ? null : regreso, y = alturas.get(JSON.stringify(f)) || 0, otro = f.ver !== verBarrio || (viejo && (f.enInicio || !f.en27));
    if (r) regreso = null;
    ({ enInicio, en27, rec, vista, barrio } = f); guardaParte();
    volviendo = true;
    if (otro) { guardaBarrio(f.ver); viejo = false; await cargar(); }
    else { window.PANEL27.poner(f.quien); mostrar(); }
    window.scrollTo({ top: y, behavior: "instant" });
    if (r && !r.inicio) reabrir(r);
  });
  const dicho = (t) => datos?.mira ? t.replace(/que elegiste/g, "que eligieron sus maestros").replace(/Los que eligieron sus maestros para trabajar/g, "Los que eligieron sus maestros") : t;
  function pintar(html) {
    const altura = scrollY;
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    document.querySelector(".pm-lado")?.close();
    raiz.innerHTML = aviso + dicho(html);
    // Al pasar a otra pantalla el contenido aparece de a poco; si es la misma, cambia sin efecto (Agu, 27 dic)
    const p = !datos ? "entrada" : enInicio ? "comun" : en27 ? "27" + window.PANEL27.clave() : (rec ? "rec" : "") + vista + location.hash;
    if (p !== pantalla && !matchMedia("(prefers-reduced-motion: reduce)").matches) raiz.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
    pantalla = p;
    if (datos && !html.includes('class="pm-espera"')) anotarPantalla(altura);
  }
  let pantalla = "";
  function cerrar(mensaje) { sesion = vista = barrio = ""; guardaBarrio(""); filtro = { ...SIN_FILTRO }; datos = actual = null; rec = false; en27 = DEMO27; enInicio = !DEMO27; viejo = false; window.PANEL27.olvidar(); ["", "-datos", "-quien"].forEach((x) => sessionStorage.removeItem(KSES + x)); guardaParte(); entrada(mensaje); }

  /* ---------- Ayuda (?): a los maestros les dice qué hacer, paso a paso; a la estaca, de qué se trata (Agu, 27 dic) ----------
     Cada una: título, pasos para el maestro, nota al final y explicación para la estaca. */
  const AYUDA = {
    panel: ["Qué tienes que hacer", ["<b>Elige a tus jóvenes.</b> En “Graduación” están los que se pueden graduar, y en “Recuperar un año”, los demás. En cada una, aprieta “Elegir jóvenes” y márcalos. Se guarda solo. Recién ahí se les abren las tareas.", "<b>Pídeles que entren a la página</b> de recuperación y hagan sus tareas.", "<b>Revisa lo que respondan.</b> Te aparece aquí, en “Tareas pendientes de revisar”.", "<b>Anota su proyecto</b> cuando terminen una semana y te lo muestren."], "Esto es para recuperar años anteriores. Quien falta a una clase de 2027 va en <b>Tareas de 2027</b>. En cada parte hay un signo <b>?</b> que te dice qué hacer ahí.",
      "Es el resumen: cuántos jóvenes están en edad de graduación, cuántos ya cumplen, con cuántos se está trabajando y cuántos no tienen maestro asignado. Aprieta cualquier número para ver quiénes son y cómo van."],
    supervisor: ["Resumen de la estaca", ["Mira cómo van los cinco barrios juntos. Aprieta un número para ver quiénes son.", "En <b>Graduación</b> salen los que sus maestros eligieron, con lo que les falta y su ficha. A los demás los ves al seleccionarlos arriba.", "En <b>Recuperar un año</b> ves a los que no se gradúan ahora y sus maestros eligieron para recuperar un año anterior.", "En <b>Tareas de 2027</b> ves a quiénes les eligieron tareas sus maestros, y cómo van.", "En <b>Vista por barrio</b>, entra a un barrio. Verás el mismo panel que sus maestros: Graduación, Recuperar un año y Tareas de 2027.", "Arriba a la izquierda está la lista para cambiar de barrio o volver a la estaca."], "Dentro de un barrio, lo que elijas o quites le cambia también a sus maestros. Lo que revises queda con tu nombre.",
      "Son los cinco barrios juntos. Aprieta un número para ver quiénes son. En “Graduación” salen los que sus maestros eligieron, con lo que les falta. A los demás los ves al seleccionarlos arriba. En “Recuperar un año”, a los que no se gradúan ahora y recuperan un año anterior. En “Tareas de 2027”, a quiénes les eligieron tareas sus maestros. En “Vista por barrio” entras a uno y ves el mismo panel que sus maestros. Aquí se mira: las tareas las revisan los maestros y los supervisores de Seminario."],
    tareas: ["Tareas pendientes de revisar", ["Están en tres grupos: <b>Graduación</b>, <b>Recuperar un año</b> y <b>Tareas de 2027</b>.", "Aprieta <b>Revisar</b> al lado del joven.", "Lee sus respuestas. Si subió una foto o un audio, ábrelo ahí mismo.", "Si está bien, aprieta <b>Marcar como revisado</b>.", "Si le falta algo, aprieta <b>Le falta completar</b> y avísale tú qué le falta."], "Cuando ya revisaste todo lo de un joven, desaparece de esta lista."],
    vistaJoven: ["Ver la página como la ve el joven", ["Abre su portal, sus libros y sus tareas, con sus datos reales.", "Es solo para mirar: no se puede escribir, marcar ni enviar nada.", "Para salir, aprieta <b>Volver al panel</b>, arriba."], "Solo lo ven los supervisores de Seminario. No necesitas la clave del joven."],
    claveJoven: ["Corregir su clave", ["Úsalo solo si el joven no puede entrar a la página.", "Pregúntale cuál es su clave correcta y aprieta <b>Corregir su clave</b>.", "Escribe los 8 números y aprieta <b>Guardar clave</b>."], "La clave que tenía antes deja de servir."],
    proyectos: ["Proyectos", ["Pídele al joven que te muestre el proyecto de la semana. Él no lo sube a la página.", "Busca esa semana y escribe en <b>¿Qué proyecto hizo?</b> lo que te mostró.", "Aprieta <b>Marcar proyecto como revisado</b>."], "Puede ser el que propone la página u otro parecido. Lo que escribas lo ve también la estaca. Los proyectos son solo de los años anteriores: quien falta a una clase de 2027 hace la tarea de esa misma lección, en <b>Tareas de 2027</b>.",
      "Cada semana de tareas termina con un proyecto, por ejemplo dar una noche de hogar. El joven se lo muestra a su maestro y el maestro anota aquí qué hizo. “Todavía no” quiere decir que su maestro no ha anotado ninguno."],
    elegir: ["Elegir jóvenes para trabajar", ["Marca a los jóvenes con quienes vas a trabajar.", "Aprieta un <b>año</b> para ver cómo lo recupera, o el <b>nombre</b> para ver todos sus años. <b>Ver detalle</b> te lleva a su página.", "No tienes que apretar nada más: al marcar o desmarcar se guarda solo, y abajo a la derecha aparece <b>Guardado</b>.", "Más abajo, aparte, están los que ya pasaron su 4.º año y todavía se pueden graduar.", "¿Quieres trabajar con alguien que no está en estas listas? Búscalo en la pestaña <b>Recuperar un año</b>.", "¿No quieres ver a alguien en la lista? Aprieta <b>Quitar</b>. Si se puede graduar, te pide confirmar y decir por qué.", "Avísales que ya pueden entrar a la página y hacer sus tareas."], "Solo los que marques tendrán las tareas abiertas. Si desmarcas a uno, se le cierran, pero no pierde lo que hizo. A los que quitaste los puedes volver a agregar abajo. Los maestros del barrio comparten esta lista."],
    elegirRec: ["Elegir jóvenes para recuperar un año", ["Aquí están los que no se gradúan ahora y quieren o necesitan recuperar un año anterior. Los que se pueden graduar, también si ya pasaron su 4.º año, están en <b>Graduación</b>.", "Marca a los jóvenes con quienes vas a trabajar.", "Aprieta un <b>año</b> para ver cómo lo recupera, o el <b>nombre</b> para ver todos sus años. <b>Ver detalle</b> te lleva a su página.", "No tienes que apretar nada más: al marcar o desmarcar se guarda solo, y abajo a la derecha aparece <b>Guardado</b>.", "¿Quieres trabajar con otro alumno? Escribe su nombre en <b>Agregar a otro alumno</b> y aprieta <b>Agregar</b>. Si se puede graduar, queda en <b>Graduación</b> y una ventana te avisa.", "¿No quieres ver a alguien en la lista? Aprieta <b>Quitar</b>.", "Avísales que ya pueden entrar a la página y hacer sus tareas."], "Solo los que marques tendrán las tareas abiertas. Si desmarcas a uno, se le cierran, pero no pierde lo que hizo. Un alumno que agregaste sale de la lista si lo desmarcas, y lo puedes volver a agregar abajo. Los maestros del barrio comparten esta lista."],
    seguimiento: ["Seguimiento", ["Mira los cuadros de arriba. Aprieta un número para ver quiénes son y cuánto avanza cada uno.", "Más abajo está la lista. Primero salen los que tienen tareas por revisar.", "Si dice <b>Revisar</b>, apriétalo para ver lo que respondió.", "Aprieta el <b>nombre</b> para ver todo lo que lleva y lo que le falta.", "Si alguien aún no empieza, habla con él y ayúdale a partir.", "¿Falta alguien? Aprieta <b>Elegir jóvenes</b>, arriba o al final de la lista."], "En <b>Graduación</b> salen los que se pueden graduar, y en <b>Recuperar un año</b>, los demás. En las dos, solo los que elegiste.",
      "Es la lista de los jóvenes que en 2027 están en su último año y se pueden graduar. Aparte van los que ya pasaron su 4.º año y todavía se pueden graduar si recuperan lo que deben. Muestra sus créditos, qué libros ya tiene cada uno, cuáles le faltan y cuánto lleva del 75 % de clases que necesita. Aprieta un nombre para ver el detalle, o “Ver ficha” para descargarla en PDF."],
    requisitos: ["Requisitos", ["Mira qué le falta de cada libro: clases, lectura y evaluaciones.", "Aprieta un cuadro para ver el detalle. En <b>Lectura</b> también puedes marcar lo que ya leyó.", "Conversa con el joven y pónganse de acuerdo en qué hacer primero."], "Se actualiza solo.",
      "Es lo que el joven debe completar de cada libro para tener el crédito: las clases que le faltan para llegar al 75 % de asistencia, la lectura y las dos evaluaciones. “Listo” quiere decir que ya lo tiene."],
    respuestas: ["Respuestas", ["Abre cada tarea que diga <b>Por revisar</b> y lee lo que respondió.", "Si subió una foto o un audio, ábrelo ahí mismo.", "Si está bien, aprieta <b>Marcar como revisado</b>.", "Si le falta algo, aprieta <b>Le falta completar</b>. El joven no recibe un aviso ni ve tu comentario, así que cuéntale tú qué le falta."], "“Hay algo nuevo” quiere decir que cambió una respuesta que ya habías revisado.",
      "Son las tareas que el joven hizo en la página para recuperar clases. Su maestro las lee y las marca como revisadas."],
    lecturas: ["Lecturas", ["Mira qué capítulos le faltan por leer.", "Cuando te cuente que leyó uno, márcalo aquí. Se guarda solo, y a él también le sale marcado.", "Él también los puede marcar en su página."], "Si te equivocaste, desmárcalo. Los que marcó el joven los cambia él.",
      "Son los capítulos del libro que el joven debe leer: los que le faltan y los que ya leyó. Los marca él en su página, o su maestro en el panel."],
    evaluaciones: ["Evaluaciones", ["Si debe una, pídele que la responda en su página.", "Cuando diga <b>Por revisar</b>, ábrela y lee sus respuestas.", "Si está bien, aprieta <b>Marcar como revisado</b>. Recién ahí queda completa.", "Si le falta algo, aprieta <b>Le falta completar</b> y avísale tú."], "Son dos por libro, una por semestre.",
      "Son dos por libro, una por semestre. Si el joven no la rindió en clases, la responde en su página, y queda completa cuando su maestro la revisa."],
    clases: ["Clases por dominio", ["Mira a qué clases faltó de cada pasaje de Dominio de la doctrina.", "Si quieres repasar una con él, aprieta <b>Ver clase en el manual</b>.", "Las recupera haciendo la tarea del pasaje en su página."], "Aquí no tienes que marcar nada. “Recuperando” es que ya hizo la tarea y falta que la revises en “Respuestas”, o que él la complete.",
      "Cada libro tiene 24 pasajes de Dominio de la doctrina. Aquí se ven los pasajes donde el joven faltó a clases, y si esas clases están pendientes, recuperándose o ya recuperadas."],
    semestres: ["Clases por semestre", ["Mira cómo le fue en cada semestre y cuántas clases debe para llegar al 75 %.", "Aprieta <b>Clases a las que faltó</b> para ver cuáles fueron."], "Aquí no tienes que marcar nada. Las clases se recuperan haciendo las tareas de la página.", "Muestra cómo le fue al joven en cada semestre: a cuántas clases asistió, cuántas debe para llegar al 75 %, y a cuáles faltó."],
    barrios: ["Por barrio", [], "", "Los números de graduación, separados por barrio. Cuentan solo a los que en 2027 están en su último año. Aprieta un número para ver quiénes son."],
    libros: ["Libros que faltan por recuperar", [], "", "A cuántos de los que en 2027 están en su último año les falta completar cada libro. Cada año de Seminario corresponde a un libro. Aprieta uno para ver a quiénes les falta."],
    s5: ["Ya pasaron su 4.º año y se pueden graduar", [], "", "Son jóvenes que ya terminaron sus 4 años de Seminario sin completar los 4 créditos. Todavía pueden graduarse si recuperan lo que deben. Van aparte, para no mezclarlos con los que están en su último año en 2027."],
    agregar: ["Agregar a otro alumno", ["Escribe su nombre o apellido. Salen los inscritos de tu barrio desde 2023, también los que ya salieron de Seminario.", "Aprieta su nombre para ver, año por año, cómo va y qué le falta. Mirar no cambia nada.", "Aprieta <b>Agregar</b>. Queda marcado y se le abren las tareas.", "Si se puede graduar, queda en <b>Graduación</b> y una ventana te avisa."], "Si después lo desmarcas, sale de la lista, pero no pierde lo que hizo."],
    quitados: ["Los que quitaste", ["Aquí quedan los que se pueden graduar y quitaste de la lista, con el motivo que escribiste.", "Si te equivocaste, aprieta <b>Volver a agregar</b>."], "No pierden lo que hicieron."],
    lleva: ["Lo que ya tiene y lo que le falta", [], "", "Hay una fila por cada año de Seminario. “Ya tiene” es lo que completó en clases o recuperando, y “Le falta” es lo que necesita para tener el crédito. Aprieta un cuadro para ver el detalle."],
    recuperar: ["Recuperar un año", [], "", "Graduación muestra a los que se pueden graduar: los que en 2027 están en su último año y, aparte, los que ya pasaron su 4.º año. Aquí salen los demás jóvenes que recuperan un año anterior, y solo si sus maestros los eligieron para trabajar. Recuperar un año es completar las clases, la lectura y las evaluaciones que faltaron de ese año. No es lo mismo que las Tareas de 2027, que son las clases a las que alguien falta este año."],
    creditos: ["Créditos que ya tienen", [], "", "Cada semestre completo da medio crédito, y para graduarse se necesitan 4. Los créditos los registra Seminario, así que no cambian solos con lo que avancen en la página."]
  };
  const ayuda = (k) => `&nbsp;<button type="button" class="pm-que" data-ayuda="${k}" aria-label="${edita() && AYUDA[k][1].length ? "Qué hacer en" : "De qué se trata"}: ${AYUDA[k][0]}">?</button>`;
  const ayudaParte = (k) => `<button type="button" class="pm-link pm-ayudame" data-ayuda="${k}"><span class="pm-que" aria-hidden="true">?</span> ${edita() ? "Qué tengo que hacer aquí" : "De qué se trata"}</button>`;
  raiz.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-ayuda]");
    if (!b || !datos) return;
    const [t, pasos, nota, estaca] = AYUDA[b.dataset.ayuda], hace = pasos.length > 0 && (datos.elige || (b.dataset.ayuda === "supervisor" && !datos.supervisor.mira));
    alLado({ titulo: !datos.elige && b.dataset.ayuda === "panel" ? "Resumen" : !datos.elige && b.dataset.ayuda === "seguimiento" ? hoja() : t, dice: !hace ? "De qué se trata" : datos.mira ? "Lo que hacen aquí sus maestros" : b.dataset.ayuda === "panel" ? "Los pasos, en orden" : "Qué tienes que hacer",
      cuerpo: hace ? `<ol class="pm-pasos">${pasos.map((x) => `<li>${x}</li>`).join("")}</ol>${nota ? `<p class="pm-pasos__nota">${nota}</p>` : ""}` : `<p>${estaca}</p>` });
  });

  // Mientras llegan los datos: un libro que pasa sus hojas y una frase corta (Agu, 28 dic)
  const espera = (t, chica = true) => `<div class="pm-espera${chica ? " pm-espera--chica" : ""}" role="status"><span class="pm-libro" aria-hidden="true"><i></i><i></i><i></i></span><p>${t}</p>${chica ? "" : `<small>Toma solo unos segundos.</small>`}</div>`;

  /* ---------- Entrada ---------- */
  function entrada(mensaje = "") {
    pintar(`<form class="pm-entrada"><h1>Panel de maestros</h1>
      <p class="pm-suave">Para acompañar a los jóvenes que recuperan clases de Seminario, de años anteriores o de este año.</p>
      <label>Clave<input name="clave" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required></label>
      <button class="boton-rojo">Entrar</button>
      <p class="pm-error" role="alert">${esc(mensaje)}</p>
      <p class="pm-suave">Si olvidaste tu clave, pídele una nueva a la supervisora de Seminario.</p>
      <a class="pm-suave" href="index.html">Soy alumno: ir a la página de recuperación</a></form>`);
    $("form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = ev.target, b = $("button", f), e = $(".pm-error", f);
      b.disabled = true; b.textContent = "Entrando…"; e.textContent = "";
      try {
        const r = await api("maestroEntrar", { clave: f.clave.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "") });
        if (r.ok) { sesion = r.sesion; sessionStorage.setItem(KSES, sesion); sessionStorage.removeItem(KSES + "-quien"); return cargar(); }
        e.textContent = MENSAJES[r.error] || SIN_RED;
      } catch (x) { e.textContent = SIN_RED; }
      b.disabled = false; b.textContent = "Entrar";
    });
  }
  /* Al volver de la página de los jóvenes o al recargar, el panel aparece al tiro con lo último que se vio y se pone al día por detrás (Agu, 29 dic).
     Queda solo en esta pestaña: se borra al salir y al cerrarla, y no sirve con otra entrada ni después de 2 horas */
  const KDATOS = KSES + "-datos";
  let toco = false;
  window.addEventListener("pagehide", () => {
    if (EJEMPLO) return;
    try {
      if (!sesion || !datos || viejo) return sessionStorage.removeItem(KDATOS);
      sessionStorage.setItem(KDATOS, JSON.stringify({ sesion, v: VERSION, ver: verBarrio, cuando: Date.now(), vista, y: scrollY, datos, p27: window.PANEL27.guarda() }));
    } catch (e) { sessionStorage.removeItem(KDATOS); } // no cupo: la próxima vez se carga como siempre
  });
  function loUltimo() {
    let c = null;
    try { c = JSON.parse(sessionStorage.getItem(KDATOS) || "null"); } catch (e) { /* se carga como siempre */ }
    sessionStorage.removeItem(KDATOS);
    if (!c || c.sesion !== sesion || c.v !== VERSION || c.ver !== verBarrio || Date.now() - c.cuando > 2 * 36e5) return false;
    datos = c.datos; vista = c.vista; if (c.p27) window.PANEL27.repone(c.p27);
    mostrar(); window.scrollTo({ top: c.y, behavior: "instant" });
    ["pointerdown", "keydown"].forEach((t) => document.addEventListener(t, () => { toco = true; }, { once: true, capture: true }));
    alDiaPorDetras(!!c.p27);
    return true;
  }
  async function alDiaPorDetras(con27) {
    const antes = sesion, ver = verBarrio;
    try {
      const [r, r27, version] = await Promise.all([api("maestroJovenes"), con27 ? api("maestro27") : null, hayNueva()]);
      if (sesion !== antes) return;
      if (r.error === "sesion") return cerrar(MENSAJES.sesion);
      // Si ya está haciendo algo, no se le mueve la pantalla: sigue con lo que tenía, y "Actualizar" lo trae de nuevo
      if (!r.ok || toco || guardando || verBarrio !== ver) return;
      if (version) { sessionStorage.setItem(KSES + "-version", version); return location.reload(); }
      const y = scrollY;
      datos = comoMaestro(r); datos.hora = ahora(); if (r27?.ok) window.PANEL27.nuevo(r27);
      mostrar(); window.scrollTo({ top: y, behavior: "instant" });
    } catch (e) { /* sin internet: queda lo último que se vio, con su hora */ }
  }
  const ahora = () => new Date().toLocaleString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).replace(",", "");
  async function cargar() {
    if (guardando) await guardando;
    if (!sesion) return;
    window.PANEL27.olvidar();
    pintar(espera("Estamos buscando a tus jóvenes…", false));
    try {
      const [r, version] = await Promise.all([api("maestroJovenes"), hayNueva()]);
      if (version) { sessionStorage.setItem(KSES + "-version", version); return location.reload(); }
      if (!r.ok) { if (r.error === "sesion") return cerrar(MENSAJES.sesion); throw new Error(r.error); }
      if (r.supervisor) guardaBarrio(r.supervisor.barrio);
      datos = comoMaestro(r); datos.hora = ahora(); mostrar(); avisarPrimero();
    } catch (e) { reintentar(cargar); }
  }
  // (La fecha de la clave es la del último reinicio: al cambiarla, todos ven la bienvenida otra vez)
  // La primera vez que entran en ese aparato se les da la bienvenida, con los pasos. Después, los pasos salen solo mientras no hayan elegido a nadie (Agu y una maestra, 27 dic)
  function avisarPrimero() {
    if ((en27 && !enInicio) || !datos.elige || datos.supervisor || location.hash) return;
    const barrio = datos.jovenes[0]?.barrio || "", K = "seminario-panel-bienvenida-20261228-" + barrio, eligio = datos.jovenes.some((j) => j.mio);
    let nueva = false; // la demo no guarda nada
    if (!EJEMPLO) try { nueva = !localStorage.getItem(K); localStorage.setItem(K, "1"); } catch (e) { nueva = false; }
    // Sin nadie elegido, la bienvenida va escrita en el mismo inicio y no se va hasta que elijan (Agu, 28 dic)
    if (eligio ? !nueva : enInicio) return;
    const pasos = `<ol class="pm-pasos">${AYUDA.panel[1].map((x) => `<li>${x}</li>`).join("")}</ol><p class="pm-entiendo"><button class="boton-rojo">${eligio ? "Entiendo" : "Entiendo, elegir jóvenes"}</button></p>`;
    const caja = alLado(nueva && eligio ? { titulo: "¡Te damos la bienvenida!", dice: `${barrio ? `Barrio ${esc(barrio)} · ` : ""}${esc(enOrden(datos.nombre))}`, centro: true,
      cuerpo: `<p class="pm-hola">Gracias por acompañar a los jóvenes. Aquí eliges con quiénes trabajar, revisas sus tareas y ves cómo avanzan para graduarse de Seminario.</p><h3>Qué tienes que hacer</h3>${pasos}` }
      : { titulo: "Qué tienes que hacer", dice: "Todavía no has elegido jóvenes para trabajar.", centro: true, cuerpo: pasos });
    $(".boton-rojo", caja).addEventListener("click", () => { document.querySelector(".pm-lado").close(); if (!eligio) irA("elegir"); });
  }
  function reintentar(fn) {
    pintar(`<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`);
    $(".boton-borde").addEventListener("click", fn);
  }

  /* ---------- Lista de jóvenes ---------- */
  const codigos = (j) => Object.keys(LIBROS).filter((c) => j.libros[c] && (j.libros[c].sem.length || j.libros[c].pasajes));
  const pendientes = (j) => codigos(j).reduce((n, c) => n + j.libros[c].pendientes, 0);
  const barra = (l) => `<span class="pm-barra"><i style="width:${l.debe ? Math.min(100, Math.round(l.clases / l.debe * 100)) : 0}%"></i></span>`;
  /* ---------- Clases por dominio ---------- */
  // Los 24 pasajes de cada libro, en el orden de las Escrituras. Una clase es de un dominio si su lección estudia ese pasaje.
  const DOMINIOS = {
    LDM: "1 Nefi 3:7|2 Nefi 2:25|2 Nefi 2:27|2 Nefi 26:33|2 Nefi 28:30|2 Nefi 32:3|2 Nefi 32:8–9|Mosíah 2:17|Mosíah 2:41|Mosíah 3:19|Mosíah 4:9|Mosíah 18:8–10|Alma 7:11–13|Alma 34:9–10|Alma 39:9|Alma 41:10|Helamán 5:12|3 Nefi 11:10–11|3 Nefi 12:48|3 Nefi 27:20|Éter 12:6|Éter 12:27|Moroni 7:45–48|Moroni 10:4–5".split("|"),
    DYC: ["José Smith—Historia 1:15–20", ..."1:30|1:37–38|6:36|8:2–3|13:1|18:10–11|18:15–16|19:16–19|21:4–6|29:10–11|49:15–17|58:42–43|64:9–11|76:22–24|82:10|84:20–22|88:118|89:18–21|107:8|121:34–36|130:22–23|131:1–4|135:3".split("|").map((x) => "Doctrina y Convenios " + x)],
    AT: "Moisés 1:39|Moisés 7:18|Abraham 2:9–11|Abraham 3:22–23|Génesis 1:26–27|Génesis 2:24|Génesis 39:9|Éxodo 20:3–17|Josué 24:15|Salmos 24:3–4|Proverbios 3:5–6|Isaías 1:18|Isaías 5:20|Isaías 29:13–14|Isaías 53:3–5|Isaías 58:6–7|Isaías 58:13–14|Jeremías 1:4–5|Ezequiel 3:16–17|Ezequiel 37:15–17|Daniel 2:44–45|Amós 3:7|Malaquías 3:8–10|Malaquías 4:5–6".split("|"),
    NT: "Mateo 5:14–16|Mateo 11:28–30|Mateo 16:15–19|Mateo 22:36–39|Lucas 2:10–12|Lucas 22:19–20|Lucas 24:36–39|Juan 3:5|Juan 3:16|Juan 7:17|Juan 17:3|1 Corintios 6:19–20|1 Corintios 11:11|1 Corintios 15:20–22|1 Corintios 15:40–42|Efesios 1:10|Efesios 2:19–20|2 Tesalonicenses 2:1–3|2 Timoteo 3:15–17|Hebreos 12:9|Santiago 1:5–6|Santiago 2:17–18|1 Pedro 4:6|Apocalipsis 20:12".split("|")
  };
  const llano = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[–—‑]/g, "-").replace(/\s+/g, " ");
  // "Alma 34:1–17; 35" → [{ libro, c1, c2, v1, v2 }]; sin versículos vale el capítulo entero
  function referencias(texto) {
    const t = llano(texto).replace(/^lecc(ion)?\.? \d+: /, "").replace(/salmo /g, "salmos "), out = [], re = /((?:[1-4] )?[a-z][a-z -]*?) (\d[\d:;,\- ]*)/g;
    let m;
    while ((m = re.exec(t))) {
      const libro = m[1].replace(/^.*(doctrina y convenios|jose smith-historia)$/, "$1").replace(/^(dyc|d y c)$/, "doctrina y convenios").trim();
      m[2].split(";").forEach((seg) => {
        const [cap, ver] = seg.split(":");
        const rango = (s) => { const r = s.trim().match(/^(\d+)(?:\s*-\s*(\d+))?/); return r && [+r[1], +(r[2] || r[1])]; };
        if (ver === undefined) cap.split(",").forEach((x) => { const r = rango(x); if (r) out.push({ libro, c1: r[0], c2: r[1], v1: 0, v2: 999 }); });
        else ver.split(",").forEach((x) => { const r = rango(x); if (r) out.push({ libro, c1: parseInt(cap, 10), c2: parseInt(cap, 10), v1: r[0], v2: r[1] }); });
      });
    }
    return out;
  }
  const refDom = {};
  Object.values(DOMINIOS).flat().forEach((d) => { refDom[d] = referencias(d)[0]; });
  function dominiosDe(leccion, c) {
    const rs = referencias(leccion);
    return (DOMINIOS[c] || []).filter((d) => { const x = refDom[d]; return rs.some((r) => r.libro === x.libro && r.c1 <= x.c1 && r.c2 >= x.c1 && r.v1 <= x.v2 && r.v2 >= x.v1); });
  }

  /* ---------- Requisitos: clases, lectura y evaluaciones de cada libro ---------- */
  // Lo que falta sale de la S4; lo hecho, de la página. Una evaluación cuenta cuando la maestra la revisa.
  function requisitos(l) {
    if (!l.sem.length) return [];
    const cap = l.sem.reduce((n, s) => n + s.cap, 0), m = l.lectura.match(/(\d+) de (\d+)/), leyo = m ? +m[1] : 0, pide = m ? +m[2] : cap;
    const r = [
      { t: "Clases", ok: l.clases >= l.debe, d: `${l.clases}/${l.debe}` },
      { t: "Lectura", ok: !cap || leyo >= pide, d: `${leyo}/${pide}` }
    ];
    [1, 2].forEach((n) => {
      const s = l.sem.find((x) => x.sem.endsWith("-" + n));
      if (!s) { r.push({ t: "Eval. " + n, no: true }); return; }
      const e = l.evs[n];
      r.push({ t: "Eval. " + n, ok: !s.ev || e === "revisada", d: e === "revisar" ? "Por revisar" : e === "completar" ? "Por com\u00adpletar" : "Falta", aviso: e === "revisar" });
    });
    return r;
  }
  const todos = (j) => codigos(j).flatMap((c) => requisitos(j.libros[c])).filter((r) => !r.no);
  // Cada casilla se entiende sola, con palabras y sin símbolos (Agu, 27 dic)
  const celdas = (l, largo) => requisitos(l).map((r) => {
    const [h, d] = r.d ? r.d.split("/") : [], n = d ? `${h} de ${d}` : r.d, ev = r.t.startsWith("Eval");
    const dice = r.no ? "No debe" : r.ok ? ev ? "Lista" : "Listo" : !largo ? n : ev ? (r.d === "Falta" ? "Le falta rendirla" : r.d) : r.t === "Clases" ? `Ha recuperado ${n}` : `Ha leído ${n} capítulos`;
    const t = r.t.replace("Eval.", "Evaluación");
    return `<td data-t="${t}"${r.no ? ` class="pm-req--no"` : r.ok ? ` class="pm-req--ok"` : r.aviso ? ` class="pm-req--aviso"` : ""}>${largo && !r.no ? `<button type="button" class="pm-link" data-cuadro="${largo}|${r.t}" aria-label="${LIBROS[largo]}, ${t}: ${dice}. Ver el detalle">${dice}</button>` : dice}</td>`;
  }).join("");
  function tabla(j) {
    const cs = codigos(j).filter((c) => j.libros[c].sem.length);
    if (!cs.length) return "";
    return `<table class="pm-req pm-req--dice"><thead><tr><th scope="col">Libro</th>${["Clases", "Lectura", "Evaluación 1", "Evaluación 2"].map((t) => `<th scope="col">${t}</th>`).join("")}</tr></thead><tbody>${cs.map((c) =>
      `<tr><th scope="row">${LIBROS[c]}</th>${celdas(j.libros[c], c)}</tr>`).join("")}</tbody></table>`;
  }
  /* ---------- Con quiénes trabaja cada maestra ---------- */
  // Quiénes tienen a este joven, sin contar a la que está mirando
  const quienes = (j) => {
    const otras = (j.con || []).filter((n) => !j.mio || n !== datos.nombre);
    return otras.length ? `${j.mio ? "También con" : "Con"} ${otras.join(" y ")}` : j.mio ? "" : "Sin elegir por su maestro";
  };
  // Pestaña aparte con todo el barrio: los marcados son los que salen en el inicio de la maestra
  // Primero lo que ya tiene y después lo que le falta, y por qué: decir "debe todo" parecía que no había hecho nada (Agu, 28 dic)
  const enlista = (xs) => xs.join(", ").replace(/, ([^,]*)$/, " y $1");
  // Cómo le fue en cada semestre de un libro que le toca: lo completó, no lo cursó, lo cursó en otra unidad, o a cuántas clases fue
  const susSemestres = (j, c) => [1, 2].map((n) => `${ANIO[c]}-${n}`).filter((sem) => !j.otro || j.cursos.includes(sem)).map((sem) => {
    const s = j.libros[c]?.sem.find((x) => x.sem === sem), m = String(s?.asis || "").match(/^(\d+) de (\d+)/);
    return { n: +sem.slice(-1), es: !s ? "listo" : s.como === "No lo cursó" ? "no" : m ? "fue" : "otra", fue: m ? +m[1] : 0, de: m ? +m[2] : 0 };
  });
  const fueA = (fue, de) => fue ? `fue a ${fue} de ${de} clases` : `no fue a ninguna de las ${de} clases`;
  function loHecho(j, c) {
    const xs = susSemestres(j, c), dice = { listo: () => "lo completó", no: () => "no lo cursó", otra: () => "estaba en otra unidad", fue: (x) => fueA(x.fue, x.de) };
    const hizo = xs.every((x) => x.es === xs[0].es) ? dice[xs[0].es]({ fue: xs.reduce((t, x) => t + x.fue, 0), de: xs.reduce((t, x) => t + x.de, 0) })
      : xs.map((x) => `${x.n === 1 ? "el primer semestre" : "el segundo"} ${dice[x.es](x)}`).join(" y ");
    return hizo + (j.libros[c].clases ? `. Ya recuperó ${cuantos(j.libros[c].clases, "clase", "clases")} en la página` : "");
  }
  function loQueFalta(j, c) {
    const l = j.libros[c], n = Math.max(0, l.debe - l.clases), mas = ademas(j, c);
    return enlista([n ? cuantos(n, "clase", "clases") : "", ...mas.split(" y ")].filter(Boolean));
  }
  const sube = (t) => t[0].toUpperCase() + t.slice(1), POR_ANIO = ["NT", "LDM", "DYC", "AT"];
  // En las listas, dos o tres palabras por año; el detalle va adentro, al apretar el nombre. Las frases eran mucho texto (Agu, 28 dic)
  function enCorto(j, c) {
    if (!leToca(j, c)) return ["No le toca", "pm-no"];
    if (!leFalta(j, c)) return ["Completo", "pm-si"];
    const l = j.libros[c], n = Math.max(0, l.debe - l.clases), mas = ademas(j, c);
    if (!n) return [/lectura.*eval/.test(mas) ? "Falta lectura y evaluación" : /lectura/.test(mas) ? "Falta lectura" : "Falta evaluación", ""];
    return [!empezo(l) && susSemestres(j, c).every((x) => x.es === "no") ? "No lo cursó" : n === 1 ? "Falta 1 clase" : `Faltan ${n} clases`, ""];
  }
  const suAnio = (j, c, que = "span") => { const [t, cl] = enCorto(j, c); return `<${que} class="pm-anio ${cl}" data-anio="${ANIO[c]}">${que === "td" && cl !== "pm-no" ? `<button type="button" class="pm-link" data-ano="${c}" aria-label="${ANIO[c]}, ${LIBROS[c]}: ${t}. Ver cómo lo recupera">${t}</button>` : t}</${que}>`; };
  const verCuadro = (c, que, dice, cl = "") => `<button type="button" class="pm-link ${cl}" data-cuadro="${c}|${que}" aria-label="${LIBROS[c]}: ${dice}. Ver el detalle">${dice}</button>`;
  // Dentro de la página del joven: un libro por fila, lo que ya tiene y lo que le falta
  const comoLleva = (j) => `<table class="pm-lleva"><thead><tr><th scope="col">Libro</th><th scope="col">Ya tiene</th><th scope="col">Le falta</th></tr></thead><tbody>${POR_ANIO.filter((c) => leToca(j, c)).map((c) => `<tr><th scope="row">${LIBROS[c]} <span>${ANIO[c]}</span></th>${!leFalta(j, c) ? `<td>${verCuadro(c, "tiene", "Completo", "pm-si")}</td><td>Nada</td>` : `<td>${verCuadro(c, "tiene", sube(loHecho(j, c)))}</td><td>${verCuadro(c, "falta", sube(loQueFalta(j, c)))}</td>`}</tr>`).join("")}</tbody></table>`;
  const aniosDe = (tipo) => POR_ANIO.filter((c) => c !== "NT" || tipo !== "s4");
  const filaElegir = (j, i, marcado) => { const n = esc(alDerecho(j.nombre)); return `<tr class="pm-elegir__fila"><td class="pm-el__marca"><label><input type="checkbox" value="${i}" aria-label="Trabajar con ${n}"${marcado ? " checked" : ""}${edita() ? "" : " disabled"}></label></td><th scope="row"><button type="button" class="pm-link" data-joven="${i}">${n}</button>${tipoDe(j) === "otros" ? `<small>${esc(enQueVa(j))}</small>` : ""}<small data-quienes>${esc(conQuien(j))}</small><small class="pm-marca" role="status"></small></th>${aniosDe(tipoDe(j)).map((c) => suAnio(j, c, "td")).join("")}<td class="pm-el__quitar">${edita() ? `<button type="button" class="pm-link pm-link--quitar" data-quitar="${i}" aria-label="Quitar a ${n} de la lista">Quitar</button>` : ""}</td></tr>`; };
  const conQuien = (j) => quienes(j).replace("Sin elegir por su maestro", "");
  const tablaElegir = (tipo, filas) => `<table class="pm-el${tipo === "s4" ? "" : " pm-el--4"}"><thead><tr><th scope="col">Trabajar</th><th scope="col">Nombre</th>${aniosDe(tipo).map((c) => `<th scope="col">${ANIO[c]}<small>${LIBROS[c]}</small></th>`).join("")}<td></td></tr></thead><tbody>${filas}</tbody></table>`;
  // Tres grupos: los S4 2027, los "S5" (ya pasaron su 4.º año y todavía se pueden graduar) y los que solo se ponen al día (Agu, 28 dic)
  const tipoDe = (j) => !j.otro ? "s4" : j.s5 ? "s5" : "otros";
  function elegir(barrios) {
    const filas = (b, tipo) => datos.jovenes.map((j, i) => [j, i]).filter(([j]) => j.barrio === b && tipoDe(j) === tipo).sort(([x], [y]) => porNombre(x, y)).map(([j, i]) => filaElegir(j, i, j.mio)).join("");
    const fuera = (datos.quitados || []).filter(() => !rec); // solo se anotan los que se pueden graduar
    const listas = rec ? `<fieldset id="pm-otros"><legend>Alumnos que quieren ponerse al día, pero no se gradúan en 2027</legend><p class="pm-suave pm-vacio">Todavía no hay nadie en esta lista.${edita() ? ` <button type="button" class="pm-link" data-iragregar>Buscar y agregar a un alumno</button>` : ""}</p>${tablaElegir("otros", barrios.map((b) => filas(b, "otros")).join(""))}</fieldset>`
      : barrios.map((b) => `<fieldset id="pm-s4"><legend>Jóvenes que se pueden graduar en 2027${barrios.length > 1 ? ` · Barrio ${esc(b)}` : ""}</legend>${tablaElegir("s4", filas(b, "s4"))}</fieldset>`).join("") + `<fieldset id="pm-s5"${datos.jovenes.some((j) => tipoDe(j) === "s5") ? "" : " hidden"}><legend>Ya pasaron su 4.º año y todavía se pueden graduar${ayuda("s5")}</legend>${edita() ? `<p class="pm-suave">Si alguno ya no está en el barrio o no va a recuperar, lo puedes quitar.</p>` : ""}${tablaElegir("s5", barrios.map((b) => filas(b, "s5")).join(""))}</fieldset>`;
    const agrega = rec && edita();
    return `${eligieron() ? `<button type="button" class="pm-link pm-volver" data-vista="jovenes">‹ Seguimiento</button>` : ""}<h1>Elegir jóvenes para trabajar${ayuda(rec ? "elegirRec" : "elegir")}</h1><p class="pm-suave">${rec ? "Son jóvenes que no se gradúan ahora y recuperan un año anterior que no completaron. " : ""}${edita() ? "Marca con quiénes vas a trabajar. Se guarda solo." : "Los marcados son los jóvenes con quienes trabajan sus maestros."} Aprieta un año o el nombre para ver cómo lo recupera.</p><p class="pm-hecho" role="status"></p>
      <form class="pm-elegir">${listas}
      ${agrega || fuera.length ? `<section class="pm-tarjeta pm-agregar">${agrega ? `<h2>Agregar a otro alumno${ayuda("agregar")}</h2><p class="pm-suave">Para quien quiera recuperar y no esté en la lista: alumnos de otros cursos o que ya salieron de Seminario. Busca entre los inscritos de tu barrio desde 2023.</p>
      <input class="pm-buscar" type="search" id="pm-agrega" placeholder="Escribe su nombre o apellido" aria-label="Nombre o apellido del alumno" autocomplete="off"><div id="pm-hallados" aria-live="polite"></div>` : ""}
      ${fuera.length ? `<h3>Los que se pueden graduar y ${datos.mira ? "sus maestros quitaron" : "quitaste"}${edita() ? ayuda("quitados") : ""}</h3><ul class="pm-porver">${fuera.map((q) => `<li><span><b>${esc(alDerecho(q.nombre))}</b><small>${esc(q.motivo)}</small></span>${edita() ? `<button type="button" class="boton-borde" data-vuelve="${datos.quitados.indexOf(q)}" aria-label="Volver a agregar a ${esc(alDerecho(q.nombre))}">Volver a agregar</button>` : ""}</li>`).join("")}</ul>` : ""}</section>` : ""}
      ${rec ? "" : `<p class="pm-suave">¿Buscas a alguien que no está en estas listas? Búscalo en <button type="button" class="pm-link pm-enlinea" data-p27="rec">${RECUPERAR}</button>.</p>`}
      <p class="pm-error" role="alert"></p><button type="button" class="boton-borde" data-vista="jovenes">Ver el seguimiento</button></form>`;
  }
  // Busca en la planilla mientras escribe, y al agregarlo queda marcado y guardado al tiro (Agu, 28 dic)
  function escucharAgregar(f, abrir) {
    const campo = $("#pm-agrega", f), caja = $("#pm-hallados", f);
    let reloj = 0, turno = 0;
    const buscar = async () => {
      const texto = campo.value.trim(), yo = ++turno;
      if (texto.replace(/\s/g, "").length < 3) { caja.innerHTML = ""; return; }
      if (!caja.innerHTML) caja.innerHTML = `<p class="pm-suave">Buscando…</p>`;
      let r;
      try { r = await api("maestroBuscar", { texto }); } catch (e) { r = {}; }
      if (yo !== turno || !caja.isConnected) return;
      if (r.error === "sesion") return cerrar(MENSAJES.sesion);
      if (!r.ok) { caja.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p>`; return; }
      const calza = (j) => llano(texto).split(" ").every((t) => llano(j.nombre).split(/[ ,]+/).some((p) => p.startsWith(t)));
      const enLista = datos.jovenes.filter((j) => tipoDe(j) !== "otros" && calza(j)), fuera = (datos.quitados || []).filter(calza);
      r.alumnos = r.alumnos.filter((a) => ![...enLista, ...fuera].some((j) => j.nombre === a.nombre && j.barrio === a.barrio));
      caja.innerHTML = (enLista.length ? `<p class="pm-suave">${enLista.map((j) => esc(alDerecho(j.nombre))).join(", ")}: ya ${enLista.length === 1 ? "está" : "están"} en la pestaña Graduación.</p>` : "") + (fuera.length ? `<p class="pm-suave">${fuera.map((j) => esc(alDerecho(j.nombre))).join(", ")}: ${fuera.length === 1 ? "lo quitaste" : "los quitaste"} de la lista. En Graduación puedes volver a agregar${fuera.length === 1 ? "lo" : "los"}.</p>` : "") +
        (r.alumnos.length ? `<ul class="pm-porver">${r.alumnos.map((a, n) => `<li><span${a.joven ? ` class="pm-hallado" data-antes="${n}"` : ""}>${a.joven ? `<button type="button" class="pm-link" aria-label="Ver el detalle de ${esc(alDerecho(a.nombre))}">${esc(alDerecho(a.nombre))}</button>` : `<b>${esc(alDerecho(a.nombre))}</b>`}<small>${esc(a.situacion)}</small>${a.joven ? `<span class="pm-anios">${POR_ANIO.filter((c) => leToca(a.joven, c)).map((c) => suAnio(a.joven, c)).join("")}</span><span class="pm-vermas" aria-hidden="true">Ver detalle ›</span>` : ""}</span>${a.ya ? `<span class="pm-suave">Ya está en tu lista</span>` : `<button type="button" class="boton-borde" data-agrega="${n}" aria-label="Agregar a ${esc(alDerecho(a.nombre))}">Agregar</button>`}</li>`).join("")}</ul>${r.total > r.alumnos.length ? `<p class="pm-suave">Hay ${r.total}. Escribe también su apellido para encontrarlo.</p>` : ""}` : enLista.length || fuera.length ? "" : `<p>No encontramos a nadie de tu barrio con ese nombre. Prueba solo con el apellido.</p>`);
      $$("[data-antes]", caja).forEach((x) => x.addEventListener("click", () => ladoAntes(r.alumnos[+x.dataset.antes], $(`[data-agrega="${x.dataset.antes}"]`, caja))));
      $$("[data-agrega]", caja).forEach((b) => b.addEventListener("click", async () => {
        const a = r.alumnos[+b.dataset.agrega];
        b.disabled = true; b.textContent = "Agregando…";
        let x;
        try { x = await api("maestroAgregar", { nombre: a.nombre, barrio: a.barrio }); } catch (e) { x = {}; }
        if (x.error === "sesion") return cerrar(MENSAJES.sesion);
        if (!x.ok) { b.disabled = false; b.textContent = "Agregar"; $(".pm-error", f).textContent = "No se agregó. Revisa tu internet e inténtalo de nuevo."; return; }
        $(".pm-error", f).textContent = ""; a.ya = true;
        let i = datos.jovenes.findIndex((j) => j.nombre === x.joven.nombre && j.barrio === x.joven.barrio);
        if (i < 0) i = datos.jovenes.push(x.joven) - 1; else datos.jovenes[i] = x.joven;
        if (!f.isConnected) return;
        if (!deRecuperar(x.joven)) { rec = false; guardaParte(); lista(); return avisarArriba(x.joven); } // era de Graduación
        const grupo = $("#pm-" + tipoDe(x.joven), f), antes = $(`input[value="${i}"]`, grupo);
        grupo.hidden = false;
        if (antes) antes.checked = true; else { $("tbody", grupo).insertAdjacentHTML("beforeend", filaElegir(x.joven, i, true)); abrir($("tbody", grupo).lastElementChild); }
        f.dispatchEvent(new Event("change"));
        b.outerHTML = `<span class="pm-listo" tabindex="-1">Agregado. Ya tiene sus tareas abiertas</span>`; $(".pm-listo", caja)?.focus();
        if (tipoDe(x.joven) !== "otros") avisarArriba(x.joven);
      }));
    };
    campo.addEventListener("input", () => { clearTimeout(reloj); reloj = setTimeout(buscar, 350); });
    campo.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); clearTimeout(reloj); buscar(); } }); // no guarda la lista sin querer
  }
  // Antes de agregar: cómo va, año por año y semestre por semestre (Agu, 29 dic). Solo lee; agrega el botón del pie, que es el mismo de la lista
  function ladoAntes(a, agregar) {
    const j = a.joven, cs = POR_ANIO.filter((c) => leToca(j, c));
    const caja = alLado({ titulo: esc(alDerecho(a.nombre)), dice: `${esc(a.situacion)} · ${a.ya ? "Ya está en tu lista" : "Todavía no está en tu lista"}`, medio: true,
      cuerpo: `<div class="pm-plan pm-antes">${cs.length ? cs.map((c) => `<section><h3>${ANIO[c]} · ${LIBROS[c]}</h3>${leFalta(j, c) ? `<p><span>Le falta:</span> ${loQueFalta(j, c)}.</p><div data-sems="${c}"></div>` : `<p class="pm-si">Completo</p>`}</section>`).join("") : `<section><p>No tenemos clases suyas de años anteriores.</p></section>`}</div>
      <div class="pm-plan__pie">${agregar ? `<button type="button" class="boton-rojo" data-suma>Agregar a mi lista</button><p class="pm-suave">Mirar aquí no cambia nada.</p>` : `<button type="button" class="boton-borde" data-no>Cerrar</button>`}</div>` });
    const cierra = () => document.querySelector(".pm-lado").close();
    $("[data-no]", caja)?.addEventListener("click", cierra);
    $("[data-suma]", caja)?.addEventListener("click", () => { cierra(); agregar.click(); });
    $$("[data-sems]", caja).forEach((d) => {
      const c = d.dataset.sems;
      trae(d, "Estamos buscando sus clases…", () => api("maestroClases", { joven: j.nombre, barrio: j.barrio, libro: c }), (d, r) => {
        d.innerHTML = semestres(j, c, r.clases) + (r.clases.length ? "" : `<p class="pm-suave">No tenemos la lista clase por clase de este año.</p>`);
        $$("[data-sem]", d).forEach((b) => b.replaceWith(b.textContent)); // aquí no se abre nada que se pueda marcar
        $$("h2", d).forEach((h) => { const t = document.createElement("h4"); t.textContent = h.textContent; h.replaceWith(t); });
        $$("details", d).forEach((x) => { x.open = false; });
      });
    });
  }
  // Al agregar a alguien que se puede graduar, pasa arriba: una ventana lo explica y al cerrarla queda a la vista (Agu, 28 dic)
  function avisarArriba(j) {
    const quien = esc(alDerecho(j.nombre)), debe = susFaltas(j);
    const caja = alLado({ titulo: `${quien} se puede graduar`, centro: true, dice: "Por eso quedó en la pestaña Graduación.",
      cuerpo: `<div class="pm-quitar"><p>${j.s5 ? "Ya pasó su 4.º año de Seminario, pero completa los 4 créditos si recupera lo que debe. Lo encuentras en “Ya pasaron su 4.º año y todavía se pueden graduar”." : `Está en edad de graduación: podría graduarse en 2027. Lo encuentras en “Jóvenes que se pueden graduar en 2027”.`}</p>
      <ul><li>Quedó marcado en tu lista y ya tiene sus tareas abiertas.</li>${debe.length ? `<li>Le falta recuperar: ${enlista(debe.map((c) => LIBROS[c]))}.</li>` : ""}<li>Los líderes de estaca también lo ven entre los que se pueden graduar.</li></ul>
      <div class="pm-quitar__pie"><button type="button" class="boton-rojo" data-entiendo>Entiendo, ver dónde quedó</button></div></div>` });
    $("[data-entiendo]", caja).addEventListener("click", () => {
      document.querySelector(".pm-lado").close();
      const x = $(`.pm-elegir label input[value="${datos.jovenes.findIndex((y) => y.nombre === j.nombre && y.barrio === j.barrio)}"]`);
      if (x) { x.closest(".pm-elegir__fila").scrollIntoView({ block: "center" }); x.focus({ preventScroll: true }); }
    });
  }
  // Quitar a uno que se puede graduar en 2027 pide confirmarlo y decir por qué; la estaca lee el motivo (Agu, 28 dic)
  function avisarQuitar(j, quitar) {
    const quien = esc(alDerecho(j.nombre)), debe = susFaltas(j).length;
    const motivos = [...(debe ? [] : ["Ya cumple y no necesita recuperar"]), "No quiere recuperar por ahora", "No hemos podido hablar con el joven", "Se cambió de barrio o de estaca", "Lo está ayudando otro maestro o líder"];
    const caja = alLado({ titulo: `¿Quitar a ${quien}?`, dice: j.s5 ? "Ya pasó su 4.º año, pero todavía puede graduarse si recupera lo que debe." : "Está en edad de graduación: podría graduarse de Seminario en 2027.", centro: true,
      cuerpo: `<form class="pm-quitar"><p>Si lo quitas:</p><ul><li>Se le cierran las tareas en su página. Lo que ya hizo no se borra.</li><li>Ya no sale en tu lista ni en tu seguimiento.</li><li>La estaca lo sigue viendo entre los que se pueden graduar, con el motivo que elijas aquí.</li><li>Puedes volver a agregarlo cuando quieras, al final de esta página.</li></ul>
      <fieldset><legend>¿Por qué no vas a trabajar con este joven?</legend>${motivos.map((m) => `<label><input type="radio" name="motivo" value="${m}"><span>${m}</span></label>`).join("")}<label><input type="radio" name="motivo" value=""><span>Otro motivo</span></label>
      <div data-otro hidden><textarea maxlength="300" rows="2" aria-label="Escribe el motivo" placeholder="Escríbelo en pocas palabras"></textarea><small>No escribas temas personales, familiares ni de salud.</small></div></fieldset>
      <p class="pm-error" role="alert"></p><div class="pm-quitar__pie"><button type="button" class="boton-borde" data-no>No, dejarlo en mi lista</button><button class="boton-rojo">Sí, quitarlo</button></div></form>` });
    const f = $("form", caja), error = $(".pm-error", f), otro = $("[data-otro]", f);
    $("[data-no]", f).addEventListener("click", () => document.querySelector(".pm-lado").close());
    f.addEventListener("change", (ev) => { if (ev.target.name !== "motivo") return; error.textContent = ""; otro.hidden = !!ev.target.value; if (!otro.hidden) $("textarea", otro).focus(); });
    f.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const m = $("input:checked", f), motivo = m && (m.value || $("textarea", otro).value.trim());
      if (!motivo) { error.textContent = m ? "Escribe el motivo." : "Elige un motivo."; return; }
      quitar(j, motivo, $(".boton-rojo", f), error);
    });
  }
  function escucharElegir() {
    // El nombre abre todo lo que le toca y cada año lo suyo, al lado; a su página se va con "Ver detalle" (Agu, 28 dic)
    const abrir = (r) => {
      $$("[data-joven]", r).forEach((b) => b.addEventListener("click", () => ladoPlan(datos.jovenes[+b.dataset.joven])));
      $$("[data-ano]", r).forEach((b) => b.addEventListener("click", () => ladoPlan(datos.jovenes[+$("[data-joven]", b.closest("tr")).dataset.joven], b.dataset.ano)));
    };
    const f = $(".pm-elegir");
    abrir(f);
    if (!edita()) return;
    if (rec) escucharAgregar(f, abrir);
    $("[data-iragregar]", f)?.addEventListener("click", () => { $(".pm-agregar", f).scrollIntoView({ block: "start" }); $("#pm-agrega", f).focus({ preventScroll: true }); });
    // Al quitar o volver a agregar se dibuja de nuevo. Lo que estaba marcando ya quedó anotado en cada joven (tieneA)
    const redibujar = (dice, cambio) => { const y = scrollY; cambio(); lista(); window.scrollTo({ top: y, behavior: "instant" }); $(".pm-hecho").textContent = dice; };
    const quitar = async (j, motivo, boton, error) => {
      const dice = boton.textContent; boton.disabled = true; boton.textContent = "Quitando…"; error.textContent = "";
      let r;
      try { r = await api("maestroQuitar", { nombre: j.nombre, barrio: j.barrio, motivo }); } catch (e) { r = {}; }
      if (r.error === "sesion") return cerrar(MENSAJES.sesion);
      if (!r.ok) { boton.disabled = false; boton.textContent = dice; error.textContent = "No se quitó. Revisa tu internet e inténtalo de nuevo."; return; }
      const d = document.querySelector(".pm-lado"); if (d?.open) d.close();
      if (!f.isConnected) return;
      redibujar(`Quitaste a ${alDerecho(j.nombre)} de tu lista. Lo que ya hizo queda guardado, y puedes volver a agregarlo desde abajo.`, () => { datos.jovenes.splice(datos.jovenes.indexOf(j), 1); if (r.quitado) (datos.quitados ||= []).push(r.quitado); });
    };
    f.addEventListener("click", async (ev) => {
      const q = ev.target.closest("[data-quitar]"), v = ev.target.closest("[data-vuelve]");
      if (q) { const j = datos.jovenes[+q.dataset.quitar]; if (tipoDe(j) === "otros") quitar(j, "", q, $(".pm-error", f)); else avisarQuitar(j, quitar); }
      if (!v) return;
      const x = datos.quitados[+v.dataset.vuelve]; v.disabled = true; v.textContent = "Agregando…";
      let r;
      try { r = await api("maestroAgregar", { nombre: x.nombre, barrio: x.barrio }); } catch (e) { r = {}; }
      if (r.error === "sesion") return cerrar(MENSAJES.sesion);
      if (!r.ok) { v.disabled = false; v.textContent = "Volver a agregar"; $(".pm-error", f).textContent = "No se agregó. Revisa tu internet e inténtalo de nuevo."; return; }
      if (!f.isConnected) return;
      redibujar(`${alDerecho(x.nombre)} volvió a tu lista y tiene sus tareas abiertas.`, () => { datos.quitados.splice(datos.quitados.indexOf(x), 1); r.joven.mio = true; datos.jovenes.push(r.joven); rec = deRecuperar(r.joven); guardaParte(); });
      avisarArriba(r.joven);
    });
    f.addEventListener("submit", (ev) => ev.preventDefault());
    f.addEventListener("change", (ev) => { if (ev.target.matches("input[type=checkbox]")) elegirA(datos.jovenes[+ev.target.value], ev.target.checked); });
  }
  /* Se guarda solo al marcar o desmarcar (Agu, 28 dic). Lo que se marca seguido se envía junto, y si falla la casilla vuelve a como estaba. */
  const porGuardar = new Map();
  let guardando = null;
  const tieneA = (j, si) => { j.mio = si; j.con = (j.con || []).filter((n) => n !== datos.nombre).concat(si ? [datos.nombre] : []); };
  function diceMarca(j, texto, mal = false) {
    const x = $(`.pm-elegir input[value="${datos.jovenes.indexOf(j)}"]`)?.closest("tr");
    if (!x) return;
    x.querySelector("input").checked = j.mio; $("[data-quienes]", x).textContent = conQuien(j);
    const m = $(".pm-marca", x); m.textContent = texto; m.classList.toggle("pm-marca--mal", mal);
  }
  function elegirA(j, si) {
    if (!porGuardar.has(j)) porGuardar.set(j, { antes: !si });
    porGuardar.get(j).si = si;
    tieneA(j, si); diceMarca(j, "Guardando…");
    guardando ||= guardarMarcas(verBarrio).finally(() => { guardando = null; });
  }
  async function guardarMarcas(donde) {
    await new Promise((si) => setTimeout(si, 400)); // por si marca varios seguidos
    while (porGuardar.size) {
      const van = [...porGuardar]; porGuardar.clear();
      let r;
      try { r = await api("maestroElegir", { ...(donde ? { verBarrio: donde } : {}), cambios: van.map(([j, c]) => ({ nombre: j.nombre, barrio: j.barrio, si: c.si })) }); } catch (e) { r = {}; }
      if (r.error === "sesion") { porGuardar.clear(); return cerrar(MENSAJES.sesion); }
      van.forEach(([j, c]) => {
        if (porGuardar.has(j)) { if (!r.ok) porGuardar.get(j).antes = c.antes; return; } // lo volvió a cambiar: manda lo último
        if (r.ok) { guardado(`Guardado. ${alDerecho(j.nombre).split(" ")[0]} ${c.si ? "ya tiene sus tareas abiertas" : "quedó con sus tareas cerradas"}.`); return diceMarca(j, ""); }
        tieneA(j, c.antes); diceMarca(j, "No se guardó. Revisa tu internet y márcalo de nuevo.", true);
      });
      if (!r.ok && !$(".pm-elegir")) alLado({ titulo: "No se guardó", centro: true, cuerpo: `<p>No se guardó lo que marcaste en “Elegir jóvenes”: ${van.map(([j]) => esc(alDerecho(j.nombre))).join(", ")}. Revisa tu internet y márcalo de nuevo.</p>` });
    }
  }
  addEventListener("beforeunload", (ev) => { if (guardando) ev.preventDefault(); });
  /* ---------- Orden del panel de administrador de PFJ (Agu, 27 dic): menú arriba, "Mi panel" con accesos y barrios,
     y "Jóvenes" con filtro, conteos, buscador y una sola tabla que se ordena por columna. El diseño es el de esta página. ---------- */
  // Los maestros hacen el seguimiento; los líderes de estaca ven estadísticas, quién cumple y las fichas (Agu, 27 dic)
  const hoja = () => datos.elige ? "Seguimiento" : "Graduación";
  const DE_REC = () => rec ? "Son jóvenes que no se gradúan ahora y recuperan un año anterior. " : "";
  /* ---------- Inicio común: qué es cada una de las dos partes y por dónde se entra (Agu, 28 dic) ---------- */
  // La entrada de los maestros es su panel: lo que hay que hacer en las dos partes, en el orden que le gustó a Agu (28 dic, 22:54)
  // Los supervisores y los líderes de estaca ven ese mismo panel al entrar a un barrio
  function entradaMaestro() {
    const s = datos.supervisor, suyos = datos.jovenes.filter((j) => j.mio), barrios = [...new Set([...datos.jovenes, ...(datos.quitados || [])].map((j) => j.barrio))];
    pintar(`${partes()}<div class="pm-comun pm-comun--maestro"><header class="pm-comun__saludo">${s ? `<h1>Barrio ${esc(s.barrio)}</h1>${datos.nombre ? `<p>${esc(enOrden(datos.nombre))}</p>` : ""}` : `<h1>Hola, ${esc(enOrden(datos.nombre))}</h1><p>Barrio ${esc(barrios.join(", "))}</p>`}</header>${miPanel(suyos)}</div>`);
    escucharPanel(suyos);
  }
  // La entrada de supervisores y líderes de estaca: el resumen de los cinco barrios, y por dónde se entra a cada uno (Agu, 28 dic, 23:31)
  function entradaEstaca() {
    const s = datos.supervisor, js = datos.jovenes.filter((j) => !j.otro), de = (g, xs = js) => xs.filter(GRUPOS[g][2]).length;
    pintar(`${partes()}<div class="pm-comun pm-comun--maestro"><header class="pm-comun__saludo">${s.nombre ? `<h1>Hola, ${esc(s.nombre.split(" ")[0])}</h1><p>Estaca Ñuñoa</p>` : "<h1>Estaca Ñuñoa</h1><p>Panel de Seminario</p>"}</header>
      <div class="pm-dos"><section class="pm-tarjeta pm-accesos"><h2>Accesos</h2><ul><li><button class="pm-link" data-vista="jovenes">Graduación y fichas</button></li><li><button class="pm-link" data-vista="recuperar">${RECUPERAR}</button></li><li><button class="pm-link" data-p27="1">Tareas de 2027</button></li></ul>
      <h3>Vista por barrio</h3><ul>${s.barrios.map((b) => `<li><button class="pm-link" data-ver="${esc(b)}">Barrio ${esc(b)}</button></li>`).join("")}</ul>
      <h3>Ayuda</h3><ul><li><button class="pm-link" data-videos>Videos: cómo funciona la página</button></li></ul>
      <p class="pm-suave">Última actualización: ${datos.hora}<br><button class="pm-link" data-actualizar>Actualizar</button></p></section>
      <div class="pm-estacas"><section class="pm-tarjeta"><h2>Resumen de la estaca${ayuda("supervisor")}</h2><h3>Graduación</h3><p class="pm-suave">Jóvenes que en 2027 están en su último año de Seminario. Aprieta un número para ver quiénes son.</p>
      <ul class="pm-cifras">${["recupera", "cumple", "sin", "todos"].map((g) => `<li><button data-grupo="${g}"><b>${de(g)}</b><span>${GRUPOS[g][0]}</span><small>${g === "todos" ? `Es el total de los ${s.barrios.length} barrios.` : GRUPOS[g][1]}</small></button></li>`).join("")}</ul>
      ${cuadroDe("s5")}
      <p><button class="pm-link" data-vista="jovenes">Ver qué les falta a los elegidos para graduarse, y sus fichas</button></p>${de("nopuede") ? `<p><button class="pm-link" data-grupo="nopuede">Ver quiénes no alcanzan los 4 créditos (${de("nopuede")})</button></p>` : ""}
      <h3 class="pm-otros">${RECUPERAR}${ayuda("recuperar")}</h3><p class="pm-suave">Jóvenes que no se gradúan ahora y recuperan un año anterior.</p>${cuadroDe("otros")}<p><button class="pm-link" data-vista="recuperar">Ver a los que eligieron sus maestros y cómo van</button></p>
      <h3 class="pm-otros">Tareas de 2027${window.PANEL27.ayuda("elegidos")}</h3><p class="pm-suave">Jóvenes que faltan a una clase durante 2027 y la recuperan.</p><div data-resumen27 role="status"></div>
      <p><button class="pm-link" data-p27="1">Ver quiénes fueron elegidos y qué tareas tienen</button></p></section></div></div>
      <div class="pm-parte"><h2>Más sobre graduación</h2></div><section class="pm-tarjeta">${porBarrios(js, s.barrios)}</section>${masGraduacion(js)}</div>`);
    $("[data-salir]").addEventListener("click", salir);
    $("[data-actualizar]").addEventListener("click", cargar);
    $("[data-videos]").addEventListener("click", ladoVideos);
    $$("[data-grupo]").forEach((b) => b.addEventListener("click", () => ladoJovenes(b.dataset.grupo, b.dataset.barrio || "")));
    $$("[data-vista]").forEach((b) => b.addEventListener("click", () => ir(b)));
    window.PANEL27.resumen($("[data-resumen27]"));
  }
  const comun = () => enEstaca() ? entradaEstaca() : entradaMaestro();
  // Arriba a la izquierda, donde a los maestros les dice "Seminario": la lista para cambiar de barrio sin salir de la parte donde están (Agu, 28 dic, 23:48)
  const suBarrio = () => [...new Set([...datos.jovenes, ...(datos.quitados || [])].map((j) => j.barrio))].join(", ");
  function cambiaBarrio() {
    const s = datos.supervisor;
    return s ? `<span class="pm-cual__fila"><select class="pm-cual" style="width:calc(${(verBarrio ? "Barrio " + verBarrio : "Estaca Ñuñoa").length * .58}em + 34px)" data-cual aria-label="Qué quieres ver"><option value=""${verBarrio ? "" : " selected"}>Estaca Ñuñoa</option>${s.barrios.map((b) => `<option value="${esc(b)}"${b === verBarrio ? " selected" : ""}>Barrio ${esc(b)}</option>`).join("")}</select></span>` : `<b class="pm-barrio">${suBarrio() ? "Barrio " + esc(suBarrio()) : "Seminario"}</b>`;
  }
  // En la estaca, también al lado de "Página de los jóvenes": se despliegan los barrios (Agu, 29 dic)
  const porBarrio = () => enEstaca() ? `<span class="pm-por"><button data-por aria-expanded="false" aria-controls="pm-por">Vista por barrio</button><ul id="pm-por" hidden>${datos.supervisor.barrios.map((b) => `<li><button data-ver="${esc(b)}">Barrio ${esc(b)}</button></li>`).join("")}</ul></span>` : "";
  const abrePor = (si) => { const b = $("[data-por]"); if (!b) return; b.setAttribute("aria-expanded", si); $("#pm-por").hidden = !si; };
  // con mouse se abre al pasar por encima (y el clic no la cierra); al toque o con teclado, al apretar
  document.addEventListener("click", (ev) => abrePor(!!ev.target.closest?.("[data-por]") && ($("#pm-por").hidden || (ev.pointerType === "mouse" && ev.detail > 0))));
  let cierraPor;
  document.addEventListener("pointerover", (ev) => { if (ev.pointerType === "mouse" && ev.target.closest?.(".pm-por")) { clearTimeout(cierraPor); abrePor(true); } });
  document.addEventListener("pointerout", (ev) => { const p = ev.pointerType === "mouse" && ev.target.closest?.(".pm-por"); if (p && !p.contains(ev.relatedTarget)) cierraPor = setTimeout(() => abrePor(false), 250); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && $("[data-por][aria-expanded=true]")) { abrePor(false); $("[data-por]").focus(); } });
  async function irABarrio(v) {
    if (v === verBarrio) return window.scrollTo({ top: 0, behavior: "smooth" });
    if (v && vista === "recuperar") { vista = ""; rec = true; guardaParte(); } // desde la misma pestaña de la estaca
    regreso = null; barrio = ""; filtro = { ...SIN_FILTRO }; guardaBarrio(v);
    if (v && en27 && !enInicio && !enEstaca()) { viejo = true; window.PANEL27.olvidar(); window.PANEL27.dibujar(); }
    else { if (!v) { vista = ""; enInicio = true; en27 = false; guardaParte(); } viejo = false; sinHash(); await cargar(); }
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  raiz.addEventListener("click", (ev) => { const b = ev.target.closest("[data-ver]"); if (b && datos?.supervisor) irABarrio(b.dataset.ver); });
  raiz.addEventListener("change", (ev) => { if (ev.target.matches("[data-cual]")) irABarrio(ev.target.value); });
  // Los que recuperan un año van en el mismo inicio, aparte del total de 2027 (Agu, 28 dic)
  const cuadroDe = (g) => { const n = datos.jovenes.filter(GRUPOS[g][2]).length; return `<ul class="pm-cifras pm-cifras--dos"><li><button data-grupo="${g}"${n ? "" : " disabled"}><b>${n}</b><span>${GRUPOS[g][0]}</span><small>${g === "otros" && !n ? "Todavía ningún maestro ha elegido a alguien para recuperar un año." : GRUPOS[g][1]}</small></button></li></ul>`; };
  // Una sola fila arriba, con el barrio y "Salir". Cada parte abre en su Seguimiento, y si todavía no eligen a nadie, en Elegir jóvenes:
  // de una a otra se va con los enlaces de la misma página (Agu, 29 dic: "incomoda que sea doble fila")
  const eligieron = () => datos.jovenes.some((j) => j.mio && enParte(j));
  function irA(v, cambios = {}) {
    if (enInicio || en27) { window.PANEL27.afuera(); enInicio = en27 = false; guardaParte(); }
    regreso = null; vista = v; barrio = ""; filtro = { ...SIN_FILTRO, ...cambios };
    if (location.hash) location.hash = ""; else lista(); if (v === "jovenes") avisarPrimero(); // al borrar el # se vuelve a dibujar la lista
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  // Los accesos del inicio dicen a cuál de las dos partes van
  const ir = (b) => { if (b.dataset.rec) rec = b.dataset.rec === "1"; irA(b.dataset.vista); };
  function escucharMenu() {
    $$("[data-vista]").forEach((b) => b.addEventListener("click", () => ir(b)));
    $("[data-salir]").addEventListener("click", salir);
  }
  function salir() {
    if (EJEMPLO) { vista = barrio = verBarrio = ""; rec = false; en27 = DEMO27; enInicio = !DEMO27; viejo = false; datos = null; window.PANEL27.olvidar(); sinHash(); return entrada(); }
    Promise.resolve(guardando).then(() => { if (sesion) { api("maestroSalir").catch(() => {}); cerrar(); } });
  }
  function lista() {
    actual = null;
    if (enEstaca() && !conLista()) { enInicio = true; en27 = false; guardaParte(); return entradaEstaca(); }
    const barrios = [...new Set([...datos.jovenes, ...(datos.quitados || [])].map((j) => j.barrio))];
    if (!barrios.includes(barrio)) barrio = "";
    // Los maestros tienen su panel en Inicio; en esta parte quedan Elegir y Seguimiento
    if ((!vista || vista === "resumen") && datos.elige) vista = eligieron() ? "jovenes" : "elegir";
    if (!vista) vista = "resumen";
    if (!datos.elige) return listaEstaca(barrios);
    const suyos = datos.jovenes.filter((j) => j.mio && enParte(j)); // una maestra ve en su inicio solo a los que eligió (Agu, 27 dic)
    const vacio = datos.mira ? `<div class="pm-invita"><p><b>Sus maestros todavía no han elegido jóvenes ${rec ? "para recuperar un año" : "para trabajar"}.</b> Cuando los elijan, aquí se verá su seguimiento.</p></div>` : `<div class="pm-invita"><p><b>Todavía no has elegido jóvenes ${rec ? "para recuperar un año" : "para trabajar"}.</b> Elígelos primero, y después podrás hacer su seguimiento. ${rec ? "Son los que no se gradúan ahora y recuperan un año anterior." : "Son los que están en edad de graduación en tu barrio."} Al elegirlos se les abren las tareas.</p><button class="boton-rojo" data-elegir>Elegir jóvenes para trabajar</button></div>`;
    pintar(partes() + (vista === "elegir" ? elegir(barrios) : vista === "jovenes" ? `<h1>${hoja()}${ayuda("seguimiento")}</h1>${suyos.length ? `<p class="pm-suave">${datos.mira ? `${DE_REC()}Aquí salen solo los jóvenes que eligieron sus maestros.${rec ? "" : ` <button class="pm-link" data-elegir>Ver a todos los que pueden elegir</button>`}` : `${DE_REC()}Aquí salen solo los jóvenes que elegiste. ¿Falta alguien? <button class="pm-link" data-elegir>Elegir jóvenes</button>`}</p>` : ""}${suyos.length ? cuadrosMaestro() + hojaJovenes(suyos, barrios) + (datos.mira ? "" : `<p><button class="boton-borde" data-elegir>Elegir jóvenes para trabajar</button></p>`) : vacio}` : miPanel(suyos, quien(`Barrio ${esc(barrios[0] || "")}`))));
    escucharMenu();
    if (vista === "resumen") return escucharPanel(suyos);
    $("[data-actualizar]")?.addEventListener("click", cargar);
    $$("[data-elegir]").forEach((b) => b.addEventListener("click", () => irA("elegir")));
    $$("[data-ir]").forEach((b) => b.addEventListener("click", () => { irA("jovenes"); barrio = b.dataset.ir; lista(); }));
    $("[data-revisar]")?.addEventListener("click", () => irA("jovenes", { revisar: true }));
    if (vista === "elegir") escucharElegir();
    $$("[data-grupo]").forEach((b) => b.addEventListener("click", () => ladoJovenes(b.dataset.grupo, barrios.length === 1 ? barrios[0] : "")));
    if (vista === "jovenes" && suyos.length) escucharJovenes(suyos, barrios);
  }

  const debe = (j, c) => !!j.libros[c] && j.libros[c].sem.length > 0;
  const porNombre = (a, b) => alDerecho(a.nombre).localeCompare(alDerecho(b.nombre), "es");
  const librosDe = (js) => Object.keys(LIBROS).filter((c) => js.some((j) => debe(j, c)));
  const empezo = (l) => l.clases > 0 || l.pasajes > 0 || /[1-9]\d* de/.test(l.lectura);
  const algoTiene = (j, c) => empezo(j.libros[c]) || susSemestres(j, c).some((x) => x.es === "listo" || x.es === "otra" || x.fue);
  // Estado de un joven en un libro, o en todos los que debe
  function estadoJoven(j, c = "") {
    const cs = c ? [c] : codigos(j).filter((x) => debe(j, x));
    if (!cs.some((x) => debe(j, x))) return "No debe";
    return cs.every((x) => requisitos(j.libros[x]).every((r) => r.no || r.ok)) ? "Terminó" : cs.some((x) => empezo(j.libros[x])) ? "Recuperando" : "Aún no empieza";
  }
  // Para la estaca: cumple quien no debe nada de 2024 a 2026 o ya lo recuperó todo; en recuperación, los que sus maestros eligieron (Agu, 27 dic)
  const EN_ESTACA = ["Recuperando", "Ya cumple", "Sin elegir por su maestro"];
  const VARIOS = { "Ya cumple": "Ya cumplen", "Sin elegir por su maestro": "Sin elegir por sus maestros" }; // al contar a varios
  function situacion(j) {
    const e = estadoJoven(j);
    return e === "Terminó" || e === "No debe" ? "Ya cumple" : (j.con || []).length ? "Recuperando" : "Sin elegir por su maestro";
  }
  // Los maestros ven los mismos nombres que la estaca, y además quién no ha empezado (Agu, 27 dic)
  const EN_BARRIO = ["Ya cumple", "Recuperando", "Aún no empieza"];
  const comoEsta = (j) => { if (!datos.elige) return situacion(j); const e = estadoJoven(j); return e === "Terminó" || e === "No debe" ? "Ya cumple" : e; };
  const estaLargo = (j) => comoEsta(j).replace("Aún no empieza", "Aún no empieza a recuperar");
  const leFalta = (j, c) => debe(j, c) && estadoJoven(j, c) !== "Terminó";
  // Los S4 pasaron por los libros de 2024 a 2026. Los demás, solo por los de los años en que les tocaba Seminario
  const ANIO = { NT: "2023", LDM: "2024", DYC: "2025", AT: "2026" };
  // Quien sigue en Seminario y no debe nada de 2023: el Nuevo Testamento es su libro de 2027. "No le toca" no se entendía (Agu, 29 dic). No dice que esté inscrito, porque WISE aún no tiene 2027
  const esSu2027 = (j) => !leToca(j, "NT") && (!j.otro || /^S\d en 2027/.test(j.situacion || ""));
  const leToca = (j, c) => debe(j, c) || (j.otro ? j.cursos.some((x) => x.startsWith(ANIO[c])) : c !== "NT");
  const susFaltas = (j) => Object.keys(LIBROS).filter((c) => leFalta(j, c));
  // Evaluaciones respondidas que esperan a la maestra
  const evsPorVer = (l) => [1, 2].filter((n) => l.evs[n] === "revisar");
  // Semanas con todas sus tareas revisadas y sin su proyecto anotado: el joven no lo sube, se lo muestra a su maestro (Agu, 27 dic)
  const porAnotar = (l) => Object.keys(l.sems || {}).filter((n) => l.sems[n].hechas && !l.sems[n].faltan && !(l.proy || {})[n]).sort();
  const revisar = (js) => js.reduce((n, j) => n + pendientes(j), 0);

  // "Fernanda, Agustina y Paola" pasa a "Agustina, Fernanda y Paola"
  const enOrden = (t) => { const ns = t.split(/, | y /).sort((a, b) => a.localeCompare(b, "es")), n = ns.pop(), x = ns.length ? `${ns.join(", ")} y ${n}` : n; return x.charAt(0).toUpperCase() + x.slice(1); };
  const quien = (titulo) => `<section class="pm-tarjeta pm-quien"><div><h1>${titulo}${ayuda("panel")}</h1><p><b>${esc(enOrden(datos.nombre))}</b></p></div>
      <p class="pm-suave">Última actualización: ${datos.hora}<br><button class="pm-link" data-actualizar>Actualizar</button></p></section>`;
  // Los maestros parten por lo que les toca hacer (Agu, 27 dic)
  // Con quiénes trabaja: los que se gradúan en 2027 y los de otros años (Agu, 28 dic)
  const conQuienes = (js) => { const n = (g) => js.filter(g).length; return `Trabajas con ${cuantos(js.length, "joven", "jóvenes")}: ${[[n((j) => !j.otro), "se gradúa en 2027", "se gradúan en 2027"], [n((j) => j.s5), "ya pasó su 4.º año y se puede graduar", "ya pasaron su 4.º año y se pueden graduar"], [n((j) => j.otro && !j.s5), "se pone al día sin graduarse en 2027", "se ponen al día sin graduarse en 2027"]].filter(([k]) => k).map(([k, uno, mas]) => `${k === js.length ? "" : k + " "}${k === 1 ? uno : mas}`).join(", ").replace(/, ([^,]*)$/, " y $1")}.`.replace(/: (?=se |ya )/, " que "); };
  function miPanel(js, titulo = "") {
    const elige = edita(), conTareas = js.filter(pendientes).sort((a, b) => pendientes(b) - pendientes(a) || porNombre(a, b));
    const accesos = `<section class="pm-tarjeta pm-accesos"><h2>Accesos</h2><ul>
      ${[["Graduación", 0], [RECUPERAR, 1]].map(([t, k]) => `<li class="pm-accesos__parte"><b>${t}</b></li><li><button class="pm-link" data-vista="elegir" data-rec="${k}" aria-label="${t}: elegir jóvenes">Elegir jóvenes</button></li><li><button class="pm-link" data-vista="jovenes" data-rec="${k}" aria-label="${t}: seguimiento">Seguimiento</button></li>${k && elige ? `<li><button class="pm-link" data-agregar>Agregar a un alumno</button></li>` : ""}`).join("")}
      <li class="pm-accesos__parte"><b>Tareas de 2027</b></li><li><button class="pm-link" data-p27="1">Ver las tareas de 2027</button></li>
      <li class="pm-accesos__parte"><b>Ayuda</b></li><li><button class="pm-link" data-ayuda="panel">${elige ? "Qué tengo que hacer" : "Qué hacen aquí sus maestros"}</button></li><li><button class="pm-link" data-videos>Videos: cómo funciona la página</button></li></ul>
      <p class="pm-suave">Última actualización: ${datos.hora}<br><button class="pm-link" data-actualizar>Actualizar</button></p></section>`;
    const conProy = js.flatMap((j) => codigos(j).map((c) => [j, c, porAnotar(j.libros[c])])).filter((x) => x[2].length).sort((a, b) => porNombre(a[0], b[0]));
    // Siempre a la vista, aunque no haya ninguno esperando (Agu, 27 dic)
    const proyectos = `<section class="pm-tarjeta"><h2>Proyectos por anotar${conProy.length ? ` (${conProy.reduce((n, x) => n + x[2].length, 0)})` : ""}${ayuda("proyectos")}</h2>${conProy.length ? `<p class="pm-suave">${elige ? "Ya revisaste sus tareas de esa semana. Cuando te muestre su proyecto, anota qué hizo." : "Sus maestros ya revisaron las tareas de esa semana y falta anotar el proyecto."}</p><ul class="pm-porver">${conProy.map(([j, c, ns]) => `<li><span><b>${esc(alDerecho(j.nombre))}</b><small>${LIBROS[c]}: ${ns.length === 1 ? "Semana" : "Semanas"} ${ns.join(", ").replace(/, (\d)$/, " y $1")}</small></span>${elige ? `<button class="boton-borde" data-joven="${datos.jovenes.indexOf(j)}" data-abre="${c}" data-proyectos aria-label="Anotar el proyecto de ${esc(alDerecho(j.nombre))}">Anotar proyecto</button>` : ""}</li>`).join("")}</ul>` : `<p>No hay proyectos por anotar. ${elige ? "Cuando termines de revisar las tareas de una semana, aparecerá aquí." : ""}</p>`}${elige ? `<p><button class="pm-link" data-anotar>¿Un joven ya te mostró su proyecto? Anótalo aquí</button></p>` : ""}</section>`;
    const porParte = (t, es) => { const los = js.filter(es), con = conTareas.filter(es), n = revisar(los); return `<h3>${t}${n ? ` (${n})` : ""}</h3>${con.length ? `<ul class="pm-porver">${con.map((j) => `<li><span><b>${esc(alDerecho(j.nombre))}</b><small>${codigos(j).filter((c) => j.libros[c].pendientes).map((c) => `${LIBROS[c]}: ${cuantos(j.libros[c].pendientes, "tarea", "tareas")}${evsPorVer(j.libros[c]).map((n) => ` · Evaluación ${n}`).join("")}`).join("<br>")}</small></span><button class="${elige ? "boton-rojo" : "boton-borde"}" data-joven="${datos.jovenes.indexOf(j)}" aria-label="${elige ? "Revisar" : "Ver"} las tareas de ${esc(alDerecho(j.nombre))}">${elige ? "Revisar" : "Ver"}</button></li>`).join("")}</ul>` : los.length ? `<p>No hay tareas por revisar. Cuando un joven responda algo, aparecerá aquí.</p>` : `<p>${elige ? "Aquí aparecerá lo que respondan tus jóvenes. Está vacío porque todavía no eliges a nadie en esta parte." : "Está vacío porque sus maestros todavía no eligen con quiénes trabajar."}</p>`}`; };
    const tareas = `<section class="pm-tarjeta"><h2>Tareas pendientes de revisar${ayuda("tareas")}</h2>${porParte("Graduación", (j) => !deRecuperar(j))}${porParte(RECUPERAR, deRecuperar)}
      <h3>Tareas de 2027<span data-n27></span></h3><div data-tareas27 role="status"></div></section><section class="pm-tarjeta" data-faltas27 hidden></section>`;
    const hola = js.length || !elige ? "" : `<section class="pm-tarjeta pm-bienvenida"><h2>¡Te damos la bienvenida!</h2><p>Aquí acompañas a los jóvenes que tienen clases de Seminario por recuperar. Todavía no hay nada registrado; se empieza así:</p>
      <ol><li><b>Elige a tus jóvenes</b><span>Marca con quiénes vas a trabajar. Recién ahí se les abren las tareas.</span></li><li><b>Ellos hacen sus tareas</b><span>Pídeles que entren a la página de recuperación y respondan.</span></li><li><b>Tú las revisas</b><span>Lo que respondan te aparece en esta misma pantalla.</span></li></ol>
      <p><button class="boton-rojo" data-elegir>Empezar: elegir jóvenes</button></p></section>`;
    return `${titulo}${hola}<div class="pm-dos">${accesos}<div>${tareas}${js.length ? proyectos : ""}</div></div>`;
  }
  function escucharPanel(js) {
    const desde = () => { if (enInicio) regreso = { inicio: true, vista: "" }; };
    if (enInicio) { $$("[data-vista]").forEach((b) => b.addEventListener("click", () => ir(b))); $("[data-salir]").addEventListener("click", salir); }
    $("[data-actualizar]").addEventListener("click", cargar);
    $("[data-elegir]")?.addEventListener("click", () => { rec = false; irA("elegir"); });
    $("[data-videos]").addEventListener("click", ladoVideos);
    $("[data-agregar]")?.addEventListener("click", () => { rec = true; irA("elegir"); $("[data-iragregar]")?.click(); });
    $$(".pm-porver [data-joven]").forEach((b) => b.addEventListener("click", () => { desde(); abre = b.dataset.abre || ""; aTareas = "proyectos" in b.dataset ? "proyectos" : true; location.hash = "joven-" + b.dataset.joven; }));
    $("[data-anotar]")?.addEventListener("click", () => ladoProyectos(js, desde));
    window.PANEL27.pendientes($("[data-tareas27]"), $("[data-faltas27]"), $("[data-n27]"));
  }

  // Elegir de quién es el proyecto, sin salir del inicio
  function ladoProyectos(js, desde) {
    const con = [...js].sort(porNombre).flatMap((j) => codigos(j).filter((c) => debe(j, c)).map((c) => [j, c]));
    const caja = alLado({ titulo: "Anotar un proyecto", dice: "¿De quién es, y de qué libro?", cuerpo: (con.length ? `<ul class="pm-porver">${[...new Set(con.map(([j]) => j))].map((j) => `<li><span><b>${esc(alDerecho(j.nombre))}</b>${con.filter(([x]) => x === j).map(([, c]) => `<button class="pm-link pm-deLibro" data-joven="${datos.jovenes.indexOf(j)}" data-abre="${c}">${LIBROS[c]}</button>`).join("")}</span></li>`).join("")}</ul>` : `<p>Ninguno de tus jóvenes debe tareas.</p>`) + `<p class="pm-pasos__nota">Estos proyectos son solo de los años anteriores que recuperan. Quien falta a una clase de 2027 no anota un proyecto: hace la tarea de esa misma lección, en <b>Tareas de 2027</b>.</p>` });
    $$("[data-joven]", caja).forEach((b) => b.addEventListener("click", () => { desde(); abre = b.dataset.abre; aTareas = "proyectos"; location.hash = "joven-" + b.dataset.joven; }));
  }

  /* ---------- Líderes de estaca: estadísticas, quién cumple y ficha de cada joven, como en el Excel S4 2027 (Agu, 27 dic) ---------- */
  // Los que no están en su último año en 2027 y recuperan un año anterior van aparte de "Graduación", y solo los que eligieron sus maestros (Agu, 29 dic)
  const RECUPERAR = "Recuperar un año", conLista = () => vista === "jovenes" || vista === "recuperar", hojaDe = () => vista === "recuperar" ? RECUPERAR : hoja();
  const recuperan = () => datos.jovenes.filter((j) => deRecuperar(j) && !j.quitado && (j.con || []).length);
  const enQueVa = (j) => String(j.situacion || "").replace(/^S(\d) en 2027$/, (t, n) => `En 2027 va en ${{ 1: "1.er", 3: "3.er" }[n] || n + ".º"} año`);
  function listaRecuperar(barrios) {
    const js = recuperan();
    pintar(partes() + `<h1>${RECUPERAR}${ayuda("recuperar")}</h1><p class="pm-suave">Son jóvenes que no se gradúan ahora y recuperan un año anterior que no completaron. Aquí salen solo los que sus maestros eligieron. Los que se pueden graduar están en <button class="pm-link pm-enlinea" data-vista="jovenes">${hoja()}</button>.</p>
      ${js.length ? hojaJovenes(js, barrios) : `<div class="pm-invita"><p><b>Todavía no hay nadie aquí.</b> Cuando un maestro elija a un joven para recuperar un año, aparecerá con su avance.</p></div>`}`);
    escucharMenu();
    if (js.length) escucharJovenes(js, barrios);
  }
  function listaEstaca(barrios) {
    if (vista === "recuperar") return listaRecuperar(barrios);
    pintar(partes() + `<h1>${hoja()} en 2027${ayuda("seguimiento")}</h1><p class="pm-suave">Aquí salen los jóvenes que sus maestros eligieron. Para ver a los demás, selecciónalos arriba. Aprieta un nombre para ver su detalle. Los que recuperan y no se gradúan ahora están en <button class="pm-link pm-enlinea" data-vista="recuperar">${RECUPERAR}</button>.</p>${hojaJovenes(datos.jovenes.filter((j) => !deRecuperar(j)), barrios)}`);
    escucharMenu();
    $("[data-actualizar]")?.addEventListener("click", cargar);
    $$("[data-grupo]").forEach((b) => b.addEventListener("click", () => ladoJovenes(b.dataset.grupo, b.dataset.barrio || "")));
    escucharJovenes(datos.jovenes.filter((j) => !deRecuperar(j)), barrios);
  }
  const numero = (x) => parseFloat(String(x ?? 0).replace(",", ".")) || 0, creditos = (j) => numero(j.s4?.tiene);
  const puede = (j) => creditos(j) + numero(j.s4?.recuperar) + 1 >= 4; // el último crédito es el de 2027
  const TRAMOS = [["3 o más", (n) => n >= 3], ["2 a 2,5", (n) => n >= 2 && n < 3], ["1 a 1,5", (n) => n >= 1 && n < 2], ["Menos de 1", (n) => n < 1]];
  // Cada número del resumen es un grupo de jóvenes: título, qué significa y quiénes son
  const GRUPOS = {
    otros: ["Recuperan un año", "No se gradúan ahora. Los eligieron sus maestros.", (j) => j.otro && !j.s5],
    s5: ["Ya pasaron su 4.º año y se pueden graduar", "Les faltan créditos, y los completan si recuperan lo que deben.", (j) => j.s5],
    todos: ["En edad de graduación", "", () => true],
    nopuede: ["No alcanzan los 4 créditos", "Aunque recuperen todo y aprueben 2027.", (j) => !puede(j)],
    cumple: ["Ya cumplen", "Tienen completas las clases, lecturas y evaluaciones hasta 2026. Les falta solo aprobar 2027.", (j) => situacion(j) === "Ya cumple"],
    recupera: ["Recuperando", "Sus maestros están trabajando con ellos.", (j) => situacion(j) === "Recuperando"],
    mios: ["Mis jóvenes", "Los que elegiste para trabajar.", (j) => j.mio && enParte(j)],
    miosCumplen: ["Ya cumplen", "De los que elegiste, tienen completas las clases, lecturas y evaluaciones hasta 2026.", (j) => j.mio && enParte(j) && comoEsta(j) === "Ya cumple"],
    miosVan: ["Recuperando", "De los que elegiste, ya empezaron sus tareas en la página y todavía les faltan.", (j) => j.mio && enParte(j) && comoEsta(j) === "Recuperando"],
    miosParten: ["Aún no empiezan", "De los que elegiste, tienen las tareas abiertas y no han hecho ninguna.", (j) => j.mio && enParte(j) && comoEsta(j) === "Aún no empieza"],
    sin: ["Sin elegir por sus maestros", "Todavía deben, y ningún maestro los ha elegido para trabajar.", (j) => situacion(j) === "Sin elegir por su maestro"],
    ...Object.fromEntries(Object.keys(LIBROS).map((c) => ["libro" + c, [`Les falta ${LIBROS[c]}`, "Todavía no completan las clases, lecturas y evaluaciones de este libro.", (j) => leFalta(j, c)]])),
    ...Object.fromEntries(TRAMOS.map(([t, f], i) => ["tramo" + i, [`${t} ${i === 3 ? "crédito" : "créditos"}`, "Para graduarse se necesitan 4.", (j) => f(creditos(j))]]))
  };
  // Los números de la estaca cuentan solo a los que están en edad de graduación en 2027 (28 dic)
  Object.keys(GRUPOS).filter((g) => g !== "otros" && g !== "s5" && !g.startsWith("mios")).forEach((g) => { const es = GRUPOS[g][2]; GRUPOS[g][2] = (j) => !j.otro && es(j); });
  const cuadrosMaestro = () => `<ul class="pm-cifras">${["mios", "miosCumplen", "miosVan", "miosParten"].map((g) => `<li><button data-grupo="${g}"><b>${datos.jovenes.filter(GRUPOS[g][2]).length}${g === "mios" ? "" : `<i> de ${datos.jovenes.filter((j) => j.mio && enParte(j)).length}</i>`}</b><span>${GRUPOS[g][0]}</span><small>${GRUPOS[g][1]}</small></button></li>`).join("")}</ul><p class="pm-suave">Aprieta un número para ver quiénes son y cómo van.</p>`;
  function porBarrios(js, barrios) {
    const num = (g, b) => { const n = js.filter((j) => j.barrio === b && GRUPOS[g][2](j)).length; return `<td>${n ? `<button class="pm-link" data-grupo="${g}" data-barrio="${esc(b)}" aria-label="${GRUPOS[g][0]} en ${esc(b)}: ${n}. Ver quiénes son">${n}</button>` : `<span class="pm-cero">0</span>`}</td>`; };
    return `<h3>Por barrio${ayuda("barrios")}</h3><table class="pm-req pm-hoja pm-estaca"><thead><tr><th scope="col">Barrio</th><th scope="col">Recupe­rando</th><th scope="col">Ya cumplen</th><th scope="col">Sin elegir por sus maestros</th><th scope="col">Jóvenes</th></tr></thead>
      <tbody>${barrios.map((b) => `<tr><th scope="row"><button class="pm-link" data-ver="${esc(b)}" aria-label="Entrar al barrio ${esc(b)}">${esc(b)}</button></th>${["recupera", "cumple", "sin", "todos"].map((g) => num(g, b)).join("")}</tr>`).join("")}</tbody></table>`;
  }
  function masGraduacion(js) {
    const de = (g) => js.filter(GRUPOS[g][2]).length;
    const linea = (t, g, n, dice) => `<li><button data-grupo="${g}"${n ? "" : " disabled"}><span>${t}</span><b>${dice}</b><span class="pm-barra"><i style="width:${js.length ? n / js.length * 100 : 0}%"></i></span></button></li>`;
    return `<div class="pm-mitad"><section class="pm-tarjeta"><h2>Libros que faltan por recuperar${ayuda("libros")}</h2><ul class="pm-lineas">${librosDe(js).map((c) => { const n = de("libro" + c); return linea(LIBROS[c], "libro" + c, n, n ? `Les falta a ${n} de ${js.length}` : "Todos lo tienen"); }).join("")}</ul></section>
      <section class="pm-tarjeta"><h2>Créditos que ya tienen${ayuda("creditos")}</h2><ul class="pm-lineas">${TRAMOS.map(([t], i) => { const n = de("tramo" + i); return linea(t, "tramo" + i, n, cuantos(n, "joven", "jóvenes")); }).join("")}</ul><p class="pm-suave pm-pie">Para graduarse se necesitan 4. El último es el de 2027.</p></section></div>`;
  }
  /* ---------- Ventanita al lado: se abre sobre la página y se cierra sin salir de ella (Agu, 27 dic) ---------- */
  // "Guardado": ventanita abajo a la derecha que se va sola, porque al lado de cada cosa no se notaba (Agu, 29 dic)
  let seVa = 0;
  function guardado(texto = "Guardado") {
    let g = document.querySelector(".pm-guardado");
    if (!g) { g = document.createElement("div"); g.className = "pm-guardado"; g.setAttribute("role", "status"); if (g.showPopover) g.popover = "manual"; }
    (document.querySelector(".pm-lado[open]") || document.body).append(g); // dentro de la ventana abierta, para que quede encima
    if (g.showPopover) { if (g.matches(":popover-open")) g.hidePopover(); g.showPopover(); }
    g.innerHTML = `<b aria-hidden="true">✓</b><span></span>`; $("span", g).textContent = texto;
    g.classList.remove("pm-guardado--va"); void g.offsetWidth; g.classList.add("pm-guardado--va");
    clearTimeout(seVa); seVa = setTimeout(() => g.remove(), 3500);
  }
  function alLado({ titulo, dice = "", cuerpo, ancha = false, medio = false, centro = false, volver = null }) {
    let d = document.querySelector(".pm-lado");
    if (!d) {
      document.body.insertAdjacentHTML("beforeend", `<dialog class="pm-lado" aria-labelledby="pm-lado-t"></dialog>`);
      d = document.querySelector(".pm-lado");
      d.addEventListener("click", (ev) => { if (ev.target === d) d.close(); }); // apretar afuera la cierra
      d.addEventListener("close", () => setTimeout(() => { if (!d.open) d.innerHTML = ""; }, 320)); // el aviso llega tarde: puede haberse vuelto a abrir
    }
    d.classList.toggle("pm-lado--ancha", ancha);
    d.classList.toggle("pm-lado--medio", medio);
    d.classList.toggle("pm-lado--centro", centro);
    d.innerHTML = `<div class="pm-lado__caja"><header>${volver ? `<button class="pm-link" data-atras>‹ Volver</button>` : ""}<button class="pm-lado__x" data-cerrar aria-label="Cerrar">×</button><h2 id="pm-lado-t" tabindex="-1">${titulo}</h2>${dice ? `<p class="pm-suave">${dice}</p>` : ""}</header><div class="pm-lado__cuerpo">${cuerpo}</div></div>`;
    $("[data-cerrar]", d).addEventListener("click", () => d.close());
    $("[data-atras]", d)?.addEventListener("click", volver);
    if (!d.open) { document.documentElement.style.setProperty("--barra", innerWidth - document.documentElement.clientWidth + "px"); d.showModal(); } // la página no salta al esconderse la barra
    $("h2", d).focus();
    return $(".pm-lado__cuerpo", d);
  }
  // De cada uno se ve cómo va en cada libro, sin una barra del total (Agu, 28 dic). La ficha queda como última opción (Agu, 27 dic)
  const lineaVa = (t, n) => `<div class="pm-va"><span>${t}</span><span class="pm-barra"><i style="width:${n}%"></i></span><b>${n === 100 ? "Listo" : n + " %"}</b></div>`;
  const comoVa = (j) => susFaltas(j).length ? comoVaLibros(j) : `<p class="pm-aldia">✓ Al día hasta 2026</p>`;
  // Cómo recupera un año, o todos los que le tocan. Poco texto: el resto está en su página
  const planes = new Map();
  const suPlan = (j, c) => { const k = JSON.stringify([j.barrio, j.nombre, c, j.libros[c]]); if (!planes.has(k)) planes.set(k, planLibro(j, c).then((x) => x.plan).catch((e) => { planes.delete(k); throw e; })); return planes.get(k); };
  // "Isaías 5:20, Isaías 29:13" → "Isaías 5:20, 29:13"
  const seguidos = (xs) => xs.map((x, i) => { const de = (t) => (t || "").replace(/ \d[^ ]*$/, ""); return `<button type="button" class="pm-link" data-tarea="${esc(x)}">${esc(i && de(x) === de(xs[i - 1]) ? x.slice(de(x).length + 1) : x)}</button>`; }).join(", ");
  function ladoTarea(j, c, html, titulo, volver) {
    const caja = alLado({ titulo, dice: `${LIBROS[c]} · Es la misma tarea que ve el joven. Aquí solo se lee.`, medio: true, volver, cuerpo: `<div class="pm-tarea">${html || `<p>No se encontró esta tarea en la página del libro.</p>`}</div>` });
    caja.scrollTop = 0;
  }
  function ladoVa(j) { // cuánto lleva en cada libro
    const caja = alLado({ titulo: esc(alDerecho(j.nombre)), dice: "Cómo va en cada libro.", medio: true, cuerpo: `${comoVa(j)}<p class="pm-plan__pie"><button class="boton-rojo" data-detalle>Ver detalle</button></p>` });
    $("[data-detalle]", caja).addEventListener("click", () => { regreso = { vista, y: scrollY, lado: () => ladoVa(j) }; abre = ""; location.hash = "joven-" + datos.jovenes.indexOf(j); });
  }
  function ladoPlan(j, c = "", volver = null, baja = 0) {
    const quien = esc(alDerecho(j.nombre)), cs = c ? [c] : POR_ANIO.filter((x) => leToca(j, x)), faltan = cs.filter((x) => leFalta(j, x));
    const suya = location.hash === "#joven-" + datos.jovenes.indexOf(j); // ya está en su página
    const lleva = (x) => leFalta(j, x) ? `<p>${loHecho(j, x) === "no lo cursó" ? "No lo cursó." : `<span>Ya tiene:</span> ${loHecho(j, x)}.`}</p><p><span>Le falta:</span> ${loQueFalta(j, x)}.</p>` : `<p class="pm-si">Completo</p>`;
    const caja = alLado({ titulo: c ? `${ANIO[c]} · ${LIBROS[c]}` : quien, dice: c ? quien : "Lo que le toca recuperar, año por año.", medio: true, volver,
      cuerpo: `<div class="pm-plan">${cs.map((x) => `<section>${c ? "" : `<h3>${ANIO[x]} · ${LIBROS[x]}</h3>`}${lleva(x)}${leFalta(j, x) ? `<div data-plan="${x}"></div>` : ""}</section>`).join("")}${faltan.length && !j.mio && !(j.con || []).length ? `<p class="pm-suave">Sus tareas se abren cuando ${edita() ? "lo marques" : "su maestro lo marque"} para trabajar.</p>` : ""}</div><p class="pm-plan__pie"><button class="boton-rojo" data-detalle>${suya ? "Cerrar" : "Ver detalle"}</button></p>` });
    $("[data-detalle]", caja).addEventListener("click", () => { if (suya) return document.querySelector(".pm-lado").close(); regreso = { vista, y: scrollY, lado: () => ladoPlan(j, c, volver) }; abre = c; location.hash = "joven-" + datos.jovenes.indexOf(j); });
    const trae = async (d) => {
      const x = d.dataset.plan;
      d.innerHTML = c ? espera("Estamos buscando su plan…") : `<p class="pm-suave" role="status">Buscando su plan…</p>`;
      let p;
      try { p = await suPlan(j, x); } catch (e) {
        if (!d.isConnected) return;
        if (e.message === "sesion") return cerrar(MENSAJES.sesion);
        d.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`;
        return $("button", d).addEventListener("click", () => trae(d));
      }
      if (!d.isConnected) return;
      const ev = p.evs.filter((y) => !y.ok), n = p.semanas.reduce((t, y) => t + y.dias.reduce((u, z) => u + z.pasajes.length, 0), 0);
      if (!c) {
        d.innerHTML = `${p.semanas.length && j.libros[x].debe > j.libros[x].clases ? `<p><span>Lo recupera con:</span> ${cuantos(p.semanas.length, "semana", "semanas")} de tareas, ${cuantos(n, "pasaje", "pasajes")} en total.</p>` : ""}<button class="pm-link" data-un="${x}">Ver cómo recupera ${ANIO[x]}</button>`;
        return $("[data-un]", d).addEventListener("click", () => ladoPlan(j, x, () => ladoPlan(j, "", volver)));
      }
      const lee = (y) => y && y.lista.length ? `<p><span>Lectura:</span> ${esc(y.caps)}${y.ok ? ` <b class="pm-si">Hecha</b>` : ""}</p>` : "";
      d.innerHTML = `<h3>Cómo lo recupera</h3>${p.semanas.length ? `<ol class="pm-semanas">${p.semanas.map((y) => `<li><h4>Semana ${esc(y.n)}: ${esc(y.tema)}${y.dias.every((z) => z.ok) ? ` <b class="pm-si">Hecha</b>` : ""}</h4><p><span>Tareas:</span> ${seguidos(y.dias.flatMap((z) => z.pasajes))}</p>${lee(y.lectura)}</li>`).join("")}</ol>` : lee(p.lectura)}${ev.length ? `<p class="pm-pruebas"><span>Al final:</span> ${ev.map((y) => `<button type="button" class="pm-link" data-prueba="${y.n}">Evaluación ${y.n}</button>`).join(" y ")}</p>` : ""}`;
      if (p.semanas.length) $("h3", d).insertAdjacentHTML("afterend", `<p class="pm-suave">Aprieta un pasaje para ver sus preguntas.</p>`);
      const lib = await libroDe(x), otra = (id, titulo) => { const caja2 = document.querySelector(".pm-lado__cuerpo"), y = caja2.scrollTop; ladoTarea(j, x, lib.tarea(id), titulo, () => { ladoPlan(j, c, volver, y); }); };
      if (!d.isConnected) return;
      $$("[data-tarea]", d).forEach((b) => b.addEventListener("click", () => otra(lib.pasajes.find((y) => y.ref === b.dataset.tarea).id, b.dataset.tarea)));
      $$("[data-prueba]", d).forEach((b) => b.addEventListener("click", () => otra("evaluacion-" + b.dataset.prueba, "Evaluación " + b.dataset.prueba)));
      if (baja) { document.querySelector(".pm-lado__cuerpo").scrollTop = baja; baja = 0; }
    };
    $$("[data-plan]", caja).forEach(trae);
  }
  // Videos de cómo se usa la página (Agu, 28 dic). Se graban al final: agregarlos aquí como ["Título", "enlace", "de qué se trata"]
  const VIDEOS = [
    ["1. Entrar y conocer el panel", "videos/1-entrar.mp4?v=3", "Maestros · 1:29"],
    ["2. Elegir a tus jóvenes", "videos/2-elegir.mp4?v=3", "Maestros · 1:07"],
    ["3. Revisar las tareas", "videos/3-revisar.mp4?v=3", "Maestros · 1:15"],
    ["4. Cómo van tus jóvenes", "videos/4-como-van.mp4?v=3", "Maestros · 1:04"],
    ["5. Anotar los proyectos", "videos/5-proyectos.mp4?v=3", "Maestros · 59 segundos"],
    ["6. Las tareas de 2027", "videos/6-tareas-2027.mp4?v=3", "Maestros · 1:02"],
    ["El panel de la estaca", "videos/lideres-estaca.mp4?v=3", "Para líderes de estaca · 1:13"]
  ];
  // Se ven aquí mismo, como los videos de las tareas: primero la portada, y el video carga recién al apretarla (Agu, 29 dic)
  function ladoVideos() {
    // El de líderes de estaca solo lo ven ellos (y supervisores), primero; los de maestros van debajo (Agu, 29 dic)
    const esEstaca = (v) => v[1].includes("lideres-estaca");
    const lista = (vs) => `<ul class="pm-videos">${vs.map(([t, u, d]) => `<li><div class="pm-video"><button type="button" data-video="${esc(u)}" aria-label="Ver el video: ${esc(t)}"><img src="${esc(u.replace(".mp4", ".jpg"))}" alt="" width="960" height="540" loading="lazy"><span aria-hidden="true"></span></button></div><b>${esc(t)}</b><small>${esc(d)}</small></li>`).join("")}</ul>`;
    const maestros = VIDEOS.filter((v) => !esEstaca(v));
    const videos = datos.supervisor ? `${lista(VIDEOS.filter(esEstaca))}<h3 class="pm-videos__titulo">Videos para maestros</h3>${lista(maestros)}` : lista(maestros);
    const caja = alLado({ titulo: "Videos: cómo funciona la página", dice: "Videos cortos para aprender a usar el panel.", medio: true, cuerpo: VIDEOS.length ? videos : `<p>Todavía no hay videos. Los estamos preparando y van a aparecer aquí.</p>` });
    $$("[data-video]", caja).forEach((b) => b.addEventListener("click", () => {
      const [t, u] = VIDEOS.find((x) => x[1] === b.dataset.video), v = document.createElement("video");
      v.controls = true; v.autoplay = true; v.playsInline = true; v.title = t; v.poster = u.replace(".mp4", ".jpg"); v.src = u;
      // Al partir uno, se detienen los demás; al cerrar la ventana, todos.
      v.addEventListener("play", () => $$("video", caja).forEach((x) => { if (x !== v) x.pause(); }));
      v.addEventListener("error", () => { v.parentNode.innerHTML = `<p class="pm-error" role="alert">No se pudo cargar el video. Revisa tu internet, cierra esta ventana y vuelve a abrirla.</p>`; });
      b.closest("dialog").addEventListener("close", () => v.pause(), { once: true });
      b.replaceWith(v);
      v.focus();
    }));
  }
  // Cada cuadro de la página del joven abre su detalle al lado (Agu, 28 dic)
  function ladoCuadro(j, c, que, volver = null) {
    const l = j.libros[c], otra = () => ladoCuadro(j, c, que, volver), dice = `${esc(alDerecho(j.nombre))} · ${LIBROS[c]}`;
    if (que === "falta") return ladoPlan(j, c, volver);
    if (que === "tiene") {
      const D = { listo: () => "Lo completó.", no: () => "No lo cursó.", otra: () => "Lo cursó en otra unidad.", fue: (x) => `${sube(fueA(x.fue, x.de))}.` };
      const caja = alLado({ titulo: "Lo que ya tiene", dice, volver, cuerpo: `${susSemestres(j, c).map((x) => `<h3>${sube(semestre(`${ANIO[c]}-${x.n}`))}</h3><p${x.es === "listo" ? ` class="pm-si"` : ""}>${D[x.es](x)}</p>`).join("")}${l?.debe ? `<h3>En la página</h3><p>Ha recuperado ${l.clases} de ${cuantos(l.debe, "clase", "clases")}.</p>` : ""}${leFalta(j, c) ? `<p><button class="boton-borde" data-plan-c>Ver cómo recupera lo que falta</button></p>` : ""}` });
      return $("[data-plan-c]", caja)?.addEventListener("click", () => ladoPlan(j, c, otra));
    }
    if (/^Lectura/.test(que)) { const sem = que.split("|")[1] || "", caja = alLado({ titulo: "Lectura", dice: dice + (sem ? ` · ${sube(semestre(sem))}` : ""), medio: true, volver, cuerpo: `<div></div>` }); return ponerLecturas(caja.firstElementChild, j, c, sem); }
    if (que === "Clases") {
      const caja = alLado({ titulo: "Clases", dice, medio: true, volver, cuerpo: `<p>Ha recuperado <b>${l.clases} de ${l.debe}</b> clases en la página.</p>${leFalta(j, c) ? `<p><button class="boton-borde" data-plan-c>Ver con qué tareas las recupera</button></p>` : ""}<div data-clases></div>` });
      $("[data-plan-c]", caja)?.addEventListener("click", () => ladoPlan(j, c, otra));
      return trae($("[data-clases]", caja), "Estamos buscando sus clases…", () => api("maestroClases", { joven: j.nombre, barrio: j.barrio, libro: c }), (d, r) => { d.innerHTML = semestres(j, c, r.clases); verSemestre(d, j, c, otra); $$("details", d).forEach((x) => { x.open = false; }); });
    }
    const n = +que.slice(-1), s = l.sem.find((x) => x.sem.endsWith("-" + n)), e = l.evs[n];
    const caja = alLado({ titulo: `Evaluación ${n}`, dice: `${dice} · ${sube(semestre(s.sem))}`, medio: true, volver, cuerpo: `<p>${!s.ev ? "Ya la rindió en clases." : e === "revisada" ? "Ya la respondió, y está revisada." : e === "revisar" ? `Ya la respondió. Falta que ${edita() ? "la revises" : "su maestro la revise"}.` : e === "completar" ? "La respondió, pero le falta completarla." : "La debe y todavía no la responde. La hace en su página, al final del libro."}</p>${e ? `<p><button class="boton-rojo" data-resp>Ver sus respuestas</button></p>` : ""}<div data-eval></div>` });
    $("[data-resp]", caja)?.addEventListener("click", () => { document.querySelector(".pm-lado").close(); libro = c; parte = "evaluaciones"; joven(); $("#pm-libros").scrollIntoView({ block: "start", behavior: "instant" }); });
    if (s.ev && !e) trae($("[data-eval]", caja), "Estamos buscando las preguntas…", async () => ({ ok: true, h: (await libroDe(c)).tarea("evaluacion-" + n) }), (d, r) => { if (r.h) d.innerHTML = `<h3>Lo que le van a preguntar</h3><div class="pm-tarea">${r.h}</div>`; });
  }
  // Busca algo y lo pone en su lugar; si falla, deja intentarlo de nuevo
  async function trae(d, dice, pide, pone) {
    d.innerHTML = espera(dice);
    let r;
    try { r = await pide(); } catch (e) { r = {}; }
    if (!d.isConnected) return;
    if (r.error === "sesion") return cerrar(MENSAJES.sesion);
    if (r.ok) { d.innerHTML = ""; return pone(d, r); }
    d.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`;
    $("button", d).addEventListener("click", () => trae(d, dice, pide, pone));
  }
  let regreso = null; // la ventanita desde la que se entró a un joven
  function ladoJovenes(g, b, foco) {
    const [t, dice, es] = GRUPOS[g], js = datos.jovenes.filter((j) => (!b || j.barrio === b) && es(j)).sort((x, y) => x.barrio.localeCompare(y.barrio, "es") || porNombre(x, y));
    // Sin un barrio elegido van agrupados por barrio (Agu, 27 dic)
    const lista = (xs) => `<ul class="pm-porver pm-avances">${xs.map((j) => { const n = datos.jovenes.indexOf(j), quien = esc(alDerecho(j.nombre)); return `<li><b>${quien}</b><small>${estaLargo(j)}</small>${j.quitado ? `<small>Sus maestros lo quitaron de su lista: ${esc(j.quitado.motivo)}</small>` : ""}${comoVa(j)}<div class="pm-avances__pie"><button class="pm-link" data-avance="${n}" aria-label="Ver el detalle de ${quien}">Ver detalle</button>${datos.elige ? "" : `<button class="pm-link pm-link--ficha" data-ficha="${n}" aria-label="Ver ficha de ${quien}">Ficha</button>`}</div></li>`; }).join("")}</ul>`;
    const caja = alLado({ titulo: `${t} (${js.length})`, dice: `<b>${b ? `Barrio ${esc(b)}` : "Estaca Ñuñoa"}.</b> ${dice}${g === "cumple" ? "" : " Las barras muestran cuánto lleva en cada libro del 75 % de clases que necesita, contando lo que asistió y lo que ha recuperado."}`,
      cuerpo: b ? lista(js) : [...new Set(js.map((j) => j.barrio))].map((x) => { const suyos = js.filter((j) => j.barrio === x); return `<section><h3 class="pm-lado__barrio">Barrio ${esc(x)} <small>${cuantos(suyos.length, "joven", "jóvenes")}</small></h3>${lista(suyos)}</section>`; }).join("") });
    // Al volver queda en el mismo joven
    // "Ver detalle" va a la página completa del joven; al volver se abre otra vez esta ventanita (Agu, 28 dic)
    $$("[data-avance]", caja).forEach((x) => x.addEventListener("click", () => { regreso = { vista, g, b, foco: x.dataset.avance }; if (vista !== "recuperar") vista = "jovenes"; abre = ""; location.hash = "joven-" + x.dataset.avance; }));
    $$("[data-ficha]", caja).forEach((x) => x.addEventListener("click", () => ladoFicha(datos.jovenes[+x.dataset.ficha], () => ladoJovenes(g, b, x.dataset.ficha))));
    if (foco) { const x = $(`[data-avance="${foco}"]`, caja); x.closest("li").scrollIntoView({ block: "start", behavior: "instant" }); x.focus({ preventScroll: true }); }
  }
  function conFicha() {
    return window.FICHA ? Promise.resolve() : new Promise((si, no) => { const s = document.createElement("script"); s.src = "ficha/ficha.js?v=20261229r"; s.onload = si; s.onerror = () => { s.remove(); no(new Error("ficha")); }; document.body.appendChild(s); });
  }
  async function ladoFicha(j, volver = null) {
    const nombre = alDerecho(j.nombre), aqui = location.hash === `#joven-${datos.jovenes.indexOf(j)}`;
    const caja = alLado({ titulo: esc(nombre), dice: `Barrio ${esc(j.barrio)} · ${situacion(j)} · Ficha al día: ${datos.hora}`, ancha: true, volver, cuerpo: espera("Estamos preparando su ficha…") });
    let f;
    try { const [d] = await Promise.all([datosFicha(j), conFicha()]); f = await window.FICHA.hacer(d); } catch (e) {
      if (!caja.isConnected) return;
      if (e.message === "sesion") return cerrar(MENSAJES.sesion);
      caja.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`;
      return $("button", caja).addEventListener("click", () => ladoFicha(j, volver));
    }
    if (!caja.isConnected) return;
    caja.innerHTML = `<div class="pm-botones"><button class="boton-rojo" data-pdf>Descargar en PDF</button>${aqui ? "" : `<button class="boton-borde" data-detalle>Ver cómo va avanzando</button>`}</div><p class="pm-error" role="alert"></p><div class="pm-hojas" tabindex="0" aria-label="Ficha de ${esc(nombre)}">${f.svg}</div>`;
    $("[data-detalle]", caja)?.addEventListener("click", () => { if (vista !== "recuperar") vista = "jovenes"; abre = ""; location.hash = "joven-" + datos.jovenes.indexOf(j); });
    $("[data-pdf]", caja).addEventListener("click", async (ev) => {
      const b = ev.target, e = $(".pm-error", caja); b.disabled = true; b.textContent = "Preparando…"; e.textContent = "";
      try {
        const a = document.createElement("a"), u = URL.createObjectURL(await f.pdf());
        a.href = u; a.download = `Ficha recuperación - ${nombre}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      } catch (x) { e.textContent = SIN_RED; }
      b.disabled = false; b.textContent = "Descargar en PDF";
    });
  }
  // Estaca: cuánto lleva cada uno del 75 % de clases que necesita, contando lo que ya asistió (Agu, 28 dic)
  // Total de clases de un semestre: lo dice la asistencia de cualquiera de su barrio; si no hay, la de otro barrio
  function clasesDe(sem, barrio) {
    if (!datos.clasesDe) {
      datos.clasesDe = {};
      datos.jovenes.forEach((j) => Object.values(j.libros).forEach((l) => l.sem.forEach((s) => { const m = String(s.asis || "").match(/ de (\d+)/); if (m) { datos.clasesDe[s.sem + j.barrio] ??= +m[1]; datos.clasesDe[s.sem] ??= +m[1]; } })));
    }
    return datos.clasesDe[sem + barrio] || datos.clasesDe[sem] || 0;
  }
  // tenia = de ese 75 %, lo que no debe; recupero = lo hecho en la página; necesita = tenia + lo que debía
  function camino(j, libro) {
    const t = { tenia: 0, recupero: 0, debia: 0 };
    Object.keys(LIBROS).filter((c) => leToca(j, c) && (!libro || c === libro)).forEach((c) => {
      const l = j.libros[c] || { sem: [], debe: 0, clases: 0 };
      [1, 2].map((n) => `${ANIO[c]}-${n}`).forEach((sem) => {
        const s = l.sem.find((x) => x.sem === sem);
        if (!s && j.otro && !j.cursos.includes(sem)) return; // ese semestre no le tocaba
        const [, fue, de] = String(s?.asis || "").match(/^(\d+) de (\d+)/) || [], dias = s?.dias || 0;
        t.tenia += dias && de ? +fue : Math.max(0, Math.round(clasesDe(sem, j.barrio) * 0.75) - dias);
      });
      t.debia += l.debe; t.recupero += Math.min(l.clases, l.debe);
    });
    return { ...t, lleva: t.tenia + t.recupero, necesita: t.tenia + t.debia };
  }
  const barra75 = (t) => `<span class="pm-barra"><i style="width:${t.necesita ? Math.min(100, (t.tenia + t.recupero) / t.necesita * 100) : 0}%"></i></span>`;
  // Lo que falta además de las clases
  function ademas(j, c) {
    const rs = requisitos(j.libros[c]).filter((r) => !r.no && !r.ok), evs = rs.filter((r) => r.t.startsWith("Eval")).length;
    return [rs.some((r) => r.t === "Lectura") ? "la lectura" : "", evs ? cuantos(evs, "evaluación", "evaluaciones") : ""].filter(Boolean).join(" y ");
  }
  function comoVaLibros(j) {
    const t = camino(j), linea = (nombre, x, n, dice) => `<div class="pm-va"><span>${nombre}</span>${barra75(x)}<b>${n === 100 && !dice ? "Listo" : n + " %"}</b></div>${dice ? `<p class="pm-va__dice">${dice}</p>` : ""}`;
    return `<p class="pm-va__total">Lleva ${t.lleva} de las ${t.necesita} clases que necesita.${t.debia ? ` <b>Ha recuperado ${t.recupero} de las ${t.debia} que debía.</b>` : ""}</p>`
      + Object.keys(LIBROS).filter((c) => leToca(j, c)).map((c) => {
        if (!leFalta(j, c)) return linea(LIBROS[c], { tenia: 1, recupero: 0, necesita: 1 }, 100, "");
        return linea(LIBROS[c], camino(j, c), progreso(j, c), enCorto(j, c)[0]);
      }).join("");
  }

  // Cuánto lleva del 75 % de clases, con lo que asistió y lo que recuperó. Igual para maestros y estaca: contar solo lo recuperado parecía que no había hecho nada (Agu, 28 dic)
  function progreso(j, libro) {
    if (libro ? !leFalta(j, libro) : situacion(j) === "Ya cumple") return 100;
    const t = camino(j, libro);
    return t.necesita ? Math.floor(t.lleva / t.necesita * 100) : 0; // 100 = llegó al 75 % de clases, aunque deba lectura o evaluación
  }

  function hojaJovenes(js, barrios) {
    const lib = librosDe(js);
    const sel = (n, t, ops) => `<label>${t}<select name="${n}">${ops.map(([v, x]) => `<option value="${esc(v)}"${v === (n === "barrio" ? barrio : filtro[n]) ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
    const filtros = `${barrios.length > 1 ? sel("barrio", "Barrio", [["", "Todos"], ...barrios.map((b) => [b, b])]) : ""}${datos.elige ? "" : sel("libro", "Les falta", [["", "Cualquier libro"], ...lib.map((c) => [c, LIBROS[c]])]) + (vista === "recuperar" ? "" : sel("estado", "Mostrar", [["", "Elegidos por sus maestros"], ...EN_ESTACA.map((e) => [e, VARIOS[e] || e]), ["todos", "Todos"]]))}`;
    return `${filtros ? `<div class="pm-filtros">${filtros}${datos.elige ? "" : `<div id="pm-conteo" class="pm-conteo"></div>`}</div>` : ""}
      <input class="pm-buscar"${js.length < 10 ? " hidden" : ""} type="search" placeholder="Buscar nombres" aria-label="Buscar nombres" value="${esc(filtro.texto)}">
      ${datos.elige ? `<label class="pm-solo"><input type="checkbox"${filtro.revisar ? " checked" : ""}>Solo los que tienen tareas por revisar</label>` : ""}
      <div id="pm-tabla"></div>`;
  }
  function escucharJovenes(js, barrios) {
    const dibujar = () => { tablaJovenes(js, barrios); };
    $$(".pm-filtros select").forEach((s) => s.addEventListener("change", () => { if (s.name === "barrio") barrio = s.value; else if (s.name === "estado") filtro.estado = s.value; else filtro.libro = s.value; dibujar(); }));
    $(".pm-buscar").addEventListener("input", (ev) => { filtro.texto = ev.target.value; dibujar(); });
    $(".pm-solo input")?.addEventListener("change", (ev) => { filtro.revisar = ev.target.checked; dibujar(); });
    dibujar();
  }
  function tablaJovenes(todosJs, barrios) {
    const conBarrio = barrios.length > 1 && !barrio;
    const base = todosJs.filter((j) => (!barrio || j.barrio === barrio) && (!filtro.libro || leFalta(j, filtro.libro)));
    const est = comoEsta, ESTS = datos.elige ? EN_BARRIO : EN_ESTACA;
    const porElegidos = !datos.elige && vista !== "recuperar", elegido = (j) => (j.con || []).length > 0;
    if (!datos.elige && vista !== "recuperar") $("#pm-conteo").innerHTML = ESTS.map((e) => [e, base.filter((j) => !j.s5 && est(j) === e).length]).map(([e, n]) => `<button type="button" data-cuenta="${e}" aria-pressed="${filtro.estado === e}">${VARIOS[e] || e} <b>${n}</b></button>`).join("");
    const js = base.filter((j) => (!filtro.texto.trim() || llano(alDerecho(j.nombre)).includes(llano(filtro.texto.trim()))) && (!filtro.revisar || pendientes(j)) && (porElegidos ? filtro.estado === "todos" || (filtro.estado ? est(j) === filtro.estado : elegido(j) || !!filtro.texto.trim()) : !filtro.estado || est(j) === filtro.estado));
    // Van los cuatro libros aunque ya los tenga completos. El Nuevo Testamento es solo lo que debe de 2023: lo de 2027 va en su propia parte (Agu, 28 dic)
    const comoVan = [...Object.keys(LIBROS).map((x) => [x, `<abbr title="${LIBROS[x]}">${CORTO[x]}</abbr>`, (j) => leFalta(j, x) ? algoTiene(j, x) ? 1 : 0 : 2, (j) => x === "NT" && esSu2027(j) ? `<td class="pm-anio pm-no" data-anio="2027">Le toca en 2027</td>` : suAnio(j, x, "td")]),
      ["avance", "Progreso", progreso, (j) => { const n = progreso(j); return `<td class="pm-ancha"><button type="button" class="pm-link pm-link--va" data-va aria-label="Progreso de ${esc(alDerecho(j.nombre))}: ${n} %. Ver cómo va en cada libro">${n} %${barra75(situacion(j) === "Ya cumple" ? { tenia: 1, recupero: 0, necesita: 1 } : camino(j))}</button></td>`; }, "pm-ancha"]];
    const columnasEstaca = [["tiene", "Créditos", creditos, (j) => `<td class="pm-ancha">${esc(j.s4?.tiene ?? "–")} de 4</td>`, "pm-ancha"], ...comoVan,
      ["ficha", "Ficha", null, (j) => `<td><button class="pm-verficha" data-ficha="${datos.jovenes.indexOf(j)}" aria-label="Ver ficha de ${esc(alDerecho(j.nombre))}">Ver ficha</button></td>`]];
    // Cada columna: clave, título, valor para ordenar, celda y clase
    const cols = [["estado", "Estado", (j) => ESTS.indexOf(est(j)), (j) => `<td class="pm-ancha pm-junto">${est(j)}</td>`, "pm-ancha pm-junto"],
      ...(conBarrio ? [["barrio", "Barrio", (j) => j.barrio, (j) => `<td class="pm-ancha pm-junto">${esc(j.barrio)}</td>`, "pm-ancha pm-junto"]] : []),
      ...(datos.elige ? comoVan : columnasEstaca),
      ...(!datos.elige ? [] : [["revisar", "Tareas por revisar", pendientes, (j) => `<td>${pendientes(j) ? `<button class="pm-ver" data-joven="${datos.jovenes.indexOf(j)}" data-abre="" data-tareas aria-label="${edita() ? "Revisar" : "Ver"} ${cuantos(pendientes(j), "tarea", "tareas")} de ${esc(alDerecho(j.nombre))}">${edita() ? "Revisar" : "Ver"} <b>${pendientes(j)}</b></button>` : codigos(j).some((x) => j.libros[x].pasajes) ? `<span class="pm-suave">Todo revisado</span>` : `<span class="pm-suave">Aún no envía</span>`}</td>`]])];
    if (!datos.elige && filtro.orden === "revisar") { filtro.orden = "estado"; filtro.baja = false; }
    const col = cols.find(([k]) => k === filtro.orden);
    js.sort((a, b) => { const x = col?.[2]?.(a), y = col?.[2]?.(b), d = !col ? 0 : typeof x === "string" ? x.localeCompare(y, "es") : x - y; return (col ? d || porNombre(a, b) * (filtro.baja ? -1 : 1) : porNombre(a, b)) * (filtro.baja ? -1 : 1); });
    const cab = (k, t, orden, clase = "") => `<th scope="col" class="${clase}"${k === filtro.orden ? ` aria-sort="${filtro.baja ? "descending" : "ascending"}"` : ""}>${orden ? `<button data-orden="${k}">${t}</button>` : t}</th>`;
    const fila = (j) => {
      const chico = [vista === "recuperar" ? enQueVa(j) : "", porElegidos && j.s5 && elegido(j) ? "Ya pasó su 4.º año" : "", est(j) === "Ya cumple" && vista === "recuperar" ? "Ya completó lo que debía" : est(j), conBarrio ? j.barrio : ""].filter(Boolean).map(esc).join(" · ");
      const medio = cols.map(([, , , celda]) => celda(j)).join("");
      return `<tr><th scope="row"><button class="pm-link" data-joven="${datos.jovenes.indexOf(j)}" data-abre="${filtro.libro}">${esc(alDerecho(j.nombre))}</button>${datos.elige && rec ? `<small>${esc(enQueVa(j))}</small>` : ""}<small class="pm-angosta">${chico}</small></th>${medio}</tr>`;
    };
    const total = (xs, de) => `<p class="pm-total"><span>${xs.length === de.length ? cuantos(xs.length, "joven", "jóvenes") : `${xs.length} de ${cuantos(de.length, "joven", "jóvenes")}`}</span></p>`;
    const grupo = (titulo, es) => { const xs = js.filter(es), de = base.filter(es); return `${titulo ? `<h2 class="pm-grupo">${titulo}</h2>` : ""}${total(xs, porElegidos ? xs : de)}
      ${xs.length ? `<table class="pm-req pm-hoja${datos.elige ? "" : " pm-hoja--est"}"><thead><tr>${cab("nombre", "Nombre", true)}${cols.map(([k, t, v, , cl]) => cab(k, t, v, cl)).join("")}</tr></thead><tbody>${xs.map(fila).join("")}</tbody></table>` : `<p>No hay jóvenes con ese filtro.</p>`}`; };
    // Los que ya pasaron su 4.º año van en su propio grupo, sin sumar a los de último año (Agu, 29 dic)
    const hayS5 = todosJs.some((j) => j.s5), hayS4 = todosJs.some((j) => !j.s5);
    // En la estaca salen los que sus maestros eligieron; a los demás se les ve solo al seleccionarlos arriba o buscar su nombre (Agu, 30 dic)
    const resto = (j) => !porElegidos || !elegido(j), hay = (es) => js.some(es);
    const primero = !porElegidos ? "" : !filtro.estado && !todosJs.some(elegido) ? `<h2 class="pm-grupo">Elegidos por sus maestros</h2><p>Todavía ningún maestro ha elegido a nadie.</p>` : (!filtro.estado && !filtro.texto.trim()) || hay(elegido) ? grupo("Elegidos por sus maestros", elegido) : "";
    const otros = (titulo, es) => porElegidos && !hay((j) => es(j) && resto(j)) ? "" : grupo(titulo, (j) => es(j) && resto(j));
    const nada = porElegidos && (filtro.estado || filtro.texto.trim()) && !js.length ? `<p>No hay jóvenes con ese filtro.</p>` : "";
    $("#pm-tabla").innerHTML = `${primero}${hayS4 ? otros(porElegidos ? "Sin elegir: en su último año en 2027" : hayS5 ? "En su último año en 2027" : "", (j) => !j.s5) : ""}${hayS5 ? otros((porElegidos ? "Sin elegir: ya pasaron su 4.º año" : "Ya pasaron su 4.º año y todavía se pueden graduar") + ayuda("s5"), (j) => j.s5) : ""}${nada}
      <p class="pm-suave">El progreso cuenta las clases a las que fue y las que ha recuperado. Aprieta un cuadro para ver cómo lo recupera, o el nombre para ver todo su detalle.</p>`;
    $$("[data-cuenta]").forEach((b) => b.addEventListener("click", () => {
      const e = b.dataset.cuenta; filtro.estado = filtro.estado === e ? "" : e; $('.pm-filtros select[name="estado"]').value = filtro.estado;
      tablaJovenes(todosJs, barrios); $(`[data-cuenta="${e}"]`).focus();
    }));
    $$("[data-orden]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.orden; filtro.baja = filtro.orden === k ? !filtro.baja : k === "revisar"; filtro.orden = k;
      tablaJovenes(todosJs, barrios); $(`[data-orden="${k}"]`).focus();
    }));
    // Cada cuadro abre su ventana al lado, igual que en "Elegir jóvenes" (Agu, 29 dic)
    const deFila = (b) => datos.jovenes[+$("[data-joven]", b.closest("tr")).dataset.joven];
    $$("#pm-tabla [data-ano]").forEach((b) => b.addEventListener("click", () => ladoPlan(deFila(b), b.dataset.ano)));
    $$("#pm-tabla [data-va]").forEach((b) => b.addEventListener("click", () => ladoVa(deFila(b))));
    $$("#pm-tabla [data-ficha]").forEach((b) => b.addEventListener("click", () => ladoFicha(datos.jovenes[+b.dataset.ficha])));
    $$("#pm-tabla [data-joven]").forEach((b) => b.addEventListener("click", () => { abre = b.dataset.abre; aTareas = "tareas" in b.dataset; location.hash = "joven-" + b.dataset.joven; }));
  }
  const CORTO = { LDM: "L. de Mormón", DYC: "D. y Conv.", AT: "A. Testam.", NT: "N. Testam." };

  /* ---------- Un joven, por libro ---------- */
  // "Ver ficha" del Google Sheets llega con #ficha- y una huella del joven: así el enlace no lleva su nombre
  async function huella(j) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(llano(`${j.barrio}|${j.nombre}`).trim()));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 12);
  }
  async function abrirEnlace(h) {
    sinHash();
    lista();
    const hs = await Promise.all(datos.jovenes.map(huella)), j = datos.jovenes[hs.indexOf(h)];
    if (j) ladoFicha(j); else alLado({ titulo: "No se encontró esa ficha", cuerpo: `<p>Con tu clave no puedes ver a este joven. Si es de otro barrio, entra con la clave de ese barrio o la de la estaca.</p>` });
  }
  // Las dos partes del panel, siempre arriba: graduación por un lado y las tareas de este año por otro
  const partes = () => `<nav class="pm-super pm-partes" aria-label="Partes del panel">${cambiaBarrio()}<button data-p27="inicio"${enInicio ? ` aria-current="true"` : ""}>Inicio</button>${enEstaca() ? `<button data-vista="jovenes"${enInicio || en27 || vista === "recuperar" ? "" : ` aria-current="true"`}>${hoja()}</button><button data-vista="recuperar"${enInicio || en27 || vista !== "recuperar" ? "" : ` aria-current="true"`}>${RECUPERAR}</button><button data-p27="1"${en27 && !enInicio ? ` aria-current="true"` : ""}>Tareas de 2027</button>` : `<button data-p27=""${en27 || enInicio || rec ? "" : ` aria-current="true"`}>Graduación</button><button data-p27="rec"${en27 || enInicio || !rec ? "" : ` aria-current="true"`}>${RECUPERAR}</button><button data-p27="1"${en27 && !enInicio ? ` aria-current="true"` : ""}>Tareas de 2027</button>`}<button data-recorre>Página de los jóvenes</button>${porBarrio()}<button data-salir>Salir</button></nav>`;
  // Recorrer la misma página de los jóvenes y probar sus tareas, sin nombre ni clave y sin guardar nada (Agu, 29 dic)
  async function recorrer() {
    await guardando;
    limpiaVista();
    const n = datos.supervisor ? datos.supervisor.nombre : datos.mira ? "" : datos.nombre, quien = n ? enOrden(n.split(/, | y /).map((x) => x.split(" ")[0]).join(", ")) : "";
    if (!EJEMPLO) sessionStorage.setItem(KSES + "-quien", quien || "-"); // si después parte por el inicio, no se le pide la clave de nuevo
    sessionStorage.setItem("seminario-vista", JSON.stringify({ recorre: true, quien, vuelve: location.search + location.hash }));
    location.href = "index.html";
  }
  const limpiaVista = () => Object.keys(sessionStorage).filter((k) => /^seminario-(rec-|portal|idioma|tareas|reinicio|vista)/.test(k)).forEach((k) => sessionStorage.removeItem(k));
  raiz.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-recorre]")) return void recorrer();
    // Desde "Tareas de 2027", las pestañas de arriba de la otra parte
    const v = en27 && !enInicio && ev.target.closest(".pm-partes [data-vista]"); if (v && datos) return irA(v.dataset.vista);
    const b = ev.target.closest("[data-p27]"); if (!b || !datos) return;
    window.PANEL27.afuera(); enInicio = b.dataset.p27 === "inicio"; if (!enInicio) { en27 = b.dataset.p27 === "1"; rec = b.dataset.p27 === "rec"; } guardaParte(); regreso = null; vista = ""; sinHash();
    if (viejo && (enInicio || !en27)) { viejo = false; cargar(); } else { mostrar(); if (enInicio || !en27) avisarPrimero(); }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  function mostrar() {
    if (!datos) return;
    if (location.hash && enInicio) { enInicio = false; guardaParte(); }
    // En la estaca completa están el resumen, los requisitos, Recuperar un año y las Tareas de 2027 (Agu, 29 dic: siempre las dos partes), y la página de un joven si se llega desde una ventana
    if (enEstaca() && !location.hash && (enInicio || (!en27 && !conLista()))) { enInicio = true; en27 = false; guardaParte(); }
    if (enInicio) return comun();
    if (en27) return window.PANEL27.dibujar();
    pedido++;
    const f = location.hash.match(/^#ficha-([0-9a-f]{12})$/);
    if (f) return abrirEnlace(f[1]);
    const m = location.hash.match(/^#joven-(\d+)$/), j = m && datos.jovenes[+m[1]];
    if (!j) return lista();
    if (datos.elige) { rec = deRecuperar(j); guardaParte(); }
    actual = j;
    const cs = codigos(j);
    libro = cs.find((c) => c === abre) || cs.find((c) => j.libros[c].pendientes) || cs.find((c) => j.libros[c].pasajes) || cs[0] || "";
    abre = ""; solo = datos.elige; if (!datos.elige) parte = "respuestas"; if (aTareas) parte = aTareas === "proyectos" ? "proyectos" : j.libros[libro] && j.libros[libro].pendientes === evsPorVer(j.libros[libro]).length ? "evaluaciones" : "respuestas";
    joven(); window.scrollTo({ top: 0, behavior: "instant" });
    if (aTareas) { $("#pm-resp").style.minHeight = "90vh"; $("#pm-libros").scrollIntoView({ behavior: "instant" }); } // el alto deja llegar hasta ahí aunque las respuestas aún estén cargando
    aTareas = false;
  }
  const NOMBRES = { respuestas: "Respuestas", lecturas: "Lecturas", evaluaciones: "Evaluaciones", proyectos: "Proyectos", clases: "Clases por dominio", semestres: "Clases por semestre" };
  function nombreParte(v, l) {
    const e = evsPorVer(l).length, n = !datos.elige ? 0 : v === "respuestas" ? l.pendientes - e : v === "evaluaciones" ? e : v === "proyectos" ? porAnotar(l).length : 0;
    return NOMBRES[v] + (n > 0 ? ` (${n})` : "");
  }
  const susDatos = (l) => `<span>Ha recuperado <b>${l.clases} de ${l.debe}</b> clases en la página</span>${l.lectura ? `<span>Lectura: ${esc(l.lectura.charAt(0).toLowerCase() + l.lectura.slice(1).split(":")[0])}</span>` : ""}${l.ultima ? `<span>Última vez: ${fecha(l.ultima)}</span>` : ""}${l.final ? `<span><b>Ya envió el final</b></span>` : ""}`;
  // Lo de arriba se pone al día sin mover la pantalla
  function alDia() { const q = $("#pm-req"); if (!q || !actual) return; q.innerHTML = tabla(actual); $("#pm-lleva").innerHTML = comoLleva(actual); if (libro) $("#pm-datos").innerHTML = susDatos(actual.libros[libro]); }
  function joven() {
    const j = actual, cs = codigos(j), l = j.libros[libro];
    // La estaca ve el mismo resumen que los maestros, sin nada que revisar (Agu, 27 dic)
    const secciones = [["respuestas"], ["lecturas"], ["evaluaciones"], ["proyectos"], ["clases"], ["semestres"]];
    if (!secciones.some(([v]) => v === parte)) parte = secciones[0][0];
    const ver = () => ({ clases: traerClases, semestres: traerSemestres, lecturas: traerLecturas, evaluaciones: traer, respuestas: traer, proyectos: traerProyectos })[parte]();
    pintar(`${partes()}<button class="pm-link pm-volver" data-volver>‹ ${regreso ? "Volver" : vista === "elegir" ? "Elegir jóvenes para trabajar" : hojaDe()}</button>
      <div class="pm-fijo"><h1>${esc(alDerecho(j.nombre))}</h1>${libro ? `<span>${LIBROS[libro]}</span>` : ""}</div><p class="pm-suave">Barrio ${esc(j.barrio)}${j.otro ? ` · ${esc(j.situacion)}` : ""} · ${estaLargo(j)} · Tareas ${j.con?.length ? "abiertas" : "cerradas"}${datos.elige ? "" : ` · Trabaja con: ${esc((j.con || []).join(", ") || "nadie todavía")}`}</p>${datos.elige ? "" : `<p><button class="boton-borde" data-verficha>Ver ficha y descargarla en PDF</button></p>`}${edita() && datos.ingreso ? `<p class="pm-corrige"><button class="pm-link" data-corrige>Corregir su clave</button>${ayuda("claveJoven")}</p>` : ""}${datos.vista ? `<p class="pm-corrige"><button class="pm-link" data-vista-joven>Ver la página como la ve el joven</button>${ayuda("vistaJoven")}</p>` : ""}
      ${tabla(j) ? `<h2>Lo que ya tiene y lo que le falta${ayuda("lleva")}</h2><p class="pm-suave">Aprieta cualquier cuadro para ver el detalle.</p><div id="pm-lleva">${comoLleva(j)}</div><h2>Requisitos${ayuda("requisitos")}</h2><div id="pm-req">${tabla(j)}</div><h2>Por libro</h2>` : ""}
      ${cs.length ? `<div class="pm-tabs" id="pm-libros" role="tablist" aria-label="Libros">${cs.map((c) => `<button role="tab" data-libro="${c}" aria-selected="${c === libro}">${LIBROS[c]}${datos.elige && j.libros[c].pendientes ? ` (${j.libros[c].pendientes})` : ""}</button>`).join("")}</div>
      <div class="pm-datos" id="pm-datos">${susDatos(l)}</div>
      <div class="pm-seg" role="group" aria-label="Qué ver de este libro">${secciones.map(([v]) => `<button data-parte="${v}" aria-pressed="${v === parte}">${nombreParte(v, l)}</button>`).join("")}</div>
      ${libro === "NT" ? `<p class="pm-suave">Lo que debe de 2023. Las fechas a las que faltó son las de ese año, y las lecciones son las de esas mismas semanas en Nuevo Testamento 2027.</p>` : ""}
      <div id="pm-ayuda">${ayudaParte(parte)}</div><div id="pm-resp"></div>` : `<p>No debe nada de ningún libro.</p>`}`);
    escucharMenu();
    $("[data-volver]").addEventListener("click", () => { if (vista !== "elegir" && vista !== "recuperar") vista = "jovenes"; location.hash = ""; });
    $$("[data-libro]").forEach((b) => b.addEventListener("click", () => { libro = b.dataset.libro; joven(); }));
    $$("[data-parte]").forEach((b) => b.addEventListener("click", () => { parte = b.dataset.parte; $$("[data-parte]").forEach((x) => x.setAttribute("aria-pressed", x === b)); $("#pm-ayuda").innerHTML = ayudaParte(parte); ver(); }));
    ["#pm-lleva", "#pm-req"].forEach((q) => $(q)?.addEventListener("click", (ev) => { const b = ev.target.closest("[data-cuadro]"); if (b) ladoCuadro(j, ...b.dataset.cuadro.split("|")); }));
    $("[data-verficha]")?.addEventListener("click", () => ladoFicha(j));
    $("[data-corrige]")?.addEventListener("click", () => corregirClave(j));
    $("[data-vista-joven]")?.addEventListener("click", (ev) => verComoJoven(j, ev.currentTarget));
    if (cs.length) ver();
  }
  // Los supervisores abren el portal, los libros y las tareas de un joven con sus datos reales, solo para mirar (Agu, 28 dic)
  async function verComoJoven(j, b) {
    const antes = b.textContent; b.disabled = true; b.textContent = "Abriendo su página…";
    let r;
    try { r = await api("maestroVer", { joven: j.nombre, barrio: j.barrio }); } catch (e) { r = {}; }
    if (r.error === "sesion") return cerrar(MENSAJES.sesion);
    if (!r.ok) { b.disabled = false; b.textContent = antes; return alLado({ titulo: "No se pudo abrir", cuerpo: `<p>${r.error ? "No encontramos la página de este joven." : SIN_RED}</p>` }); }
    limpiaVista();
    sessionStorage.setItem("seminario-vista", JSON.stringify({ sesion: r.sesion, portal: r.portal, abierto: r.abierto, vuelve: location.hash }));
    location.href = "portal.html";
  }
  // Si un joven no puede entrar a la página, su maestro le pone de nuevo la clave (Agu, 28 dic)
  function corregirClave(j) {
    const caja = alLado({ titulo: "Corregir su clave", dice: `<b>${esc(alDerecho(j.nombre))}.</b> Escribe la clave correcta. Son 8 números, sin puntos ni espacios.`,
      cuerpo: `<form class="pm-corregir" novalidate><label for="pm-nueva">Clave correcta</label><input id="pm-nueva" inputmode="numeric" autocomplete="off" maxlength="10"><p class="pm-error" role="alert" hidden></p><button class="boton-rojo">Guardar clave</button></form>` });
    const f = $("form", caja), campo = $("input", f), mal = $(".pm-error", f), b = $("button", f);
    const di = (t) => { mal.textContent = t; mal.hidden = !t; if (t) campo.focus(); };
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const n = campo.value.replace(/\D/g, "");
      if (n.length !== 8) return di("Tienen que ser 8 números.");
      di(""); b.disabled = true; b.textContent = "Guardando…";
      let r;
      try { r = await api("maestroClave", { joven: j.nombre, barrio: j.barrio, clave: n }); } catch (e) { r = {}; }
      if (r.error === "sesion") return cerrar(MENSAJES.sesion);
      if (r.ok) { caja.innerHTML = `<p role="status"><b>Guardada.</b> Ya puede entrar con su nombre y esa clave. Si tenía la página abierta en otro aparato, va a tener que entrar de nuevo.</p>`; return; }
      b.disabled = false; b.textContent = "Guardar clave";
      di(r.error === "clave" ? "Esa clave no puede ser. Revisa los 8 números." : r.error === "permiso" ? "Solo sus maestros pueden corregirla." : SIN_RED);
    });
    campo.focus();
  }
  const ESTADO = { fue: "Fue", recuperada: "Recuperada", falto: "Faltó", nose: "No se sabe", enEso: "Recuperando" };
  const nombreClase = (t, crudo) => (crudo ? String : esc)(t.replace(/^(?![1-4] (?:Nefi|Samuel|Reyes|Cr[oó]nicas|Corintios|Tesalonicenses|Timoteo|Pedro|Juan)\b)(Lecc(i[oó]n)?\.? ?)?\d+:? \*?(?=[A-Za-zÁÉÍÓÚÑ1-4“])/, "").replace(/ \d{3}$/, ""));
  const SIN_LECCION = /^(feriado|recuperar|flexible|d[ií]a flexible|\(la guía.*)?$/i; // días sin lección en la guía
  const filaClase = (x, antes = "", dice = ESTADO[x.estado]) => {
    const [d, m, a] = x.fecha.split("-"), nombre = SIN_LECCION.test(nombreClase(x.leccion, true).trim()) ? "Día flexible" : nombreClase(x.leccion);
    return `<tr>${antes}<td class="pm-tc__clase">${nombre} <small>${esc(a ? `${d}/${m}/${a.slice(2)}` : x.fecha)}</small>${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener" aria-label="Ver clase en el manual: ${nombre}">Ver clase en el manual ↗</a>` : ""}</td><td class="pm-tc__estado pm-tc--${x.estado}">${dice}</td></tr>`;
  };
  const faltaron = (xs) => xs.filter((x) => x.estado === "falto"), semestre = (x) => `${x.endsWith("-1") ? "primer" : "segundo"} semestre de ${x.slice(0, 4)}`;
  const plegado = (t, etq, cuerpo, abierto = false) => `<details class="pm-pasaje"${abierto ? " open" : ""}><summary><span>${t}</span>${etq ? `<small class="pm-nota">${etq}</small>` : ""}</summary><div class="pm-pasaje__cuerpo">${cuerpo}</div></details>`;
  const tablaClases = (cuerpo, conPasaje) => `<table class="pm-tc${conPasaje ? " pm-tc--pasajes" : ""}"><thead><tr>${conPasaje ? `<th scope="col">Pasaje</th>` : ""}<th scope="col">Clase</th><th scope="col">Estado</th></tr></thead>${cuerpo}</table>`;
  const lineas = (xs) => tablaClases(`<tbody>${xs.map((x) => filaClase(x)).join("")}</tbody>`);
  async function traerClases() {
    const caja = $("#pm-resp"), yo = ++pedido, de = { joven: actual.nombre, barrio: actual.barrio, libro };
    caja.innerHTML = espera("Estamos buscando sus clases…");
    let r = {}, p = {}, lib;
    try { [lib, r, p] = await Promise.all([libroDe(libro), api("maestroClases", de), actual.libros[libro].pasajes ? api("maestroRespuestas", de) : { ok: true, filas: [] }]); } catch (e) { /* se avisa abajo */ }
    if (yo !== pedido) return;
    if (r.error === "sesion" || p.error === "sesion") return cerrar(MENSAJES.sesion);
    if (!lib || !r.ok || !p.ok) { caja.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`; $("button", caja).addEventListener("click", traerClases); return; }
    const pag = new Map(agrupar(p.filas).map((x) => [x.pasaje, x])), por = {};
    r.clases.forEach((x) => {
      dominiosDe(x.leccion, libro).forEach((d) => (por[d] = por[d] || []).push(x));
    });
    const semestres = [...new Set(r.clases.map((x) => x.sem))].sort().map(semestre), doms = DOMINIOS[libro] || [];
    // Solo los pasajes donde faltó: los demás no se muestran (Agu, 27 dic)
    const debeD = [], noSabe = [];
    doms.forEach((d) => {
      const xs = por[d] || [];
      if (xs.some((x) => x.estado === "falto" || x.estado === "recuperada")) debeD.push([d, xs]); else if (xs.some((x) => x.estado === "nose")) noSabe.push([d, xs]);
    });
    // Cada tarea de la página recupera las clases de su pasaje: en qué semana está y cómo va (Agu, 27 dic)
    const plan = new Map(leTocan(libro, actual.libros[libro].debe, r.clases, lib.pasajes).map((x) => [x.ref, x]));
    const va = (d) => { const x = pag.get(d); return !x ? ["", "Sin hacer", 0] : [...estadoDe(x), x.pendiente || x.completar ? 1 : 2]; }; // 0 sin hacer, 1 en curso, 2 revisada
    const etiqueta = (d) => `<small>Tarea: ${va(d)[1].toLowerCase()}</small>`;
    // Una sola tabla: el pasaje, las clases que tiene y si fue, faltó o ya la recuperó (Agu, 27 dic)
    const orden = [[], [], []];
    debeD.forEach((x) => orden[faltaron(x[1]).length ? va(x[0])[2] : 2].push(x));
    const sinTarea = ([d, xs]) => lib.pasajes.length > 0 && faltaron(xs).length > 0 && !plan.has(d) && !va(d)[2];
    const unPasaje = (x, e) => {
      const [d, xs] = x, tarea = plan.has(d) ? `Tarea en la Semana ${plan.get(d).semana}` : sinTarea(x) ? "Sin tarea propia" : "";
      const ys = xs.map((y) => (y.estado === "falto" ? { ...y, estado: ["falto", "enEso", "recuperada"][e] } : y));
      return `<tbody>${ys.map((y, i) => filaClase(y, i ? "" : `<th scope="rowgroup" rowspan="${ys.length}">${d}${tarea ? `<small>${tarea}</small>` : ""}</th>`, y.estado === "falto" ? "Pendiente de recuperación" : undefined)).join("")}</tbody>`;
    };
    const cuenta = orden.map((xs, e) => (xs.length ? `${xs.length} ${["por recuperar", "recuperando", xs.length === 1 ? "recuperado" : "recuperados"][e]}` : "")).filter(Boolean).join(" · ");
    const conSemana = (xs) => `<ul class="pm-breve">${xs.map(([d]) => `<li><span><b>${d}</b><br><small>${plan.has(d) ? `Semana ${plan.get(d).semana} (${esc(plan.get(d).tema)})` : "No está entre sus tareas"}</small></span>${plan.has(d) || pag.has(d) ? etiqueta(d) : ""}</li>`).join("")}</ul>`;
    // Las clases que no son de ningún pasaje no se muestran (Agu, 27 dic)
    caja.innerHTML = `<h2>Faltó a clases de ${debeD.length} de los ${doms.length} pasajes</h2>
      ${debeD.length ? `<p class="pm-cuenta">${cuenta}</p><p class="pm-suave">Estas son las clases que tiene cada pasaje${semestres.length ? ` en el ${semestres.join(" y el ")}` : ""}.</p>${tablaClases(orden.map((xs, e) => xs.map((x) => unPasaje(x, e)).join("")).join(""), true)}${debeD.some(sinTarea) ? `<p class="pm-suave">Sin tarea propia: esas clases las recupera con las tareas de otros pasajes.</p>` : ""}` : `<p>No faltó a ninguna.</p>`}
      ${noSabe.length ? plegado(`No se sabe a cuáles faltó: ${cuantos(noSabe.length, "pasaje", "pasajes")}`, "", `<p class="pm-suave">Cursó ese semestre en otra unidad: se sabe cuántas clases le faltan, pero no cuáles. Estas son las tareas con que las recupera.</p>${conSemana(noSabe)}`) : ""}`;
  }

  /* ---------- Ficha: lo mismo de la ficha del Excel, con lo que va avanzando ---------- */
  function semestres(j, c, clases) {
    return j.libros[c].sem.map((s) => {
      const xs = clases.filter((x) => x.sem === s.sem.replace(/[–—]/g, "-")), f = xs.filter((x) => x.estado === "falto" || x.estado === "nose"), si = xs.filter((x) => !f.includes(x)), otra = xs.some((x) => x.estado === "nose");
      const t = semestre(s.sem), dato = (a, b, que) => b ? `<div><dt>${a}</dt><dd>${que ? `<button type="button" class="pm-link" data-sem="${que}" aria-label="${a}, ${t}: ${esc(b)}. Ver el detalle">${esc(b)}</button>` : esc(b)}</dd></div>` : "";
      return `<h2>${t[0].toUpperCase() + t.slice(1)}</h2><dl class="pm-dl">${dato("Cómo lo cursó", s.como)}${dato("Asistió", s.asis)}${dato("Clases que debe para el 75 %", String(s.dias ?? ""))}${dato("Evaluación", s.ev ? "La debe" : "Rendida", s.ev && `Evaluación ${s.sem.slice(-1)}`)}${dato("Lectura", s.cap ? `Debe ${cuantos(s.cap, "capítulo", "capítulos")}` : "Completa", s.cap && `Lectura|${sinGuion(s.sem)}`)}</dl>
        ${(f.length ? plegado(otra ? "Clases que hubo ese semestre" : "Clases a las que faltó", String(f.length), lineas(f), !otra) : "") + (si.length ? plegado("Clases a las que fue o que recuperó", String(si.length), lineas(si)) : "")}`;
    }).join("");
  }
  // Lo que debe de lectura o la evaluación de un semestre, al lado (Agu, 29 dic)
  const verSemestre = (caja, j, c, volver = null) => $$("[data-sem]", caja).forEach((b) => b.addEventListener("click", () => ladoCuadro(j, c, b.dataset.sem, volver)));
  const traerSemestres = () => ponerSemestres($("#pm-resp"), actual, libro);
  async function ponerSemestres(caja, j, c) {
    const yo = ++pedido;
    caja.innerHTML = espera("Estamos buscando sus clases…");
    let r;
    try { r = await api("maestroClases", { joven: j.nombre, barrio: j.barrio, libro: c }); } catch (e) { r = {}; }
    if (yo !== pedido || !caja.isConnected) return;
    if (r.error === "sesion") return cerrar(MENSAJES.sesion);
    if (!r.ok) { caja.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`; $("button", caja).addEventListener("click", () => ponerSemestres(caja, j, c)); return; }
    caja.innerHTML = semestres(j, c, r.clases); verSemestre(caja, j, c);
    // En la ventanita las listas parten cerradas; en la página del joven se abren en la ventanita (Agu, 27 dic)
    if (caja.closest(".pm-lado")) return $$("details", caja).forEach((x) => { x.open = false; });
    let sem = "";
    [...caja.children].forEach((x) => {
      if (x.matches("h2")) sem = x.textContent;
      if (!x.matches("details")) return;
      const b = document.createElement("button"), dice = `${esc(alDerecho(j.nombre))} · ${LIBROS[c]} · ${sem}`, titulo = $("summary span", x).textContent, n = $("summary small", x).textContent, cuerpo = $(".pm-pasaje__cuerpo", x).innerHTML;
      b.className = "pm-abre"; b.innerHTML = `<span>${titulo}</span><small class="pm-nota">Ver las ${n} ›</small>`;
      if (n === "1") $("small", b).textContent = "Ver ›";
      b.addEventListener("click", () => alLado({ titulo: `${titulo} (${n})`, dice, medio: true, cuerpo }));
      x.replaceWith(b);
    });
  }
  // La ficha completa, con todos sus libros, en una hoja que solo existe al imprimir
  // Lo que lleva la ficha: lo de la S4 menos lo que el joven ya recuperó en la página
  const sinGuion = (x) => x.replace(/[–—]/g, "-"), leidos = (l) => new Set(l.lectura.split(": ").slice(1).join(": ").split(", ").filter(Boolean));
  async function datosFicha(j) {
    const libros = await Promise.all(codigos(j).filter((c) => debe(j, c)).map((c) => planLibro(j, c)));
    return { nombre: alDerecho(j.nombre), barrio: j.barrio, tiene: creditos(j), recuperar: numero(j.s4?.recuperar), sems: libros.flatMap((x) => x.sems).sort((a, b) => a.s.localeCompare(b.s)), planes: libros.map((x) => x.plan).sort((a, b) => a.anio.localeCompare(b.anio)), ...(j.otro ? { situacion: j.situacion, cursos: j.cursos } : {}) };
  }
  async function planLibro(j, c) {
    const l = j.libros[c], de = { joven: j.nombre, barrio: j.barrio, libro: c };
    const [lib, r, p] = await Promise.all([libroDe(c), api("maestroClases", de), l.pasajes ? api("maestroRespuestas", de) : { ok: true, filas: [] }]);
    if (!r.ok || !p.ok) throw new Error(r.ok ? p.error : r.error);
    const sems = semestresAlDia(l, c, lib, r.clases, p.filas);
    return { sems, plan: planDe(l, c, lib, r.clases, p.filas, sems) };
  }
  function semestresAlDia(l, c, lib, clases, filas) {
    const ya = leidos(l), DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
    const sems = l.sem.map((x) => {
      const s = sinGuion(x.sem), suyas = clases.filter((y) => sinGuion(y.sem) === s), caps = lib.lecturas.find((y) => y.sem === s)?.caps || [];
      const debeLeer = x.cap ? caps.slice(-x.cap).filter((y) => !ya.has(y.t)) : [];
      return { s, como: x.como || "", dias: x.dias || 0, recuperadas: 0, fue: suyas.filter((y) => y.estado === "fue").length, ev: !!x.ev && l.evs[s.slice(-1)] !== "revisada", cap: caps.length ? debeLeer.length : x.cap, lectura: juntar(debeLeer.map((y) => y.t)),
        clases: suyas.map((y) => { const [d, m, a] = y.fecha.split("-"), n = nombreClase(y.leccion, true); return { y, ok: y.estado === "fue" || y.estado === "recuperada", link: y.link, fecha: a ? `${DIAS[new Date(+a, m - 1, +d).getDay()]} ${y.fecha}` : y.fecha, leccion: SIN_LECCION.test(n.trim()) ? "Día flexible" : n }; }) };
    });
    // Cada pasaje terminado vale varias clases: primero se marcan las de ese pasaje, después las de su misma parte del libro, las demás y al final las de pasajes que todavía no hace
    const total = sems.reduce((n, x) => n + x.dias, 0), hechos = new Set(agrupar(filas).filter((x) => !x.ev && !x.completar).map((x) => x.pasaje)), bloques = new Set(lib.pasajes.filter((x) => hechos.has(x.ref)).flatMap((x) => x.bloques));
    let quedan = l.clases >= l.debe ? total : Math.min(total, Math.round(l.clases / l.debe * total));
    const orden = (y) => { const ds = dominiosDe(y.leccion, c); return ds.some((d) => hechos.has(d)) ? 0 : ds.length ? 3 : bloques.has(bloqueDe(y, c)) ? 1 : 2; };
    sems.flatMap((x) => x.clases.filter((z) => z.y.estado === "falto").map((z) => ({ x, z, o: orden(z.y) }))).sort((a, b) => a.o - b.o).forEach(({ x, z }) => { if (quedan && x.dias) { z.ok = true; x.dias--; x.recuperadas++; quedan--; } });
    sems.forEach((x) => { const n = Math.min(quedan, x.dias); x.dias -= n; x.recuperadas += n; quedan -= n; }); // si cursó en otra unidad no se sabe qué clases fueron
    return sems;
  }
  // El plan que le muestra la página de ese libro: sus semanas, con los pasajes de cada día, la lectura y las evaluaciones (Agu, 28 dic).
  // Mismo cálculo que aplicarPlan(), iniciarDias() y pintarLectura() de app.js: si cambia allá, cambiarlo aquí
  function planDe(l, c, lib, clases, filas, sems) {
    const ya = leidos(l), hechos = new Set(agrupar(filas).filter((x) => !x.ev && !x.completar).map((x) => x.pasaje)), num = (s) => +s.slice(-1);
    const mios = new Set(leTocan(c, l.debe, clases, lib.pasajes)), suyos = lib.pasajes.filter((p) => mios.has(p)), ns = [...new Set(suyos.map((p) => p.semana))];
    const debeSem = Object.fromEntries(l.sem.map((x) => [sinGuion(x.sem), x])), caps = lib.lecturas.flatMap((x) => debeSem[x.sem]?.cap ? x.caps.slice(-debeSem[x.sem].cap) : []);
    // El capítulo de un pasaje va en la semana de ese pasaje; los demás se reparten parejo, en orden
    const cap = (t) => t.split(":")[0].replace(/\s+/g, " ").trim(), grupos = ns.map(() => []), libres = [], meta = Math.ceil(caps.length / ns.length);
    const deSemana = ns.map((n) => new Set(lib.pasajes.filter((p) => p.semana === n).map((p) => cap(p.ref))));
    caps.forEach((x) => { const w = deSemana.findIndex((q) => q.has(cap(x.t))); (w < 0 ? libres : grupos[w]).push(x); });
    let w = 0;
    libres.forEach((x) => { while (w < ns.length - 1 && grupos[w].length >= meta) w++; grupos[w]?.push(x); });
    const leer = (xs) => { const g = caps.filter((x) => xs.includes(x)); return { caps: juntar(g.map((x) => x.t)), lista: g.map((x) => x.t), ok: g.every((x) => ya.has(x.t)) }; };
    return {
      anio: l.sem[0].sem.slice(0, 4), url: PAGINA[c] ? new URL(PAGINA[c] + ".html", location.href.split(/[?#]/)[0]).href : "",
      semanas: ns.map((n, i) => {
        const ps = suyos.filter((p) => p.semana === n), dias = [];
        for (let k = 0; k < ps.length; k += 2) { const d = ps.slice(k, k + 2); dias.push({ pasajes: d.map((p) => p.ref), id: d[0].id, ok: d.every((p) => hechos.has(p.ref)) }); }
        return { n, tema: ps[0].tema, lectura: leer(grupos[i]), dias, proyecto: !!(l.proy || {})[n] };
      }),
      lectura: ns.length ? null : leer(caps),
      evs: l.sem.filter((x) => x.ev).map((x) => ({ n: num(x.sem), ok: !sems.find((y) => y.s === sinGuion(x.sem)).ev })).sort((a, b) => a.n - b.n)
    };
  }
  // "Alma 5", "Alma 7", "Mosíah 2", "Mosíah 3" → "Alma 5 y 7 · Mosíah 2–3"
  function juntar(caps) {
    const g = [];
    caps.forEach((t) => { const [, libro, n] = t.match(/^(.*?) (\d\S*)$/) || [0, t, ""], u = g.at(-1); if (u && n && u[0] === libro) u[1].push(n); else g.push([libro, n ? [n] : []]); });
    return g.map(([libro, ns]) => {
      const t = [];
      ns.forEach((n) => { const u = t.at(-1); if (u && /^\d+$/.test(n) && +n === u[1] + 1) u[1] = +n; else t.push([n, /^\d+$/.test(n) ? +n : NaN]); });
      const x = t.map(([a, b]) => b > +a ? `${a}–${b}` : a);
      return `${libro} ${x.length > 1 ? x.slice(0, -1).join(", ") + " y " + x.at(-1) : x[0] || ""}`.trim();
    }).join(" · ");
  }
  /* ---------- Lecturas: qué capítulos leyó y cuáles le faltan (Agu, 27 dic) ----------
     La lista de capítulos está en la página de cada libro y lo que marcó el joven llega con sus títulos.
     Seminario registra cuántos leyó en clases, no cuáles: se dan por leídos los primeros, igual que en la página del joven. */
  const LIBRO = window.DATOS_LIBROS || {}, PAGINA = { LDM: "libro-de-mormon", DYC: "doctrina-y-convenios", AT: "antiguo-testamento", NT: "nuevo-testamento" };
  // Lo que está en la página de cada libro: las lecturas y, en orden, sus pasajes con la semana y el bloque del manual
  // La misma tarea que ve el joven, sin nada para escribir, marcar ni subir (Agu, 28 dic)
  function soloLeer(sec) {
    if (!sec) return "";
    const q = sec.cloneNode(true);
    $$(".m-antes", q).forEach((x) => x.remove()); // preguntas que ya no se piden
    $$(".ev-blank", q).forEach((x) => x.replaceWith("________"));
    $$("textarea[data-resp]", q).forEach((x) => { const p = x.previousElementSibling; if (p && !x.closest(".m-preg, .ev-oculto")) p.classList.add("pm-pregunta"); }); // las preguntas sueltas se marcan igual que las de lista
    $$("h2, .meta, .video, .m-aviso, .diario, .subir, .completar, .ev-oculto, .m-head, textarea, input, button, script", q).forEach((x) => x.remove());
    $$("a", q).forEach((x) => { x.target = "_blank"; x.rel = "noopener"; });
    $$("[id]", q).forEach((x) => x.removeAttribute("id"));
    return q.innerHTML;
  }
  async function libroDe(c) {
    if (!PAGINA[c]) return { lecturas: [], proyectos: {}, pasajes: [] }; // todavía no tiene página
    if (!LIBRO[c]) {
      const r = await fetch(PAGINA[c] + ".html");
      if (!r.ok) throw new Error("libro");
      const h = new DOMParser().parseFromString(await r.text(), "text/html");
      LIBRO[c] = {
        tarea: (id) => soloLeer(h.getElementById(id)),
        lecturas: JSON.parse(h.querySelector("#lect-datos").textContent),
        proyectos: Object.fromEntries($$(".modulo[data-modulo]", h).map((m) => [m.dataset.modulo, ($$("h3", m).find((t) => /Proyecto de la semana/.test(t.textContent))?.nextElementSibling?.textContent || "").trim()]).filter((x) => x[1])),
        pasajes: $$('[data-seccion][id^="dd-"]', h).map((s) => { const m = s.closest(".modulo"); return { id: s.id, ref: $("h2", s).textContent.trim(), semana: m.dataset.modulo, tema: $(".modulo__cabecera h2", m).textContent.trim(), bloques: c === "DYC" ? [BLOQUE_DYC[(s.id.match(/^dd-doctrina-y-convenios-(\d+)-/) || [])[1]]].filter(Boolean) : $$(".m-fuente a", s).map((a) => (a.getAttribute("href").match(/\/(\d\d-[a-z0-9-]+)\/\d{3}-/) || [])[1]).filter(Boolean) }; })
      };
    }
    return LIBRO[c];
  }
  const lecturasDe = async (c) => (await libroDe(c)).lecturas;

  /* ---------- Qué pasajes le tocan en su página ----------
     Mismo cálculo que pasajesDelPlan() de app.js y temasQueFaltan() de la planilla: si cambia allá, cambiarlo aquí. */
  const METAS = { LDM: 93, DYC: 113, AT: 95, NT: 94 }, valePasaje = (c) => METAS[c] / 24;
  const BLOQUES_LDM = "1 nefi,1,5,03-1-nephi-1-5|1 nefi,6,10,04-1-nephi-6-10|1 nefi,11,15,05-1-nephi-11-15|1 nefi,16,22,06-1-nephi-16-22|2 nefi,1,2,07-2-nephi-1-2|2 nefi,3,5,08-2-nephi-3-5|2 nefi,6,10,09-2-nephi-6-10|2 nefi,11,19,10-2-nephi-11-19|2 nefi,20,25,11-2-nephi-20-25|2 nefi,26,30,12-2-nephi-26-30|2 nefi,31,33,13-2-nephi-31-33|jacob,1,4,14-jacob-1-4|jacob,5,7,15-jacob-5-7|enos,1,1,16-enos-words-of-mormon|jarom,1,1,16-enos-words-of-mormon|omni,1,1,16-enos-words-of-mormon|palabras de mormon,1,1,16-enos-words-of-mormon|mosiah,1,3,17-mosiah-1-3|mosiah,4,6,18-mosiah-4-6|mosiah,7,10,19-mosiah-7-10|mosiah,11,17,20-mosiah-11-17|mosiah,18,24,21-mosiah-18-24|mosiah,25,28,22-mosiah-25-28|mosiah,29,29,23-mosiah-29-alma-4|alma,1,4,23-mosiah-29-alma-4|alma,5,7,24-alma-5-7|alma,8,12,25-alma-8-12|alma,13,16,26-alma-13-16|alma,17,22,27-alma-17-22|alma,23,29,28-alma-23-29|alma,30,31,29-alma-30-31|alma,32,35,30-alma-32-35|alma,36,38,31-alma-36-38|alma,39,42,32-alma-39-42|alma,43,52,33-alma-43-52|alma,53,63,34-alma-53-63|helaman,1,6,35-helaman-1-6|helaman,7,12,36-helaman-7-12|helaman,13,16,37-helaman-13-16|3 nefi,1,7,38-3-nephi-1-7|3 nefi,8,11,39-3-nephi-8-11|3 nefi,12,16,40-3-nephi-12-16|3 nefi,17,19,41-3-nephi-17-19|3 nefi,20,26,42-3-nephi-20-26|3 nefi,27,30,43-3-nephi-27-4-nephi|4 nefi,1,1,43-3-nephi-27-4-nephi|mormon,1,6,44-mormon-1-6|mormon,7,9,45-mormon-7-9|eter,1,5,46-ether-1-5|eter,6,11,47-ether-6-11|eter,12,15,48-ether-12-15|moroni,1,6,49-moroni-1-6|moroni,7,9,50-moroni-7-9|moroni,10,10,51-moroni-10".split("|").map((x) => x.split(","));
  const BLOQUE_DYC = { 19: "10", 21: "11", 29: "14", 49: "20", 58: "22", 64: "24", 76: "27", 82: "29", 84: "30", 88: "32", 89: "33", 107: "38", 121: "42" }; // igual que en app.js
  function bloqueDe(x, c) {
    const m = x.link.match(c === "DYC" ? /-2025\/(\d\d)\d-/ : /\/(\d\d-[a-z0-9-]+)\/\d+-/);
    if (m) return m[1];
    if (c !== "LDM") return ""; // solo en el Libro de Mormón hay guías sin link
    const t = x.leccion.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/(1 nefi|2 nefi|3 nefi|4 nefi|jacob|enos|jarom|omni|palabras de mormon|mosiah|alma|helaman|mormon|eter|moroni)\s*(\d+)?/), cap = t && +(t[2] || 1);
    return ((t && BLOQUES_LDM.find((b) => b[0] === t[1] && cap >= +b[1] && cap <= +b[2])) || [])[3] || "";
  }
  function leTocan(c, debe, clases, pasajes) {
    if (!pasajes.length) return [];
    const n = Math.ceil(Math.min(debe, METAS[c]) / valePasaje(c) - 1e-9);
    if (n <= 0) return [];
    if (n >= pasajes.length) return pasajes;
    const faltan = {}, num = (b) => parseInt(b, 10) || 0, hecha = (x) => x.estado === "fue" || x.estado === "recuperada";
    let sinDetalle = false;
    [...new Set(clases.map((x) => x.sem))].forEach((s) => {
      const xs = clases.filter((x) => x.sem === s);
      if (!xs.some((x) => bloqueDe(x, c)) && !xs.every(hecha)) sinDetalle = true;
      xs.forEach((x) => { const b = bloqueDe(x, c); if (b && !hecha(x)) faltan[b] = (faltan[b] || 0) + 1; });
    });
    const max = Math.max(0, ...Object.keys(faltan).map(num));
    const v = pasajes.map((p, i) => ({ p, i, v: p.bloques.reduce((t, b) => t + (faltan[b] || 0) + (sinDetalle && num(b) > max ? 5 : 0), 0) }));
    const si = new Set(v.sort((a, b) => b.v - a.v || a.i - b.i).slice(0, n).map((x) => x.p));
    return pasajes.filter((p) => si.has(p));
  }
  function traerLecturas() { pedido++; ponerLecturas($("#pm-resp"), actual, libro); }
  // La misma lista en la página del joven y en la ventana de al lado. El maestro marca lo que ya leyó y se guarda solo (Agu, 28 dic)
  async function ponerLecturas(caja, j, c, solo = "") { // solo: un semestre
    const yo = caja.dataset.pide = "l" + Math.random(), l = j.libros[c], vale = () => caja.isConnected && caja.dataset.pide === yo && !!$("[data-lecturas]", caja);
    caja.innerHTML = `<div data-lecturas>${espera("Estamos buscando sus lecturas…")}</div>`;
    const d = $("[data-lecturas]", caja);
    let sems;
    try { sems = (await lecturasDe(c)).filter((x) => !solo || x.sem === solo); } catch (e) { /* se avisa abajo */ }
    if (!vale()) return;
    if (!sems) { d.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`; $("button", d).addEventListener("click", () => ponerLecturas(caja, j, c, solo)); return; }
    if (!sems.length) { const n = l.sem.filter((x) => !solo || sinGuion(x.sem) === solo).reduce((t, x) => t + x.cap, 0); d.innerHTML = `<p>${n ? `Debe leer ${cuantos(n, "capítulo", "capítulos")} de este libro.` : "No debe lecturas de este libro."}</p>`; return; } // el libro todavía no tiene página
    const pide = [], antes = [];
    sems.forEach((s) => {
      const suyo = l.sem.find((x) => sinGuion(x.sem) === s.sem), ya = s.caps.length - Math.min(s.caps.length, suyo ? suyo.cap : 0);
      s.caps.forEach((x, i) => (i < ya ? antes : pide).push({ ...x, sem: s.sem, k: s.sem + "|" + i }));
    });
    const porSem = (xs, li) => [...new Set(xs.map((x) => x.sem))].map((s) => `<h3>${sube(semestre(s))}</h3><ul class="pm-lect">${xs.filter((x) => x.sem === s).map(li).join("")}</ul>`).join("");
    const link = (x) => `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>`, conMarca = (marca) => (x) => `<li class="pm-lect--${marca}"><span aria-hidden="true">${marca === "si" ? "✓" : "○"}</span> ${link(x)}</li>`;
    const leyo = () => { const s = leidos(l); return pide.filter((x) => s.has(x.t)); };
    const plegados = antes.length ? plegado(`Leídos en clases: ${cuantos(antes.length, "capítulo", "capítulos")}`, "", `<p class="pm-suave">Seminario registra cuántos leyó, pero no cuáles. Se cuentan los primeros de la lista.</p>${porSem(antes, conMarca("si"))}`) : "";
    if (!pide.length) { d.innerHTML = `<p>No debe lecturas de este libro.</p>${plegados}`; return; }
    const solos = () => new Set(l.leyo || []);
    d.innerHTML = `<h2 data-cuenta></h2><p class="pm-suave">${edita() ? "Marca los capítulos que ya leyó. Se guarda solo, y al joven también le salen marcados." : "Los marca el joven en su página, o su maestro aquí."}</p>
      <p><button type="button" class="boton-borde" data-todos>Marcar todos</button> <span class="pm-suave" data-estado role="status"></span></p><p class="pm-error" role="alert" hidden></p>
      ${porSem(pide, (x) => `<li><label><input type="checkbox" data-k="${x.k}"><span class="pm-oculto">Ya leyó </span></label>${link(x)}<small></small></li>`)}${plegados}`;
    const pinta = () => {
      const si = new Set(leyo().map((x) => x.k)), mios = solos();
      $("[data-cuenta]", d).textContent = si.size === pide.length ? `Ya leyó los ${pide.length} capítulos` : `Ha leído ${si.size} de ${cuantos(pide.length, "capítulo", "capítulos")}`;
      pide.forEach((x) => { const b = $(`[data-k="${x.k}"]`, d), suyo = si.has(x.k) && !mios.has(x.t); b.checked = si.has(x.k); b.disabled = suyo || !edita(); b.setAttribute("aria-label", `Ya leyó ${x.t}`); b.closest("li").lastElementChild.textContent = suyo ? "Lo marcó el joven" : ""; });
      $("[data-todos]", d).hidden = si.size === pide.length || !edita();
    };
    const cambia = (xs, si) => {
      const ts = xs.map((x) => x.t), todos = [...leidos(l)].filter((t) => !ts.includes(t)).concat(si ? ts : []), m = l.lectura.match(/(\d+) de (\d+)/), de = m ? +m[2] : pide.length;
      l.leyo = (l.leyo || []).filter((t) => !ts.includes(t)).concat(si ? ts : []);
      l.lectura = `Leyó ${Math.min(de, todos.length)} de ${de}${todos.length ? ": " + todos.join(", ") : ""}`;
    };
    const aqui = (fn) => { if (d.isConnected) fn(); if (actual !== j) return; alDia(); if (parte === "lecturas" && libro === c && $("#pm-resp") && !$("#pm-resp").contains(d)) traerLecturas(); };
    const guarda = (xs, si) => {
      const mal = $(".pm-error", d), dice = $("[data-estado]", d);
      mal.hidden = true; dice.textContent = "Guardando…"; cambia(xs, si); aqui(pinta);
      colaLect = colaLect.then(async () => {
        let r;
        try { r = await api("maestroLectura", { joven: j.nombre, barrio: j.barrio, libro: c, cambios: xs.map((x) => ({ k: x.k, t: x.t, si })) }); } catch (e) { r = {}; }
        if (r.error === "sesion") return cerrar(MENSAJES.sesion);
        if (r.ok) { dice.textContent = ""; guardado(); return; }
        cambia(xs, !si); aqui(pinta); dice.textContent = ""; mal.textContent = `No se guardó. ${SIN_RED}`; mal.hidden = false;
        if (!d.isConnected) alLado({ titulo: "No se guardó la lectura", centro: true, dice: esc(alDerecho(j.nombre)), cuerpo: `<p>${SIN_RED}</p>` });
      });
    };
    $$("[data-k]", d).forEach((b) => b.addEventListener("change", () => guarda([pide.find((x) => x.k === b.dataset.k)], b.checked)));
    $("[data-todos]", d).addEventListener("click", () => { const si = leidos(l); guarda(pide.filter((x) => !si.has(x.t)), true); });
    pinta();
  }
  let colaLect = Promise.resolve(); // de a una, en el orden en que se marcaron
  async function traer() {
    const caja = $("#pm-resp"), yo = ++pedido;
    const muestra = parte === "evaluaciones" ? evaluaciones : grupos;
    if (!actual.libros[libro].pasajes) return muestra(caja, [], 0);
    caja.innerHTML = espera("Estamos buscando sus respuestas…");
    let r;
    try { r = await api("maestroRespuestas", { joven: actual.nombre, barrio: actual.barrio, libro }); } catch (e) { r = {}; }
    if (yo !== pedido) return; // ya cambió de joven o de libro
    if (r.error === "sesion") return cerrar(MENSAJES.sesion);
    if (!r.ok) { caja.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`; $("button", caja).addEventListener("click", traer); return; }
    muestra(caja, agrupar(r.filas), r.leido);
  }
  function agrupar(filas) {
    const g = new Map();
    filas.forEach((f) => {
      if (!g.has(f.pasaje)) g.set(f.pasaje, { pasaje: f.pasaje, filas: [], fecha: -1 });
      const x = g.get(f.pasaje); x.filas.push(f);
      if (f.fecha > x.fecha) { x.fecha = f.fecha; x.semana = f.semana; x.dia = f.dia; }
    });
    return [...g.values()].map((x) => {
      x.pendiente = x.filas.some((f) => f.pendiente);
      x.cambio = x.pendiente && x.filas.some((f) => f.nota);
      x.completar = !x.pendiente && x.filas.some((f) => f.nota === "Por completar");
      x.comentario = [...new Set(x.filas.map((f) => f.comentario.trim()).filter(Boolean))].join("\n");
      x.ev = +(String(x.filas[0].id).match(/\|eval([12])-/) || [])[1] || 0;
      return x;
    }).sort((a, b) => (+a.semana || 0) - (+b.semana || 0) || (+a.dia || 9) - (+b.dia || 9) || a.pasaje.localeCompare(b.pasaje, "es", { numeric: true }));
  }
  const estadoDe = (x) => x.cambio ? ["falta", "Hay algo nuevo"] : x.pendiente ? ["falta", "Por revisar"] : x.completar ? ["completar", "Por completar"] : ["lista", "Revisado"];
  // Cada evaluación con lo que falta: responderla, revisarla o nada (Agu, 27 dic)
  function evaluaciones(caja, todas, leido) {
    const l = actual.libros[libro], gs = todas.filter((x) => x.ev);
    caja.innerHTML = `<p class="pm-suave">Cada libro tiene dos evaluaciones, una por semestre. Quedan completas cuando ${edita() ? "las marcas" : "su maestro las marca"} como revisadas.</p>` + [1, 2].map((n) => {
      const s = l.sem.find((x) => x.sem.endsWith("-" + n)), suyas = gs.filter((x) => x.ev === n);
      return `<h2>Evaluación ${n}</h2>` + (suyas.length ? suyas.map((x) => tarjeta(x, gs.indexOf(x))).join("") : !s ? `<p>No la debe.</p>` : !s.ev ? `<p>✓ Ya la rindió en clases.</p>` : `<p>La debe y todavía no la responde. Cuando la haga en su página, aquí podrás leerla${edita() ? " y revisarla" : ""}.</p>`);
    }).join("");
    escucharTarjetas(caja, gs, leido);
  }
  const gsDe = (x, gs) => gs.filter((y) => !y.ev && String(y.semana) === String(x.semana));
  const avisoProyecto = (l) => { const ns = edita() ? porAnotar(l) : []; return ns.length ? `<p class="pm-recupera pm-aviso">Ya revisaste las tareas de la <b>Semana ${ns.join("</b> y la <b>Semana ")}</b>. Falta anotar qué proyecto hizo. <button class="pm-link" data-ira>Anotar proyecto</button></p>` : ""; };

  /* ---------- Proyecto de cada semana ----------
     El joven no lo sube en su página: se lo muestra a su maestro, y el maestro anota qué hizo para que la estaca lo sepa (Agu, 27 dic) */
  async function traerProyectos() {
    const caja = $("#pm-resp"), yo = ++pedido, l = actual.libros[libro], c = libro, j = actual;
    caja.innerHTML = espera("Estamos buscando sus proyectos…");
    let r, lib;
    try { [r, lib] = await Promise.all([api("maestroClases", { joven: j.nombre, barrio: j.barrio, libro: c }), libroDe(c)]); } catch (e) { r = {}; }
    if (yo !== pedido) return;
    if (r.error === "sesion") return cerrar(MENSAJES.sesion);
    if (!r.ok) { caja.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`; $("button", caja).addEventListener("click", traerProyectos); return; }
    const tema = Object.fromEntries(lib.pasajes.map((p) => [p.semana, p.tema])), proy = l.proy = l.proy || {}, sems = l.sems || {};
    const suyas = [...new Set([...leTocan(c, l.debe, r.clases, lib.pasajes).map((p) => p.semana), ...Object.keys(proy), ...Object.keys(sems).filter((n) => tema[n])])].sort();
    const pinta = () => {
      caja.innerHTML = `<p class="pm-suave">${edita() ? "Cada semana termina con un proyecto. El joven no lo sube a la página: te lo muestra a ti. Cuando lo hayas revisado, anota aquí qué hizo, para que la estaca también lo sepa." : "Cada semana termina con un proyecto. El joven se lo muestra a su maestro, y su maestro anota aquí qué hizo."}</p>` + (suyas.map((n) => {
        const p = proy[n], [k, t] = p ? ["lista", "Revisado"] : porAnotar(l).includes(n) ? ["falta", edita() ? "Falta anotarlo" : "Sin anotar"] : ["", "Todavía no"];
        return `<section class="pm-proy" data-semana="${n}"><div class="pm-dom__cab"><b>Semana ${n}: ${esc(tema[n] || "")}</b><span class="pm-etq${k ? " pm-etq--" + k : ""}">${t}</span></div>
          <p class="pm-suave"><b>Lo que propone la página:</b> ${esc(lib.proyectos?.[n] || "")}</p>
          ${edita() ? `<label>¿Qué proyecto hizo?<textarea maxlength="1000" placeholder="Por ejemplo: dio una noche de hogar a su familia sobre la oración.">${esc(p ? p.que : "")}</textarea></label>
          <div class="pm-botones"><button class="boton-rojo" data-guardar>${p ? "Guardar cambios" : "Marcar proyecto como revisado"}</button>${p ? `<button class="boton-borde" data-quitar>Quitar</button>` : ""}</div>` : p ? `<div class="pm-resp"><p class="pm-resp__p">Lo que hizo</p><p class="pm-resp__r">${esc(p.que)}</p></div>` : ""}
          ${p ? `<p class="pm-suave">Revisado por ${esc(p.reviso)} el ${fecha(p.cuando)}</p>` : ""}<p class="pm-error" role="alert"></p></section>`;
      }).join("") || `<p>No le toca ninguna semana de este libro.</p>`);
      $$(".pm-proy", caja).forEach((el) => {
        const n = el.dataset.semana, area = $("textarea", el), error = $(".pm-error", el);
        const guardar = async (que) => {
          $$("button", el).forEach((b) => { b.disabled = true; }); error.textContent = "";
          let x;
          try { x = await api("maestroProyecto", { joven: j.nombre, barrio: j.barrio, libro: c, semana: n, que }); } catch (e) { x = {}; }
          $$("button", el).forEach((b) => { b.disabled = false; });
          if (!x.ok) { error.textContent = x.error === "sesion" ? "No se guardó porque se cerró tu entrada. Copia lo que escribiste, recarga la página y vuelve a entrar." : "No se guardó. Revisa tu internet e inténtalo de nuevo."; return; }
          guardado();
          if (que) proy[n] = { que, cuando: Date.now(), reviso: datos.supervisor?.nombre || datos.nombre }; else delete proy[n];
          if (!el.isConnected) return;
          // Lo que se estaba escribiendo en otra semana no se pierde
          const otros = $$(".pm-proy", caja).filter((o) => o !== el).map((o) => [o.dataset.semana, $("textarea", o).value]);
          pinta(); otros.forEach(([k, v]) => { $(`[data-semana="${k}"] textarea`, caja).value = v; });
          $$("[data-parte]").forEach((b) => { b.textContent = nombreParte(b.dataset.parte, l); });
          $(`[data-semana="${n}"] textarea`, caja).focus();
        };
        $("[data-guardar]", el)?.addEventListener("click", () => { const que = area.value.trim(); if (!que) { error.textContent = "Escribe primero qué proyecto hizo."; area.focus(); return; } guardar(que); });
        $("[data-quitar]", el)?.addEventListener("click", () => guardar(""));
      });
    };
    pinta();
  }
  function grupos(caja, todas, leido) {
    const gs = todas.filter((x) => !x.ev);
    if (!gs.length) { caja.innerHTML = `<p>Todavía no ha respondido ninguna tarea de este libro.</p>`; return; }
    const faltan = gs.filter((x) => x.pendiente).length;
    if (!faltan) solo = false;
    const ver = solo ? gs.filter((x) => x.pendiente) : gs;
    let titulo = "";
    caja.innerHTML = `<div id="pm-aviso-proy">${avisoProyecto(actual.libros[libro])}</div>` + (datos.elige ? `<div class="pm-filtro" role="group" aria-label="Qué mostrar"><button data-solo="1" aria-pressed="${solo}">Por revisar (${faltan})</button><button data-solo="" aria-pressed="${!solo}">Todo (${gs.length})</button></div>` : "") +
      ver.map((x) => {
        const t = +x.semana ? "Semana " + x.semana : "Otras respuestas", h = t !== titulo ? `<h2>${t}</h2>` : "";
        titulo = t;
        return h + tarjeta(x, gs.indexOf(x));
      }).join("");
    $("#pm-aviso-proy", caja).onclick = (ev) => { if (ev.target.closest("[data-ira]")) $("[data-parte=proyectos]").click(); };
    $$("[data-solo]", caja).forEach((b) => b.addEventListener("click", () => { solo = !!b.dataset.solo; grupos(caja, gs, leido); }));
    escucharTarjetas(caja, gs, leido);
  }
  function escucharTarjetas(caja, gs, leido) {
    escucharTraducir(caja, { joven: actual.nombre, barrio: actual.barrio, libro });
    $$(".pm-pasaje", caja).forEach((el) => {
      const x = gs[+el.dataset.g];
      $("textarea", el)?.addEventListener("input", (ev) => { x.comentario = ev.target.value; }); // no se pierde al cambiar el filtro
      $$("[data-nota]", el).forEach((b) => b.addEventListener("click", () => marcar(el, x, b.dataset.nota, leido, gs)));
      $$("[data-doc]", el).forEach((b) => b.addEventListener("click", () => abrirDoc(b)));
    });
  }
  /* ---------- Traducir al español (Agu, 29 dic) ----------
     El botón sale solo si la respuesta está escrita en otro idioma: se decide por lo que escribió, no por el idioma de su página.
     Traduce la misma planilla (maestroTraducir); la respuesta del joven se ve siempre y no se cambia. */
  const PALABRAS_DE = {
    es: "me ser el la los las y que de en es con por para no se lo le mi su del al como más pero porque yo él ella nos cuando muy también está soy tengo puedo siempre nunca hacer así aunque nosotros dios señor jesucristo".split(" "),
    pt: "não nao você voce é uma um com em do da dos das no na que eu ele ela meu minha muito também mais mas porque quando estou tenho posso sempre nós são isso foi ao pelo pela ajuda jesus senhor deus orar aprendi vou sei sim".split(" "),
    fr: "le la les des et est je tu il elle nous vous ils que qui ne pas une un dans pour avec mon ma mes sur plus mais parce quand très aussi suis ai peux toujours dieu seigneur jésus vais".split(" "),
    en: "the and is are i to of in that it you he she we they my for with not but because when very also am have can always god lord jesus will be this what do does".split(" "),
    ht: "mwen ou li nou yo nan pou pa ak se ki sa gen lè paske bondye jezi anpil toujou konnen fè".split(" ")
  };
  const SOLO = Object.fromEntries(Object.entries(PALABRAS_DE).map(([idioma, ps]) => [idioma, new Set(ps.filter((p) => !Object.entries(PALABRAS_DE).some(([k, v]) => k !== idioma && v.includes(p))))]));
  function otroIdioma(texto) {
    const t = String(texto || "").toLowerCase().replace(/’/g, "'");
    if (/[\u0370-\u1fff\u2e80-\u9fff\uac00-\ud7af]/.test(t)) return true; // otro alfabeto
    const ws = t.match(/[\p{L}]+/gu) || [], puntos = {};
    for (const k in SOLO) puntos[k] = ws.filter((w) => SOLO[k].has(w)).length;
    // Letras y apóstrofos que el español no usa
    puntos.pt += (t.match(/[ãõ]|[âê]/g) || []).length * 2;
    puntos.fr += (t.match(/[èêùçœ]|(^|\s)[cdjlmnst]'|qu'/g) || []).length;
    const es = puntos.es + (t.match(/[ñ¿¡]|ción(?!\p{L})/gu) || []).length * 2;
    return Math.max(puntos.pt, puntos.fr, puntos.en, puntos.ht) > es;
  }
  const botonTraducir = (f) => f.respuesta && otroIdioma(f.respuesta) ? `<div class="pm-trad" data-trad="${esc(f.id)}"><button type="button" class="pm-link" aria-expanded="false">Traducir al español</button><div class="pm-trad__texto" hidden></div></div>` : "";
  // de: de quién son ({ joven, barrio, libro }). La planilla revisa que quien pide pueda ver esas respuestas
  function escucharTraducir(caja, de) {
    $$("[data-trad]", caja).forEach((d) => {
      const b = $("button", d), t = $(".pm-trad__texto", d);
      b.addEventListener("click", async () => {
        if (t.textContent) { t.hidden = !t.hidden; b.textContent = t.hidden ? "Traducir al español" : "Ocultar traducción"; b.setAttribute("aria-expanded", !t.hidden); return; }
        b.disabled = true; b.textContent = "Traduciendo…"; $(".pm-error", d)?.remove();
        let r;
        try { r = await api("maestroTraducir", { ...de, ids: [d.dataset.trad] }); } catch (e) { r = {}; }
        b.disabled = false;
        const texto = r.ok && r.textos && r.textos[d.dataset.trad];
        if (!texto) { b.textContent = "Traducir al español"; d.insertAdjacentHTML("beforeend", `<p class="pm-error" role="alert">${r.error === "sesion" ? MENSAJES.sesion : "No se pudo traducir. Inténtalo de nuevo en un rato."}</p>`); return; }
        t.innerHTML = `<p class="pm-trad__de">Traducción automática</p><p class="pm-resp__r" lang="es"></p>`;
        t.lastElementChild.textContent = texto; t.hidden = false; b.textContent = "Ocultar traducción"; b.setAttribute("aria-expanded", "true");
      });
    });
  }
  function tarjeta(x, i) {
    const [clase, texto] = estadoDe(x), docs = x.filas.filter((f) => f.archivo);
    const resp = x.filas.filter((f) => !f.archivo).map((f) => {
      if (/-diario$/.test(f.id)) return `<p class="pm-suave">${docs.length ? "Lo hizo en su diario o en audio." : "Dijo que lo hizo en su diario, pero no ha subido foto ni audio."}</p>`;
      const p = f.pregunta.startsWith(x.pasaje + " · ") ? f.pregunta.slice(x.pasaje.length + 3) : f.pregunta;
      return `<div class="pm-resp"><p class="pm-resp__p">${esc(p)}</p><p class="pm-resp__r">${f.respuesta ? esc(f.respuesta) : "<em>Borró esta respuesta.</em>"}</p>${botonTraducir(f)}</div>`;
    }).join("");
    return `<details class="pm-pasaje" data-g="${i}"${x.pendiente && datos.elige ? " open" : ""}><summary><span>${esc(x.pasaje)}</span><span class="pm-etq pm-etq--${clase}">${texto}</span></summary>
      <div class="pm-pasaje__cuerpo">${resp}
      ${docs.map((f, n) => `<div class="pm-doc"><button class="boton-borde" data-doc="${esc(f.id)}">${f.archivo === "foto" ? "Ver foto" : "Escuchar audio"}${docs.filter((o) => o.archivo === f.archivo).length > 1 ? " " + (docs.slice(0, n).filter((o) => o.archivo === f.archivo).length + 1) : ""}</button> <span class="pm-suave">Enviado el ${fecha(f.fecha)}</span></div>`).join("")}
      ${edita() ? `<label>Comentario (opcional)<textarea maxlength="2000">${esc(x.comentario)}</textarea></label>
      <div class="pm-botones"><button class="boton-rojo" data-nota="Revisada">Marcar como revisado</button><button class="boton-borde" data-nota="Por completar">Le falta completar</button></div>` : x.comentario ? `<p><b>Comentario de su maestro:</b> ${esc(x.comentario)}</p>` : ""}
      <p class="pm-error" role="alert"></p></div></details>`;
  }
  async function marcar(el, x, nota, leido, gs) {
    const bs = $$("[data-nota]", el), e = $(".pm-error", el), l = actual.libros[libro];
    const comentario = $("textarea", el).value.trim();
    bs.forEach((b) => { b.disabled = true; }); e.textContent = "";
    let r;
    try { r = await api("maestroRevisar", { ids: x.filas.map((f) => f.id), nota, comentario, leido }); } catch (y) { r = {}; }
    bs.forEach((b) => { b.disabled = false; });
    if (!r.ok) { e.textContent = r.error === "sesion" ? "No se guardó porque se cerró tu entrada. Copia tu comentario, recarga la página y vuelve a entrar." : "No se guardó. Revisa tu internet e inténtalo de nuevo."; return; }
    guardado();
    if (x.pendiente) l.pendientes = Math.max(0, l.pendientes - 1);
    x.pendiente = x.cambio = false; x.completar = nota === "Por completar"; x.comentario = comentario;
    x.filas.forEach((f) => { f.pendiente = false; f.nota = nota; });
    if (l.sems && l.sems[x.semana] && !x.ev) l.sems[x.semana] = { hechas: gsDe(x, gs).length, faltan: gsDe(x, gs).filter((y) => y.pendiente || y.completar).length };
    const ev = String(x.filas[0].id).match(/\|eval([12])-/);
    if (ev) { l.evs[ev[1]] = nota === "Revisada" ? "revisada" : "completar"; alDia(); }
    if (!el.isConnected) return;
    const [clase, texto] = estadoDe(x), et = $(".pm-etq", el);
    et.className = "pm-etq pm-etq--" + clase; et.textContent = texto; el.open = false;
    const n = $$(".pm-pasaje .pm-etq--falta").length, f1 = $('[data-solo="1"]'), tab = $(`[data-libro="${libro}"]`);
    if (f1) f1.textContent = `Por revisar (${l.pendientes - evsPorVer(l).length})`;
    $$("[data-parte]").forEach((b) => { b.textContent = nombreParte(b.dataset.parte, l); });
    if (tab) tab.textContent = LIBROS[libro] + (l.pendientes ? ` (${l.pendientes})` : "");
    const p = $("#pm-aviso-proy"); if (p) p.innerHTML = avisoProyecto(l);
    $("summary", n ? $(".pm-etq--falta", $("#pm-resp")).closest(".pm-pasaje") : el).focus();
  }
  async function abrirDoc(b) {
    const caja = b.closest(".pm-doc"), antes = b.textContent, yo = pedido;
    b.disabled = true; b.textContent = "Abriendo…";
    let r;
    try { r = await api("maestroArchivo", { id: b.dataset.doc }); } catch (e) { r = {}; }
    if (yo !== pedido || !caja.isConnected) return;
    b.disabled = false; b.textContent = antes;
    $(".pm-error", caja)?.remove();
    if (!r.ok) { caja.insertAdjacentHTML("beforeend", `<p class="pm-error" role="alert">${r.error === "archivo" ? "Este archivo ya no está o no se puede abrir." : r.error === "sesion" ? MENSAJES.sesion : SIN_RED}</p>`); return; }
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.datos), (c) => c.charCodeAt(0))], { type: r.tipo })); urls.push(url);
    const m = document.createElement(r.tipo.startsWith("image/") ? "img" : "audio");
    if (m.tagName === "IMG") m.alt = "Foto que envió el joven"; else m.controls = true;
    m.src = url; b.hidden = true; caja.appendChild(m);
  }

  // Al volver desde un joven se abre otra vez la ventana desde la que se entró
  const reabrir = (r) => { if (r.inicio) window.scrollTo({ top: 0, behavior: "instant" }); else if (r.lado) { window.scrollTo({ top: r.y, behavior: "instant" }); r.lado(); } else ladoJovenes(r.g, r.b, r.foco); };
  window.addEventListener("hashchange", () => {
    if (history.state || !datos) return; // ya lo atendió la flecha de atrás
    const r = location.hash ? null : regreso;
    if (r) { regreso = null; vista = r.vista; if (r.inicio) { enInicio = true; guardaParte(); } }
    mostrar();
    if (r) reabrir(r);
  });
  window.PANEL27.iniciar({ raiz, esc, cuantos, llano, alDerecho, alLado, pintar, partes, espera, reintentar, api, abrirDoc, SIN_RED, entrar: () => { en27 = true; enInicio = false; mostrar(); window.scrollTo({ top: 0, behavior: "instant" }); }, activa: () => en27 && !enInicio && !!datos, cerrada: () => cerrar(MENSAJES.sesion), salir, botonTraducir, escucharTraducir,
    barrio: () => [...new Set(datos.jovenes.map((j) => j.barrio))].join(", "), verBarrio: () => verBarrio, guardado });
  if (EJEMPLO) {
    const s = document.createElement("script"); s.src = "maestros-ejemplo.js?v=20261229z"; s.onload = cargar;
    document.body.appendChild(s);
  } else if (!sesion) entrada(); else if (!loUltimo()) cargar();
})();
