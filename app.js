/* ============================================================
   Recuperación de Seminario en línea · lógica de la página
   (mismo modelo que la capacitación en línea de PFJ)
   - Carga el contenido (datos.json y, si está conectado, el panel de Google Sheets)
   - Videos y fotos editables desde el panel
   - Registro del consejero con sesión y estaca en lista
   - Módulos, secciones completadas y repasos de alternativas
   - Envío de avances y respuestas a la planilla (Apps Script)
   ============================================================ */

const CONFIG = {
  // URL del Apps Script publicado como aplicación web (termina en /exec).
  // Mientras esté vacía, todo se guarda solo en el dispositivo.
  ENDPOINT: "https://script.google.com/macros/s/AKfycbypZ7tE8Ldmd-Umi1ZrmEOsA6CKqILwZ8QRbHNXbuuIn77Xoad4OoVaZSm_u68-OSU/exec",
  // Cada página dice qué libro es: <body data-capacitacion="LDM">.
  CAPACITACION: document.body.dataset.capacitacion || "LDM"
};

const CLAVE = "seminario-rec-" + CONFIG.CAPACITACION;
const LIBROS = ["LDM", "DYC", "AT", "NT"];
// (Agu, 27 dic) Todas las tareas partieron de cero: lo guardado antes en este aparato eran pruebas.
// Es el mismo valor que REINICIO en el código de la planilla.
const REINICIO = "2026-12-27";
// Un supervisor mira la página como la ve el joven (Agu, 28 dic): todo queda en esta pestaña y nada se guarda en la planilla
const VISTA = !!sessionStorage.getItem("seminario-vista"), ALMACEN = VISTA ? sessionStorage : localStorage;
if (ALMACEN.getItem("seminario-reinicio") !== REINICIO) {
  Object.keys(ALMACEN).filter((k) => k.startsWith("seminario-rec-")).forEach((k) => ALMACEN.removeItem(k));
  ALMACEN.setItem("seminario-reinicio", REINICIO);
}
// (Agu, 27 dic) Cambiar de nombre: el avance de cada joven se guarda aparte en el aparato
// ("seminario-rec-<LIBRO>@<nombre>") para que no pase a otro joven ni se pierda lo que no alcanzó a subir.
const nombreClave = (n) => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ");
const claveRespaldo = (libro, nombre) => "seminario-rec-" + libro + "@" + nombreClave(nombre);
function archivarTodo() {
  for (const b of LIBROS) {
    const k = "seminario-rec-" + b, raw = ALMACEN.getItem(k);
    if (!raw) continue;
    try { const e = JSON.parse(raw), c = e.consejero; if (c && c.nombre && !c.estaca && nombreClave(c.nombre) !== "estaca") ALMACEN.setItem(claveRespaldo(b, c.nombre), raw); } catch (e) { /* nada */ }
    ALMACEN.removeItem(k);
  }
}
function respaldoDe(libro, nombre) { try { return JSON.parse(ALMACEN.getItem(claveRespaldo(libro, nombre)) || "null"); } catch (e) { return null; } }
// (Agu, 28 dic) Portal estudiantes: el joven entra una vez en portal.html y aquí ya se sabe quién es.
// Sin haber entrado, un libro lo lleva a la entrada y después lo trae de vuelta.
const K_SESION = "seminario-portal";
const SES = (() => { try { return JSON.parse(ALMACEN.getItem(K_SESION) || "null"); } catch (e) { return null; } })();
const PAGINA = location.pathname.split("/").pop() || "index.html";
const ES_LIBRO = !!document.body.dataset.capacitacion;
function pedirEntrada(salio) {
  document.documentElement.style.visibility = "hidden";
  location.replace("portal.html?ir=" + encodeURIComponent(PAGINA) + (salio ? "&salio=1" : ""));
}
if (window.IDIOMA_CAMBIA) throw new Error("Cambiando de idioma"); // portal.js ya va a la otra versión
if (ES_LIBRO && !SES) { pedirEntrada(); throw new Error("Falta entrar por el portal"); } // no sigue cargando el libro
if (SES) for (const b of LIBROS) {
  // Lo que haya en el aparato de otro joven se guarda aparte
  let c = null;
  try { c = JSON.parse(ALMACEN.getItem("seminario-rec-" + b) || "{}").consejero; } catch (e) { /* nada */ }
  if (c && nombreClave(c.nombre) !== nombreClave(SES.nombre)) { archivarTodo(); break; }
}
const estado = JSON.parse(ALMACEN.getItem(CLAVE) || "{}");
if (ES_LIBRO && !estado.consejero) {
  Object.assign(estado, respaldoDe(CONFIG.CAPACITACION, SES.nombre) || {});
  estado.consejero = { nombre: SES.nombre, barrio: SES.barrio || "" };
  if (SES.estaca) Object.assign(estado, { consejero: { nombre: "Estaca", barrio: "", estaca: true }, plan: null, introAbierta: true });
  else estado._heredado = true; // falta traer de la planilla lo que ya hizo en este libro
}
estado.secciones ||= {}; estado.repasos ||= {}; estado.bailes ||= []; estado.respuestas ||= {};
if (ES_LIBRO) ALMACEN.setItem(CLAVE, JSON.stringify(estado));
// (Agu, 28 dic) Tres idiomas (francés, 29 dic): portal.js pone el selector y lleva a la versión que toca. Todas tienen los mismos ids y guardan
// en el mismo lugar, así lo respondido en una se ve en la otra; a la planilla todo llega en español. Los textos de aquí los traducen pt.js, fr.js y en.js.
const sinTildes = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
const OTRO_IDIOMA = !!document.body.dataset.idioma; // portugués o francés
// Título en español de una sección o semana (así llega a la planilla y al panel)
const tituloEs = (h) => (h ? h.dataset.es || h.textContent : "").trim();
// Las preguntas de cada semana usan "LDM-1", "LDM-2"…
const etiquetaModulo = (n) => `${CONFIG.CAPACITACION}-${n}`;
const capDePregunta = (q) => { const m = String(q.modulo).match(/^([A-Z]+)-/); return m ? m[1] : "LDM"; };
const guardar = () => ALMACEN.setItem(CLAVE, JSON.stringify(estado));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// (Agu, 20 dic) Modo "Estaca": quien escribe "Estaca" como nombre puede revisar cualquier libro y semana,
// sin plan personal y sin guardar nada en la planilla.
const esEstaca = () => !!(estado.consejero && (estado.consejero.estaca || sinTildes(estado.consejero.nombre) === "estaca"));
let DATOS = { estacas: {}, videos: [], fotos: [], infoSesiones: [], preguntas: [], modulos: [] };

/* ---------- Contenido ---------- */
async function cargarDatos() {
  try { DATOS = { ...DATOS, ...(await fetch(document.body.dataset.datos || "datos.json", { cache: "no-cache" }).then((r) => r.json())) }; } catch (e) { /* sin datos por defecto */ }
  if (!CONFIG.ENDPOINT) return;
  try {
    const r = await fetch(CONFIG.ENDPOINT + "?accion=contenido").then((x) => x.json());
    if (r && r.ok && r.datos) {
      Object.entries(r.datos).forEach(([k, v]) => {
        const vacio = v == null || (Array.isArray(v) ? !v.length : typeof v === "object" && !Object.keys(v).length);
        if (vacio) return;
        if (k === "videos" && OTRO_IDIOMA) return; // los del panel están en español
        if (k === "videos") {
          // Lo del panel manda; los videos nuevos que aún no están en el panel se toman de datos.json
          const enPanel = new Set(v.map((x) => x.clave));
          DATOS.videos = [...v, ...DATOS.videos.filter((x) => !enPanel.has(x.clave))];
        } else if (k === "preguntas") {
          // El panel reemplaza las preguntas de cada capacitación que tenga escritas allí, sin borrar las demás
          const caps = new Set(v.map(capDePregunta));
          DATOS.preguntas = [...v, ...DATOS.preguntas.filter((q) => !caps.has(capDePregunta(q)))];
        } else DATOS[k] = v;
      });
    }
  } catch (e) { /* si el panel no responde, se usa datos.json */ }
}

/* ---------- Envío a la planilla ---------- */
function enviar(tipo, datos) {
  if (!CONFIG.ENDPOINT || !estado.consejero || esEstaca()) return;
  const cuerpo = { tipo, capacitacion: CONFIG.CAPACITACION, fecha: new Date().toISOString(), ...estado.consejero, ...datos };
  // text/plain evita la verificación CORS; Apps Script lo recibe igual en e.postData.contents
  fetch(CONFIG.ENDPOINT, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(cuerpo) }).catch(() => {});
}

/* ---------- Videos y fotos ---------- */
function urlVideo(u) {
  u = String(u || "").trim();
  let m = u.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`;
  m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{20,})/);
  if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return `https://player.vimeo.com/video/${m[1]}`;
  return "";
}
function urlFoto(u) {
  u = String(u || "").trim();
  const m = u.match(/drive\.google\.com\/.*(?:\/d\/|[?&]id=)([\w-]{20,})/);
  if (m) return `https://lh3.googleusercontent.com/d/${m[1]}`;
  return /^https:\/\//.test(u) ? u : "";
}
function videoPara(clave) {
  const ses = estado.consejero?.sesion || "";
  const vs = DATOS.videos.filter((v) => v.clave === clave && v.enlace);
  return vs.find((v) => v.sesion && v.sesion === ses) || vs.find((v) => !v.sesion);
}
// Como en la página de la Iglesia: primero se ve la portada con el título; al hacer clic, aparece el video.
function abrirVideo(cont) {
  if (cont.dataset.mp4 && !$(".video__marco", cont)) {
    const div = document.createElement("div");
    div.className = "video__marco";
    const vid = document.createElement("video");
    vid.controls = true; vid.autoplay = true; vid.playsInline = true; vid.preload = "auto";
    vid.poster = cont.dataset.miniatura || ""; vid.src = cont.dataset.mp4;
    if (cont.dataset.ini) { vid.dataset.ini = cont.dataset.ini; vid.dataset.fin = cont.dataset.fin; vid.src += "#t=" + cont.dataset.ini + "," + cont.dataset.fin; }
    vid.title = cont.dataset.titulo || "Video";
    // Si el video no carga (sin internet o bloqueado), se ofrece abrirlo en la Biblioteca del Evangelio.
    vid.addEventListener("error", () => {
      div.innerHTML = `<div class="video__error">No se pudo cargar el video aquí. <a href="${esc(cont.dataset.enlace)}" target="_blank" rel="noopener">Ábrelo en la Biblioteca del Evangelio</a>.</div>`;
    });
    div.appendChild(vid);
    cont.insertBefore(div, cont.firstChild);
    const poster = $(".poster", cont);
    if (poster) poster.hidden = true;
    return;
  }
  const src = cont.dataset.src;
  if (!src || $(".video__marco", cont)) return;
  const conPlay = src.includes("youtube") ? src + "&autoplay=1" : src.includes("vimeo") ? src + "?autoplay=1" : src;
  const div = document.createElement("div");
  div.className = "video__marco";
  div.innerHTML = `<iframe src="${esc(conPlay)}" title="${esc(cont.dataset.titulo || "Video")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
  cont.insertBefore(div, cont.firstChild);
  const poster = $(".poster", cont);
  if (poster) poster.hidden = true;
}
function pintarVideos() {
  $$(".video[data-video]").forEach((cont) => {
    const v = videoPara(cont.dataset.video);
    const src = (v && urlVideo(v.enlace)) || "";
    const poster = $(".poster", cont);
    if (cont.dataset.src === src && src) return; // ya está listo (o abierto)
    $(".video__marco", cont)?.remove();
    cont.dataset.src = src; cont.dataset.titulo = v?.titulo || "";
    if (poster) poster.hidden = false;
    // Videos de la Iglesia con archivo mp4: se ven aquí mismo, con su miniatura en máxima calidad.
    if (v && v.mp4 && poster) {
      if (cont.dataset.mp4 === v.mp4) return;
      cont.dataset.mp4 = v.mp4; cont.dataset.miniatura = v.miniatura || ""; cont.dataset.enlace = v.enlace || ""; if (v.ini != null) { cont.dataset.ini = v.ini; cont.dataset.fin = v.fin; }
      cont.dataset.titulo = v.titulo || "";
      const vieja = $(".poster__img", poster);
      if (vieja) vieja.parentNode.removeChild(vieja);
      if (v.miniatura) {
        const img = document.createElement("img");
        img.className = "poster__img"; img.src = v.miniatura; img.alt = ""; img.loading = "lazy";
        img.referrerPolicy = "no-referrer";
        img.onerror = () => { img.parentNode && img.parentNode.removeChild(img); poster.classList.remove("poster--foto"); };
        poster.insertBefore(img, poster.firstChild);
        poster.classList.add("poster--foto");
      }
      const pie = $(".video__pie span", cont);
      if (pie) pie.innerHTML = `${esc(v.titulo)} · <a href="${esc(v.enlace)}" target="_blank" rel="noopener">Ver en la Biblioteca del Evangelio</a>`;
      cont.classList.remove("video--pendiente");
      if (!poster.dataset.clic) { poster.dataset.clic = "1"; poster.addEventListener("click", () => abrirVideo(cont)); }
      return;
    }
    // Videos de la Biblioteca del Evangelio: no se pueden incrustar, así que la portada abre el video en otra pestaña.
    const enlace = !src && v && /^https:\/\/www\.churchofjesuschrist\.org\//.test(v.enlace) ? v.enlace : "";
    $(".poster__enlace", cont)?.remove();
    if (enlace && poster) {
      const a = document.createElement("a");
      a.className = "poster__enlace"; a.href = enlace; a.target = "_blank"; a.rel = "noopener";
      a.setAttribute("aria-label", "Ver el video: " + (v.titulo || ""));
      poster.appendChild(a);
      const pie = $(".video__pie span", cont);
      if (pie) pie.textContent = v.titulo + " · Se abre en la Biblioteca del Evangelio.";
    }
    cont.classList.toggle("video--pendiente", !src && !enlace);
    if (poster && !poster.dataset.clic) {
      poster.dataset.clic = "1";
      poster.addEventListener("click", () => abrirVideo(cont));
    }
  });
}
function pintarStaff() {
  const cont = $("#staff-sesion");
  if (!cont) return;
  const ses = estado.consejero?.sesion;
  const fotos = DATOS.fotos.filter((f) => ses && f.sesion === ses && (f.nombre || f.foto));
  if (!fotos.length) return; // se queda la lista de cargos
  cont.innerHTML = `<div class="staff__grilla">` + fotos.map((f) => {
    const src = urlFoto(f.foto);
    return `<figure class="staff__ficha">${src ? `<img src="${esc(src)}" alt="${esc(f.nombre)}" loading="lazy" referrerpolicy="no-referrer">` : `<div class="staff__sinfoto"></div>`}<figcaption><b>${esc(f.nombre)}</b><span>${esc(f.cargo)}</span></figcaption></figure>`;
  }).join("") + `</div>`;
}
function pintarInfoSesion() {
  const ses = estado.consejero?.sesion;
  const info = DATOS.infoSesiones.find((i) => ses && i.sesion === ses) || {};
  const enlace = (u, t) => (/^https:\/\//.test(u || "") ? `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : "");
  $$("[data-info-sesion]").forEach((cont) => {
    if (cont.dataset.infoSesion === "contacto") {
      const links = [enlace(info.whatsapp, "Grupo de WhatsApp de tu sesión"), enlace(info.classroom, "Classroom de tu sesión")].filter(Boolean);
      cont.innerHTML = ses && links.length ? `<p><b>Únete:</b> ${links.join(" · ")}</p>` : "";
    } else {
      const lugar = /^https:\/\//.test(info.lugar || "") ? enlace(info.lugar, "Entrar a la reunión en línea") : esc(info.lugar || "");
      cont.innerHTML = info.recuperativa || info.lugar
        ? `<div class="aviso"><b>Tu sesión recuperativa${ses ? " (" + esc(ses) + ")" : ""}:</b><br>${info.recuperativa ? "Fecha: " + esc(info.recuperativa) + "<br>" : ""}${lugar ? "Lugar: " + lugar : ""}</div>`
        : `<div class="aviso">Los coordinadores de tu sesión te avisarán la fecha y el lugar de la sesión recuperativa.</div>`;
    }
  });
}
function pintarSegunSesion() { pintarVideos(); pintarStaff(); pintarInfoSesion(); }

function pedirRegistro() {
  if (estado.consejero) return true;
  alert("Antes de continuar, completa tus datos al inicio de la página para que tu avance quede guardado.");
  $("#registro")?.scrollIntoView({ behavior: "smooth", block: "center" });
  return false;
}

/* ---------- Módulos ---------- */
const modulos = () => $$(".modulo");
function moduloDe(el) { return el?.closest(".modulo"); }
function activarModulo(n, destino) {
  modulos().forEach((m) => m.classList.toggle("activo", m.dataset.modulo === String(n)));
  $$(".indice-modulos .modbtn").forEach((b) => b.classList.toggle("activo", b.dataset.modulo === String(n)));
  const el = destino || $(`#modulo-${n}`);
  // salto directo (no suave): al cambiar de módulo cambia el alto de la página y un desplazamiento suave queda corrido
  if (el) setTimeout(() => el.scrollIntoView({ behavior: "instant", block: "start" }), 0);
}
function irAHash(desplazar) {
  const id = decodeURIComponent(location.hash.slice(1));
  const el = id && document.getElementById(id);
  const mod = el && (el.classList.contains("modulo") ? el : moduloDe(el));
  if (mod) activarModulo(mod.dataset.modulo, desplazar ? el : null);
  else if (!$(".modulo.activo")) {
    // primer módulo sin terminar
    const pendiente = modulos().find((m) => $$("[data-seccion]", m).some((s) => !estado.secciones[s.id]));
    modulos().forEach((m) => m.classList.toggle("activo", m === (pendiente || modulos()[0])));
    const act = $(".modulo.activo");
    $$(".indice-modulos .modbtn").forEach((b) => b.classList.toggle("activo", b.dataset.modulo === act?.dataset.modulo));
  }
}
function iniciarModulos() {
  const indice = $("#indice-modulos");
  if (!indice) return;
  indice.innerHTML = modulos().map((m) => {
    const n = m.dataset.modulo, titulo = $(".modulo__cabecera h2", m).textContent;
    return `<a class="modbtn" href="#modulo-${n}" data-modulo="${n}"><span class="modbtn__n">Semana ${n}</span><span class="modbtn__t">${esc(titulo)}</span><span class="modbtn__p"></span></a>`;
  }).join("");
  modulos().forEach((m, i) => {
    const nav = $(".modulo__nav", m), lista = modulos();
    const ant = lista[i - 1], sig = lista[i + 1];
    // Desde cualquier módulo se puede saltar directo a "Terminar la capacitación"
    const alFinal = sig && $("#finalizar") ? `<a class="boton-borde" href="#finalizar">Ir al final ⇥</a>` : "";
    // y volver al inicio (Módulo 1). En el módulo 2 no hace falta: "← Módulo 1" ya lleva ahí.
    const alInicio = i >= 2 ? `<a class="boton-borde" href="#modulo-${lista[0].dataset.modulo}">⇤ Ir al inicio</a>` : "";
    nav.innerHTML = (ant ? `<span class="modulo__nav-izq">${alInicio}<a class="boton-borde" href="#modulo-${ant.dataset.modulo}">← Semana ${ant.dataset.modulo}</a></span>` : `<span></span>`) +
      (sig ? `<span class="modulo__nav-der">${alFinal}<a class="boton-rojo" href="#modulo-${sig.dataset.modulo}">Siguiente: Semana ${sig.dataset.modulo} →</a></span>` : `<span></span>`);
  });
  window.addEventListener("hashchange", () => irAHash(true));
  irAHash(!!location.hash);
}

/* ---------- Secciones completadas ---------- */
function actualizarProgreso() {
  const secciones = $$("[data-seccion]");
  if (!secciones.length) return;
  let n = 0;
  secciones.forEach((s) => {
    const hecho = !!estado.secciones[s.id];
    $(".completar:not(.casilla) input", s).checked = hecho;
    if (hecho) n++;
  });
  modulos().forEach((m) => {
    const ss = $$("[data-seccion]", m), h = ss.filter((s) => estado.secciones[s.id]).length;
    const b = $(`.modbtn[data-modulo="${m.dataset.modulo}"]`);
    if (b) { $(".modbtn__p", b).textContent = h === ss.length ? "✓ Completado" : `${h} de ${ss.length}`; b.classList.toggle("hecho", h === ss.length); }
  });
  $("#progreso-texto").textContent = `${n} de ${secciones.length} secciones`;
  $("#progreso-barra").style.width = (100 * n / secciones.length) + "%";
}
function iniciarSecciones() {
  $$("[data-seccion]").forEach((s) => {
    const cb = $(".completar:not(.casilla) input", s);
    cb.addEventListener("change", () => {
      if (cb.checked && !pedirRegistro()) { cb.checked = false; return; }
      estado.secciones[s.id] = cb.checked; guardar(); actualizarProgreso(); pintarFinal();
    });
  });
  actualizarProgreso();
}

/* ---------- Repasos por módulo (solo alternativas) ---------- */
function iniciarRepasos() {
  $$("[data-modulo-repaso]").forEach((cont) => {
    const m = cont.dataset.moduloRepaso;
    const preguntas = DATOS.preguntas.filter((q) => String(q.modulo) === etiquetaModulo(m) && q.pregunta && q.opciones?.length >= 2);
    if (!preguntas.length) { cont.innerHTML = ""; return; }
    const previo = estado.repasos[m];
    cont.innerHTML = `<p class="repaso__titulo"><span>Repaso de la semana ${esc(m)}</span><span class="repaso__puntaje"></span></p>`;
    const respondidas = {};
    const puntaje = $(".repaso__puntaje", cont);
    const pintarPuntaje = () => {
      const n = Object.keys(respondidas).length, ok = Object.values(respondidas).filter(Boolean).length;
      puntaje.textContent = n ? `${ok} de ${preguntas.length} correctas` : (previo ? `Tu resultado: ${previo.puntaje} de ${previo.total}` : "");
      if (n === preguntas.length && !previo) {
        estado.repasos[m] = { puntaje: ok, total: preguntas.length }; guardar();
        pintarFinal();
      }
    };
    preguntas.forEach((q, i) => {
      const div = document.createElement("div");
      div.className = "pregunta";
      div.innerHTML = `<p>${i + 1}. ${esc(q.pregunta)}</p>` + q.opciones.map((t, j) => `<button type="button" class="opcion" data-j="${j}">${esc(t)}</button>`).join("") + `<div class="explica">${esc(q.explicacion || "")}</div>`;
      $$(".opcion", div).forEach((b) => b.addEventListener("click", () => {
        if (i in respondidas) return; // solo cuenta el primer intento
        if (!pedirRegistro()) return;
        const j = +b.dataset.j, correcta = j === Number(q.correcta);
        respondidas[i] = correcta;
        b.classList.add(correcta ? "ok" : "mal");
        $(`.opcion[data-j='${q.correcta}']`, div)?.classList.add("ok");
        $(".explica", div).classList.add("ver");
        if (!previo) { (estado.respuestas[m] ||= [])[i] = { pregunta: q.pregunta, respuesta: q.opciones[j], correcta }; guardar(); }
        pintarPuntaje();
      }));
      cont.appendChild(div);
    });
    pintarPuntaje();
  });
}

/* ---------- Bailes en línea (un reproductor, varios botones) ---------- */
function iniciarBailes() {
  const sel = $("#baile-selector");
  if (!sel) return;
  const bailes = DATOS.videos.filter((v) => /^baile-\d+$/.test(v.clave) && !v.sesion)
    .sort((a, b) => a.clave.localeCompare(b.clave, "es", { numeric: true }));
  if (!bailes.length) return;
  const video = $(".video", sel), botones = $(".baile__botones", sel);
  botones.innerHTML = bailes.map((b, i) =>
    `<button type="button" role="tab" class="baile__btn" data-clave="${esc(b.clave)}"><span>Baile ${i + 1}</span>${esc(b.titulo)}</button>`).join("");
  const elegir = (clave) => {
    video.dataset.video = clave;
    const texto = $(".poster__texto", video), b = bailes.find((x) => x.clave === clave);
    if (texto && b) texto.textContent = b.titulo;
    $$(".baile__btn", botones).forEach((b) => b.setAttribute("aria-selected", b.dataset.clave === clave));
    pintarVideos();
  };
  $$(".baile__btn", botones).forEach((b) => b.addEventListener("click", () => elegir(b.dataset.clave)));
  elegir(bailes[0].clave);

  const lista = $("#baile-practicados");
  lista.innerHTML = bailes.map((b) =>
    `<label class="completar casilla"><input type="checkbox" value="${esc(b.titulo)}"${estado.bailes.includes(b.titulo) ? " checked" : ""}> ${esc(b.titulo)}</label>`).join("");
  $$("input", lista).forEach((cb) => cb.addEventListener("change", () => {
    if (cb.checked && !pedirRegistro()) { cb.checked = false; return; }
    estado.bailes = $$("input:checked", lista).map((x) => x.value); guardar();
  }));
}

/* ---------- Respuestas de desarrollo (las ve la maestra) ---------- */
document.addEventListener("change", (ev) => { if (ev.target.matches("textarea[data-resp], input[data-diario]")) pintarFinal(); });
function iniciarDesarrollo() {
  estado.desarrollo = estado.desarrollo || {}; estado.diario = estado.diario || {};
  $$("textarea[data-resp]").forEach((ta) => {
    ta.value = estado.desarrollo[ta.dataset.resp] || "";
    let t;
    ta.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => { estado.desarrollo[ta.dataset.resp] = ta.value.trim(); guardar(); }, 400);
    });
    // Al salir del cuadro se guarda al tiro: puede ir a "Mi portal" o a "Salir" antes de esos 400 ms
    ta.addEventListener("change", () => { clearTimeout(t); estado.desarrollo[ta.dataset.resp] = ta.value.trim(); guardar(); });
  });
  $$("input[data-diario]").forEach((cb) => {
    const id = cb.dataset.diario;
    const sec = cb.closest("[data-seccion]");
    const pintar = () => sec && sec.classList.toggle("diario-si", cb.checked);
    cb.checked = !!estado.diario[id]; pintar();
    cb.addEventListener("change", () => { estado.diario[id] = cb.checked; guardar(); pintar(); });
  });
  pintarAntes();
}
function respuestasDesarrollo() {
  return $$("[data-seccion]").filter((sec) => $("textarea[data-resp]", sec)).map((sec) => ({
    pasaje: tituloEs($("h2", sec)) || sec.id,
    diario: !!(estado.diario || {})[sec.id],
    respuestas: $$("textarea[data-resp]", sec).filter((ta) => !ta.dataset.retirada || (estado.desarrollo || {})[ta.dataset.resp]).map((ta) => ({ pregunta: ta.dataset.pregunta, respuesta: (estado.desarrollo || {})[ta.dataset.resp] || "" })),
  }));
}


/* ---------- Barra de avance y clases recuperadas (Agu, 11 dic) ----------
   Meta = 75 % exacto de las clases del libro (LdM 2024: 59 + 65 clases → 44 + 49 = 93).
   Cada pasaje vale lo mismo: 93 / 24 ≈ 4 clases.
   En cada lección solo las 2 primeras preguntas son obligatorias; el resto es opcional. */
// Meta por libro = 75 % de las clases de Ñuñoa 1 según la S4: LdM 44+49, DyC 53+60, AT 46+49 (11 dic); NT 2023 49+45, según WISE (28 dic)
const META_CLASES = ({ LDM: 93, DYC: 113, AT: 95, NT: 94 })[document.body.dataset.capacitacion || "LDM"] || 93, TOTAL_PASAJES = 24, CLASES_POR_PASAJE = META_CLASES / TOTAL_PASAJES;
const clasesTxt = (n) => Math.round(n);
function marcarOpcionales() {
  $$(".m-leccion").forEach((b) => {
    // (Agu, 12 dic) El día 4 se responde completo; en los pasajes solo cuentan los 2 primeros cuadros
    if (b.closest('[id$="-repaso"]')) return;
    $$("textarea[data-resp]", b).filter((t) => !t.closest(".rep-opcion") && !t.closest(".ev-oculto") && !t.dataset.agregada && !t.dataset.retirada).forEach((t, i) => {
      if (i < 2) return; // sin etiqueta "Obligatoria": todos los que hay lo son (Agu, 29 dic)
      if (t.dataset.opcional) return;
      t.dataset.opcional = "1";
      const c = t.parentNode;
      c.classList.add("opcional");
      const e = document.createElement("span"); e.className = "etq-opcional"; e.textContent = "Opcional";
      c.insertBefore(e, t);
    });
  });
}
// Evaluaciones con Opción A/B (manual: "Completa una o más de una"): cuenta solo la opción más avanzada
function opcionesFuera() {
  const fuera = new Set();
  $$("[data-seccion]").forEach((sec) => {
    // (Agu, 12 dic) cada grupo de opciones ("Basta con hacer una") se cuenta por separado
    const grupos = {};
    $$(".ev-opcion", sec).forEach((o) => { const g = o.dataset.grupo || "_"; (grupos[g] = grupos[g] || []).push(o); });
    Object.values(grupos).forEach((ops) => {
      // data-elige: cuántas opciones pide el manual ("Elige dos o más"); si no dice, basta una
      const pide = +ops[0].dataset.elige || 1;
      if (ops.length <= pide) return;
      const avance = (o) => { const ts = $$("textarea[data-resp]", o); return ts.filter((t) => t.value.trim()).length / Math.max(1, ts.length); };
      ops.map((o) => [o, avance(o)]).sort((a, b) => b[1] - a[1]).slice(pide).forEach(([o]) => $$("textarea[data-resp]", o).forEach((t) => fuera.add(t)));
    });
  });
  return fuera;
}
// data-retirada: preguntas que se cambiaron el 29 dic (Agu: 4 por día, mejores). No se piden; si el joven ya las había
// respondido, su respuesta sigue guardada y se ve al final de la lección. data-era: lo que se pedía antes del cambio
function pintarAntes() {
  $$(".m-antes").forEach((b) => {
    $$(".m-antes-una", b).forEach((x) => { x.hidden = !$("textarea", x).value.trim(); });
    b.hidden = $$(".m-antes-una", b).every((x) => x.hidden);
  });
}
// Respondió todo lo que esta lección pedía antes del cambio: la lección sigue terminada
function respondidaAntes(b) { const era = b && $(".m-antes", b) ? $$("textarea[data-era]", b) : []; return era.length > 0 && era.every((t) => t.value.trim()); }
// data-agregada: preguntas que se pusieron de vuelta el 29 dic. Se piden, salvo en un pasaje que el joven ya había terminado sin ellas
function yaTerminado(t) { const s = t.closest("[data-seccion]"); return !!(s && estado.secciones[s.id]); }
function obligatorias(root) { const f = opcionesFuera(); return $$("textarea[data-resp]", root).filter((t) => !t.dataset.retirada && !t.dataset.opcional && !f.has(t) && !(t.dataset.agregada && (yaTerminado(t) || respondidaAntes(t.closest(".m-leccion"))))); }
function bloqueHecho(b) {
  const sec = b.closest("[data-seccion]");
  if (!sec) return false;
  if (sec.classList.contains("no-necesita")) return true;
  if (sec.classList.contains("diario-si")) return true;
  if (respondidaAntes(b)) return true;
  const tas = obligatorias(b);
  return tas.length ? tas.every((t) => t.value.trim()) : !!estado.secciones[sec.id];
}
function pasajeHecho(sec) { const bs = $$(".m-leccion", sec); return bs.length > 0 && bs.every(bloqueHecho); }
function pasajes(root) { return $$("[data-seccion]", root).filter((s) => s.id.includes("dd-") && !s.classList.contains("no-necesita") && $$(".m-leccion", s).length); }
function clasesDe(root) { return Math.round(pasajes(root).filter(pasajeHecho).length * CLASES_POR_PASAJE); }
function crearBarraAvance() {
  if ($("#avance")) return;
  const d = document.createElement("div");
  d.id = "avance";
  d.innerHTML = `<div class="avance__fila"><span class="avance__clases"></span><span class="avance__pct"></span></div><div class="avance__barra"><span></span></div>`;
  document.body.insertBefore(d, document.body.firstChild);
  const t = document.createElement("div"); t.id = "avance-toast"; document.body.appendChild(t);
}
let _avanceT;
function pintarAvance(celebrar) {
  if (!$$(".m-leccion").length) return;
  crearBarraAvance();
  marcarOpcionales();
  const total = Math.min(clasesDe(document), metaClases());
  // La barra de arriba muestra la semana que el alumno está viendo (Agu, 11 dic)
  const sem = $(".modulo.activo") || modulos()[0];
  const semClases = clasesDe(sem), semMeta = Math.round(pasajes(sem).length * CLASES_POR_PASAJE);
  const tas = obligatorias(sem).filter((t) => !t.closest(".no-necesita")), secs = $$("[data-seccion]", sem);
  const r = tas.filter((t) => t.value.trim() || t.closest(".diario-si")).length + secs.filter((s) => estado.secciones[s.id]).length;
  const pct = Math.round(100 * r / Math.max(1, tas.length + secs.length));
  const pctTotal = Math.min(100, Math.round(100 * pasajes(document).filter(pasajeHecho).length / Math.max(1, pasajes(document).length)));
  $("#avance .avance__clases").innerHTML = `${sem.classList.contains("modulo--eval") ? (sem.dataset.etq || "Evaluación " + sem.dataset.eval) : "Semana " + sem.dataset.modulo} <small>· en total llevas ${pctTotal} %</small>`;
  $("#avance .avance__pct").textContent = pct + "%";
  $("#avance .avance__barra span").style.width = pct + "%";
  // Contador en cada pasaje
  $$("[data-seccion]").forEach((sec) => {
    const bs = $$(".m-leccion", sec);
    if (!bs.length) return;
    bs.forEach((b) => b.classList.toggle("m-hecho", bloqueHecho(b)));
    if (sec.id.includes("dd-") && !sec.classList.contains("no-necesita")) {
      const listo = bs.every(bloqueHecho);
      if (!!estado.secciones[sec.id] !== listo) { estado.secciones[sec.id] = listo; guardar(); if (typeof actualizarProgreso === "function") actualizarProgreso(); }
    }
    if (!sec.id.includes("dd-")) return;
    let c = $(".clases-badge", sec);
    if (!c) { c = document.createElement("p"); c.className = "clases-badge"; const h = $("h2", sec); h.parentNode.insertBefore(c, h.nextSibling); }
    const n = bs.filter(bloqueHecho).length, ok = n === bs.length;
    c.classList.toggle("ok", ok);
    c.textContent = ok ? `✓ Pasaje terminado` : `Llevas ${n} de ${bs.length} lecciones`;
  });
  // Contador en cada semana
  modulos().forEach((m) => {
    if (m.classList.contains("modulo--eval")) return;
    const ps = pasajes(m), n = ps.filter(pasajeHecho).length, meta = ps.length;
    let c = $(".modulo__clases", m);
    if (!c) { c = document.createElement("p"); c.className = "modulo__clases"; $(".modulo__cabecera", m).appendChild(c); }
    c.textContent = `${n} de ${meta} pasajes terminados esta semana`;
    const b = $(`.modbtn[data-modulo="${m.dataset.modulo}"] .modbtn__p`);
    if (b && !b.textContent.startsWith("✓")) b.textContent = `${n} de ${meta} pasajes`;
  });
  const antes = estado.clasesHechas || 0;
  if (celebrar && total > antes) {
    const t = $("#avance-toast");
    t.innerHTML = `🎉 <b>¡Un pasaje más!</b><br>En total llevas ${pctTotal} % de tu recuperación.`;
    t.classList.add("ver"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.toggle("ver", false), 3200);
  }
  if (total !== antes) { estado.clasesHechas = total; guardar(); }
}
window.addEventListener("hashchange", () => setTimeout(() => pintarAvance(false), 60));
["input", "change"].forEach((ev) => document.addEventListener(ev, (e) => {
  if (!e.target.matches("textarea[data-resp], input[type=checkbox]")) return;
  clearTimeout(_avanceT); _avanceT = setTimeout(() => pintarAvance(true), ev === "input" ? 900 : 50);
}));

/* ---------- Cada semana separada por día (Agu, 11 dic) ---------- */
// Introducción aparte (Agu, 11 dic) · Día 1 = pasajes 1 y 2 · Día 2 = pasajes 3 y 4 · Día 3 = pasajes 5 y 6 · Día 4 = repaso y proyecto
const DIAS = 4;
const nd = (m) => +m.dataset.ndias || DIAS;

function iniciarDias() {
  estado.dias ||= {};
  modulos().forEach((m) => {
    if (m.classList.contains("modulo--eval")) return;
    const n = m.dataset.modulo, ss = $$("[data-seccion]", m);
    // intro → día 1; pasajes de a 2 por día; 2 pasajes por día (días 1–3); repaso, reunión y recursos → día 4
    let j = 0; const D = nd(m);
    ss.forEach((s) => {
      if (s.classList.contains("no-necesita")) s.dataset.dia = -1;
      else if (s.id.startsWith("dd-")) { s.dataset.dia = Math.min(Math.floor(j / 2) + 1, Math.max(1, D - 1)); j++; }
      else s.dataset.dia = s.id.endsWith("-intro") ? 0 : D;
    });
    [".repaso", "#finalizar"].forEach((q) => { const el = $(q, m); if (el) el.dataset.dia = D; });
    const tabs = document.createElement("div");
    tabs.className = "dias";
    tabs.innerHTML = Array.from({ length: D + 1 }, (_, k) => `<button type="button" class="dias__btn${k ? "" : " dias__btn--intro"}" data-dia="${k}">${k ? "Día " + k : "Introducción"}<small></small></button>`).join("");
    $(".modulo__cabecera", m).after(tabs);
    const pie = document.createElement("div");
    pie.className = "dias__pie";
    $(".modulo__nav", m).before(pie);
    tabs.addEventListener("click", (ev) => { const b = ev.target.closest(".dias__btn"); if (b) { verDia(m, +b.dataset.dia); m.scrollIntoView({ behavior: "smooth" }); } });
    pie.addEventListener("click", (ev) => { const b = ev.target.closest("[data-ir-dia]"); if (b) { verDia(m, +b.dataset.irDia); m.scrollIntoView({ behavior: "smooth" }); } });
    verDia(m, 0); // (Agu, 11 dic) al entrar a una semana, siempre parte por la Introducción
  });
  window.addEventListener("hashchange", diaSegunHash);
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest(".modbtn"); if (!b) return;
    const m = document.getElementById("modulo-" + b.dataset.modulo); if (m) setTimeout(() => verDia(m, 0), 30);
  });
  diaSegunHash();
}
function diaHecho(m, d) { return $$(`[data-seccion][data-dia="${d}"]`, m).every((s) => estado.secciones[s.id]); }
function primerDiaPendiente(m) { for (let d = 0; d <= nd(m); d++) if (!diaHecho(m, d)) return d; return 0; }
function pintarDias(m) {
  if (m.classList.contains("modulo--eval")) return;
  // (Agu, 11 dic) los días aparecen recién después de leer la introducción
  const ok = diaHecho(m, 0), tabs = $(".dias", m);
  if (tabs) tabs.hidden = !ok;
  const sig = $('.dias__pie [data-ir-dia="1"]', m);
  let av = $(".dias__aviso", m);
  if (sig && !ok && !av) {
    av = document.createElement("p"); av.className = "dias__aviso";
    av.textContent = "Para empezar, lee la introducción y marca la casilla “Ya vi el mensaje y la introducción”.";
    $(".dias__pie", m).before(av);
  }
  if (sig) sig.disabled = !ok;
  if (av) av.hidden = ok || !sig || +estado.dias[m.dataset.modulo] !== 0;
  $$(".dias__btn", m).forEach((b) => {
    const k = +b.dataset.dia;
    b.classList.toggle("hecho", diaHecho(m, k));
    $("small", b).textContent = diaHecho(m, k) ? " ✓" : "";
  });
}
function verDia(m, d) {
  if (m.classList.contains("modulo--eval")) return;
  const n = m.dataset.modulo;
  estado.dias[n] = d; guardar();
  $$("[data-dia]", m).forEach((el) => { if (!el.classList.contains("dias__btn")) el.hidden = +el.dataset.dia !== d; });
  $$(".dias__btn", m).forEach((b) => b.classList.toggle("activo", +b.dataset.dia === d));
  pintarDias(m);
  // La navegación entre semanas solo aparece el último día
  $(".modulo__nav", m).hidden = d !== nd(m);
  $(".dias__pie", m).innerHTML = (d > 0 ? `<button type="button" class="boton-borde" data-ir-dia="${d - 1}">← ${d === 1 ? "Introducción" : "Día " + (d - 1)}</button>` : "<span></span>") +
    (d < nd(m) ? `<button type="button" class="boton-rojo" data-ir-dia="${d + 1}">${d === 0 ? "Empezar el Día 1" : "Siguiente: Día " + (d + 1)} →</button>` : "<span></span>");
  pintarDias(m);
}
function diaSegunHash() {
  const id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
  const conDia = el && el.closest("[data-dia]:not(.dias__btn)");
  const m = el && el.closest(".modulo");
  if (conDia && m && conDia.hidden) verDia(m, +conDia.dataset.dia);
}
document.addEventListener("change", () => setTimeout(() => modulos().forEach(pintarDias), 80));

/* ---------- Videos del manual: solo la parte citada ---------- */
document.addEventListener("play", (ev) => {
  const v = ev.target;
  if (!(v instanceof HTMLVideoElement) || !v.dataset.ini) return;
  const a = +v.dataset.ini, b = +v.dataset.fin;
  if (v.currentTime < a - 1 || v.currentTime >= b - 0.3) v.currentTime = a;
}, true);
document.addEventListener("timeupdate", (ev) => {
  const v = ev.target;
  if (!(v instanceof HTMLVideoElement) || !v.dataset.fin) return;
  if (v.currentTime >= +v.dataset.fin) { v.pause(); }
}, true);

/* ---------- Llevar el avance a otro computador ---------- */
function iniciarTraspaso() {
  const caja = document.createElement("div");
  caja.className = "traspaso";
  caja.innerHTML = `<b>¿Vas a seguir en otro computador o celular?</b>
    <span>Tu avance se guarda solo en este aparato. Descárgalo aquí y cárgalo en el otro.</span>
    <span class="traspaso__botones"><button type="button" class="boton-borde" id="avance-bajar">Descargar mi avance</button>
    <label class="boton-borde">Cargar mi avance<input type="file" accept=".json,application/json" id="avance-subir" hidden></label></span>`;
  const ancla = $("#indice-modulos") || $(".modulo");
  ancla.parentNode.insertBefore(caja, ancla);
  $("#avance-bajar").addEventListener("click", () => {
    guardar();
    const nombre = (estado.consejero?.nombre || "alumno").replace(/[^\wáéíóúñÁÉÍÓÚÑ]+/g, "-");
    const blob = new Blob([JSON.stringify({ clave: CLAVE, estado })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `avance-seminario-${CONFIG.CAPACITACION}-${nombre}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  });
  $("#avance-subir").addEventListener("change", async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (s.classList.contains("no-necesita")) s.dataset.dia = -1;
      else if (d.clave !== CLAVE || !d.estado) throw new Error("otro libro");
      ALMACEN.setItem(CLAVE, JSON.stringify(d.estado));
      location.reload();
    } catch (e) { alert("Ese archivo no es un avance de este libro."); }
  });
}


/* ---------- Módulo de evaluación: se llama "Evaluación", no "Semana 5" (Agu, 11 dic) ---------- */
function etiquetarEval() {
  $$(".modulo--eval").forEach((m) => {
    const n = m.dataset.modulo, k = m.dataset.eval || "1", etq = m.dataset.etq || "Evaluación " + k;
    const b = $(`.modbtn[data-modulo="${n}"] .modbtn__n`); if (b) b.textContent = etq;
    const ss = $$("[data-seccion]", m), h = ss.filter((s) => estado.secciones[s.id]).length;
    const p = $(`.modbtn[data-modulo="${n}"] .modbtn__p`);
    const listo = m.dataset.eval === "I" ? (typeof introLeida === "function" ? introLeida() : h === ss.length) : h === ss.length;
    if (p) { p.textContent = listo ? (m.dataset.eval === "I" ? "✓ Leída" : "✓ Respondida") : "Pendiente"; p.classList.toggle("ok", listo); }
    const c = $(".modulo__clases", m); if (c) c.remove();
    $$(`a[href="#modulo-${n}"]`).forEach((a) => { if (!a.classList.contains("modbtn")) a.innerHTML = a.innerHTML.replace(`Semana ${n}`, etq); });
  });
}
document.addEventListener("DOMContentLoaded", () => { [200, 1200, 3000].forEach((t) => setTimeout(etiquetarEval, t)); });
document.addEventListener("change", () => setTimeout(etiquetarEval, 120));
window.addEventListener("hashchange", () => setTimeout(etiquetarEval, 60));

/* ---------- Guardar en la planilla de Google (Agu, 11 dic) ---------- */
// Cada cambio se manda a la planilla a los pocos segundos. Con nombre y barrio
// el alumno puede seguir desde otro computador o celular.
let _nubeTimer = null;
function respuestasPlanas() {
  const out = [];
  $$("[data-seccion]").forEach((sec) => {
    const m = sec.closest(".modulo"), pasaje = tituloEs($("h2", sec)) || sec.id;
    const diario = !!(estado.diario || {})[sec.id];
    let alguna = false;
    $$("textarea[data-resp]", sec).forEach((ta) => {
      const r = ((estado.desarrollo || {})[ta.dataset.resp] || "").trim();
      if (!r) return;
      alguna = true;
      out.push({ id: ta.dataset.resp, semana: m?.dataset.modulo || "", dia: sec.dataset.dia || "", pasaje, pregunta: ta.dataset.pregunta || "", respuesta: r });
    });
    if (diario && !alguna) out.push({ id: sec.id + "-diario", semana: m?.dataset.modulo || "", dia: sec.dataset.dia || "", pasaje, pregunta: "(todo el pasaje)", respuesta: "Lo hizo en su diario o en audio (si lo subió, el link está en las filas de Foto o Audio)." });
  });
  const lr = typeof lecturaResumen === "function" ? lecturaResumen() : null;
  if (lr) out.push({ id: "lectura", semana: "Lectura", dia: "", pasaje: "Lectura asignada", pregunta: "Capítulos leídos", respuesta: lr });
  return out;
}
async function llamarNube(cuerpo) {
  if (esEstaca()) return { ok: false, estaca: true };
  if (VISTA && !/^(cargar|plan)$/.test(cuerpo.accion)) return { ok: false, error: "vista" };
  const r = await fetch(CONFIG.ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...cuerpo, sesion: SES.sesion, reinicio: REINICIO }) });
  const x = await r.json();
  // La sesión terminó o su maestro le cambió la clave: entra de nuevo. Lo que alcanzó a hacer queda en el aparato
  if (x && x.error === "sesion") { guardar(); ALMACEN.removeItem(K_SESION); pedirEntrada(true); }
  return x;
}
function subirNube() {
  if (esEstaca() || VISTA) { pintarNube(VISTA ? "vista" : "estaca"); return; }
  const c = estado.consejero;
  if (!CONFIG.ENDPOINT || !c || !c.nombre || tareasCerradas()) return;
  guardar();
  const cuerpo = {
    accion: "guardar", libro: CONFIG.CAPACITACION, nombre: c.nombre, barrio: c.barrio, estado,
    clases: Math.min(clasesDe(document), metaClases()), total: metaClases(),
    diario: Object.values(estado.diario || {}).filter(Boolean).length, terminado: !!estado.finalizado,
    respuestas: respuestasPlanas()
  };
  pintarNube("enviando");
  return llamarNube(cuerpo).then((r) => pintarNube(r && r.ok ? "ok" : "error")).catch(() => pintarNube("error"));
}
// estado.mod: cuándo hizo algo por última vez. Con eso se sabe si lo más nuevo está en este aparato o en la planilla
function programarNube(ev) {
  if (ev && ev.type !== "online") { estado.mod = Date.now(); if (ev.type === "change") guardar(); }
  clearTimeout(_nubeTimer);
  _nubeTimer = setTimeout(subirNube, 3000);
}
function pintarNube(s) {
  const el = $("#nube-estado");
  if (!el) return;
  el.textContent = { vista: "Vista: no se guarda nada", estaca: "Modo estaca: no se guarda en la planilla", enviando: "Guardando…", ok: "✓ Guardado en línea", error: "Sin conexión: se guardará cuando vuelva internet" }[s] || "";
  el.className = "nube nube--" + s;
}
function iniciarNube() {
  if (!CONFIG.ENDPOINT) return;
  const av = $("#avance");
  if (av && !$("#nube-estado")) { const s = document.createElement("span"); s.id = "nube-estado"; s.className = "nube"; av.appendChild(s); }
  document.addEventListener("input", programarNube);
  document.addEventListener("change", programarNube);
  window.addEventListener("online", programarNube);
  if (window.IDIOMA_CAMBIADO) programarNube(); // lo último que escribió antes de cambiar de idioma
  document.addEventListener("click", (ev) => { if (ev.target.closest("#final-enviar")) setTimeout(subirNube, 600); });
  // Al salir por el portal se sube lo último
  window.antesDeSalir = () => { clearTimeout(_nubeTimer); return estado._heredado ? null : subirNube(); };
}

/* ---------- Plan personal según la planilla S4 (Agu, 11 dic) ----------
   Al registrarse, la planilla busca al joven en la S4 de su barrio y devuelve cuántas clases
   debe de ESTE libro (ya es el 75 % menos lo que hizo). Cada pasaje vale 93/24 ≈ 4 clases: se le dejan solo los pasajes que necesita,
   repartidos de a 2 por día, y lo demás queda marcado y fuera de su camino. */
function pasajesTodos() { return $$("[data-seccion]").filter((s) => s.id.startsWith("dd-")); }
function metaClases() { const p = estado.plan; return p && p.encontrado ? Math.min(p.debe, META_CLASES) : META_CLASES; }
// Bloque del manual de cada pasaje (ej. "24-alma-5-7"), sacado de los links de sus lecciones
// En Doctrina y Convenios los links del alumno son PDF: el bloque sale de la sección del pasaje (igual en maestros.js)
const BLOQUE_DYC = { 19: "10", 21: "11", 29: "14", 49: "20", 58: "22", 64: "24", 76: "27", 82: "29", 84: "30", 88: "32", 89: "33", 107: "38", 121: "42" };
function bloquesDe(s) {
  if (CONFIG.CAPACITACION === "DYC") return [BLOQUE_DYC[(s.id.match(/^dd-doctrina-y-convenios-(\d+)-/) || [])[1]]].filter(Boolean);
  return $$(".m-fuente a", s).map((a) => (a.href.match(/\/(\d\d-[a-z0-9-]+)\/\d{3}-/) || [])[1]).filter(Boolean);
}
const numBloque = (b) => parseInt(b, 10) || 0;
// Elige los pasajes de los temas de las clases que le faltan (Agu, 11 dic):
// primero los que tienen más clases faltantes en su bloque; si un semestre no trae el detalle
// (guía sin links), los pasajes de bloques posteriores a los conocidos cuentan como faltantes.
function pasajesDelPlan() {
  const p = estado.plan, todos = pasajesTodos();
  if (!p || !p.encontrado) return todos;
  const n = Math.ceil(Math.min(p.debe, META_CLASES) / CLASES_POR_PASAJE - 1e-9);
  if (n <= 0) return [];
  if (n >= todos.length) return todos;
  const f = p.faltan || {}, conocidos = Object.keys(f).filter((k) => k[0] !== "_").map(numBloque);
  const maxConocido = conocidos.length ? Math.max(...conocidos) : 0;
  const puntaje = (s) => bloquesDe(s).reduce((t, b) => t + (f[b] || 0) + (f._sinDetalle && numBloque(b) > maxConocido ? 5 : 0), 0);
  const elegidos = new Set(todos.map((s, i) => ({ s, i, v: puntaje(s) })).sort((a, b) => b.v - a.v || a.i - b.i).slice(0, n).map((x) => x.s));
  return todos.filter((s) => elegidos.has(s));
}
// Evaluaciones que debe (["1"], ["2"], las dos o ninguna). null si el plan no lo dice: se muestran las dos
function evalsQueDebe() {
  const l = estado.plan && estado.plan.encontrado && estado.plan.lectura || [];
  return l.some((x) => "ev" in x) ? ["1", "2"].filter((n) => l.some((x) => x.ev && String(x.sem).slice(-1) === n)) : null;
}
// No debe clases, pero sí lectura o una evaluación: ve solo eso (28 dic)
function soloLoDemas() { const p = estado.plan; return !!(p && p.encontrado && !(p.debe > 0) && (p.lectura || []).some((x) => x.pendientes > 0 || x.ev)); }
const enPt = (es, pt, fr, en) => ({ pt, fr, en }[document.body.dataset.idioma] ?? es);
function dejarSusEvaluaciones(marcar) {
  const evs = evalsQueDebe(), m = $(".modulo--evtabs"); if (!evs || !m) return;
  $$('[id^="evaluacion-"]', m).forEach((s) => { if (!evs.includes(s.id.slice(-1))) { s.classList.add("no-necesita"); marcar(s); } });
  if (!evs.length) { m.dataset.etq = enPt("Final", "Final", "Fin", "End"); $(".modulo__cabecera span", m).textContent = "Final"; $(".modulo__cabecera h2", m).textContent = enPt("Terminar el libro", "Terminar o livro", "Terminer le livre", "Finish the book"); }
  const li = $$("#intro-libro li").find((x) => /^(Las 2 evaluaciones|As 2 avaliações|Les 2 évaluations)/.test(x.textContent.trim()));
  if (li && evs.length < 2) li.innerHTML = evs.length
    ? enPt("<b>Tu evaluación:</b> está en el módulo <b>Evaluaciones</b>, al final. Ahí también presionas <b>Finalizar y enviar</b>.", "<b>Sua avaliação:</b> está no módulo <b>Avaliações</b>, no final. Ali você também aperta <b>Finalizar e enviar</b>.", "<b>Ton évaluation :</b> elle est dans la partie <b>Évaluations</b>, à la fin. C’est aussi là que tu appuies sur <b>Terminer et envoyer</b>.", "<b>Your assessment:</b> it is in the <b>Assessments</b> section, at the end. That is also where you press <b>Finish and send</b>.")
    : enPt("<b>Al final</b> presionas <b>Finalizar y enviar</b>. De este libro no debes evaluaciones.", "<b>No final</b> você aperta <b>Finalizar e enviar</b>. Você não deve avaliações deste livro.", "<b>À la fin</b>, tu appuies sur <b>Terminer et envoyer</b>. Tu n’as pas d’évaluation à faire pour ce livre.", "<b>At the end</b>, you press <b>Finish and send</b>. You don’t owe any assessments for this book.");
}
function aplicarPlan() {
  // Antes de escribir el nombre no se muestra nada más (Agu, 11 dic)
  document.body.classList.toggle("sin-registro", !estado.consejero || !!estado._heredado);
  const p = estado.plan, todos = pasajesTodos();
  // Deshacer marcas de un plan anterior
  (estado.planMarcadas || []).forEach((id) => { delete estado.secciones[id]; });
  estado.planMarcadas = [];
  if (!p || !p.encontrado) return;
  const mios = new Set(pasajesDelPlan().map((s) => s.id));
  const marcar = (s) => { if (!estado.secciones[s.id]) { estado.secciones[s.id] = true; estado.planMarcadas.push(s.id); } };
  dejarSusEvaluaciones(marcar);
  if (mios.size >= todos.length) return;
  todos.forEach((s) => { if (!mios.has(s.id)) { s.classList.add("no-necesita"); marcar(s); } });
  modulos().forEach((m) => {
    if (m.classList.contains("modulo--eval")) return;
    const k = $$("[data-seccion]", m).filter((s) => s.id.startsWith("dd-") && !s.classList.contains("no-necesita")).length;
    m.dataset.ndias = Math.ceil(k / 2) + 1;
    if (!k) { m.classList.add("modulo--libre"); $$("[data-seccion]", m).filter((s) => !s.id.startsWith("evaluacion-")).forEach(marcar); return; }
    // Repaso solo de sus pasajes (Agu, 11 dic)
    const grupo = $$("[data-seccion]", m).filter((s) => s.id.startsWith("dd-") && !s.classList.contains("no-necesita"));
    if (grupo.length < 6) {
      const rep = $(`#semana-${m.dataset.modulo}-repaso`), ref = (s) => ($("h2", s)?.textContent || "").trim();
      const hs = rep ? $$("h3", rep) : [], memo = hs.find((h) => /Memoriza/.test(h.textContent));
      if (memo) {
        let el = hs[0];
        while (el && el !== memo) { const sig = el.nextElementSibling; el.classList.add("no-necesita"); el = sig; }
        memo.textContent = k === 1 ? "Memoriza la frase clave" : `Memoriza las ${k} frases clave`;
        const ul = memo.nextElementSibling;
        if (ul && ul.tagName === "UL") ul.innerHTML = grupo.map((s) => `<li><b>${esc(ref(s))}:</b> ${esc(($("blockquote", s)?.textContent || "").replace(/\s*\([^)]*\)\.?\s*$/, ""))}</li>`).join("");
        const act = ul && ul.nextElementSibling;
        if (act && /recita/.test(act.textContent)) act.innerHTML = `<b>ACTIVIDAD:</b> recita ${k === 1 ? "la frase clave" : `las ${k} frases clave`} con su referencia a tu maestra, a tu familia o a un amigo.`;
      }
      const quiz = $(".repaso[data-modulo-repaso]", m);
      if (quiz) quiz.classList.add("no-necesita");
    }
  });
  document.body.classList.add("con-plan");
  if (!mios.size) document.body.classList.add(soloLoDemas() ? "plan-solo" : "plan-cero");
  if (soloLoDemas()) {
    $$("#modulo-0 [data-seccion]").forEach(marcar);
    const p = $("#finalizar > p"); if (p) p.innerHTML = enPt("Tu avance se va guardando solo, pero <b>todavía no se ha enviado a tu maestra</b>. Cuando termines lo que te falta, presiona <b>Finalizar y enviar</b>.", "Seu progresso é salvo automaticamente, mas <b>ainda não foi enviado à sua professora</b>. Quando terminar o que falta, aperte <b>Finalizar e enviar</b>.", "Ta progression s’enregistre automatiquement, mais <b>elle n’a pas encore été envoyée à ton instructrice</b>. Quand tu auras terminé ce qui te reste, appuie sur <b>Terminer et envoyer</b>.", "Your progress is saved automatically, but <b>it has not been sent to your teacher yet</b>. When you finish what you have left, press <b>Finish and send</b>.");
  }
  guardar();  setTimeout(actualizarProgreso, 0);
}
// (Agu, 27 dic) Las tareas se abren solo a los jóvenes que sus maestros eligieron en el panel
function tareasCerradas() {
  const p = estado.plan;
  return !!estado.consejero && !esEstaca() && !(p && p.encontrado && (p.aprobado || !(p.debe > 0 || soloLoDemas())));
}
function primerPendienteDelPlan() { return pasajesDelPlan().find((s) => !$$(".m-leccion", s).every(bloqueHecho)); }
function pintarPlan() {
  const p = estado.plan, reg = $("#registro");
  let caja = $("#plan-aviso");
  const cerradas = tareasCerradas();
  document.body.classList.toggle("tareas-cerradas", cerradas);
  if (cerradas && reg) {
    if (!caja) { caja = document.createElement("section"); caja.id = "plan-aviso"; caja.className = "plan-aviso"; reg.after(caja); }
    caja.hidden = false;
    caja.innerHTML = `<h2>Tus tareas todavía no están abiertas</h2><p>Tu maestra las abre cuando empiezas a trabajar con ella. Habla con ella y después vuelve a entrar aquí.</p>`;
    return;
  }
  if (!p || !p.encontrado || !reg) { if (caja) caja.hidden = true; return; }
  if (!caja) { caja = document.createElement("section"); caja.id = "plan-aviso"; caja.className = "plan-aviso"; reg.after(caja); }
  caja.hidden = false;
  // En el índice solo quedan las semanas que le tocan
  modulos().forEach((m) => { const b = $(`.modbtn[data-modulo="${m.dataset.modulo}"]`); if (b) b.hidden = m.classList.contains("modulo--libre"); });
  const libro = { LDM: "del Libro de Mormón", DYC: "de Doctrina y Convenios", AT: "del Antiguo Testamento", NT: "del Nuevo Testamento" }[CONFIG.CAPACITACION] || "este libro";
  if (soloLoDemas()) {
    if ($("#lect-solo")) return; // ya está puesto: no se vuelve a escribir para no perder el foco
    const n = p.lectura.reduce((t, x) => t + (x.pendientes || 0), 0), e = (evalsQueDebe() || []).length;
    const que = [n ? enPt("la lectura", "a leitura", "la lecture", "the reading") : "", e ? (e === 1 ? enPt("una evaluación", "uma avaliação", "une évaluation", "one assessment") : enPt("las dos evaluaciones", "as duas avaliações", "les deux évaluations", "both assessments")) : ""].filter(Boolean).join(enPt(" y ", " e ", " et ", " and "));
    caja.innerHTML = `<h2>${enPt(`Ya no debes clases ${libro}`, "Você já não deve aulas deste livro", "Tu n’as plus de cours à rattraper pour ce livre", "You no longer owe classes for this book")}</h2><p>${enPt("Para completarlo te falta", "Para concluí-lo, falta", "Pour le terminer, il te reste", "To complete it, you still need")} ${que}.</p><div id="lect-solo" class="lect-sem" hidden></div>`;
    if (typeof pintarLectura === "function") pintarLectura();
    return;
  }
  if (p.debe <= 0) {
    caja.innerHTML = `<h2>🎉 ¡No debes clases ${libro}!</h2><p>Abajo tienes recursos adicionales, por si quieres repasar.</p>`;
    return;
  }
  // Sin lista de plan (Agu, 11 dic): las semanas del índice muestran el avance; debajo va el botón
  caja.hidden = true;
  const sig = primerPendienteDelPlan();
  let ir = $("#ir-plan");
  if (!ir) { ir = document.createElement("p"); ir.id = "ir-plan"; ir.className = "ir-plan"; $("#indice-modulos").after(ir); }
  ir.innerHTML = sig ? `<a class="boton-rojo" href="#${sig.id}" id="ir-plan-btn">Ir a lo que me toca ahora →</a>` : `<b>¡Terminaste! 🎉</b> Avísale a tu maestra.`;
  const btn = $("#ir-plan-btn");
  if (btn) btn.addEventListener("click", (ev) => { ev.preventDefault(); irALoQueToca(); });
}
// Agu (11 dic): si aún no hace nada en el día que le toca, parte por la introducción de la semana
// (o por el inicio de ese día); solo se salta la introducción si ya avanzó algo en ese día.
function irALoQueToca() {
  if (typeof introLeida === "function" && !introLeida()) {  // (Agu, 12 dic) primero la introducción del libro
    const m0 = $("#modulo-0"); if (m0) { if (typeof activarModulo === "function") activarModulo("0", null); setTimeout(() => m0.scrollIntoView({ behavior: "smooth" }), 60); }
    return;
  }
  const sig = primerPendienteDelPlan(); if (!sig) return;
  const m = sig.closest(".modulo"), d = +sig.dataset.dia || 1;
  const intro = m && $$("[data-seccion]", m).find((s) => s.id.endsWith("-intro"));
  const delDia = m ? pasajesDelPlan().filter((s) => s.closest(".modulo") === m && +s.dataset.dia === d) : [];
  const avanzo = delDia.some((s) => $$(".m-leccion", s).some(bloqueHecho) || $$("textarea", s).some((t) => t.value.trim()));
  let dest = sig;
  if (!avanzo) {
    if (intro && !estado.secciones[intro.id]) dest = intro;
    else if (m) { location.hash = m.id; if (typeof verDia === "function") verDia(m, d); setTimeout(() => m.scrollIntoView({ behavior: "smooth" }), 50); return; }
  }
  location.hash = dest.id; setTimeout(() => dest.scrollIntoView({ behavior: "smooth" }), 50);
}
function iniciarPlan() {
  pintarPlan();
  if (estado.irAlPlan) {
    // Agu (11 dic): al escribir el nombre no se salta a ningún lado; solo si no debe nada, a los recursos
    delete estado.irAlPlan; guardar();
    const s = document.body.classList.contains("plan-cero") && $("#recursos");
    if (s) setTimeout(() => { location.hash = s.id; s.scrollIntoView({ behavior: "smooth" }); }, 300);
  }
  // Revisar si la planilla cambió (la maestra marcó más clases) o si avanzó en otro aparato
  const c = estado.consejero, antes = estado.mod || 0;
  if (!CONFIG.ENDPOINT || !c || !c.nombre || esEstaca()) return;
  llamarNube({ accion: "cargar", libro: CONFIG.CAPACITACION, nombre: c.nombre, barrio: c.barrio })
    .then((r) => {
      if (!r || !r.ok) return;
      if (r.estado && (r.estado.mod || 0) > antes && (estado.mod || 0) === antes) { ponerDeLaNube(r); location.reload(); return; }
      if (JSON.stringify(r.plan || null) !== JSON.stringify(estado.plan || null)) { estado.plan = r.plan || null; guardar(); location.reload(); return; }
      programarNube();
    }).catch(() => {});
}
document.addEventListener("change", () => setTimeout(pintarPlan, 120));

// El índice cuenta pasajes terminados de lo que le toca (Agu, 11 dic)
function actualizarProgreso() {
  $$("[data-seccion]").forEach((s) => { const i = $(".completar:not(.casilla) input", s); if (i) i.checked = !!estado.secciones[s.id]; });
  const vale = (m) => !m.classList.contains("modulo--libre");
  const todos = modulos().filter(vale).flatMap((m) => pasajes(m));
  if (!todos.length) return;
  const n = todos.filter(pasajeHecho).length;
  modulos().forEach((m) => {
    const ps = pasajes(m), h = ps.filter(pasajeHecho).length;
    const b = $(`.modbtn[data-modulo="${m.dataset.modulo}"]`);
    if (b && ps.length) { $(".modbtn__p", b).textContent = h === ps.length ? `✓ ${h} de ${ps.length} pasajes` : `${h} de ${ps.length} pasajes`; b.classList.toggle("hecho", h === ps.length); }
  });
  const t = $("#progreso-texto"), br = $("#progreso-barra");
  if (t) t.textContent = `${n} de ${todos.length} pasajes`;
  if (br) br.style.width = (100 * n / todos.length) + "%";
  const ir = $("#ir-plan"), barra = br && br.parentElement;
  if (ir && barra && ir.previousElementSibling !== barra) barra.after(ir);
}

// (Agu, 11 dic) Las evaluaciones van al final de la última semana que el joven tiene que hacer.
function moverEvaluaciones() {
  const evs = $$('[id^="evaluacion-"]'); if (!evs.length) return;
  const vis = modulos().filter((m) => !m.classList.contains("modulo--libre"));
  const ult = vis[vis.length - 1]; if (!ult || evs[0].closest(".modulo") === ult) return;
  const ancla = $(".repaso", ult) || $(".modulo__nav", ult);
  evs.forEach((s) => { ancla.before(s); s.dataset.dia = +ult.dataset.ndias || 4; });
}

/* ---------- Fragmentos de video (Agu, 11 dic): avisar el tramo y oscurecer al terminar ---------- */
function clipFmt(s) { s = Math.round(s); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function clipDur(s) { s = Math.round(s); const m = Math.floor(s / 60), r = s % 60; return ((m ? m + " min " : "") + (r ? r + " s" : "")).trim(); }
function clipTexto(a, b) { return `✂️ Solo un fragmento: del minuto ${clipFmt(a)} al ${clipFmt(b)} (${clipDur(b - a)}). Se detiene solo.`; }
function marcarClips() {
  // Videos de las introducciones (con portada propia)
  document.querySelectorAll(".video[data-ini]").forEach((cont) => {
    if (cont.querySelector(".clip-aviso")) return;
    const p = document.createElement("p"); p.className = "clip-aviso";
    p.textContent = clipTexto(+cont.dataset.ini, +cont.dataset.fin);
    const pie = cont.querySelector(".video__pie"); if (pie) pie.before(p); else cont.appendChild(p);
  });
  // Videos del manual dentro de las lecciones
  document.querySelectorAll(".m-vid video[data-fin]").forEach((v) => {
    if (!v.dataset.fin || v.dataset.clipListo) return;
    v.dataset.clipListo = "1";
    const p = document.createElement("p"); p.className = "clip-aviso";
    p.textContent = clipTexto(+v.dataset.ini, +v.dataset.fin);
    v.after(p);
  });
}
function clipCaja(v) {
  let caja = v.parentElement;
  if (!caja.classList.contains("clip-caja")) { caja = document.createElement("div"); caja.className = "clip-caja"; v.before(caja); caja.appendChild(v); }
  return caja;
}
document.addEventListener("timeupdate", (ev) => {
  const v = ev.target;
  if (!(v instanceof HTMLVideoElement) || !v.dataset.fin) return;
  if (v.currentTime < +v.dataset.fin - 0.05) return;
  const caja = clipCaja(v);
  if (caja.querySelector(".clip-fin")) return;
  const fin = document.createElement("div"); fin.className = "clip-fin";
  if (v.poster) fin.style.backgroundImage = `linear-gradient(rgba(0,0,0,.7), rgba(0,0,0,.7)), url("${v.poster}")`;
  fin.innerHTML = `<div><b>✓ Terminó</b><button type="button" class="boton-borde clip-otra">↻ Verlo de nuevo</button></div>`;
  fin.querySelector(".clip-otra").addEventListener("click", () => { fin.remove(); v.currentTime = +v.dataset.ini; v.play(); });
  v.pause(); caja.appendChild(fin);
}, true);
document.addEventListener("play", (ev) => {
  const v = ev.target;
  if (v instanceof HTMLVideoElement) { const f = v.parentElement && v.parentElement.querySelector(".clip-fin"); if (f) f.remove(); }
}, true);
document.addEventListener("DOMContentLoaded", () => setTimeout(marcarClips, 400));
setTimeout(marcarClips, 1500);
document.addEventListener("click", () => setTimeout(marcarClips, 300));

/* ---------- Reproductor solo del fragmento, con entrada y salida en negro (Agu, 11 dic) ---------- */
function prepClip(v) {
  if (!v || !v.dataset.fin || v.dataset.clipUI) return;
  v.dataset.clipUI = "1";
  const a = +v.dataset.ini, b = +v.dataset.fin, D = b - a;
  v.controls = false;
  const caja = clipCaja(v);
  caja.classList.add("clip-propio");
  const negro = document.createElement("div"); negro.className = "clip-negro";
  const play = document.createElement("button"); play.type = "button"; play.className = "clip-play"; play.setAttribute("aria-label", "Reproducir"); play.textContent = "▶";
  const barra = document.createElement("div"); barra.className = "clip-barra";
  barra.innerHTML = `<button type="button" class="clip-bp" aria-label="Reproducir o pausar">▶</button><input type="range" class="clip-rango" min="0" max="${D}" step="0.1" value="0" aria-label="Avance del fragmento"><span class="clip-t">0:00 / ${clipFmt(D)}</span><button type="button" class="clip-pc" aria-label="Pantalla completa">⛶</button>`;
  caja.append(negro, play, barra);
  const bp = barra.querySelector(".clip-bp"), rango = barra.querySelector(".clip-rango"), tt = barra.querySelector(".clip-t");
  const alternar = () => { if (v.paused) { if (v.currentTime < a - 1 || v.currentTime >= b - 0.3) v.currentTime = a; v.play(); } else v.pause(); };
  play.addEventListener("click", alternar); bp.addEventListener("click", alternar); v.addEventListener("click", alternar);
  barra.querySelector(".clip-pc").addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else if (caja.requestFullscreen) caja.requestFullscreen(); });
  rango.addEventListener("input", () => { v.currentTime = a + +rango.value; });
  const pintar = () => {
    const t = Math.min(Math.max(v.currentTime - a, 0), D);
    rango.value = t; tt.textContent = `${clipFmt(t)} / ${clipFmt(D)}`;
    // Entra desde negro (primer segundo) y se va a negro (último segundo y medio); el sonido igual.
    const op = Math.max(t < 1 ? 1 - t : 0, D - t < 1.5 ? 1 - (D - t) / 1.5 : 0);
    negro.style.opacity = caja.querySelector(".clip-fin") ? 1 : (v.paused && t < 0.05 ? 0 : op);
    v.volume = Math.max(0, Math.min(1, 1 - op));
  };
  let raf = 0;
  const bucle = () => { pintar(); if (!v.paused) raf = requestAnimationFrame(bucle); };
  v.addEventListener("play", () => { caja.classList.add("reproduciendo"); bp.textContent = "❚❚"; cancelAnimationFrame(raf); bucle(); });
  v.addEventListener("pause", () => { caja.classList.remove("reproduciendo"); bp.textContent = "▶"; cancelAnimationFrame(raf); pintar(); });
  v.addEventListener("loadedmetadata", () => { if (v.currentTime < a) v.currentTime = a; });
  if (!v.paused) { caja.classList.add("reproduciendo"); bp.textContent = "❚❚"; bucle(); }
}
function prepClips() { document.querySelectorAll("video[data-fin]").forEach((v) => { if (v.dataset.fin) prepClip(v); }); }
document.addEventListener("play", (ev) => { if (ev.target instanceof HTMLVideoElement) prepClip(ev.target); }, true);
document.addEventListener("click", () => setTimeout(prepClips, 350));
setTimeout(prepClips, 1600);

/* ---------- Respuestas cortas (Agu, 11 dic): un párrafo, con contador ---------- */
const MAX_RESP = 500;
function prepRespuestas() {
  document.querySelectorAll("textarea[data-resp]").forEach((t) => {
    if (t.dataset.lim || t.dataset.retirada) return;
    t.dataset.lim = "1"; t.maxLength = MAX_RESP;
    t.placeholder = "Escribe aquí una respuesta breve";
    const c = document.createElement("div"); c.className = "resp-cont";
    const pintar = () => { const n = t.value.length; c.textContent = `${n} / ${MAX_RESP}`; c.classList.toggle("casi", n > MAX_RESP * 0.9); };
    t.addEventListener("input", pintar); t.after(c); pintar();
  });
}
setTimeout(prepRespuestas, 500);
setTimeout(prepRespuestas, 2000);

/* ---------- Foto o audio por pasaje (Agu, 12 dic) ---------- */
// El joven sube una foto de su diario o un audio; se guarda en el Drive de la estaca
// y queda con su link en la planilla, junto a sus respuestas.
const SUBIR_MAX = 15 * 1024 * 1024;
function aBase64(blob) {
  return new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = mal; r.readAsDataURL(blob); });
}
function achicarFoto(file) {
  return new Promise((ok) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => ok(b || file), "image/jpeg", 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ok(file); };
    img.src = url;
  });
}
function pintarSubidos(caja) {
  const id = caja.dataset.subir, lista = (estado.archivos || {})[id] || [];
  $(".subir__lista", caja).innerHTML = lista.map((a, i) => `<li>✓ ${a.tipo === "foto" ? "Foto enviada" : "Audio enviado"} a tu maestra (${a.hora})${a.url ? ` <button type="button" class="subir__borrar" data-i="${i}">Eliminar</button>` : ""}</li>`).join("");
}
// (Agu, 12 dic) Si se equivocó, puede eliminar lo que envió: se borra del Drive y de la planilla
async function borrarSubido(caja, i) {
  const lista = (estado.archivos || {})[caja.dataset.subir] || [], a = lista[i], c = estado.consejero, est = $(".subir__estado", caja);
  if (!a || !a.url || !c) return;
  est.textContent = "Eliminando…";
  try {
    const r = await llamarNube({ accion: "borrarArchivo", libro: CONFIG.CAPACITACION, nombre: c.nombre, barrio: c.barrio, url: a.url });
    if (!r || !r.ok) throw new Error("error");
    lista.splice(i, 1); guardar(); programarNube({}); pintarSubidos(caja);
    est.textContent = (a.tipo === "foto" ? "Foto eliminada." : "Audio eliminado.") + " Puedes enviar otro.";
  } catch (e) { est.textContent = "No se pudo eliminar. Revisa tu internet e inténtalo de nuevo."; }
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest(".subir__borrar"); if (!b) return;
  const caja = b.closest("[data-subir]"); if (caja) borrarSubido(caja, +b.dataset.i);
});
async function subirArchivo(caja, blob, nombreArchivo) {
  const est = $(".subir__estado", caja), c = estado.consejero;
  if (!c || !c.nombre) { est.textContent = "Primero entra por el Portal estudiantes."; return; }
  if (esEstaca()) { est.textContent = VISTA ? "Estás probando la página: no se envían fotos ni audios." : "En modo Estaca no se envían fotos ni audios."; return; }
  if (!CONFIG.ENDPOINT) { est.textContent = "No se pudo enviar."; return; }
  let tipo = blob.type || "";
  if (tipo.indexOf("image/") === 0) { blob = await achicarFoto(blob); tipo = "image/jpeg"; nombreArchivo = "foto.jpg"; }
  if (!/^(image|audio)\//.test(tipo)) { est.textContent = "Solo se pueden subir fotos o audios."; return; }
  if (blob.size > SUBIR_MAX) { est.textContent = "El archivo es muy grande (máximo 15 MB). Prueba con un audio más corto."; return; }
  const sec = caja.closest("[data-seccion]"), m = sec && sec.closest(".modulo");
  est.textContent = "Enviando… no cierres la página.";
  caja.classList.add("subir--enviando");
  try {
    const r = await llamarNube({
      accion: "archivo", libro: CONFIG.CAPACITACION, nombre: c.nombre, barrio: c.barrio,
      seccion: caja.dataset.subir, semana: m?.dataset.modulo || "", dia: sec?.dataset.dia || "",
      pasaje: tituloEs($("h2", sec)), tipo, nombreArchivo, datos: await aBase64(blob)
    });
    if (!r || !r.ok) throw new Error((r && r.error) || "error");
    estado.archivos = estado.archivos || {};
    (estado.archivos[caja.dataset.subir] = estado.archivos[caja.dataset.subir] || []).push({ tipo: tipo.indexOf("image") === 0 ? "foto" : "audio", url: r.url, hora: new Date().toLocaleString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) });
    guardar(); programarNube({}); pintarSubidos(caja);
    est.textContent = "";
  } catch (e) {
    est.textContent = e.message === "grande" ? "El archivo es muy grande. Prueba con uno más corto." : "No se pudo enviar. Revisa tu internet e inténtalo de nuevo.";
  } finally { caja.classList.remove("subir--enviando"); }
}
function iniciarSubir() {
  $$("[data-subir]").forEach((caja) => {
    pintarSubidos(caja);
    const inp = $("input[type=file]", caja);
    inp.addEventListener("change", () => { const f = inp.files[0]; inp.value = ""; if (f) subirArchivo(caja, f, f.name); });
    const bt = $(".subir__grabar", caja);
    if (!navigator.mediaDevices || !window.MediaRecorder) { bt.hidden = true; return; }
    let rec = null, trozos = [], tope = null;
    bt.addEventListener("click", async () => {
      if (rec) { rec.stop(); return; }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        rec = new MediaRecorder(s); trozos = [];
        rec.ondataavailable = (e) => e.data.size && trozos.push(e.data);
        rec.onstop = () => {
          clearTimeout(tope); s.getTracks().forEach((t) => t.stop());
          const tipo = (rec.mimeType || "audio/webm").split(";")[0];
          rec = null; bt.textContent = "🎤 Grabar audio"; bt.classList.remove("subir__grabar--on");
          // (Agu, 12 dic) Antes de enviar: escuchar, y elegir enviar o grabar de nuevo
          const blob = new Blob(trozos, { type: tipo }), url = URL.createObjectURL(blob);
          const prev = $(".subir__prev", caja);
          prev.hidden = false;
          prev.innerHTML = `<p>Escucha tu audio antes de enviarlo:</p><audio controls src="${url}"></audio>
            <div class="subir__btns"><button type="button" class="boton-rojo subir__enviar">Enviar a mi maestra</button><button type="button" class="boton-borde subir__otra">Grabar de nuevo</button></div>`;
          $(".subir__estado", caja).textContent = "";
          const cerrar = () => { prev.hidden = true; prev.innerHTML = ""; URL.revokeObjectURL(url); };
          $(".subir__enviar", prev).addEventListener("click", () => { cerrar(); subirArchivo(caja, blob, "audio" + (tipo.indexOf("mp4") > 0 ? ".m4a" : ".webm")); });
          $(".subir__otra", prev).addEventListener("click", () => { cerrar(); bt.click(); });
        };
        $(".subir__prev", caja).hidden = true; rec.start(); bt.textContent = "⏹ Detener"; bt.classList.add("subir__grabar--on");
        $(".subir__estado", caja).textContent = "Grabando… (máximo 5 minutos)";
        tope = setTimeout(() => rec && rec.stop(), 5 * 60 * 1000);
      } catch (e) { $(".subir__estado", caja).textContent = "No se pudo usar el micrófono. Puedes subir un audio grabado con tu celular."; }
    });
  });
}

/* ---------- Lectura asignada (Agu, 12 dic) ----------
   Capítulos del curso que debe el joven según la S4 (cuántos debe por semestre).
   Los que ya tiene registrados salen marcados; los demás, repartidos en 4 semanas. */
function lecturaItems() {
  const el = $("#lect-datos"); if (!el) return null;
  const sems = JSON.parse(el.textContent), p = estado.plan, lp = p && p.encontrado && Array.isArray(p.lectura) ? p.lectura : null;
  const items = [];
  sems.forEach((s) => {
    let pend = s.caps.length;
    if (lp) { const e = lp.find((x) => String(x.sem).replace(/[–—]/g, "-") === s.sem); pend = e ? Math.max(0, Math.min(s.caps.length, Number(e.pendientes) || 0)) : 0; }
    const leidos = s.caps.length - pend;
    s.caps.forEach((c, i) => items.push({ k: s.sem + "|" + i, t: c.t, es: c.es || c.t, u: c.u, ev: c.ev || s.ev || "", ya: i < leidos }));
  });
  return items;
}
function pintarLectura() {
  // (Agu, 12 dic) La lectura va en la introducción de cada semana, al lado de los pasajes
  const cajas = $$(".lect-sem"), items = lecturaItems(); if (!cajas.length || !items) return;
  estado.lectura = estado.lectura || {};
  const pend = items.filter((x) => !x.ya), ya = items.filter((x) => x.ya);
  // Los que marcó su maestro en el panel (Agu, 28 dic): salen marcados y solo él los puede desmarcar
  const deMaestro = new Set((estado.plan && estado.plan.leyo) || []), suya = (x) => !x.ya && !estado.lectura[x.k] && deMaestro.has(x.k);
  const li = (x) => `<li class="${x.ya || estado.lectura[x.k] || suya(x) ? "lect--ok" : ""}"><label><input type="checkbox" data-lect="${x.k}" ${x.ya || estado.lectura[x.k] || suya(x) ? "checked" : ""} ${x.ya || suya(x) ? "disabled" : ""}> <a href="${x.u}" target="_blank" rel="noopener">${esc(x.t)}</a></label>${suya(x) ? ` <small>${enPt("Lo marcó tu maestro", "Seu professor marcou", "Coché par ton instructeur", "Checked by your teacher")}</small>` : ""}${x.ev && !x.ya ? ` <span class="lect__ev">Sale en la ${esc(x.ev)}</span>` : ""}</li>`;
  // solo las semanas que el joven tiene que hacer
  const vis = cajas.filter((c) => { const m = c.closest(".modulo"); return m && !m.classList.contains("modulo--libre"); });
  const solo = $("#lect-solo"), usar = solo ? [solo] : vis.length ? vis : cajas;
  // (Agu, 12 dic) El capítulo de cada pasaje va en la semana en que se estudia ese pasaje; el resto se reparte parejo, en orden.
  const cap = (t) => String(t).split(":")[0].replace(/\s+/g, " ").trim();
  const grupos = usar.map(() => []), libres = [];
  const caps = usar.map((c) => new Set($$(".sem-listas > div:not(.lect-sem) li a", c.closest(".modulo") || c).map((a) => cap(a.textContent))));
  pend.forEach((x) => { const w = caps.findIndex((s) => s.has(cap(x.t))); if (w >= 0) grupos[w].push(x); else libres.push(x); });
  const meta = Math.ceil(pend.length / usar.length);
  let iw = 0;
  libres.forEach((x) => { while (iw < usar.length - 1 && grupos[iw].length >= meta) iw++; grupos[iw].push(x); });
  const orden = new Map(pend.map((x, i) => [x.k, i]));
  grupos.forEach((g) => g.sort((a, b) => orden.get(a.k) - orden.get(b.k)));
  cajas.forEach((c) => { c.innerHTML = ""; c.hidden = true; });
  usar.forEach((c, w) => {
    const g = grupos[w];
    let h = "";
    if (g.length) h = `<h3>${solo ? enPt("Lectura que te falta", "Leitura que falta", "Lecture qu’il te reste", "Reading you still need to do") : "Lectura de esta semana"}</h3><p class="lect__ayuda">Lee estos capítulos y márcalos cuando los termines.</p><ul class="lect__ul">${g.map(li).join("")}</ul>`;
    else if (!pend.length && w === 0) h = `<h3>Lectura</h3><p class="lect__listo">✓ Según tu registro de Seminario, ya tienes toda la lectura de este libro.</p>`;
    if (h) { c.innerHTML = h; c.hidden = false; }
  });
}
function lecturaResumen() {
  const items = lecturaItems(); if (!items) return null;
  const pend = items.filter((x) => !x.ya), hechos = pend.filter((x) => (estado.lectura || {})[x.k]);
  if (!pend.length) return null;
  return `Leyó ${hechos.length} de ${pend.length}` + (hechos.length ? ": " + hechos.map((x) => x.es).join(", ") : "");
}
function iniciarLectura() {
  pintarLectura();
  document.addEventListener("change", (ev) => {
    const cb = ev.target.closest("input[data-lect]"); if (!cb) return;
    estado.lectura = estado.lectura || {}; estado.lectura[cb.dataset.lect] = cb.checked;
    pintarLectura(); guardar();
    if (typeof actualizarProgreso === "function") actualizarProgreso();
    if (typeof pintarAvance === "function") pintarAvance(false);
    if (typeof programarNube === "function") programarNube();
  });
}
/* ---------- Módulos con pestañas: Introducción y Evaluaciones (Agu, 12 dic) ---------- */
const tabsDe = (m) => $$("[data-tab]", m).filter((s) => !s.classList.contains("no-necesita"));
function iniciarTabs() {
  $$(".modulo--tabs").forEach((m) => {
    const ss = tabsDe(m); if (ss.length < 2 || $(".tabs", m)) return;
    const tabs = document.createElement("div");
    tabs.className = "dias tabs";
    tabs.innerHTML = ss.map((s, k) => `<button type="button" class="dias__btn" data-tab-i="${k}">${esc(s.dataset.tab)}<small></small></button>`).join("");
    $(".modulo__cabecera", m).after(tabs);
    const pie = document.createElement("div");
    pie.className = "dias__pie tabs__pie";
    const fin = $("#finalizar", m);
    (fin || $(".modulo__nav", m)).before(pie);
    const ver = (k) => {
      ss.forEach((s, i) => { s.hidden = i !== k; });
      $$(".dias__btn", tabs).forEach((b) => b.classList.toggle("activo", +b.dataset.tabI === k));
      const ult = k === ss.length - 1;
      // (Agu, 12 dic) "Terminar el libro" va después de la última evaluación
      if (fin) fin.hidden = !ult;
      $(".modulo__nav", m).hidden = !ult;
      pie.innerHTML = (k > 0 ? `<button type="button" class="boton-borde" data-tab-ir="${k - 1}">← ${esc(ss[k - 1].dataset.tab)}</button>` : "<span></span>") +
        (!ult ? `<button type="button" class="boton-rojo" data-tab-ir="${k + 1}">Siguiente: ${esc(ss[k + 1].dataset.tab)} →</button>` : "<span></span>");
      m.dataset.tabActiva = k;
      pintarTabs();
    };
    m._verTab = ver;
    const ir = (k) => { ver(k); m.scrollIntoView({ behavior: "smooth" }); };
    tabs.addEventListener("click", (ev) => { const b = ev.target.closest(".dias__btn"); if (b) ir(+b.dataset.tabI); });
    pie.addEventListener("click", (ev) => { const b = ev.target.closest("[data-tab-ir]"); if (b) ir(+b.dataset.tabIr); });
    const pend = ss.findIndex((s) => !estado.secciones[s.id]);
    ver(pend < 0 ? 0 : pend);
  });
  const segunHash = () => {
    const id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
    const s = el && el.closest("[data-tab]"), m = s && s.closest(".modulo--tabs");
    if (m && m._verTab) m._verTab(Math.max(0, tabsDe(m).indexOf(s)));
  };
  window.addEventListener("hashchange", segunHash);
  segunHash();
}
function pintarTabs() {
  $$(".modulo--tabs").forEach((m) => {
    const ss = tabsDe(m);
    $$(".tabs .dias__btn", m).forEach((b) => {
      const s = ss[+b.dataset.tabI], ok = !!(s && estado.secciones[s.id]);
      b.classList.toggle("hecho", ok); $("small", b).textContent = ok ? " ✓" : "";
    });
  });
  bloquearLibro();
}

/* (Agu, 12 dic) Las semanas y las evaluaciones aparecen recién cuando se lee la introducción del libro */
function introLeida() {
  // (Agu, 12 dic) Las semanas se abren recién al presionar "Siguiente: Semana 1"
  const m = $("#modulo-0"); if (!m) return true;
  // (Agu, 27 dic) Si no debe clases de este libro, no hay introducción que leer: ve el aviso y los recursos
  const p = estado.plan, sinDeuda = !!(p && p.encontrado && !(p.debe > 0));
  return !!estado.introAbierta || esEstaca() || sinDeuda;
}
// (Agu, 12 dic) La introducción son 2 páginas: "Qué tienes que hacer" → "Los 3 principios"; sin botones arriba
let introPag = null;
function mostrarIntroPag(id) {
  introPag = id;
  $$(".intro-pag").forEach((s) => s.classList.toggle("pag-activa", s.id === id));
}
function pintarIntroSiguiente() {
  if (!$("#intro-libro")) return;
  if (!introPag) mostrarIntroPag(window.IDIOMA_CAMBIADO && /^#intro-(libro|principios)$/.test(location.hash) ? location.hash.slice(1) : estado.secciones["intro-libro"] ? "intro-principios" : "intro-libro");
  const box = $(".intro-siguiente"); if (box) box.hidden = !estado.secciones["intro-principios"] || !!estado.introAbierta;
}
document.addEventListener("change", (ev) => { if (ev.target.closest("#intro-principios .completar")) setTimeout(pintarIntroSiguiente, 20); });
document.addEventListener("click", (ev) => {
  if (ev.target.closest("#intro-sig")) {
    estado.secciones["intro-libro"] = true; guardar();
    const cb = $("#intro-libro .completar input"); if (cb) cb.checked = true;
    mostrarIntroPag("intro-principios"); pintarIntroSiguiente();
    const m0 = $("#modulo-0"); if (m0) m0.scrollIntoView({ behavior: "smooth" });
  } else if (ev.target.closest("#intro-ant")) {
    mostrarIntroPag("intro-libro");
    const m0 = $("#modulo-0"); if (m0) m0.scrollIntoView({ behavior: "smooth" });
  }
});
document.addEventListener("click", (ev) => {
  if (!ev.target.closest("#abrir-semanas")) return;
  estado.introAbierta = true; guardar();
  pintarIntroSiguiente(); bloquearLibro();
  if (typeof irALoQueToca === "function") irALoQueToca(); else if (typeof activarModulo === "function") activarModulo("1", null);
});
function bloquearLibro() {
  const bloq = !introLeida();
  const antes = document.body.classList.contains("libro-bloqueado");
  document.body.classList.toggle("libro-bloqueado", bloq);
  pintarIntroSiguiente();
  if (bloq) {
    const act = $(".modulo.activo");
    if ((!act || act.id !== "modulo-0") && typeof activarModulo === "function") activarModulo("0", null);
  }
}

/* Respuestas cerradas de la evaluación: marcar la referencia y completar la palabra que falta */
function sincronizarEval(ta, valor) {
  if (ta.value === valor) return;
  ta.value = valor;
  ta.dispatchEvent(new Event("input", { bubbles: true }));
  ta.dispatchEvent(new Event("change", { bubbles: true }));
}
function iniciarEvalCerrada() {
  document.addEventListener("change", (ev) => {
    const r = ev.target.closest(".ev-ops input[type=radio]"); if (!r) return;
    const ta = $(`textarea[data-resp="${r.closest(".ev-ops").dataset.para}"]`);
    if (ta) sincronizarEval(ta, r.value);
  });
  document.addEventListener("input", (ev) => {
    const b = ev.target.closest(".ev-blank"); if (!b) return;
    const li = b.closest(".ev-comp") || b.closest("li"), ta = $("textarea[data-resp]", li);
    if (ta) sincronizarEval(ta, $$(".ev-blank", li).map((x) => x.value.trim() || "___").join(" / ").replace(/^(___ \/ )*___$/, ""));
  });
  // Mostrar lo guardado
  const pintar = () => {
    $$(".ev-ops").forEach((o) => {
      const ta = $(`textarea[data-resp="${o.dataset.para}"]`), v = ta ? ta.value.trim() : "";
      $$("input[type=radio]", o).forEach((r) => { r.checked = r.value === v; });
    });
    $$(".ev-comp").forEach((li) => {
      const ta = $("textarea[data-resp]", li), v = ta ? ta.value : "";
      if (!v) return;
      const ps = v.split(" / ");
      $$(".ev-blank", li).forEach((b, i) => { if (document.activeElement !== b) b.value = (ps[i] || "") === "___" ? "" : (ps[i] || ""); });
    });
  };
  [300, 1500, 4000].forEach((t) => setTimeout(pintar, t));
}
document.addEventListener("DOMContentLoaded", () => setTimeout(() => { iniciarTabs(); iniciarEvalCerrada(); bloquearLibro(); }, 150));
document.addEventListener("change", () => setTimeout(pintarTabs, 150));
window.addEventListener("hashchange", () => setTimeout(bloquearLibro, 30));

/* ---------- Terminar la capacitación ---------- */
function resumenAvance() {
  return modulos().map((m) => {
    const n = m.dataset.modulo;
    const ss = $$("[data-seccion]", m);
    const hechas = ss.filter((s) => estado.secciones[s.id]).length;
    const tienePreguntas = DATOS.preguntas.some((q) => String(q.modulo) === etiquetaModulo(n));
    const rep = estado.repasos[n];
    return { n, titulo: $(".modulo__cabecera h2", m).textContent, tituloEs: tituloEs($(".modulo__cabecera h2", m)), hechas, total: ss.length,
             tienePreguntas, repaso: rep, listo: hechas === ss.length && (!tienePreguntas || !!rep) };
  });
}
function pintarFinal() {
  const cont = $("#final-resumen");
  if (!cont) return;
  const r = resumenAvance(), todo = r.every((x) => x.listo);
  cont.innerHTML = `<ul class="final__lista">` + r.map((x) =>
    `<li class="${x.listo ? "ok" : ""}"><a href="#modulo-${x.n}">Semana ${x.n}: ${esc(x.titulo)}</a><span>${x.hechas} de ${x.total} secciones · ` +
    (x.repaso ? `repaso ${x.repaso.puntaje} de ${x.repaso.total}` : x.tienePreguntas ? "repaso pendiente" : "sin repaso") + `</span></li>`).join("") + `</ul>` +
    (() => {
      return ""; // (Agu, 11 dic) sin desglose de respuestas
    })() +
    (todo ? "" : `<p class="final__falta">Te falta completar lo que está en gris. Haz clic en la semana para terminarla.</p>`);
  const btn = $("#final-enviar");
  btn.disabled = !todo || !!estado.finalizado;
  btn.textContent = estado.finalizado ? "Curso enviado ✓" : "Finalizar y enviar";
  const conf = $("#final-confirmacion");
  if (estado.finalizado) {
    conf.innerHTML = `<div class="aviso aviso--ok"><b>¡Listo, ${esc(estado.consejero?.nombre?.split(" ")[0] || "")}! Terminaste la parte en línea.</b><br>` +
      (CONFIG.ENDPOINT ? "Tu maestra ya recibió tu avance." : "Toma una captura de pantalla de este resumen y envíasela a tu maestra.") +
      `<br>No olvides la <a href="#reunion-maestra">reunión con tu maestra</a>.</div>`;
  } else conf.innerHTML = "";
}
function iniciarFinal() {
  const btn = $("#final-enviar");
  if (!btn) return;
  btn.addEventListener("click", () => {
    if (!pedirRegistro()) return;
    const r = resumenAvance();
    if (!r.every((x) => x.listo)) return;
    estado.finalizado = new Date().toISOString(); guardar();
    // Recién aquí se envía todo junto: los coordinadores solo reciben capacitaciones terminadas.
    const correctas = r.reduce((a, x) => a + (x.repaso?.puntaje || 0), 0), total = r.reduce((a, x) => a + (x.repaso?.total || 0), 0);
    const modulosInforme = r.map((x) => ({ n: x.n, titulo: x.tituloEs, puntaje: x.repaso?.puntaje ?? "", total: x.repaso?.total ?? "" }));
    const respuestas = Object.entries(estado.respuestas).flatMap(([m, lista]) => (lista || []).filter(Boolean).map((q) => ({ modulo: m, ...q })));
    enviar("final", { desarrollo: respuestasDesarrollo(), correctas, totalPreguntas: total, bailes: estado.bailes.join(", "), modulos: modulosInforme, respuestas });
    pintarFinal();
  });
  pintarFinal();
}

function ponerDeLaNube(r) {
  ALMACEN.setItem(CLAVE, JSON.stringify({ ...r.estado, consejero: estado.consejero, plan: r.plan || null, _heredado: undefined, irAlPlan: true }));
}
// La primera vez que abre este libro en el aparato: se trae su plan y lo que ya hizo. Si en el aparato quedó algo más nuevo, vale eso
async function revisarHeredado() {
  if (!estado._heredado) return false;
  const caja = $("#registro"), decir = (t) => { if (caja) { caja.classList.add("registro--buscando"); caja.innerHTML = `<p role="status">${t}</p>`; } };
  decir("Estamos buscando tus tareas…");
  try {
    const c = estado.consejero, r = await llamarNube({ accion: "cargar", libro: CONFIG.CAPACITACION, nombre: c.nombre, barrio: c.barrio });
    if (!r || !r.ok) throw new Error((r && r.error) || "error");
    if (r.estado && (r.estado.mod || 0) >= (estado.mod || 0)) ponerDeLaNube(r);
    else { delete estado._heredado; estado.plan = r.plan || null; estado.irAlPlan = true; guardar(); }
    location.reload();
  } catch (e) { decir("No pudimos abrir tus tareas. Revisa tu internet y vuelve a cargar la página."); }
  return true;
}

/* ---------- Inicio ---------- */
(async () => {
  await cargarDatos();
  iniciarModulos();
  iniciarSecciones();
  iniciarRepasos();
  iniciarBailes();
  iniciarDesarrollo();
  iniciarFinal();
  pintarSegunSesion();
  aplicarPlan();
  pintarAvance(false);
  iniciarDias();
  if (await revisarHeredado()) return;
  iniciarPlan();
  iniciarNube();
  iniciarSubir();
  iniciarLectura();

})();
