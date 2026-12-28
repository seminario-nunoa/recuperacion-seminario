/* Tareas de 2027 (Agu, 28 dic): la maestra marca las clases que cada joven tiene que recuperar;
   él ve solo esas, las hace completas y se las envía.
   Usa la misma planilla que los otros libros, con el código T27. Los borradores se guardan solos;
   a la maestra le llegan solo las clases que el joven envía. */
(function () {
  // En false, nada sale de este aparato.
  const ABIERTO = true;
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbypZ7tE8Ldmd-Umi1ZrmEOsA6CKqILwZ8QRbHNXbuuIn77Xoad4OoVaZSm_u68-OSU/exec";
  const LIBRO = "T27", REINICIO = "2026-12-27"; // el mismo REINICIO de app.js y de la planilla
  const CLAVE = "seminario-tareas-2027", MAX_ARCHIVO = 15 * 1024 * 1024;
  const $ = (id) => document.getElementById(id), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
  const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const NUM = document.body.dataset.clase || "";

  /* ---------- Lo guardado ---------- */
  let est = leer(CLAVE) || {};
  est.clases = est.clases || {};
  if (!est.nombre && !est.cambio) {
    // Si ya escribió su nombre en otro libro, se usa el mismo
    for (const b of ["LDM", "DYC", "AT", "NT"]) {
      const c = (leer("seminario-rec-" + b) || {}).consejero;
      if (c && c.nombre) { est = leer(CLAVE + "@" + plano(c.nombre)) || { clases: {} }; est.nombre = c.nombre; est.barrio = c.barrio || ""; break; }
    }
  }
  const guardar = () => localStorage.setItem(CLAVE, JSON.stringify(esEstaca() ? { nombre: est.nombre, clases: {} } : est)); // Estaca solo mira
  const esEstaca = () => plano(est.nombre) === "estaca";
  const enLinea = () => ABIERTO && est.nombre && !esEstaca();
  const clase = () => (est.clases[NUM] = est.clases[NUM] || { r: {}, a: [] });
  function juntar(otro) { // por clase manda lo más nuevo
    Object.entries((otro && otro.clases) || {}).forEach(([n, c]) => { if (!est.clases[n] || (c.mod || 0) > (est.clases[n].mod || 0)) est.clases[n] = c; });
  }
  async function llamar(cuerpo) {
    const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ libro: LIBRO, reinicio: REINICIO, nombre: est.nombre, barrio: est.barrio || "", ...cuerpo }) });
    return r.json();
  }

  /* ---------- Nube ---------- */
  let traido = false, reloj = null, cola = Promise.resolve();
  async function traer() { // antes de guardar por primera vez se junta con lo de otro aparato, para no pisarlo
    if (traido || !enLinea()) return;
    const r = await llamar({ accion: "cargar" });
    if (!r.ok) throw new Error(r.error || "error");
    revisarElegido(r);
    if (est.cerrado) throw new Error("noaprobado");
    if (r.existe) { juntar(r.estado); guardar(); }
    traido = true;
  }
  function revisarElegido(r) { // solo hace tareas quien fue elegido por su maestra (Agu, 28 dic)
    est.cerrado = !(r.plan && r.plan.aprobado);
    est.tareas = ((r.plan && r.plan.tareas) || []).map(String); // las clases que le marcó su maestra
    guardar(); pintarNombre();
  }
  // Las marcadas y las que ya envió. Estaca las ve todas
  const leToca = (n) => !enLinea() || (est.tareas || []).includes(n) || !!(est.clases[n] && est.clases[n].envio);
  function respuestasEnviadas() {
    const out = [];
    Object.entries(est.clases).forEach(([n, c]) => {
      if (c.envio) c.envio.filas.forEach((f) => out.push({ id: f.id, semana: "Clase " + n, dia: "", pasaje: c.envio.titulo, pregunta: f.p, respuesta: f.r }));
    });
    return out;
  }
  function subir() {
    cola = cola.catch(() => {}).then(async () => {
      await traer();
      const r = await llamar({ accion: "guardar", estado: est, clases: Object.values(est.clases).filter((c) => c.envio).length, total: 0, diario: 0, terminado: false, respuestas: respuestasEnviadas() });
      if (!r.ok) throw new Error(r.error || "error");
    });
    return cola;
  }
  function decir(t) { if ($("t-nube")) $("t-nube").textContent = t; }
  function programar() {
    guardar();
    if (!enLinea()) { decir(est.nombre && !esEstaca() ? "Guardado en este aparato." : ""); return; }
    decir("Guardando…"); clearTimeout(reloj);
    reloj = setTimeout(() => subir().then(() => decir("Guardado.")).catch((e) => decir(e.message === "noaprobado" ? "" : "Sin conexión. Quedó guardado en este aparato.")), 3000);
  }
  window.addEventListener("online", () => { if (est.nombre) programar(); });

  /* ---------- Nombre ---------- */
  function pintarNombre() {
    document.body.classList.toggle("t-sin-nombre", !est.nombre);
    document.body.classList.toggle("t-cerrado", !!(enLinea() && est.cerrado));
    document.body.classList.toggle("t-no-marcada", !!(NUM && est.nombre && !est.cerrado && !leToca(NUM)));
    if ($("t-hola")) $("t-hola").textContent = esEstaca() ? "Estaca: puedes revisar todas las clases y no se guarda nada." : est.nombre || "";
  }
  if ($("t-form")) {
    $("t-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nombre = ev.target.nombre.value.trim().replace(/\s+/g, " "), msg = $("t-form-msg"), b = ev.target.querySelector("button");
      if (plano(nombre) !== "estaca" && nombre.split(" ").length < 2) { msg.textContent = "Escribe tu nombre y tu apellido."; return; }
      est = leer(CLAVE + "@" + plano(nombre)) || { clases: {} };
      est.nombre = nombre; est.barrio = est.barrio || ""; traido = false;
      if (enLinea()) {
        b.disabled = true; msg.textContent = "Revisando…";
        try {
          const r = await llamar({ accion: "cargar" });
          if (!r.ok && r.error === "noencontrado") { est = { clases: {} }; b.disabled = false; msg.textContent = "No encontramos ese nombre. Escribe tu primer nombre y tu primer apellido. Si sigue sin aparecer, habla con tu maestra."; return; }
          if (r.ok) { est.barrio = r.barrio || ""; revisarElegido(r); if (r.existe) juntar(r.estado); }
        } catch (e) { /* sin internet: sigue en este aparato */ }
      }
      guardar(); location.reload();
    });
    $("t-cambiar").addEventListener("click", async () => {
      clearTimeout(reloj);
      if (enLinea()) { $("t-cambiar").disabled = true; try { await Promise.race([subir(), new Promise((ok) => setTimeout(ok, 4000))]); } catch (e) { /* queda en el aparato */ } }
      if (!esEstaca()) localStorage.setItem(CLAVE + "@" + plano(est.nombre), JSON.stringify(est));
      localStorage.setItem(CLAVE, JSON.stringify({ clases: {}, cambio: true })); location.reload();
    });
  }

  /* ---------- Una clase ---------- */
  function iniciarClase() {
    const cajas = $$(".t-resp"), marcas = $$(".t-chk"), extras = $$(".t-blanco, .t-escala input"), grupos = $$(".t-basta[data-g]");
    const c0 = est.clases[NUM] || { r: {}, a: [] };
    extras.forEach((x, i) => { x.dataset.x = "x" + i; });
    cajas.forEach((t) => { t.value = c0.r[t.dataset.resp] || ""; });
    marcas.forEach((m) => { m.checked = !!c0.r[m.dataset.resp]; });
    extras.forEach((x) => { const v = c0.r[x.dataset.x]; if (x.type === "radio") x.checked = !!v; else x.value = v || ""; });
    const lleno = (t) => t.value.trim() !== "";
    const filas = () => cajas.filter(lleno).map((t) => ({ id: t.dataset.resp, p: t.dataset.pregunta, r: t.value.trim() }))
      .concat(marcas.filter((m) => m.checked).map((m) => ({ id: m.dataset.resp, p: m.dataset.pregunta, r: "Ya lo escribió en sus Escrituras" })));
    function faltan() {
      const partes = new Map(); // lo que falta en cada opción (A, B, C) y, en null, fuera de ellas
      const sumar = (x, k) => { const o = x.closest("[data-ops]"); partes.set(o, (partes.get(o) || 0) + k); };
      cajas.filter((t) => !t.dataset.grupo).forEach((t) => sumar(t, lleno(t) ? 0 : 1));
      marcas.forEach((m) => sumar(m, m.checked ? 0 : 1));
      grupos.forEach((g) => sumar(g, Math.max(0, +g.dataset.min - cajas.filter((t) => t.dataset.grupo === g.dataset.g && lleno(t)).length)));
      const menor = {}; // de cada juego de opciones basta terminar una: cuenta la que está más cerca
      let n = partes.get(null) || 0;
      partes.forEach((k, o) => { if (o) menor[o.dataset.ops] = Math.min(k, menor[o.dataset.ops] ?? k); });
      Object.values(menor).forEach((k) => { n += k; });
      return n;
    }
    function contar() {
      cajas.forEach((t) => { t.nextElementSibling.textContent = t.value.length + " / 500"; });
      const n = faltan(), c = est.clases[NUM] || {}, foto = (c.a || []).length > 0;
      const cambio = c.envio && JSON.stringify(c.envio.filas) !== JSON.stringify(filas());
      $("t-cuenta").textContent = c.envio && !cambio ? "Ya enviaste esta clase a tu maestra." : n === 0 ? "Ya respondiste todo lo de esta clase." :
        (n === 1 ? "Te falta 1 respuesta" : "Te faltan " + n + " respuestas") + (foto ? ". Si están en la foto o el audio que subiste, puedes enviar igual." : ". También puedes responder en tu cuaderno y subir una foto.");
      $("t-enviar").textContent = c.envio ? "Enviar los cambios" : "Enviar a mi maestra";
      $("t-enviar").disabled = !est.nombre || (n > 0 && !foto) || (c.envio && !cambio);
    }
    function anotar() {
      const r = {};
      cajas.filter(lleno).forEach((t) => { r[t.dataset.resp] = t.value; });
      marcas.filter((m) => m.checked).forEach((m) => { r[m.dataset.resp] = true; });
      extras.forEach((x) => { if (x.type === "radio" ? x.checked : x.value) r[x.dataset.x] = x.type === "radio" ? true : x.value; });
      Object.assign(clase(), { r: r, mod: Date.now() });
      contar(); programar();
    }
    cajas.concat(marcas, extras).forEach((t) => t.addEventListener("input", anotar));
    contar();
    $("t-enviar").addEventListener("click", async () => {
      const msg = $("t-msg"), c = clase(), antes = c.envio;
      if (esEstaca()) { msg.textContent = "En modo Estaca no se envía nada."; return; }
      if (!ABIERTO) { msg.textContent = "Todavía no se puede enviar. Tus respuestas quedaron guardadas en este aparato."; return; }
      clearTimeout(reloj); $("t-enviar").disabled = true; msg.textContent = "Enviando…";
      const fs = filas();
      // Lo que borró después de enviar llega vacío, para que la maestra no vea una respuesta vieja
      ((antes && antes.filas) || []).forEach((f) => { if (!fs.some((x) => x.id === f.id)) fs.push({ id: f.id, p: f.p, r: "" }); });
      try {
        await traer();
        const d = clase(); d.envio = { titulo: document.body.dataset.titulo, cuando: Date.now(), filas: fs }; d.mod = Date.now(); guardar();
        await subir();
        d.envio.filas = filas(); guardar();
        msg.textContent = "Listo. Tu maestra ya puede leerla."; programar();
      } catch (e) {
        const d = clase(); if (antes) d.envio = antes; else delete d.envio; guardar();
        msg.textContent = e.message === "noencontrado" ? "No encontramos tu nombre. Habla con tu maestra." : e.message === "noaprobado" ? "Tus tareas todavía no están abiertas. Habla con tu maestra." : e.message === "recargar" ? "Vuelve a cargar la página e inténtalo otra vez." : "No se pudo enviar. Revisa tu internet e inténtalo de nuevo.";
      }
      contar();
    });

    /* Foto o audio */
    const caja = $("t-subir"), aviso = $("t-subir-est");
    function pintar() {
      const ul = $("t-subidos"); ul.textContent = "";
      ((est.clases[NUM] || {}).a || []).forEach((a, i) => {
        const li = document.createElement("li"), b = document.createElement("button");
        li.textContent = a.tipo === "foto" ? "Foto subida " : "Audio subido "; b.type = "button"; b.className = "subir__borrar"; b.textContent = "Eliminar";
        b.addEventListener("click", async () => {
          aviso.textContent = "Eliminando…";
          try { const r = await llamar({ accion: "borrarArchivo", url: a.url }); if (!r.ok) throw 0; clase().a.splice(i, 1); clase().mod = Date.now(); pintar(); contar(); programar(); aviso.textContent = ""; }
          catch (e) { aviso.textContent = "No se pudo eliminar. Revisa tu internet e inténtalo de nuevo."; }
        });
        li.append(b); ul.append(li);
      });
    }
    async function achicar(f) {
      try {
        const m = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(m.width, m.height)), v = document.createElement("canvas");
        v.width = Math.round(m.width * k); v.height = Math.round(m.height * k); v.getContext("2d").drawImage(m, 0, 0, v.width, v.height);
        return (await new Promise((ok) => v.toBlob(ok, "image/jpeg", .85))) || f;
      } catch (e) { return f; }
    }
    $("t-archivo").addEventListener("change", async (ev) => {
      let f = ev.target.files[0]; ev.target.value = "";
      if (!f) return;
      if (esEstaca()) { aviso.textContent = "En modo Estaca no se envía nada."; return; }
      if (!ABIERTO) { aviso.textContent = "Todavía no se pueden subir fotos ni audios."; return; }
      const foto = f.type.startsWith("image/"), nombre = f.name;
      if (!foto && !f.type.startsWith("audio/")) { aviso.textContent = "Solo se pueden subir fotos o audios."; return; }
      aviso.textContent = "Subiendo. No cierres la página."; caja.classList.add("subir--enviando");
      try {
        if (foto) f = await achicar(f);
        if (f.size > MAX_ARCHIVO) throw new Error("grande");
        const datos = await new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(l.result.split(",")[1]); l.onerror = no; l.readAsDataURL(f); });
        const r = await llamar({ accion: "archivo", seccion: "c" + NUM, semana: "Clase " + NUM, dia: "", pasaje: document.body.dataset.titulo, tipo: f.type.split(";")[0], nombreArchivo: foto && f.type === "image/jpeg" ? "foto.jpg" : nombre, datos: datos });
        if (!r.ok) throw new Error(r.error);
        const c = clase(); c.a = c.a || []; c.a.push({ tipo: foto ? "foto" : "audio", url: r.url }); c.mod = Date.now();
        pintar(); contar(); programar(); aviso.textContent = "";
      } catch (e) { aviso.textContent = e.message === "grande" ? "El archivo es muy grande. Prueba con uno más corto." : "No se pudo subir. Revisa tu internet e inténtalo de nuevo."; }
      caja.classList.remove("subir--enviando");
    });
    pintar();
  }

  /* ---------- La lista ---------- */
  function pintarLista() {
    $$(".t-lista li").forEach((li) => {
      const c = est.clases[li.dataset.n], e = li.querySelector(".t-estado");
      e.textContent = !c ? "" : c.envio ? "Enviada" : Object.keys(c.r || {}).length || (c.a || []).length ? "Empezada" : "";
    });
  }
  function iniciarLista() {
    const filas = $$(".t-lista li"), ocultar = () => $$(".t-lista").forEach((l) => { l.previousElementSibling.hidden = l.hidden = ![...l.children].some((x) => !x.hidden); });
    function pintarTodo(listo) {
      pintarLista();
      if (!enLinea()) return;
      filas.forEach((f) => { f.hidden = !leToca(f.dataset.n); }); ocultar();
      document.querySelector(".t-buscar").hidden = true;
      const hay = filas.some((f) => !f.hidden);
      $("t-guia").textContent = hay ? "Estas son las clases que te marcó tu maestra. Haz cada una completa." : listo ? "Tu maestra todavía no te ha marcado clases. Habla con ella." : "Buscando tus clases…";
    }
    $("t-busca").addEventListener("input", (e) => {
      const q = plano(e.target.value), n = /^\d+$/.test(q);
      filas.forEach((f) => { f.hidden = !!q && (n ? f.dataset.n !== q : !plano(f.textContent).includes(q)); });
      ocultar();
      $("t-nada").hidden = filas.some((f) => !f.hidden);
    });
    pintarTodo(!!est.tareas);
    if (enLinea()) traer().then(() => pintarTodo(true)).catch((e) => { if (e.message !== "noaprobado" && !filas.some((f) => !f.hidden)) $("t-guia").textContent = "No pudimos ver tus clases. Revisa tu internet y vuelve a cargar la página."; });
  }

  if (est.cambio) delete est.cambio;
  pintarNombre();
  if (NUM) {
    // Al abrir se mira qué le marcó su maestra y si hay algo más nuevo de otro aparato
    const mod = () => (est.clases[NUM] || {}).mod || 0, antes = mod();
    let escribio = false;
    iniciarClase();
    document.addEventListener("input", () => { escribio = true; }, { once: true });
    if (enLinea()) traer().then(() => { if (!escribio && mod() > antes) location.reload(); }).catch(() => {});
  }
  if ($("t-busca")) iniciarLista();
})();
