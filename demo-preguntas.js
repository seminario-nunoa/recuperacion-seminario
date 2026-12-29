/* Demo "4 o 6 preguntas". No guarda ni envía nada. */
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


document.querySelectorAll(".video[data-mp4]").forEach((c) => {
  c.querySelector(".poster").addEventListener("click", () => {
    if (c.querySelector(".video__marco")) return;
    const d = document.createElement("div"); d.className = "video__marco";
    const v = document.createElement("video");
    v.controls = true; v.autoplay = true; v.playsInline = true; v.poster = c.dataset.miniatura; v.src = c.dataset.mp4;
    v.addEventListener("error", () => { d.innerHTML = '<div class="video__error">No se pudo cargar el video aquí. <a target="_blank" rel="noopener">Ábrelo en la Biblioteca del Evangelio</a>.</div>'; d.querySelector("a").href = c.dataset.enlace; });
    d.appendChild(v); c.insertBefore(d, c.firstChild); c.querySelector(".poster").hidden = true;
  });
});
const nota = document.getElementById("demo-nota");
function ver(n) {
  document.querySelectorAll("[data-solo6]").forEach((e) => { e.hidden = n !== 6; });
  document.querySelectorAll("[data-ver]").forEach((b) => { const on = +b.dataset.ver === n; b.classList.toggle("activo", on); b.setAttribute("aria-pressed", on); });
  nota.textContent = n === 6 ? "3 preguntas por pasaje · cerca de 1 hora el día" : "2 preguntas por pasaje · unos 50 minutos el día";
  history.replaceState(null, "", "#" + n);
}
document.querySelectorAll("[data-ver]").forEach((b) => b.addEventListener("click", () => ver(+b.dataset.ver)));
ver(location.hash === "#6" ? 6 : 4);
