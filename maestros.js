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
  let datos = null, barrio = "", actual = null, libro = "", solo = true, urls = [], pedido = 0;

  async function api(accion, cuerpo = {}) {
    if (EJEMPLO) return window.EJEMPLO_MAESTROS(accion, cuerpo);
    const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ accion, sesion, ...cuerpo }) });
    return r.json();
  }
  const MENSAJES = {
    clave: "El nombre o la clave no están bien. Revísalos e inténtalo de nuevo.",
    bloqueado: "Hubo muchos intentos con ese nombre. Espera 15 minutos y prueba otra vez.",
    sesion: "Pasó mucho rato y se cerró tu entrada. Vuelve a escribir tu nombre y tu clave."
  };
  const SIN_RED = "No se pudo conectar. Revisa tu internet e inténtalo de nuevo.";
  const aviso = EJEMPLO ? `<p class="pm-ejemplo"><b>Ejemplo.</b> Los jóvenes y las respuestas son inventados. Lo que marques aquí no se guarda.</p>` : "";
  function pintar(html) {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    raiz.innerHTML = aviso + html;
  }
  function cerrar(mensaje) { sesion = ""; datos = actual = null; sessionStorage.removeItem(KSES); entrada(mensaje); }

  /* ---------- Entrada ---------- */
  function entrada(mensaje = "") {
    pintar(`<form class="pm-entrada"><h1>Panel de maestros</h1>
      <p class="pm-suave">Aquí ves lo que respondió cada joven de tu barrio.</p>
      <label>Nombre<input name="nombre" autocomplete="username" required></label>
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
        const r = await api("maestroEntrar", { nombre: f.nombre.value.trim(), clave: f.clave.value });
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
      datos = r; mostrar();
    } catch (e) { reintentar(cargar); }
  }
  function reintentar(fn) {
    pintar(`<p class="pm-error" role="alert">${SIN_RED}</p><button class="boton-borde">Intentar de nuevo</button>`);
    $("button").addEventListener("click", fn);
  }

  /* ---------- Lista de jóvenes ---------- */
  const codigos = (j) => Object.keys(LIBROS).filter((c) => j.libros[c] && (j.libros[c].debe || j.libros[c].pasajes));
  const pendientes = (j) => codigos(j).reduce((n, c) => n + j.libros[c].pendientes, 0);
  const etiqueta = (j) => {
    const p = pendientes(j), hay = codigos(j).some((c) => j.libros[c].pasajes);
    return p ? `<span class="pm-etq pm-etq--falta">${p} por revisar</span>` : hay ? `<span class="pm-etq pm-etq--lista">Todo revisado</span>` : `<span class="pm-etq">Sin respuestas</span>`;
  };
  const barra = (l) => `<span class="pm-barra"><i style="width:${l.debe ? Math.min(100, Math.round(l.clases / l.debe * 100)) : 0}%"></i></span>`;
  function lista() {
    actual = null;
    const barrios = [...new Set(datos.jovenes.map((j) => j.barrio))];
    if (barrio && !barrios.includes(barrio)) barrio = "";
    const js = datos.jovenes.filter((j) => !barrio || j.barrio === barrio)
      .sort((a, b) => pendientes(b) - pendientes(a) || a.nombre.localeCompare(b.nombre, "es"));
    const total = js.reduce((n, j) => n + pendientes(j), 0);
    pintar(`<div class="pm-arriba"><h1>Hola, ${esc(datos.nombre)}</h1><button class="pm-link" data-salir>Salir</button></div>
      <p class="pm-suave">${barrios.length === 1 ? `Barrio ${esc(barrios[0])}. ` : ""}${cuantos(js.length, "joven", "jóvenes")}, ${cuantos(total, "pasaje", "pasajes")} por revisar.</p>
      ${barrios.length > 1 ? `<div class="pm-filtro" role="group" aria-label="Barrio">${["", ...barrios].map((b) => `<button data-barrio="${esc(b)}" aria-pressed="${b === barrio}">${esc(b || "Todos")}</button>`).join("")}</div>` : ""}
      <ul class="pm-lista">${js.map((j) => `<li><button class="pm-joven" data-joven="${datos.jovenes.indexOf(j)}">
        <span class="pm-joven__cab"><b>${esc(alDerecho(j.nombre))}${barrios.length > 1 ? `<small>${esc(j.barrio)}</small>` : ""}</b>${etiqueta(j)}</span>
        ${codigos(j).map((c) => `<span class="pm-libro"><span>${LIBROS[c]}</span>${barra(j.libros[c])}<span>${j.libros[c].clases} de ${j.libros[c].debe}</span></span>`).join("") || `<small>No debe clases</small>`}
      </button></li>`).join("")}</ul>
      ${js.length ? `<p class="pm-suave">Los números son las clases recuperadas de las que debe en cada libro.</p>` : `<p>No hay jóvenes para mostrar.</p>`}`);
    $("[data-salir]").addEventListener("click", () => { if (!EJEMPLO) api("maestroSalir").catch(() => {}); if (EJEMPLO) return entrada(); cerrar(); });
    $$("[data-barrio]").forEach((b) => b.addEventListener("click", () => { barrio = b.dataset.barrio; lista(); }));
    $$("[data-joven]").forEach((b) => b.addEventListener("click", () => { location.hash = "joven-" + b.dataset.joven; }));
  }

  /* ---------- Un joven, por libro ---------- */
  function mostrar() {
    if (!datos) return;
    pedido++;
    const m = location.hash.match(/^#joven-(\d+)$/), j = m && datos.jovenes[+m[1]];
    if (!j) return lista();
    actual = j;
    const cs = codigos(j);
    libro = cs.find((c) => j.libros[c].pendientes) || cs.find((c) => j.libros[c].pasajes) || cs[0] || "";
    solo = true;
    joven(); window.scrollTo(0, 0);
  }
  function joven() {
    const j = actual, cs = codigos(j), l = j.libros[libro];
    pintar(`<button class="pm-link" data-volver>← Todos los jóvenes</button>
      <h1>${esc(alDerecho(j.nombre))}</h1><p class="pm-suave">Barrio ${esc(j.barrio)}</p>
      ${cs.length ? `<div class="pm-tabs" role="tablist" aria-label="Libros">${cs.map((c) => `<button role="tab" data-libro="${c}" aria-selected="${c === libro}">${LIBROS[c]}${j.libros[c].pendientes ? ` (${j.libros[c].pendientes})` : ""}</button>`).join("")}</div>
      <div class="pm-datos"><span><b>${l.clases} de ${l.debe}</b> clases recuperadas</span>${l.lectura ? `<span>Lectura: ${esc(l.lectura.charAt(0).toLowerCase() + l.lectura.slice(1))}</span>` : ""}${l.ultima ? `<span>Última vez: ${fecha(l.ultima)}</span>` : ""}${l.final ? `<span><b>Ya envió el final</b></span>` : ""}</div>
      <div id="pm-resp"></div>` : `<p>No debe clases de ningún libro.</p>`}`);
    $("[data-volver]").addEventListener("click", () => { location.hash = ""; });
    $$("[data-libro]").forEach((b) => b.addEventListener("click", () => { libro = b.dataset.libro; joven(); }));
    if (cs.length) traer();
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
    const s = document.createElement("script"); s.src = "maestros-ejemplo.js?v=20261227a"; s.onload = cargar; document.body.appendChild(s);
  } else if (sesion) cargar(); else entrada();
})();
