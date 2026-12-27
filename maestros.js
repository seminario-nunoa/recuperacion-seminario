/* ============================================================
   Panel de maestros (Agu, 27 dic)
   Orden: jóvenes → un joven → sus libros → sus respuestas, fotos y audios.
   Aquí no hay nombres ni claves: la planilla revisa la entrada y entrega solo lo del barrio del maestro.
   maestros.html?ejemplo muestra el panel con jóvenes inventados, sin conectarse a nada.
   ============================================================ */
(() => {
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbypZ7tE8Ldmd-Umi1ZrmEOsA6CKqILwZ8QRbHNXbuuIn77Xoad4OoVaZSm_u68-OSU/exec";
  const EJEMPLO = new URLSearchParams(location.search).has("ejemplo");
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
  const SIN_FILTRO = { libro: "", texto: "", revisar: false, orden: "revisar", baja: true }; // primero los que tienen tareas por revisar
  let filtro = { ...SIN_FILTRO }, aTareas = false; // aTareas: se entró con "Revisar", directo a sus respuestas
  let datos = null, barrio = "", actual = null, libro = "", solo = true, vista = "", parte = "respuestas", abre = "", urls = [], pedido = 0;

  async function api(accion, cuerpo = {}) {
    if (EJEMPLO) return window.EJEMPLO_MAESTROS(accion, cuerpo);
    const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ accion, sesion, ...cuerpo }) });
    return r.json();
  }
  const MENSAJES = {
    clave: "La clave no está bien. Revísala e inténtalo de nuevo.",
    bloqueado: "Hubo muchos intentos con claves malas. Espera un rato y prueba otra vez, o avísale al líder de estaca de Seminario.",
    sesion: "Pasó mucho rato y se cerró tu entrada. Vuelve a escribir tu clave."
  };
  const SIN_RED = "No se pudo conectar. Revisa tu internet e inténtalo de nuevo.";
  const aviso = EJEMPLO ? `<p class="pm-ejemplo"><b>Demo.</b> Los jóvenes, los maestros y las respuestas son inventados. Lo que marques aquí no se guarda. Ver como: <a href="?ejemplo">maestros de Grecia</a> · <a href="?ejemplo=estaca">líderes de estaca</a></p>` : "";
  function pintar(html) {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    raiz.innerHTML = aviso + html;
  }
  function cerrar(mensaje) { sesion = vista = barrio = ""; filtro = { ...SIN_FILTRO }; datos = actual = null; sessionStorage.removeItem(KSES); entrada(mensaje); }

  /* ---------- Entrada ---------- */
  function entrada(mensaje = "") {
    pintar(`<form class="pm-entrada"><h1>Panel de graduación para maestros</h1>
      <p class="pm-suave">Para acompañar a los jóvenes en edad de graduación que están recuperando clases de Seminario.</p>
      <label>Clave<input name="clave" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required></label>
      <button class="boton-rojo">Entrar</button>
      <p class="pm-error" role="alert">${esc(mensaje)}</p>
      <p class="pm-suave">Si olvidaste tu clave, pídele una nueva al líder de estaca de Seminario.</p>
      <a class="pm-suave" href="index.html">Soy alumno: ir a la página de recuperación</a></form>`);
    $("form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = ev.target, b = $("button", f), e = $(".pm-error", f);
      b.disabled = true; b.textContent = "Entrando…"; e.textContent = "";
      try {
        const r = await api("maestroEntrar", { clave: f.clave.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "") });
        if (r.ok) { sesion = r.sesion; sessionStorage.setItem(KSES, sesion); return cargar(); }
        e.textContent = MENSAJES[r.error] || SIN_RED;
      } catch (x) { e.textContent = SIN_RED; }
      b.disabled = false; b.textContent = "Entrar";
    });
  }
  async function cargar() {
    pintar(`<p class="pm-suave">Cargando a tus jóvenes…</p>`);
    try {
      const r = await api("maestroJovenes");
      if (!r.ok) { if (r.error === "sesion") return cerrar(MENSAJES.sesion); throw new Error(r.error); }
      datos = r; datos.hora = new Date().toLocaleString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).replace(",", ""); mostrar();
    } catch (e) { reintentar(cargar); }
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
    AT: "Moisés 1:39|Moisés 7:18|Abraham 2:9–11|Abraham 3:22–23|Génesis 1:26–27|Génesis 2:24|Génesis 39:9|Éxodo 20:3–17|Josué 24:15|Salmos 24:3–4|Proverbios 3:5–6|Isaías 1:18|Isaías 5:20|Isaías 29:13–14|Isaías 53:3–5|Isaías 58:6–7|Isaías 58:13–14|Jeremías 1:4–5|Ezequiel 3:16–17|Ezequiel 37:15–17|Daniel 2:44–45|Amós 3:7|Malaquías 3:8–10|Malaquías 4:5–6".split("|")
  };
  const llano = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[–—‑]/g, "-").replace(/\s+/g, " ");
  // "Alma 34:1–17; 35" → [{ libro, c1, c2, v1, v2 }]; sin versículos vale el capítulo entero
  function referencias(texto) {
    const t = llano(texto).replace(/salmo /g, "salmos "), out = [], re = /((?:[1-4] )?[a-z][a-z -]*?) (\d[\d:;,\- ]*)/g;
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
      r.push({ t: "Eval. " + n, ok: !s.ev || e === "revisada", d: e === "revisar" ? "Revisar" : e === "completar" ? "Completar" : "Falta", aviso: e === "revisar" });
    });
    return r;
  }
  const todos = (j) => codigos(j).flatMap((c) => requisitos(j.libros[c])).filter((r) => !r.no);
  const celdas = (l) => requisitos(l).map((r) => r.no ? `<td class="pm-req--no"><span aria-label="No la debe">–</span></td>` : r.ok ? `<td class="pm-req--ok"><span aria-label="Completo">✓</span></td>` : `<td${r.aviso ? ` class="pm-req--aviso"` : ""}>${r.d}</td>`).join("");
  function tabla(j) {
    const cs = codigos(j).filter((c) => j.libros[c].sem.length);
    if (!cs.length) return "";
    return `<table class="pm-req"><thead><tr><th scope="col">Libro</th>${["Clases", "Lectura", "Eval. 1", "Eval. 2"].map((t) => `<th scope="col">${t}</th>`).join("")}</tr></thead><tbody>${cs.map((c) =>
      `<tr><th scope="row">${LIBROS[c]}</th>${celdas(j.libros[c])}</tr>`).join("")}</tbody></table>`;
  }
  const CLAVE_REQ = `<p class="pm-suave">✓ completo · – no lo debe · los números son lo hecho de lo que debe. Una evaluación queda completa cuando la marcas como revisada. El crédito oficial lo confirma Seminario.</p>`;
  /* ---------- Con quiénes trabaja cada maestra ---------- */
  // Quiénes tienen a este joven, sin contar a la que está mirando
  const quienes = (j) => {
    const otras = (j.con || []).filter((n) => !j.mio || n !== datos.nombre);
    return otras.length ? `${j.mio ? "También con" : "Con"} ${otras.join(" y ")}` : j.mio ? "" : "Sin elegir";
  };
  // Pestaña aparte con todo el barrio: los marcados son los que salen en el inicio de la maestra
  function elegir(barrios) {
    return `<h1>Elegir jóvenes para trabajar</h1><p class="pm-suave">Estos son los jóvenes en edad de graduación de tu barrio. Marca con quiénes vas a trabajar y se les abrirán las tareas. Puedes cambiarlo cuando quieras.</p>
      <form class="pm-elegir">${barrios.map((b) => `<fieldset><legend>Barrio ${esc(b)}</legend>${datos.jovenes.map((j, i) => [j, i]).filter(([j]) => j.barrio === b).sort(([x], [y]) => x.nombre.localeCompare(y.nombre, "es")).map(([j, i]) =>
        `<div class="pm-elegir__fila"><label><input type="checkbox" value="${i}"${j.mio ? " checked" : ""}><span>${esc(alDerecho(j.nombre))}${quienes(j) ? `<small>${esc(quienes(j))}</small>` : ""}</span></label><button type="button" class="pm-link" data-joven="${i}" aria-label="Ver a ${esc(alDerecho(j.nombre))}">Ver</button></div>`).join("")}</fieldset>`).join("")}
      <p class="pm-error" role="alert"></p><button class="boton-rojo">Guardar</button></form>`;
  }
  function escucharElegir() {
    $$("[data-joven]").forEach((b) => b.addEventListener("click", () => { abre = ""; location.hash = "joven-" + b.dataset.joven; }));
    const f = $(".pm-elegir"), b = $(".boton-rojo", f), cuenta = () => { const n = $$("input:checked", f).length; b.textContent = n ? `Guardar (${cuantos(n, "joven", "jóvenes")})` : "Guardar sin elegir a nadie"; };
    f.addEventListener("change", cuenta); cuenta();
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault(); b.disabled = true; b.textContent = "Guardando…";
      const js = $$("input:checked", f).map((x) => datos.jovenes[+x.value]);
      let r;
      try { r = await api("maestroElegir", { jovenes: js.map((j) => ({ nombre: j.nombre, barrio: j.barrio })) }); } catch (e) { r = {}; }
      if (r.error === "sesion") return cerrar(MENSAJES.sesion);
      if (!r.ok) { b.disabled = false; cuenta(); $(".pm-error", f).textContent = "No se guardó. Revisa tu internet e inténtalo de nuevo."; return; }
      vista = "jovenes"; filtro = { ...SIN_FILTRO }; await cargar(); window.scrollTo(0, 0);
    });
  }
  /* ---------- Orden del panel de administrador de PFJ (Agu, 27 dic): menú arriba, "Mi panel" con accesos y barrios,
     y "Jóvenes" con filtro, conteos, buscador y una sola tabla que se ordena por columna. El diseño es el de esta página. ---------- */
  // Los maestros revisan tareas; los líderes de estaca hacen seguimiento (Agu, 27 dic)
  const hoja = () => datos.elige ? "Revisar tareas" : "Seguimiento";
  function menu(activa) {
    const tabs = [["resumen", "Mi panel"], ...(datos.elige ? [["elegir", `Elegir jóvenes<span class="pm-largo"> para trabajar</span>`]] : []), ["jovenes", hoja()]];
    return `<nav class="pm-menu" aria-label="Panel de graduación"><b>${datos.elige ? "Panel de graduación para maestros" : "Panel de graduación de la estaca"}</b><div>${tabs.map(([v, t]) => `<button data-vista="${v}"${v === activa ? ` aria-current="page"` : ""}>${t}</button>`).join("")}<button data-salir>Salir</button></div></nav>`;
  }
  function irA(v, cambios = {}) {
    vista = v; barrio = ""; filtro = { ...SIN_FILTRO, ...cambios };
    if (location.hash) location.hash = ""; else lista(); // al borrar el # se vuelve a dibujar la lista
    window.scrollTo(0, 0);
  }
  function escucharMenu() {
    $$("[data-vista]").forEach((b) => b.addEventListener("click", () => irA(b.dataset.vista)));
    $("[data-salir]").addEventListener("click", () => {
      if (EJEMPLO) { vista = barrio = ""; history.replaceState(null, "", location.pathname + location.search); return entrada(); }
      api("maestroSalir").catch(() => {}); cerrar();
    });
  }
  function lista() {
    actual = null;
    const barrios = [...new Set(datos.jovenes.map((j) => j.barrio))];
    if (!barrios.includes(barrio)) barrio = "";
    if (!vista) vista = "resumen";
    // Una maestra ve en su inicio solo a los que eligió; los líderes de estaca, a los elegidos de cada barrio (Agu, 27 dic)
    const suyos = datos.jovenes.filter((j) => datos.elige ? j.mio : (j.con || []).length);
    const vacio = datos.elige ? `<div class="pm-invita"><p><b>Primero, elige con qué jóvenes vas a trabajar.</b> Son los que están en edad de graduación en tu barrio. Al elegirlos se les abren las tareas.</p><button class="boton-rojo" data-elegir>Elegir jóvenes para trabajar</button></div>`
      : `<div class="pm-invita"><p><b>Todavía no hay jóvenes trabajando.</b> Aparecerán aquí cuando sus maestros los elijan.</p></div>`;
    pintar(menu(vista) + (vista === "elegir" ? elegir(barrios) : vista === "jovenes" ? `<h1>${hoja()}</h1><p class="pm-suave">Jóvenes en edad de graduación. Aprieta un nombre para ver todo lo que lleva.</p>${suyos.length ? hojaJovenes(suyos, barrios) : vacio}` : miPanel(suyos, barrios, vacio)));
    escucharMenu();
    $("[data-actualizar]")?.addEventListener("click", cargar);
    $("[data-elegir]")?.addEventListener("click", () => irA("elegir"));
    $$("[data-ir]").forEach((b) => b.addEventListener("click", () => { irA("jovenes"); barrio = b.dataset.ir; lista(); }));
    $("[data-revisar]")?.addEventListener("click", () => irA("jovenes", { revisar: true }));
    $$(".pm-porver [data-joven]").forEach((b) => b.addEventListener("click", () => { abre = ""; aTareas = true; location.hash = "joven-" + b.dataset.joven; }));
    if (vista === "elegir") escucharElegir();
    if (vista === "jovenes" && suyos.length) escucharJovenes(suyos, barrios);
  }

  const debe = (j, c) => !!j.libros[c] && j.libros[c].sem.length > 0;
  const porNombre = (a, b) => alDerecho(a.nombre).localeCompare(alDerecho(b.nombre), "es");
  const librosDe = (js) => Object.keys(LIBROS).filter((c) => js.some((j) => debe(j, c)));
  // Avance de un grupo en un libro: clases recuperadas de las que deben entre todos
  function avance(js, c) {
    const con = js.filter((j) => debe(j, c));
    return con.length && { clases: con.reduce((n, j) => n + Math.min(j.libros[c].clases, j.libros[c].debe), 0), debe: con.reduce((n, j) => n + j.libros[c].debe, 0) };
  }
  const pct = (a) => a.debe ? Math.floor(a.clases / a.debe * 100) : 100;
  const empezo = (l) => l.clases > 0 || l.pasajes > 0 || /[1-9]\d* de/.test(l.lectura);
  // Estado de un joven en un libro, o en todos los que debe
  const ESTADOS = ["Terminó", "En eso", "Sin partir", "No debe"];
  function estadoJoven(j, c = "") {
    const cs = c ? [c] : codigos(j).filter((x) => debe(j, x));
    if (!cs.some((x) => debe(j, x))) return "No debe";
    return cs.every((x) => requisitos(j.libros[x]).every((r) => r.no || r.ok)) ? "Terminó" : cs.some((x) => empezo(j.libros[x])) ? "En eso" : "Sin partir";
  }
  const revisar = (js) => js.reduce((n, j) => n + pendientes(j), 0);

  function miPanel(js, barrios, vacio) {
    const estaca = barrios.length > 1, porVer = revisar(js);
    const accesos = `<section class="pm-tarjeta pm-accesos"><h2>Accesos</h2><ul>
      ${datos.elige ? `<li><button class="pm-link" data-vista="elegir">Elegir jóvenes para trabajar</button></li>` : ""}
      <li><button class="pm-link" data-vista="jovenes">${estaca ? "Seguimiento de los jóvenes" : "Revisar tareas de mis jóvenes"}</button></li>
      ${estaca && porVer ? `<li><button class="pm-link" data-revisar>Revisar tareas (${porVer})</button></li>` : ""}</ul></section>`;
    const libros = `<section class="pm-tarjeta"><h2>Avance por libro</h2>${librosDe(js).map((c) => {
      const con = js.filter((j) => debe(j, c)), a = avance(js, c), n = con.filter((j) => estadoJoven(j, c) === "Terminó").length;
      return `<div class="pm-libro"><p><b>${LIBROS[c]}</b><b>${pct(a)} %</b></p>${barra(a)}<small>${cuantos(con.length, "joven lo debe", "jóvenes lo deben")}. ${n ? cuantos(n, "ya terminó", "ya terminaron") : "Nadie ha terminado"}.</small></div>`;
    }).join("") || `<p>Ninguno debe clases.</p>`}</section>`;
    // Los maestros parten por lo que les toca hacer; el avance por libro queda para los líderes de estaca (Agu, 27 dic)
    const conTareas = js.filter(pendientes).sort((a, b) => pendientes(b) - pendientes(a) || porNombre(a, b));
    const tareas = `<section class="pm-tarjeta"><h2>Tareas pendientes de revisar${porVer ? ` (${porVer})` : ""}</h2>${conTareas.length ? `<ul class="pm-porver">${conTareas.map((j) => `<li><span><b>${esc(alDerecho(j.nombre))}</b><small>${codigos(j).filter((c) => j.libros[c].pendientes).map((c) => `${LIBROS[c]}: ${cuantos(j.libros[c].pendientes, "tarea", "tareas")}`).join("<br>")}</small></span><button class="boton-rojo" data-joven="${datos.jovenes.indexOf(j)}" aria-label="Revisar las tareas de ${esc(alDerecho(j.nombre))}">Revisar</button></li>`).join("")}</ul>` : `<p>No hay tareas por revisar. Cuando un joven responda algo, aparecerá aquí.</p>`}</section>`;
    const bloque = (b) => {
      const x = js.filter((j) => j.barrio === b), sin = datos.jovenes.filter((j) => j.barrio === b && todos(j).length && !(j.con || []).length).length;
      return `<li><h3>Barrio ${esc(b)}</h3><p>${x.length ? cuantos(x.length, "joven trabajando", "jóvenes trabajando") : "Nadie trabajando todavía"}${sin ? `. ${cuantos(sin, "falta", "faltan")} por elegir` : ""}</p>
        ${x.length ? `<p>${librosDe(x).map((c) => `<b>${LIBROS[c]}:</b> ${pct(avance(x, c))} %`).join("<br>")}</p><button class="pm-link" data-ir="${esc(b)}">Ver jóvenes${revisar(x) ? ` (${revisar(x)} por revisar)` : ""}</button>` : ""}</li>`;
    };
    return `<section class="pm-tarjeta pm-quien"><div><h1>${estaca ? "Toda la estaca" : `Barrio ${esc(barrios[0] || "")}`}</h1><p><b>${esc(datos.nombre.charAt(0).toUpperCase() + datos.nombre.slice(1))}</b></p><p>Jóvenes en edad de graduación</p></div>
      <p class="pm-suave">Última actualización: ${datos.hora}<br><button class="pm-link" data-actualizar>Actualizar</button></p></section>
      ${js.length ? `<div class="pm-dos">${accesos}${estaca ? libros : tareas}</div>` : vacio}
      ${estaca ? `<h2>Barrios</h2><ul class="pm-barrios">${[...barrios].sort((a, b) => a.localeCompare(b, "es")).map(bloque).join("")}</ul>` : ""}`;
  }

  function hojaJovenes(js, barrios) {
    const lib = librosDe(js);
    const sel = (n, t, ops) => `<label>${t}<select name="${n}">${ops.map(([v, x]) => `<option value="${esc(v)}"${v === (n === "barrio" ? barrio : filtro.libro) ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
    return `<div class="pm-filtros">${barrios.length > 1 ? sel("barrio", "Barrio", [["", "Todos"], ...barrios.map((b) => [b, b])]) : ""}${sel("libro", "Libro", [["", "Todos"], ...lib.map((c) => [c, LIBROS[c]])])}<div id="pm-conteo" class="pm-conteo"></div></div>
      <input class="pm-buscar"${js.length < 10 ? " hidden" : ""} type="search" placeholder="Buscar nombres" aria-label="Buscar nombres" value="${esc(filtro.texto)}">
      <label class="pm-solo"><input type="checkbox"${filtro.revisar ? " checked" : ""}>Solo los que tienen tareas por revisar</label>
      <div id="pm-tabla"></div>`;
  }
  function escucharJovenes(js, barrios) {
    const dibujar = () => { tablaJovenes(js, barrios); };
    $$(".pm-filtros select").forEach((s) => s.addEventListener("change", () => { if (s.name === "barrio") barrio = s.value; else { filtro.libro = s.value; filtro.orden = "revisar"; filtro.baja = true; } dibujar(); }));
    $(".pm-buscar").addEventListener("input", (ev) => { filtro.texto = ev.target.value; dibujar(); });
    $(".pm-solo input").addEventListener("change", (ev) => { filtro.revisar = ev.target.checked; dibujar(); });
    dibujar();
  }
  function tablaJovenes(todosJs, barrios) {
    const c = filtro.libro, conBarrio = barrios.length > 1 && !barrio, lib = librosDe(todosJs);
    const base = todosJs.filter((j) => (!barrio || j.barrio === barrio) && (!c || debe(j, c))), porVer = (j) => c ? j.libros[c].pendientes : pendientes(j);
    $("#pm-conteo").innerHTML = ESTADOS.map((e) => [e, base.filter((j) => estadoJoven(j, c) === e).length]).filter(([e, n]) => n || e !== "No debe").map(([e, n]) => `<span>${e} <b>${n}</b></span>`).join("");
    const js = base.filter((j) => (!filtro.texto.trim() || llano(alDerecho(j.nombre)).includes(llano(filtro.texto.trim()))) && (!filtro.revisar || porVer(j)));
    const parte = (l) => l.debe ? l.clases / l.debe : 1;
    // Cada columna: clave, título, valor para ordenar, celda y clase
    const cols = [["estado", "Estado", (j) => ESTADOS.indexOf(estadoJoven(j, c)), (j) => `<td class="pm-ancha">${estadoJoven(j, c)}</td>`, "pm-ancha"],
      ...(conBarrio ? [["barrio", "Barrio", (j) => j.barrio, (j) => `<td class="pm-ancha">${esc(j.barrio)}</td>`, "pm-ancha"]] : []),
      ...(c ? [["clases", "Clases", (j) => parte(j.libros[c])], ["lectura", "Lectura"], ["ev1", "Eval. 1"], ["ev2", "Eval. 2"]]
        : lib.map((x) => [x, `<abbr title="${LIBROS[x]}">${CORTO[x]}</abbr>`, (j) => debe(j, x) ? parte(j.libros[x]) : -1, (j) => debe(j, x) ? `<td>${pct(avance([j], x))} %</td>` : `<td class="pm-req--no"><span aria-label="No lo debe">–</span></td>`])),
      ["revisar", "Tareas", porVer, (j) => `<td>${porVer(j) ? `<button class="pm-ver" data-joven="${datos.jovenes.indexOf(j)}" data-abre="${c}" data-tareas aria-label="Revisar ${cuantos(porVer(j), "tarea", "tareas")} de ${esc(alDerecho(j.nombre))}">Revisar <b>${porVer(j)}</b></button>` : (c ? j.libros[c].pasajes : codigos(j).some((x) => j.libros[x].pasajes)) ? "Al día" : `<span aria-label="Sin tareas todavía">–</span>`}</td>`],
      ...(c ? [["ultima", "Última vez", (j) => j.libros[c].ultima || 0, (j) => `<td class="pm-ancha">${j.libros[c].ultima ? new Date(j.libros[c].ultima).toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" }) : "–"}</td>`, "pm-ancha"]] : [])];
    const col = cols.find(([k]) => k === filtro.orden);
    js.sort((a, b) => { const x = col?.[2]?.(a), y = col?.[2]?.(b), d = !col ? 0 : typeof x === "string" ? x.localeCompare(y, "es") : x - y; return (col ? d || porNombre(a, b) * (filtro.baja ? -1 : 1) : porNombre(a, b)) * (filtro.baja ? -1 : 1); });
    const cab = (k, t, orden, clase = "") => `<th scope="col" class="${clase}"${k === filtro.orden ? ` aria-sort="${filtro.baja ? "descending" : "ascending"}"` : ""}>${orden ? `<button data-orden="${k}">${t}</button>` : t}</th>`;
    const fila = (j) => {
      const chico = [estadoJoven(j, c), conBarrio ? j.barrio : ""].filter(Boolean).map(esc).join(" · ");
      const medio = cols.map(([k, , , celda]) => celda ? celda(j) : k === "clases" ? celdas(j.libros[c]) : "").join(""); // celdas() trae clases, lectura y las dos evaluaciones
      return `<tr><th scope="row"><button class="pm-link" data-joven="${datos.jovenes.indexOf(j)}" data-abre="${c}">${esc(alDerecho(j.nombre))}</button><small class="pm-angosta">${chico}</small></th>${medio}</tr>`;
    };
    $("#pm-tabla").innerHTML = `<p class="pm-total"><span>${js.length === base.length ? cuantos(js.length, "joven", "jóvenes") : `${js.length} de ${cuantos(base.length, "joven", "jóvenes")}`}</span></p>
      ${js.length ? `<table class="pm-req pm-hoja"><thead><tr>${cab("nombre", "Nombre", true)}${cols.map(([k, t, v, , cl]) => cab(k, t, v, cl)).join("")}</tr></thead><tbody>${js.map(fila).join("")}</tbody></table>` : `<p>No hay jóvenes con ese filtro.</p>`}
      ${c ? CLAVE_REQ : `<p class="pm-suave">El porcentaje es lo recuperado de las clases que debe de cada libro. Elige un libro arriba para ver clases, lectura y evaluaciones.</p>`}`;
    $$("[data-orden]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.orden; filtro.baja = filtro.orden === k ? !filtro.baja : k === "revisar"; filtro.orden = k;
      tablaJovenes(todosJs, barrios); $(`[data-orden="${k}"]`).focus();
    }));
    $$("#pm-tabla [data-joven]").forEach((b) => b.addEventListener("click", () => { abre = b.dataset.abre; aTareas = "tareas" in b.dataset; location.hash = "joven-" + b.dataset.joven; }));
  }
  const CORTO = { LDM: "L. de Mormón", DYC: "D. y Conv.", AT: "A. Testam.", NT: "N. Testam." };

  /* ---------- Un joven, por libro ---------- */
  function mostrar() {
    if (!datos) return;
    pedido++;
    const m = location.hash.match(/^#joven-(\d+)$/), j = m && datos.jovenes[+m[1]];
    if (!j) return lista();
    actual = j;
    const cs = codigos(j);
    libro = cs.find((c) => c === abre) || cs.find((c) => j.libros[c].pendientes) || cs.find((c) => j.libros[c].pasajes) || cs[0] || "";
    abre = ""; solo = true; if (aTareas) parte = "respuestas";
    joven(); window.scrollTo(0, 0);
    if (aTareas) { $("#pm-resp").style.minHeight = "90vh"; $("#pm-libros").scrollIntoView({ behavior: "instant" }); } // el alto deja llegar hasta ahí aunque las respuestas aún estén cargando
    aTareas = false;
  }
  function joven() {
    const j = actual, cs = codigos(j), l = j.libros[libro];
    pintar(`${menu(vista === "elegir" ? "elegir" : "jovenes")}<button class="pm-link pm-volver" data-volver>‹ ${vista === "elegir" ? "Elegir jóvenes para trabajar" : hoja()}</button>
      <div class="pm-fijo"><h1>${esc(alDerecho(j.nombre))}</h1>${libro ? `<span>${LIBROS[libro]}</span>` : ""}</div><p class="pm-suave">Barrio ${esc(j.barrio)} · ${estadoJoven(j)} · Tareas ${j.con?.length ? "abiertas" : "cerradas"}</p>
      ${tabla(j) ? `<h2>Requisitos</h2><div id="pm-req">${tabla(j)}</div>${CLAVE_REQ}<h2>Por libro</h2>` : ""}
      ${cs.length ? `<div class="pm-tabs" id="pm-libros" role="tablist" aria-label="Libros">${cs.map((c) => `<button role="tab" data-libro="${c}" aria-selected="${c === libro}">${LIBROS[c]}${j.libros[c].pendientes ? ` (${j.libros[c].pendientes})` : ""}</button>`).join("")}</div>
      <div class="pm-datos"><span><b>${l.clases} de ${l.debe}</b> clases recuperadas</span>${l.lectura ? `<span>Lectura: ${esc(l.lectura.charAt(0).toLowerCase() + l.lectura.slice(1))}</span>` : ""}${l.ultima ? `<span>Última vez: ${fecha(l.ultima)}</span>` : ""}${l.final ? `<span><b>Ya envió el final</b></span>` : ""}</div>
      <div class="pm-seg" role="group" aria-label="Qué ver de este libro">${[["respuestas", "Respuestas"], ["clases", "Clases por dominio"]].map(([v, t]) => `<button data-parte="${v}" aria-pressed="${v === parte}">${t}</button>`).join("")}</div>
      <div id="pm-resp"></div>` : `<p>No debe nada de ningún libro.</p>`}`);
    escucharMenu();
    $("[data-volver]").addEventListener("click", () => { if (vista !== "elegir") vista = "jovenes"; location.hash = ""; });
    $$("[data-libro]").forEach((b) => b.addEventListener("click", () => { libro = b.dataset.libro; joven(); }));
    $$("[data-parte]").forEach((b) => b.addEventListener("click", () => { parte = b.dataset.parte; $$("[data-parte]").forEach((x) => x.setAttribute("aria-pressed", x === b)); parte === "clases" ? traerClases() : traer(); }));
    if (cs.length) parte === "clases" ? traerClases() : traer();
  }
  const ESTADO = { fue: ["✓", "Fue"], recuperada: ["✓", "Recuperada"], falto: ["✗", "Faltó"], nose: ["?", "No se sabe"] };
  async function traerClases() {
    const caja = $("#pm-resp"), yo = ++pedido, de = { joven: actual.nombre, barrio: actual.barrio, libro };
    caja.innerHTML = `<p class="pm-suave">Cargando sus clases…</p>`;
    let r = {}, p = {};
    try { [r, p] = await Promise.all([api("maestroClases", de), actual.libros[libro].pasajes ? api("maestroRespuestas", de) : { ok: true, filas: [] }]); } catch (e) { /* se avisa abajo */ }
    if (yo !== pedido) return;
    if (r.error === "sesion" || p.error === "sesion") return cerrar(MENSAJES.sesion);
    if (!r.ok || !p.ok) { caja.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`; $("button", caja).addEventListener("click", traerClases); return; }
    const pag = new Map(agrupar(p.filas).map((x) => [x.pasaje, x])), por = {}, repasos = [], otras = [];
    r.clases.forEach((x) => {
      const ds = dominiosDe(x.leccion, libro);
      ds.forEach((d) => (por[d] = por[d] || []).push(x));
      if (!ds.length) (/repaso|pr[aá]ctica|eval/i.test(x.leccion) ? repasos : otras).push(x);
    });
    const fila = (x) => {
      const [s, t] = ESTADO[x.estado], [d, m, a] = x.fecha.split("-"), nombre = esc(x.leccion.replace(/^(?![1-4] (?:Nefi|Samuel|Reyes|Cr[oó]nicas|Corintios|Tesalonicenses|Timoteo|Pedro|Juan)\b)(Lecc(i[oó]n)?\.? ?)?\d+:? \*?(?=[A-Za-zÁÉÍÓÚÑ1-4“])/, "").replace(/ \d{3}$/, ""));
      return `<li class="pm-clase pm-clase--${x.estado}"><b>${s} ${t}</b><span>${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">${nombre}</a>` : nombre}</span><small>${esc(a ? `${d}/${m}/${a.slice(2)}` : x.fecha)}</small></li>`;
    };
    const cuenta = (xs) => `fue o recuperó ${xs.filter((x) => x.estado === "fue" || x.estado === "recuperada").length} de ${xs.length}`;
    const otraUnidad = [...new Set(r.clases.filter((x) => x.estado === "nose").map((x) => x.sem))];
    const semestres = [...new Set(r.clases.map((x) => x.sem))].sort().map((x) => `${x.endsWith("-1") ? "primer" : "segundo"} semestre de ${x.slice(0, 4)}`);
    // Qué pasó con las clases de un pasaje, dicho completo
    const resumen = (d) => {
      const xs = por[d] || [], falto = xs.filter((x) => x.estado === "falto").length, nose = xs.filter((x) => x.estado === "nose").length;
      if (!xs.length) return `<b>No debe clases de este pasaje.</b> ${d} no aparece en la guía de clases del ${semestres.join(" ni del ")}, así que no faltó a ninguna.`;
      if (falto) return `<b>Faltó a ${xs.length === 1 ? "la única clase" : falto === xs.length ? `las ${falto} clases` : `${falto} de las ${xs.length} clases`} de este pasaje.</b>`;
      if (nose) return `<b>No se sabe a cuáles fue</b>, porque cursó ese semestre en otra unidad.`;
      return `<b>No debe clases de este pasaje.</b> ${xs.length === 1 ? "Fue a la única clase que hubo o la recuperó." : `Fue a las ${xs.length} clases que hubo o las recuperó.`}`;
    };
    const conFalta = (DOMINIOS[libro] || []).filter((d) => (por[d] || []).some((x) => x.estado === "falto"));
    const hechos = DOMINIOS[libro] ? DOMINIOS[libro].filter((d) => pag.has(d)).length : 0;
    const resto = (t, xs) => xs.length ? `<details class="pm-pasaje"><summary><span>${t}</span><span class="pm-etq">${cuenta(xs)}</span></summary><ul class="pm-clases pm-pasaje__cuerpo">${xs.map(fila).join("")}</ul></details>` : "";
    caja.innerHTML = `<p class="pm-suave">Aquí están los ${(DOMINIOS[libro] || []).length} pasajes del Dominio de la doctrina de este libro. En cada uno se ve a qué clases fue y a cuáles faltó${semestres.length ? ` en ${semestres.length > 1 ? "los semestres" : "el semestre"} que tiene que recuperar (${semestres.join(" y ")})` : ""}.</p>
      <p><b>Clases:</b> ${cuenta(r.clases)}.<br><b>Pasajes con clases que faltó:</b> ${conFalta.length ? `${conFalta.length} de ${DOMINIOS[libro].length}${conFalta.length === DOMINIOS[libro].length ? "" : ` (números ${conFalta.map((d) => DOMINIOS[libro].indexOf(d) + 1).join(", ")})`}` : "ninguno"}.<br><b>Pasajes que ya trabajó en la página:</b> ${hechos} de ${(DOMINIOS[libro] || []).length}.</p>
      ${otraUnidad.length ? `<p class="pm-suave">El ${otraUnidad.join(" y el ")} lo cursó en otra unidad: se sabe cuántas clases le faltan, pero no cuáles.</p>` : ""}
      ${(DOMINIOS[libro] || []).map((d, i) => {
        const x = pag.get(d), [c, t] = x ? estadoDe(x) : ["", "Sin hacer"];
        return `<div class="pm-dom"><div class="pm-dom__cab"><b>${i + 1}. ${d}</b><span class="pm-etq${c ? " pm-etq--" + c : ""}">Tarea en la página: ${t.toLowerCase()}</span></div><p class="pm-dom__que">${resumen(d)}</p>${por[d] ? `<ul class="pm-clases">${por[d].map(fila).join("")}</ul>` : ""}</div>`;
      }).join("")}
      <h2>Clases que no son de un dominio</h2>${resto("Repasos, prácticas y evaluaciones", repasos)}${resto("Otras clases del libro", otras)}`;
  }
  async function traer() {
    const caja = $("#pm-resp"), yo = ++pedido;
    if (!actual.libros[libro].pasajes) { caja.innerHTML = `<p>Todavía no ha respondido nada de este libro.</p>`; return; }
    caja.innerHTML = `<p class="pm-suave">Cargando sus respuestas…</p>`;
    let r;
    try { r = await api("maestroRespuestas", { joven: actual.nombre, barrio: actual.barrio, libro }); } catch (e) { r = {}; }
    if (yo !== pedido) return; // ya cambió de joven o de libro
    if (r.error === "sesion") return cerrar(MENSAJES.sesion);
    if (!r.ok) { caja.innerHTML = `<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`; $("button", caja).addEventListener("click", traer); return; }
    grupos(caja, agrupar(r.filas), r.leido);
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
      x.eval = +x.semana > 4 || /^Eval/.test(x.pasaje);
      return x;
    }).sort((a, b) => a.eval - b.eval || (+a.semana || 0) - (+b.semana || 0) || (+a.dia || 9) - (+b.dia || 9) || a.pasaje.localeCompare(b.pasaje, "es", { numeric: true }));
  }
  const estadoDe = (x) => x.cambio ? ["falta", "Hay algo nuevo"] : x.pendiente ? ["falta", "Por revisar"] : x.completar ? ["completar", "Por completar"] : ["lista", "Revisado"];
  function grupos(caja, gs, leido) {
    const faltan = gs.filter((x) => x.pendiente).length;
    if (!faltan) solo = false;
    const ver = solo ? gs.filter((x) => x.pendiente) : gs;
    let titulo = "";
    caja.innerHTML = `<div class="pm-filtro" role="group" aria-label="Qué mostrar"><button data-solo="1" aria-pressed="${solo}">Por revisar (${faltan})</button><button data-solo="" aria-pressed="${!solo}">Todo (${gs.length})</button></div>` +
      ver.map((x) => {
        const t = x.eval ? "Evaluaciones" : +x.semana ? "Semana " + x.semana : "Otras respuestas", h = t !== titulo ? `<h2>${t}</h2>` : "";
        titulo = t;
        return h + tarjeta(x, gs.indexOf(x));
      }).join("");
    $$("[data-solo]", caja).forEach((b) => b.addEventListener("click", () => { solo = !!b.dataset.solo; grupos(caja, gs, leido); }));
    $$(".pm-pasaje", caja).forEach((el) => {
      const x = gs[+el.dataset.g];
      $("textarea", el).addEventListener("input", (ev) => { x.comentario = ev.target.value; }); // no se pierde al cambiar el filtro
      $$("[data-nota]", el).forEach((b) => b.addEventListener("click", () => marcar(el, x, b.dataset.nota, leido)));
      $$("[data-doc]", el).forEach((b) => b.addEventListener("click", () => abrirDoc(b)));
    });
  }
  function tarjeta(x, i) {
    const [clase, texto] = estadoDe(x), docs = x.filas.filter((f) => f.archivo);
    const resp = x.filas.filter((f) => !f.archivo).map((f) => {
      if (/-diario$/.test(f.id)) return `<p class="pm-suave">${docs.length ? "Lo hizo en su diario o en audio." : "Dijo que lo hizo en su diario, pero no ha subido foto ni audio."}</p>`;
      const p = f.pregunta.startsWith(x.pasaje + " · ") ? f.pregunta.slice(x.pasaje.length + 3) : f.pregunta;
      return `<div class="pm-resp"><p class="pm-resp__p">${esc(p)}</p><p class="pm-resp__r">${esc(f.respuesta)}</p></div>`;
    }).join("");
    return `<details class="pm-pasaje" data-g="${i}"${x.pendiente ? " open" : ""}><summary><span>${esc(x.pasaje)}</span><span class="pm-etq pm-etq--${clase}">${texto}</span></summary>
      <div class="pm-pasaje__cuerpo">${resp}
      ${docs.map((f, n) => `<div class="pm-doc"><button class="boton-borde" data-doc="${esc(f.id)}">${f.archivo === "foto" ? "Ver foto" : "Escuchar audio"}${docs.filter((o) => o.archivo === f.archivo).length > 1 ? " " + (docs.slice(0, n).filter((o) => o.archivo === f.archivo).length + 1) : ""}</button> <span class="pm-suave">Enviado el ${fecha(f.fecha)}</span></div>`).join("")}
      <label>Comentario (opcional)<textarea maxlength="2000">${esc(x.comentario)}</textarea></label>
      <div class="pm-botones"><button class="boton-rojo" data-nota="Revisada">Marcar como revisado</button><button class="boton-borde" data-nota="Por completar">Le falta completar</button></div>
      <p class="pm-error" role="alert"></p></div></details>`;
  }
  async function marcar(el, x, nota, leido) {
    const bs = $$("[data-nota]", el), e = $(".pm-error", el), l = actual.libros[libro];
    const comentario = $("textarea", el).value.trim();
    bs.forEach((b) => { b.disabled = true; }); e.textContent = "";
    let r;
    try { r = await api("maestroRevisar", { ids: x.filas.map((f) => f.id), nota, comentario, leido }); } catch (y) { r = {}; }
    bs.forEach((b) => { b.disabled = false; });
    if (!r.ok) { e.textContent = r.error === "sesion" ? "No se guardó porque se cerró tu entrada. Copia tu comentario, recarga la página y vuelve a entrar." : "No se guardó. Revisa tu internet e inténtalo de nuevo."; return; }
    if (x.pendiente) l.pendientes = Math.max(0, l.pendientes - 1);
    x.pendiente = x.cambio = false; x.completar = nota === "Por completar"; x.comentario = comentario;
    x.filas.forEach((f) => { f.pendiente = false; f.nota = nota; });
    const ev = String(x.filas[0].id).match(/\|eval([12])-/);
    if (ev) { l.evs[ev[1]] = nota === "Revisada" ? "revisada" : "completar"; const q = $("#pm-req"); if (q) q.innerHTML = tabla(actual); }
    if (!el.isConnected) return;
    const [clase, texto] = estadoDe(x), et = $(".pm-etq", el);
    et.className = "pm-etq pm-etq--" + clase; et.textContent = texto; el.open = false;
    const n = $$(".pm-pasaje .pm-etq--falta").length, f1 = $('[data-solo="1"]'), tab = $(`[data-libro="${libro}"]`);
    if (f1) f1.textContent = `Por revisar (${l.pendientes})`;
    if (tab) tab.textContent = LIBROS[libro] + (l.pendientes ? ` (${l.pendientes})` : "");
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

  window.addEventListener("hashchange", mostrar);
  if (EJEMPLO) {
    const s = document.createElement("script"); s.src = "maestros-ejemplo.js?v=20261227n"; s.onload = cargar; document.body.appendChild(s);
  } else if (sesion) cargar(); else entrada();
})();
