/* ============================================================
   "Tareas de 2027" en el panel de maestros (Agu, 28 dic). Va aparte de graduación.
   La asistencia de WISE sugiere qué clases debe cada joven y su maestra decide cuáles tiene que recuperar.
   El joven entra a su página y ve solo esas. La clase del día es una sugerencia: a veces la maestra hizo otra, y la puede cambiar.
   Aquí no hay nombres: los jóvenes y su asistencia los entrega la planilla. Los de la demo están en maestros-ejemplo.js.
   ============================================================ */
window.PANEL27 = (() => {
  let u, clases = null, guia = {}; // u: lo que presta maestros.js
  let datos = null, abierto = null, sub = "", viene = null, cola = Promise.resolve(), guardando = 0;
  const MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" "), SEMANA = "domingo lunes martes miércoles jueves viernes sábado".split(" ");
  const enFecha = (f) => new Date(f + "T12:00:00");
  const dia = (f) => { const d = enFecha(f); return `${SEMANA[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const texto = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const lunes = (f) => { const d = enFecha(f); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return texto(d); };
  const semestre = (f) => f < "2027-07-10" ? 1 : 2;
  const de = (n) => clases.find((c) => c.n === n) || { n, titulo: "", sub: "" };
  const nombre = (n) => `${n === "Pascua" ? "Clase especial" : "Clase " + n} · ${de(n).titulo}`;
  const pagina = (n) => `tareas-2027/clase-${n === "Pascua" ? "pascua" : n.padStart(3, "0")}.html`;
  const pila = (j) => j.nombre.split(" ")[0];

  /* ---------- Los datos ---------- */
  function preparar(r) {
    const dias = {}; // los días de clases de cada barrio: los que tienen lista pasada
    r.jovenes.forEach((j) => {
      j.guardado = j.nombre; j.nombre = u.alDerecho(j.nombre); // a la planilla se le manda el nombre como ella lo tiene
      j.dias = Object.fromEntries(j.marcas.split(" ").filter(Boolean).map((x) => [x.slice(0, 10), x.slice(10)]));
      j.falto = Object.keys(j.dias).filter((f) => j.dias[f] === "F").sort();
      const d = dias[j.barrio] = dias[j.barrio] || new Set(); Object.keys(j.dias).forEach((f) => d.add(f));
    });
    r.jovenes.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    r.dias = Object.fromEntries(Object.entries(dias).map(([b, d]) => [b, [...d].sort()]));
    r.hasta = Object.values(r.dias).map((d) => d.at(-1)).filter(Boolean).sort().at(-1) || "";
    return r;
  }
  // La clase de ese día: la que puso la maestra o, si no, la que le toca en la guía de esa semana ("" si ese día no hay ninguna)
  function dado(b, f) {
    const puesta = (datos.dado[b] || {})[f];
    if (puesta) return puesta;
    const l = lunes(f), k = datos.dias[b].filter((x) => lunes(x) === l).indexOf(f);
    return (guia[l] || [])[k] || "";
  }
  // Se piden una sola vez, para el resumen del inicio y para esta parte. Dice false si ya no sirven: salió o cambió de barrio mientras llegaban
  const edita = () => datos.elige && !datos.mira; // los líderes de estaca miran, sin marcar nada
  async function pedir() {
    const yo = viene = viene || (async () => {
      await cola;
      const json = async (x) => { const r = await fetch("tareas-2027/" + x); if (!r.ok) throw new Error(x); return r.json(); };
      if (!clases) [clases, guia] = await Promise.all([json("clases.json"), json("guia.json")]);
      return u.api("maestro27");
    })();
    try {
      const r = await yo;
      if (yo !== viene) return false;
      if (r.error === "sesion") { u.cerrada(); return false; }
      if (!r.ok) throw new Error(r.error);
      if (!datos) datos = preparar(r.supervisor?.mira && r.supervisor.barrio ? { ...r, mira: true, elige: true } : r); // en un barrio, los líderes de estaca ven la vista de sus maestros
      return true;
    } catch (e) { if (yo !== viene) return false; viene = null; throw e; }
  }
  async function traer() {
    abierto = null; sub = "espera"; u.pintar(`${u.partes()}${u.espera("Estamos buscando a los jóvenes de 2027…", false)}`);
    try { if (await pedir() && u.activa()) dibujar(); } catch (e) { if (u.activa()) u.reintentar(traer); }
  }
  // La tarea que ya se le pidió por ese día, aunque después se haya cambiado la clase. Si una clase duró dos días, la misma tarea vale para los dos
  const pedidaDe = (j, f) => Object.keys(j.pedidas).find((n) => j.pedidas[n].dia === f) || (j.pedidas[dado(j.barrio, f)] ? dado(j.barrio, f) : undefined);
  const sinElegir = (j, desde = "") => j.falto.filter((f) => f >= desde && !pedidaDe(j, f));
  const con = (j, ...es) => Object.keys(j.pedidas).filter((n) => es.includes(j.pedidas[n].estado));
  // Cuánto lleva en este semestre: fue + lo que recuperó aquí o en WISE. La meta del año es el 100 % (Agu, 28 dic); en verde desde el 75 %
  function cuenta(j) {
    const ahora = semestre(datos.hasta || "2027-03-08"), fs = Object.keys(j.dias).filter((f) => semestre(f) === ahora), total = fs.length;
    const fue = fs.filter((f) => j.dias[f] === "S").length;
    const rec = fs.filter((f) => j.dias[f] === "R").length + new Set(fs.filter((f) => j.dias[f] === "F").map((f) => pedidaDe(j, f)).filter((n) => j.pedidas[n]?.estado === "recuperada")).size
      + con(j, "recuperada").filter((n) => !j.pedidas[n].dia && !j.falto.some((f) => pedidaDe(j, f) === n) && semestre(j.pedidas[n].cuando || datos.hasta) === ahora).length;
    const lleva = Math.min(total, fue + rec);
    return { total, fue, rec, faltan: total - lleva, para75: Math.max(0, Math.ceil(total * 0.75) - lleva), va: total ? Math.floor(lleva / total * 100) : 0 };
  }
  const barra = (j) => { const { va } = cuenta(j); return `<span class="pm-barra${va >= 75 ? "" : " pm-barra--azul"}"><i style="width:${va}%"></i></span>`; };
  // Una sola meta a la vez (Agu, 28 dic): primero el 75 % y, cuando ya lo tiene, el 100 %
  const leFaltan = (c) => { const n = c.para75 || c.faltan; return n ? `. ${n === 1 ? "Le falta" : "Le faltan"} ${u.cuantos(n, "clase", "clases")} para el ${c.para75 ? 75 : 100} %` : ""; };
  const como = (j) => { const c = cuenta(j); return !c.total ? "Todavía no tiene asistencia en WISE" : `Va en ${c.va} %${leFaltan(c) || ". No le falta ninguna clase"}`; };

  // Cuántas tareas debe: las clases que faltó y todavía no envía, más las que su maestro le agregó
  function debe(j) {
    const falta = (n) => !j.pedidas[n] || ["pedida", "completar"].includes(j.pedidas[n].estado);
    return new Set([...j.falto.map((f) => pedidaDe(j, f) || dado(j.barrio, f) || f), ...Object.keys(j.pedidas)].filter(falta)).size;
  }
  // La lectura y la evaluación del semestre, tal como las muestra WISE
  const lectura = (j) => j.lectura === undefined || j.lectura === "" ? "Sin datos" : +j.lectura >= 1 ? "Completa" : `Lleva el ${Math.round(j.lectura * 100)} %`;
  const evaluacion = (j) => +j.evaluacion > 0 ? `Nota: ${Math.round(j.evaluacion)} %` : "Sin nota todavía";
  const porBarrio = (js) => [...new Set(js.map((j) => j.barrio))].sort((a, b) => a.localeCompare(b, "es")).map((b) => [b, js.filter((j) => j.barrio === b)]);

  /* ---------- La estaca completa: a quiénes les eligieron tareas sus maestros y cómo van (Agu, 29 dic) ----------
     Los mismos cuatro cuadros en el inicio y en su pestaña. Recuperando + Ya recuperaron = Elegidos; los "Sin elegir" van aparte. */
  const elegido = (j) => Object.keys(j.pedidas).length > 0, enCurso = (j) => con(j, "pedida", "completar", "revisar").length > 0;
  const GRUPOS27 = {
    elegidos: ["Elegidos para hacer tareas", "Sus maestros ya les eligieron clases por recuperar.", elegido],
    van: ["Recuperando", "Les falta hacer alguna tarea, o que su maestro la revise.", (j) => elegido(j) && enCurso(j)],
    listos: ["Ya recuperaron", "Hicieron todas las tareas que les eligieron, y su maestro las revisó.", (j) => elegido(j) && !enCurso(j)],
    sin: ["Sin elegir por sus maestros", "Faltaron a clases y todavía no les eligen ninguna tarea.", (j) => !elegido(j) && sinElegir(j).length > 0]
  };
  const delGrupo = (g, b = "") => datos.jovenes.filter((j) => (!b || j.barrio === b) && GRUPOS27[g][2](j));
  const cuadros = () => `<ul class="pm-cifras">${Object.entries(GRUPOS27).map(([g, [t, d]]) => { const n = delGrupo(g).length; return `<li><button data-g27="${g}"${n ? "" : " disabled"}><b>${n}</b><span>${t}</span><small>${d}</small></button></li>`; }).join("")}</ul>`;
  // Por qué no hay nadie todavía: antes de marzo WISE no tiene inscritos; después, falta que elijan sus maestros
  const nadie = () => !datos.jovenes.length ? VACIO.elegidos : datos.jovenes.some((j) => sinElegir(j).length) ? "Sus maestros todavía no le eligen tareas a nadie." : "Nadie ha faltado a clases, así que no hay tareas por elegir.";
  async function resumen(caja) {
    if (!datos) caja.innerHTML = `<p class="pm-suave">Buscando las tareas de 2027…</p>`;
    try { if (!await pedir()) return; } catch (e) { if (caja.isConnected) reintenta(caja, () => resumen(caja)); return; }
    if (!caja.isConnected) return;
    caja.innerHTML = `${cuadros()}${datos.jovenes.some(elegido) ? "" : `<p class="pm-suave">${nadie()}</p>`}`;
  }
  // Cómo va con lo que le eligieron: "2 por hacer, 1 por revisar, 1 recuperada"
  const susTareas = (j) => { const h = con(j, "pedida", "completar").length, r = con(j, "revisar").length, l = con(j, "recuperada").length; return [h && `${h} por hacer`, r && `${r} por revisar`, l && u.cuantos(l, "recuperada", "recuperadas")].filter(Boolean).join(", "); };
  const faltasSin = (j) => { const n = sinElegir(j).length; return n ? `${u.cuantos(n, "falta", "faltas")} sin elegir` : ""; };
  function ladoGrupo(g, b) {
    const js = delGrupo(g, b), [titulo, dice] = GRUPOS27[g];
    const filas = (xs) => `<ul class="pm-porver">${xs.map((j) => `<li><span><b>${u.esc(j.nombre)}</b><small>${[susTareas(j), faltasSin(j)].filter(Boolean).join(". ")}</small></span><button class="boton-borde" data-i="${datos.jovenes.indexOf(j)}" aria-label="Ver las tareas de ${u.esc(j.nombre)}">Ver</button></li>`).join("")}</ul>`;
    const caja = u.alLado({ titulo: `${titulo} (${js.length})`, dice: `Tareas de 2027${b ? ` · Barrio ${u.esc(b)}` : ""}. ${dice}`, cuerpo: b ? filas(js) : porBarrio(js).map(([x, xs]) => `<h3>Barrio ${u.esc(x)}</h3>${filas(xs)}`).join("") });
    caja.querySelectorAll("[data-i]").forEach((x) => x.addEventListener("click", () => { abierto = datos.jovenes[+x.dataset.i]; u.entrar(); }));
  }
  function inicioEstaca(hasta) {
    const js = datos.jovenes, suyos = js.filter(elegido), num = (n) => `<td>${n || `<span class="pm-cero">0</span>`}</td>`;
    const celda = (g, b) => { const n = delGrupo(g, b).length; return n ? `<td><button class="pm-link" data-g27="${g}" data-barrio="${u.esc(b)}" aria-label="${GRUPOS27[g][0]} en ${u.esc(b)}: ${n}. Ver quiénes son">${n}</button></td>` : num(0); };
    u.pintar(`${u.partes()}<h1>Tareas de 2027${que("elegidos")}</h1>
      <p class="pm-suave">Jóvenes que faltan a clases este año y las recuperan con las tareas que les eligen sus maestros.${hasta}</p>
      ${cuadros()}
      <h2>Por barrio</h2><table class="pm-req pm-hoja pm-estaca"><thead><tr><th scope="col">Barrio</th><th scope="col">Elegidos</th><th scope="col">Recupe­rando</th><th scope="col">Ya recupe­raron</th><th scope="col">Sin elegir por sus maestros</th></tr></thead>
      <tbody>${datos.supervisor.barrios.map((b) => `<tr><th scope="row"><button class="pm-link" data-ver="${u.esc(b)}" aria-label="Entrar al barrio ${u.esc(b)}">${u.esc(b)}</button></th>${Object.keys(GRUPOS27).map((g) => celda(g, b)).join("")}</tr>`).join("")}</tbody></table>
      <h2>Jóvenes elegidos por sus maestros${suyos.length ? ` (${suyos.length})` : ""}</h2>
      ${suyos.length ? `<p class="pm-suave">Cuántas tareas tiene cada uno. Aprieta un nombre para ver cuáles son.</p>${porBarrio(suyos).map(([b, xs]) => `<h3>Barrio ${u.esc(b)}</h3><table class="pm-req pm-hoja pm-estaca"><thead><tr><th scope="col">Joven</th><th scope="col">Tareas elegidas</th><th scope="col">Por hacer</th><th scope="col">Por revisar</th><th scope="col">Recupe­radas</th></tr></thead>
      <tbody>${xs.map((j) => `<tr><th scope="row"><button class="pm-link" data-abre="${js.indexOf(j)}">${u.esc(j.nombre)}</button>${faltasSin(j) ? `<small>${faltasSin(j)}</small>` : ""}</th>${[Object.keys(j.pedidas).length, con(j, "pedida", "completar").length, con(j, "revisar").length, con(j, "recuperada").length].map(num).join("")}</tr>`).join("")}</tbody></table>`).join("")}` : `<p>${nadie()}</p>`}`);
  }
  const reintenta = (caja, otra) => { caja.innerHTML = `<p class="pm-error">${u.SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`; caja.querySelector("button").addEventListener("click", otra); };
  // Lo pendiente de 2027 para la entrada de los maestros: lo que hay que revisar y a quiénes falta elegirles clases (Agu, 28 dic)
  async function pendientes(caja, cajaFaltas, cuantas) {
    if (!datos) caja.innerHTML = `<p class="pm-suave">Buscando las tareas de 2027…</p>`;
    try { if (!await pedir()) return; } catch (e) { if (caja.isConnected) reintenta(caja, () => pendientes(caja, cajaFaltas, cuantas)); return; }
    if (!caja.isConnected) return;
    const js = datos.jovenes, i = (j) => js.indexOf(j), porVer = js.flatMap((j) => con(j, "revisar").map((n) => [j, n])), faltaron = js.filter((j) => sinElegir(j).length);
    const elige = edita(); if (porVer.length) cuantas.textContent = ` (${porVer.length})`;
    caja.innerHTML = !js.length ? `<p>${VACIO.revisar}</p>` : !porVer.length ? "<p>No hay tareas por revisar.</p>"
      : `<ul class="pm-porver">${porVer.map(([j, n]) => `<li><span><b>${u.esc(j.nombre)}</b><small>${u.esc(nombre(n))}</small></span><button class="${elige ? "boton-rojo" : "boton-borde"}" data-ver-tarea="${i(j)}|${n}" aria-label="${elige ? "Revisar" : "Ver"} ${u.esc(nombre(n))} de ${u.esc(j.nombre)}">${elige ? "Revisar" : "Ver"}</button></li>`).join("")}</ul>`;
    cajaFaltas.hidden = js.length && !faltaron.length;
    if (!js.length) cajaFaltas.innerHTML = `<h2>Faltaron a clases en 2027${que("faltaron")}</h2><p>${VACIO.faltas}</p>`;
    if (faltaron.length) cajaFaltas.innerHTML = `<h2>Faltaron a clases en 2027 (${faltaron.length})${que("faltaron")}</h2><p class="pm-suave">${elige ? "Elige qué clases tiene que recuperar cada uno." : "Sus maestros todavía no les eligen qué clases recuperar."}</p><ul class="pm-porver">${faltaron.map((j) => `<li><span><b>${u.esc(j.nombre)}</b><small>${u.cuantos(sinElegir(j).length, "falta", "faltas")} sin elegir</small></span><button class="boton-borde" data-ver-joven="${i(j)}" aria-label="${elige ? "Elegir clases a" : "Ver a"} ${u.esc(j.nombre)}">${elige ? "Elegir clases" : "Ver"}</button></li>`).join("")}</ul>`;
    caja.querySelectorAll("[data-ver-tarea]").forEach((b) => b.addEventListener("click", () => { const [k, n] = b.dataset.verTarea.split("|"); abierto = null; u.entrar(); revisar(datos.jovenes[+k], n); }));
    cajaFaltas.querySelectorAll("[data-ver-joven]").forEach((b) => b.addEventListener("click", () => { abierto = datos.jovenes[+b.dataset.verJoven]; u.entrar(); }));
  }

  /* ---------- Ayuda ---------- */
  const AYUDA = {
    inicio: ["Tareas de 2027", ["<b>Elige las clases.</b> Aquí te avisa quién faltó. Entra al joven y marca qué clases tiene que recuperar.", "<b>Avísale al joven.</b> Entra a la página de recuperación con su nombre y su clave, y le salen solo las que marcaste.", "<b>Revisa su tarea</b> cuando la envíe. Te aparece aquí, en “Tareas por revisar”."], "La asistencia llega sola una vez por semana desde WISE. Pasa la lista en WISE como siempre. En la lista de jóvenes, “Le faltan” dice cuántas clases necesita para el 75 % o, si ya lo tiene, para el 100 %. “Debe tareas” cuenta todas las que faltó."],
    faltas: ["Clases a las que faltó", ["Mira el día que faltó y la clase que se sugiere.", "¿Ese día hiciste otra clase? Aprieta <b>Cambiar clase</b> y elige la correcta. Se corrige para todos los que faltaron ese día.", "Marca las que quieres que recupere. Se guarda solo.", "Si te equivocaste, desmárcala. Lo que ya envió no se pierde."], "Al joven le salen solo las clases que marcaste."],
    otra: ["Agregar otra clase", ["Escribe el número de la clase o el pasaje, por ejemplo “12” o “Mateo 5”.", "Aprieta <b>Agregar</b>. Le aparece al joven en su página."], "Sirve si WISE no tiene la falta, o si quieres que haga otra clase."],
    elegidos: ["Tareas de 2027", null, "Cuando un joven falta a una clase de este año, su maestro le elige esa clase para que la haga en la página. Aquí ves a quiénes les han elegido tareas en los cinco barrios y cómo van. “Por hacer” es que todavía no la envía o le falta completarla. “Por revisar” es que ya la envió y falta que su maestro la revise. “Sin elegir” son los que faltaron y su maestro todavía no les elige ninguna. Aprieta un número para ver quiénes son, o un barrio para ver el mismo panel que sus maestros."],
    estaca: ["Tareas de 2027", null, "Cuando un joven falta a una clase de este año, su maestro le marca esa clase para que la haga en la página. Aquí se ve cuánto lleva cada uno de las clases del semestre, contando lo que asistió y lo que ha recuperado. La meta es el 100 %, y la barra se pone verde cuando llega al 75 %. Debajo dice cuántas clases le faltan: primero para el 75 % y, cuando ya lo tiene, para el 100 %. “Debe tareas” cuenta todas las clases que faltó. La lectura y la evaluación son las que tiene WISE."]
  };
  Object.assign(AYUDA, {
    faltaron: ["Faltaron a clases en 2027", ["Aquí sale quién faltó a una clase de este año, según la asistencia de WISE.", "Aprieta <b>Elegir clases</b> y marca las que tiene que recuperar.", "Cuando ya elegiste todas las suyas, sale de esta lista."], "Es aparte de recuperar un año anterior: aquí hace la tarea de la misma lección a la que faltó."],
    porver: ["Tareas por revisar", ["Aprieta <b>Revisar</b> y lee lo que respondió.", "Si está bien, márcala como revisada. Recién ahí cuenta como recuperada.", "Si le falta algo, aprieta <b>Le falta completar</b> y avísale tú qué le falta."], "Son las tareas de clases de 2027. Las de años anteriores están en el Seguimiento de Graduación y de Recuperar un año."],
    todos: ["Todos los jóvenes", null, "Son los inscritos de 2027 en el barrio. “Clases” es cuánto lleva del semestre, contando lo que asistió y lo que recuperó: la barra se pone verde al llegar al 75 %. “Debe tareas” cuenta todas las clases que faltó. La lectura y la evaluación son las que tiene WISE. Aprieta un nombre para ver sus clases."],
    faltasVer: ["Clases a las que faltó", null, "Son los días que faltó y la clase que se hizo ese día, según la guía. Las marcadas son las que su maestro le pidió recuperar."]
  });
  const que = (k) => `&nbsp;<button type="button" class="pm-que" data-que="${k}" aria-label="${AYUDA[k][1] ? "Qué hacer en" : "De qué se trata"}: ${AYUDA[k][0]}">?</button>`;

  /* ---------- Pantallas ---------- */
  const lista = (js) => `<ul class="pm-p27">${js.map((j) => { const h = con(j, "revisar", "completar", "recuperada").length; const c = cuenta(j), d = debe(j);
    return `<li><button data-abre="${datos.jovenes.indexOf(j)}"><span class="pm-p27__quien"><b>${u.esc(j.nombre)}</b><small>${d ? `Debe ${u.cuantos(d, "tarea", "tareas")}${c.para75 && c.para75 !== d ? " en total" : ""}` : "No debe tareas"}${h ? `. Ya envió ${h}` : ""}</small></span>
      <span class="pm-p27__dato"><i>Clases</i><span>${c.total ? `${barra(j)}<small>${c.va} %${leFaltan(c)}</small>` : "<small>Sin asistencia todavía</small>"}</span></span><span class="pm-p27__dato"><i>Lectura</i><small>${lectura(j)}</small></span><span class="pm-p27__dato"><i>Evaluación</i><small>${evaluacion(j)}</small></span></button></li>`; }).join("")}</ul>`;
  function inicio() {
    const js = datos.jovenes, i = (j) => js.indexOf(j), titulo = `<h1>Tareas de 2027${que(edita() ? "inicio" : "estaca")}</h1>`;
    // Antes de marzo los bloques son los mismos, y cada uno dice por qué está vacío (Agu, 28 dic)
    const hasta = `${datos.hasta ? ` Asistencia de WISE hasta el ${dia(datos.hasta)}.` : ""} <button class="pm-link" data-actualiza27>Actualizar</button>`;
    const meta = "La meta es el 100 % de las clases del semestre. La barra muestra cuánto lleva cada uno, contando lo que asistió y lo que ha recuperado, y se pone verde cuando llega al 75 %. Debajo dice cuántas clases le faltan: primero para el 75 % y, cuando ya lo tiene, para el 100 %. La lectura y la evaluación son las de WISE.";
    if (!datos.elige) return inicioEstaca(hasta);
    const faltaron = js.filter((j) => sinElegir(j).length), porVer = js.flatMap((j) => con(j, "revisar").map((n) => [j, n]));
    const hace = datos.hasta ? enFecha(datos.hasta) : new Date(); hace.setDate(hace.getDate() - 6);
    u.pintar(`${u.partes()}${titulo}
      <p class="pm-suave">Para los jóvenes que faltan a clases este año. ${edita() ? "Tú eliges" : "Sus maestros eligen"} qué clases tiene que recuperar cada uno.${hasta}</p>
      <section class="pm-tarjeta"><h2>1. Elegir clases a los que faltaron${faltaron.length ? ` (${faltaron.length})` : ""}${que("faltaron")}</h2>${faltaron.length ? `<ul class="pm-porver">${faltaron.map((j) => {
        const xs = sinElegir(j), n = sinElegir(j, texto(hace)).length;
        return `<li><span><b>${u.esc(j.nombre)}</b><small>${u.cuantos(xs.length, "falta", "faltas")} sin elegir${n ? `, ${n === xs.length ? (n === 1 ? "de la última semana" : "todas de la última semana") : `${n} de la última semana`}` : ""}</small></span><button class="boton-borde" data-abre="${i(j)}" aria-label="${edita() ? "Elegir clases a" : "Ver a"} ${u.esc(j.nombre)}">${edita() ? "Elegir clases" : "Ver"}</button></li>`;
      }).join("")}</ul>` : `<p class="pm-suave">${js.length ? "No hay faltas nuevas." : VACIO.faltas}</p>`}</section>
      <section class="pm-tarjeta"><h2>2. Tareas por revisar${porVer.length ? ` (${porVer.length})` : ""}${que("porver")}</h2>${porVer.length ? `<ul class="pm-porver">${porVer.map(([j, n]) => `<li><span><b>${u.esc(j.nombre)}</b><small>${u.esc(nombre(n))}</small></span><button class="${edita() ? "boton-rojo" : "boton-borde"}" data-rev="${i(j)}|${n}" aria-label="${edita() ? "Revisar" : "Ver"} ${u.esc(nombre(n))} de ${u.esc(j.nombre)}">${edita() ? "Revisar" : "Ver"}</button></li>`).join("")}</ul>` : `<p class="pm-suave">${js.length ? (edita() ? "No tienes tareas por revisar." : "No hay tareas por revisar.") : VACIO.revisar}</p>`}</section>
      ${js.length ? "" : `<section class="pm-tarjeta"><h2>3. Todos los jóvenes${que("todos")}</h2><p class="pm-suave">${VACIO.lista}</p></section>`}${!js.length ? "" : `<h2>Todos los jóvenes${que("todos")}</h2><p class="pm-suave">Son los inscritos de 2027 en ${datos.supervisor ? "este" : "tu"} barrio. ${meta}</p>${lista(js)}`}`);
  }
  const VACIO = {
    elegidos: "Todavía no hay nadie, porque las clases empiezan el lunes 8 de marzo. Cuando un joven falte y su maestro le elija una tarea, aparece aquí.",
    faltas: "Todavía no hay faltas, porque las clases empiezan el lunes 8 de marzo. Después de la primera semana, aquí sale quién faltó.",
    revisar: "Todavía no hay tareas, porque nadie ha faltado a clases. Cuando un joven envíe una tarea, aparece aquí.",
    lista: "Todavía no hay jóvenes, porque WISE aún no tiene la lista de inscritos de 2027. Cuando la tenga, aparecen solos."
  };
  const DICE = { pedida: ["Pendiente. Ya le sale en su página", ""], revisar: ["La envió y falta que la revises", "falta"], completar: ["Le falta completar", "mal"], recuperada: ["Recuperada", "lista"] };
  function fila(j, f, n) {
    const p = j.pedidas[n], hecha = p && p.estado !== "pedida", id = `${f || ""}|${n}`, falto = f ? `Faltó el ${dia(f)}` : "La agregó su maestro";
    let [t, k] = p ? DICE[p.estado] : ["Sin elegir", ""];
    if (!edita()) {
      if (p?.estado === "revisar") t = "La envió y su maestro la tiene que revisar"; else if (p?.estado === "pedida") t = "Pendiente"; else if (!p) t = "Su maestro todavía no la elige";
    }
    if (!n) return `<div class="pm-elegir__fila pm-p27__fila"><span class="pm-p27__ve">${falto}<small>La guía no trae una clase para ese día. ${edita() ? "Elige cuál hiciste." : "Su maestro elige cuál hizo."}</small></span>${edita() ? `<div class="pm-elegir__pie"><button type="button" class="pm-link" data-cambia="${f}" aria-label="Elegir la clase del ${dia(f)}">Elegir clase</button></div>` : ""}</div>`;
    return `<div class="pm-elegir__fila pm-p27__fila"><label><input type="checkbox" value="${id}"${p ? " checked" : ""}${hecha || !edita() ? " disabled" : ""}><span>${f || !edita() ? falto : "La agregaste tú"}<small class="pm-p27__clase">${u.esc(nombre(n))}</small><small>${u.esc(de(n).sub)}</small><small class="pm-p27__est${k ? " pm-p27__est--" + k : ""}" role="status">${t}</small></span></label>
      <div class="pm-elegir__pie">${hecha ? `<button type="button" class="pm-link" data-rev="${datos.jovenes.indexOf(j)}|${n}">${p.estado === "revisar" && edita() ? "Revisar" : "Ver tarea"}</button>${edita() && f && p.dia !== f ? `<button type="button" class="pm-link pm-link--quitar" data-cambia="${f}">Cambiar clase</button>` : ""}` : `<a class="pm-link" href="${pagina(n)}" target="_blank" rel="noopener">Ver clase ↗</a>${f && edita() ? `<button type="button" class="pm-link pm-link--quitar" data-cambia="${f}">Cambiar clase</button>` : ""}`}</div></div>`;
  }
  function pantallaJoven() {
    const j = abierto, c = cuenta(j), dias = [...j.falto].reverse(), enDia = new Set(j.falto.map((f) => pedidaDe(j, f))), sueltas = Object.keys(j.pedidas).filter((n) => !enDia.has(n)), quedan = sinElegir(j).filter((f) => dado(j.barrio, f)).length;
    const agregadas = sueltas.length ? `<div class="pm-elegir">${sueltas.map((n) => fila(j, "", n)).join("")}</div>` : "";
    u.pintar(`${u.partes()}<button class="pm-link pm-volver" data-inicio>‹ Volver</button>
      <div class="pm-fijo"><h1>${u.esc(j.nombre)}</h1><span>Tareas de 2027</span></div>
      ${j.entra ? "" : `<p class="pm-recupera">Todavía no puede entrar a la página, porque es nuevo este año. Avísale a la supervisora de Seminario para que lo agregue.</p>`}
      <div class="pm-p27__va">${barra(j)}<p><b>${como(j)}.</b>${c.total ? ` Este semestre fue a ${c.fue} de ${u.cuantos(c.total, "clase", "clases")}${c.rec ? ` y ha recuperado ${c.rec}` : ""}.` : ""}</p><p>Lectura: ${lectura(j).toLowerCase()}. Evaluación: ${evaluacion(j).toLowerCase()}.</p></div>
      ${edita() ? `<p><button class="pm-link" data-suya>Ver lo que le sale a ${u.esc(pila(j))} en su página</button></p>` : ""}
      <h2>Clases a las que faltó${que(edita() ? "faltas" : "faltasVer")}</h2>
      ${dias.length ? `${edita() ? `<p class="pm-suave">La clase de cada día es una sugerencia, según la guía. Marca las que quieres que recupere: se guarda solo.</p>
      <p id="pm-p27-aviso" class="pm-error" role="alert" hidden></p>${quedan > 1 ? `<p><button class="boton-borde" data-todas>Marcar todas (${quedan})</button></p>` : ""}` : `<p class="pm-suave">La clase de cada día es una sugerencia, según la guía. Las marcadas son las que sus maestros le pidieron recuperar.</p>`}
      <div class="pm-elegir">${dias.map((f) => fila(j, f, pedidaDe(j, f) || dado(j.barrio, f))).join("")}</div>` : `<p>No debe ninguna clase.</p>`}
      ${!edita() ? (agregadas ? `<h2>Otras clases que le marcó su maestro</h2>${agregadas}` : "") : `<section class="pm-tarjeta pm-agregar"><h2>Agregar otra clase${que("otra")}</h2>${agregadas}
      <input class="pm-buscar" type="search" data-busca placeholder="Número de clase o pasaje" aria-label="Número de clase o pasaje" autocomplete="off"><div data-hallo aria-live="polite"></div></section>`}`);
    if (edita()) buscador(j.barrio, u.raiz.querySelector("[data-busca]"), u.raiz.querySelector("[data-hallo]"), (n) => j.pedidas[n] ? "Ya se la pediste" : "", "Agregar", (n) => {
      marcar(j, [[n, j.falto.find((f) => dado(j.barrio, f) === n) || "", true]]); // si es la de un día que faltó, queda en ese día
    });
  }
  const redibuja = () => { const y = scrollY; dibujar(); window.scrollTo({ top: y, behavior: "instant" }); };

  /* ---------- Marcar: se guarda solo ---------- */
  function marcar(j, cambios) { // [clase, día, sí o no]
    const antes = { ...j.pedidas }, donde = u.verBarrio();
    cambios.forEach(([n, f, si]) => { if (si) j.pedidas[n] = { estado: "pedida", dia: f, cuando: texto(new Date()) }; else delete j.pedidas[n]; });
    redibuja(); guardando++;
    cola = cola.then(async () => {
      let r;
      try { r = await u.api("maestro27Marcar", { ...(donde ? { verBarrio: donde } : {}), joven: j.guardado, barrio: j.barrio, cambios: cambios.map(([n, f, si]) => ({ n, dia: f, si })) }); } catch (e) { r = {}; }
      guardando--;
      if (r.ok) return u.guardado();
      if (r.error === "sesion") return u.cerrada();
      cambios.forEach(([n]) => { if (antes[n]) j.pedidas[n] = antes[n]; else delete j.pedidas[n]; });
      const dice = `No se guardó lo de ${u.cuantos(cambios.length, "clase", "clases")}. Revisa tu internet y márcalo de nuevo.`;
      if (!u.activa()) return;
      if (abierto === j) { redibuja(); const a = document.getElementById("pm-p27-aviso"); if (a) { a.hidden = false; a.textContent = dice; return; } }
      u.alLado({ titulo: "No se guardó", centro: true, cuerpo: `<p>${u.esc(j.nombre)}: ${dice}</p>` });
    });
  }
  // Busca por número, pasaje o título entre las clases del manual
  function buscador(b, campo, caja, ya, boton, elige, cerca = []) {
    const tocaba = Object.fromEntries((datos.dias[b] || []).map((f) => [dado(b, f), f]));
    const pinta = () => {
      const t = u.llano(campo.value).trim();
      const xs = !t ? cerca.map(de).filter((c) => c.titulo) : /^\d+$/.test(t) ? clases.filter((c) => c.n.startsWith(t)) : clases.filter((c) => t.split(/\s+/).every((p) => u.llano(`clase ${c.n} ${c.titulo} ${c.sub}`).includes(p)));
      caja.innerHTML = xs.length ? `<ul class="pm-porver">${xs.slice(0, 8).map((c) => { const dice = ya(c.n); return `<li><span><b>${u.esc(nombre(c.n))}</b><small>${u.esc(c.sub)}</small>${tocaba[c.n] ? `<small>Tocaba el ${dia(tocaba[c.n])}</small>` : ""}</span>${dice ? `<span class="pm-suave">${dice}</span>` : `<button type="button" class="boton-borde" data-n="${c.n}" aria-label="${boton} ${u.esc(nombre(c.n))}">${boton}</button>`}</li>`; }).join("")}</ul>${xs.length > 8 ? `<p class="pm-suave">Hay ${xs.length - 8} más. Escribe algo más para encontrarla.</p>` : ""}` : t ? `<p class="pm-suave">No hay ninguna clase con eso.</p>` : "";
    };
    campo.addEventListener("input", pinta); pinta();
    caja.addEventListener("click", (ev) => { const x = ev.target.closest("[data-n]"); if (x) elige(x.dataset.n, x); });
  }
  // Si ese día se hizo otra clase, se corrige una vez y vale para todos los que faltaron
  function cambiar(f) {
    const b = abierto.barrio, hoy = dado(b, f), otros = datos.jovenes.filter((j) => j !== abierto && j.barrio === b && j.falto.includes(f) && !(pedidaDe(j, f) && j.pedidas[pedidaDe(j, f)].estado !== "pedida"));
    const semana = guia[lunes(f)] || [], k = +(+hoy ? hoy : semana.at(-1)) || 0;
    const caja = u.alLado({ titulo: `¿Qué clase hiciste el ${dia(f)}?`, dice: hoy ? `Ahora está: ${u.esc(nombre(hoy))}.` : "La guía no trae una clase para ese día.",
      cuerpo: `${otros.length ? `<p class="pm-recupera">Ese día también ${otros.length === 1 ? "faltó" : "faltaron"} ${u.esc(otros.map((j) => j.nombre).join(", ").replace(/, ([^,]*)$/, " y $1"))}. Se cambia para ${otros.length === 1 ? "los dos" : "todos"}.</p>` : ""}<input class="pm-buscar" type="search" placeholder="Número de clase o pasaje" aria-label="Número de clase o pasaje" autocomplete="off"><div aria-live="polite"></div>` });
    const campo = caja.querySelector("input"), cerca = k ? [k - 2, k - 1, ...(hoy ? [] : [k]), k + 1, k + 2, k + 3].filter((n) => n > 0).map(String) : [];
    buscador(b, campo, campo.nextElementSibling, (n) => n === hoy ? "Es la que está" : "", "Elegir", async (n, boton) => {
      boton.disabled = true; boton.textContent = "Guardando…"; caja.querySelector(".pm-error")?.remove();
      let r; guardando++;
      try { await cola; r = await u.api("maestro27Dia", { barrio: b, dia: f, n }); } catch (e) { r = {}; }
      guardando--;
      if (r.error === "sesion") return u.cerrada();
      if (!r.ok) { boton.disabled = false; boton.textContent = "Elegir"; if (caja.isConnected) campo.insertAdjacentHTML("beforebegin", `<p class="pm-error" role="alert">${u.SIN_RED}</p>`); return; }
      u.guardado();
      const era = abierto?.guardado;
      datos = preparar(r); if (era) abierto = datos.jovenes.find((j) => j.guardado === era && j.barrio === b) || null;
      if (u.activa()) { document.querySelector(".pm-lado")?.close(); redibuja(); }
    }, cerca);
  }
  async function revisar(j, n) {
    const p = j.pedidas[n], cabeza = { titulo: u.esc(nombre(n)), dice: u.esc(j.nombre), medio: true };
    let caja = u.alLado({ ...cabeza, cuerpo: u.espera("Estamos buscando su tarea…") }), r;
    const esta = caja.querySelector(".pm-espera");
    try { r = await u.api("maestroRespuestas", { joven: j.guardado, barrio: j.barrio, libro: "T27" }); } catch (e) { r = {}; }
    if (r.error === "sesion") return u.cerrada();
    if (!esta.isConnected) return; // la cerró mientras esperaba
    if (!r.ok) return void u.alLado({ ...cabeza, cuerpo: `<p class="pm-error" role="alert">${u.SIN_RED}</p>` });
    const xs = r.filas.filter((x) => x.semana === "Clase " + n), revisada = p.estado === "recuperada";
    caja = u.alLado({ ...cabeza, cuerpo: `${xs.map((x) => x.archivo ? `<div class="pm-doc"><button class="boton-borde" data-doc="${u.esc(x.id)}">${x.archivo === "foto" ? "Ver foto" : "Escuchar audio"}</button></div>` : `<div class="pm-resp"><p class="pm-resp__p">${u.esc(x.pregunta)}</p><p class="pm-resp__r">${u.esc(x.respuesta) || "(La borró)"}</p>${u.botonTraducir(x)}</div>`).join("")}<p><a class="pm-link" href="${pagina(n)}" target="_blank" rel="noopener">Ver clase ↗</a></p>
      ${revisada ? `<p class="pm-suave">Ya está revisada.</p>` : ""}${edita() ? `<div class="pm-botones">${revisada ? "" : `<button class="boton-rojo" data-pone="Revisada">Marcar como revisado</button>`}${p.estado === "completar" ? "" : `<button class="boton-borde" data-pone="Por completar">Le falta completar</button>`}</div>` : ""}` });
    caja.querySelectorAll("[data-doc]").forEach((b) => b.addEventListener("click", () => u.abrirDoc(b)));
    u.escucharTraducir(caja, { joven: j.guardado, barrio: j.barrio, libro: "T27" });
    caja.querySelectorAll("[data-pone]").forEach((b) => b.addEventListener("click", async () => {
      const bs = [...caja.querySelectorAll("[data-pone]")]; bs.forEach((x) => { x.disabled = true; }); caja.querySelector(".pm-error")?.remove();
      let g; guardando++;
      try { g = await u.api("maestroRevisar", { ids: xs.map((x) => x.id), nota: b.dataset.pone, comentario: "", leido: r.leido }); } catch (e) { g = {}; }
      guardando--;
      if (g.error === "sesion") return u.cerrada();
      if (!g.ok) { bs.forEach((x) => { x.disabled = false; }); b.parentElement.insertAdjacentHTML("afterend", `<p class="pm-error" role="alert">${u.SIN_RED}</p>`); return; }
      p.estado = b.dataset.pone === "Revisada" ? "recuperada" : "completar";
      if (u.activa()) { document.querySelector(".pm-lado")?.close(); redibuja(); }
      u.guardado();
    }));
  }
  function suya(j) {
    const xs = con(j, "pedida", "completar"), env = con(j, "revisar", "recuperada");
    const filas = (ns, dice) => `<ul class="pm-porver">${ns.map((n) => `<li><span><b>${u.esc(nombre(n))}</b><small>${u.esc(de(n).sub)}</small></span><span class="pm-suave">${dice(n)}</span></li>`).join("")}</ul>`;
    u.alLado({ titulo: `Lo que ve ${u.esc(pila(j))}`, dice: "Al entrar a “Tareas de 2027”",
      cuerpo: `<h3>Clases que tiene que recuperar</h3>${xs.length ? filas(xs, (n) => j.pedidas[n].estado === "completar" ? "Le falta algo" : "") : `<p>Todavía no le has marcado ninguna clase.</p>`}${env.length ? `<h3>Ya las envió</h3>${filas(env, () => "Enviada")}` : ""}` });
  }

  function dibujar() { if (!datos) return traer(); sub = abierto ? "joven" : "inicio"; abierto ? pantallaJoven() : inicio(); }
  function explica(k) {
    const [t, pasos, nota] = AYUDA[k];
    u.alLado({ titulo: t, dice: !pasos ? "De qué se trata" : edita() ? "Qué tienes que hacer" : "Lo que hacen aquí sus maestros", cuerpo: pasos ? `<ol class="pm-pasos">${pasos.map((x) => `<li>${x}</li>`).join("")}</ol><p class="pm-pasos__nota">${nota}</p>` : `<p>${nota}</p>` });
  }
  function escuchar() {
    u.raiz.addEventListener("click", (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.g27 && datos) return ladoGrupo(b.dataset.g27, b.dataset.barrio || ""); // también en el inicio de la estaca
      if (b.dataset.que && AYUDA[b.dataset.que]) return explica(b.dataset.que); // también en el inicio
      if (!u.activa()) return;
      const d = b.dataset, arriba = () => { dibujar(); window.scrollTo({ top: 0, behavior: "instant" }); };
      if ("inicio" in d) { abierto = null; arriba(); }
      else if ("salir" in d) cola.then(() => u.salir());
      else if ("actualiza27" in d) { olvidar(); traer(); }
      else if (d.abre) { abierto = datos.jovenes[+d.abre]; arriba(); }
      else if (d.rev) { const [i, n] = d.rev.split("|"); revisar(datos.jovenes[+i], n); }
      else if (d.cambia) cambiar(d.cambia);
      else if ("suya" in d) suya(abierto);
      else if ("todas" in d) { const van = {}; sinElegir(abierto).forEach((f) => { const n = dado(abierto.barrio, f); if (n && !abierto.pedidas[n]) van[n] = van[n] || f; }); marcar(abierto, Object.entries(van).map(([n, f]) => [n, f, true])); }
    });
    u.raiz.addEventListener("change", (ev) => {
      if (!u.activa() || ev.target.type !== "checkbox") return;
      const v = ev.target.value, [f, n] = v.split("|");
      marcar(abierto, [[n, f, ev.target.checked]]);
      u.raiz.querySelector(`input[value="${v}"]`)?.focus({ preventScroll: true });
    });
    addEventListener("beforeunload", (ev) => { if (guardando) ev.preventDefault(); });
  }
  function olvidar() { datos = abierto = viene = null; } // al salir, al actualizar o al cambiar de barrio
  // Para que el panel aparezca al tiro al volver de otra página (Agu, 29 dic)
  const tomar = (r) => { datos = preparar(r.supervisor?.mira && r.supervisor.barrio ? { ...r, mira: true, elige: true } : r); viene = Promise.resolve({ ok: true }); };
  const guarda = () => datos && clases && !guardando ? { datos, clases, guia, abierto: abierto ? [abierto.barrio, abierto.guardado] : null } : null;
  function repone(x) { ({ datos, clases, guia } = x); viene = Promise.resolve({ ok: true }); abierto = (x.abierto && datos.jovenes.find((j) => j.barrio === x.abierto[0] && j.guardado === x.abierto[1])) || null; }
  function nuevo(r) { if (guardando) return; const q = abierto; tomar(r); abierto = (q && datos.jovenes.find((j) => j.barrio === q.barrio && j.guardado === q.guardado)) || null; }
  return { ayuda: que, guarda, repone, nuevo, pendientes, resumen, iniciar(x) { u = x; escuchar(); }, dibujar, olvidar, afuera() { abierto = null; }, quien: () => abierto ? [abierto.barrio, abierto.guardado] : null, poner(q) { abierto = (q && datos && datos.jovenes.find((j) => j.barrio === q[0] && j.guardado === q[1])) || null; }, clave: () => sub + (abierto ? abierto.nombre : "") };
})();
