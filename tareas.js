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
  const VISTA = !!sessionStorage.getItem("seminario-vista"), ALMACEN = VISTA ? sessionStorage : localStorage; // un supervisor mirando: nada se guarda
  const $ = (id) => document.getElementById(id), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
  const leer = (k) => { try { return JSON.parse(ALMACEN.getItem(k) || "null"); } catch (e) { return null; } };
  const NUM = document.body.dataset.clase || "";
  // tareas-2027/pt/, fr/ y en/ son las mismas clases en otro idioma. A la planilla siempre llega lo mismo
  const ID = document.body.dataset.idioma || "", T = (es, pt, fr, en) => ({ pt, fr, en }[ID] ?? es);

  /* ---------- Lo guardado ---------- */
  // (Agu, 28 dic) Portal estudiantes: ya entró con su nombre y su clave. Si no, se le pide y vuelve a esta misma clase
  const K_SESION = "seminario-portal", SES = leer(K_SESION), RAIZ = document.currentScript.src.replace(/[^/]*$/, "");
  function pedirEntrada(salio) {
    document.documentElement.style.visibility = "hidden";
    location.replace(RAIZ + "portal.html?ir=tareas-2027/" + (ID && ID + "/") + (location.pathname.split("/").pop() || "index.html") + (salio ? "&salio=1" : ""));
  }
  if (!SES) return pedirEntrada();
  const barra = document.createElement("script"); barra.src = RAIZ + "portal.js?v=20261229en2"; barra.onload = () => { if (window.IDIOMA_CAMBIADO && NUM) programar(); }; document.body.append(barra); // botones de arriba
  let est = leer(CLAVE) || {};
  if (est.nombre && plano(est.nombre) !== plano(SES.nombre)) { // lo de otro joven se guarda aparte
    if (plano(est.nombre) !== "estaca") ALMACEN.setItem(CLAVE + "@" + plano(est.nombre), JSON.stringify(est));
    est = {};
  }
  if (!est.nombre) est = leer(CLAVE + "@" + plano(SES.nombre)) || {};
  est.nombre = SES.nombre; est.barrio = SES.barrio || ""; est.clases = est.clases || {};
  const guardar = () => ALMACEN.setItem(CLAVE, JSON.stringify(esEstaca() ? { nombre: est.nombre, clases: {} } : est)); // Estaca solo mira
  const esEstaca = () => plano(est.nombre) === "estaca";
  const enLinea = () => ABIERTO && est.nombre && !esEstaca();
  const clase = () => (est.clases[NUM] = est.clases[NUM] || { r: {}, a: [] });
  function juntar(otro) { // por clase manda lo más nuevo
    Object.entries((otro && otro.clases) || {}).forEach(([n, c]) => { if (!est.clases[n] || (c.mod || 0) > (est.clases[n].mod || 0)) est.clases[n] = c; });
  }
  async function llamar(cuerpo) {
    if (VISTA && cuerpo.accion !== "cargar") return { ok: false, error: "vista" };
    const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ libro: LIBRO, reinicio: REINICIO, nombre: est.nombre, barrio: est.barrio || "", sesion: SES.sesion, ...cuerpo }) });
    const x = await r.json();
    if (x && x.error === "sesion") { guardar(); ALMACEN.removeItem(K_SESION); pedirEntrada(true); }
    return x;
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
    est.completar = ((r.plan && r.plan.completar) || []).map(String); // las que su maestra le devolvió con "Le falta completar"
    guardar(); pintarNombre();
  }
  const devuelta = (n) => (est.completar || []).includes(n);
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
    if (VISTA) return;
    if (!enLinea()) { decir(est.nombre && !esEstaca() ? T("Guardado en este aparato.", "Salvo neste aparelho.", "Enregistré sur cet appareil.", "Saved on this device.") : ""); return; }
    decir(T("Guardando…", "Salvando…", "Enregistrement…", "Saving…")); clearTimeout(reloj);
    reloj = setTimeout(() => subir().then(() => decir(T("Guardado.", "Salvo.", "Enregistré.", "Saved."))).catch((e) => decir(e.message === "noaprobado" ? "" : T("Sin conexión. Quedó guardado en este aparato.", "Sem conexão. Ficou salvo neste aparelho.", "Pas de connexion. C’est enregistré sur cet appareil.", "No connection. It was saved on this device."))), 3000);
  }
  window.addEventListener("online", () => { if (est.nombre) programar(); });

  /* ---------- Nombre ---------- */
  function pintarNombre() {
    document.body.classList.toggle("t-sin-nombre", !est.nombre);
    document.body.classList.toggle("t-cerrado", !!(enLinea() && est.cerrado));
    document.body.classList.toggle("t-no-marcada", !!(NUM && est.nombre && !est.cerrado && !leToca(NUM)));
    if ($("t-hola")) $("t-hola").textContent = VISTA && esEstaca() ? "" : esEstaca() ? T("Estaca: puedes revisar todas las clases y no se guarda nada.", "Estaca: você pode ver todas as aulas e nada é salvo.", "Pieu : tu peux voir tous les cours et rien n’est enregistré.", "Stake: you can look through all the classes, and nothing is saved.") : est.nombre || "";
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
      $("t-cuenta").textContent = c.envio && !cambio && devuelta(NUM) ? T("Tu maestra la revisó y te falta completar algo. Corrige tus respuestas y envíala otra vez.", "Sua professora a revisou e falta completar algo. Corrija suas respostas e envie-a de novo.", "Ton instructrice l’a relu et il te reste quelque chose à compléter. Corrige tes réponses et envoie-le à nouveau.", "Your teacher reviewed it and there is something left to complete. Correct your answers and send it again.") : c.envio && !cambio ? T("Ya enviaste esta clase a tu maestra.", "Você já enviou esta aula à sua professora.", "Tu as déjà envoyé ce cours à ton instructrice.", "You already sent this class to your teacher.") : n === 0 ? T("Ya respondiste todo lo de esta clase.", "Você já respondeu a tudo desta aula.", "Tu as répondu à tout dans ce cours.", "You have answered everything in this class.") :
        (n === 1 ? T("Te falta 1 respuesta", "Falta 1 resposta", "Il te manque 1 réponse", "You have 1 answer left") : T("Te faltan " + n + " respuestas", "Faltam " + n + " respostas", "Il te manque " + n + " réponses", "You have " + n + " answers left")) + (foto ? T(". Si están en la foto o el audio que subiste, puedes enviar igual.", ". Se estiverem na foto ou no áudio que você enviou, pode enviar mesmo assim.", ". Si elles sont sur la photo ou dans l’enregistrement que tu as envoyé, tu peux envoyer quand même.", ". If they are in the photo or audio you uploaded, you can still send it.") : T(". También puedes responder en tu cuaderno y subir una foto.", ". Você também pode responder em seu caderno e enviar uma foto.", ". Tu peux aussi répondre dans ton cahier et envoyer une photo.", ". You can also answer in your notebook and upload a photo."));
      $("t-enviar").textContent = c.envio ? T("Enviar los cambios", "Enviar as alterações", "Envoyer les modifications", "Send the changes") : T("Enviar a mi maestra", "Enviar à minha professora", "Envoyer à mon instructrice", "Send to my teacher");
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
      if (esEstaca()) { msg.textContent = (VISTA ? T("Estás probando la página: no se envía nada.", "Você está experimentando a página: nada é enviado.", "Tu essaies la page : rien n’est envoyé.", "You are trying out the page: nothing is sent.") : T("En modo Estaca no se envía nada.", "No modo Estaca nada é enviado.", "En mode Pieu, rien n’est envoyé.", "In Stake mode nothing is sent.")); return; }
      if (!ABIERTO) { msg.textContent = T("Todavía no se puede enviar. Tus respuestas quedaron guardadas en este aparato.", "Ainda não é possível enviar. Suas respostas ficaram salvas neste aparelho.", "Il n’est pas encore possible d’envoyer. Tes réponses sont enregistrées sur cet appareil.", "You cannot send it yet. Your answers were saved on this device."); return; }
      clearTimeout(reloj); $("t-enviar").disabled = true; msg.textContent = "Enviando…";
      const fs = filas();
      // Lo que borró después de enviar llega vacío, para que la maestra no vea una respuesta vieja
      ((antes && antes.filas) || []).forEach((f) => { if (!fs.some((x) => x.id === f.id)) fs.push({ id: f.id, p: f.p, r: "" }); });
      try {
        await traer();
        const d = clase(); d.envio = { titulo: document.body.dataset.titulo, cuando: Date.now(), filas: fs }; d.mod = Date.now(); guardar();
        await subir();
        est.completar = (est.completar || []).filter((n) => n !== NUM);
        d.envio.filas = filas(); guardar();
        msg.textContent = T("Listo. Tu maestra ya puede leerla.", "Pronto. Sua professora já pode ler.", "C’est fait. Ton instructrice peut maintenant le lire.", "Done. Your teacher can read it now."); programar();
      } catch (e) {
        const d = clase(); if (antes) d.envio = antes; else delete d.envio; guardar();
        msg.textContent = e.message === "noencontrado" ? T("No encontramos tu nombre. Habla con tu maestra.", "Não encontramos seu nome. Fale com sua professora.", "Nous n’avons pas trouvé ton nom. Parle à ton instructrice.", "We could not find your name. Talk to your teacher.") : e.message === "noaprobado" ? T("Tus tareas todavía no están abiertas. Habla con tu maestra.", "Suas tarefas ainda não estão abertas. Fale com sua professora.", "Tes devoirs ne sont pas encore ouverts. Parle à ton instructrice.", "Your assignments are not open yet. Talk to your teacher.") : e.message === "recargar" ? T("Vuelve a cargar la página e inténtalo otra vez.", "Recarregue a página e tente de novo.", "Recharge la page et réessaie.", "Reload the page and try again.") : T("No se pudo enviar. Revisa tu internet e inténtalo de nuevo.", "Não foi possível enviar. Verifique sua internet e tente de novo.", "L’envoi a échoué. Vérifie ta connexion Internet et réessaie.", "It could not be sent. Check your internet connection and try again.");
      }
      contar();
    });

    /* Foto o audio */
    const caja = $("t-subir"), aviso = $("t-subir-est");
    function pintar() {
      const ul = $("t-subidos"); ul.textContent = "";
      ((est.clases[NUM] || {}).a || []).forEach((a, i) => {
        const li = document.createElement("li"), b = document.createElement("button");
        li.textContent = a.tipo === "foto" ? T("Foto subida ", "Foto enviada ", "Photo envoyée ", "Photo uploaded ") : T("Audio subido ", "Áudio enviado ", "Audio envoyé ", "Audio uploaded "); b.type = "button"; b.className = "subir__borrar"; b.textContent = T("Eliminar", "Excluir", "Supprimer", "Delete");
        b.addEventListener("click", async () => {
          aviso.textContent = T("Eliminando…", "Excluindo…", "Suppression…", "Deleting…");
          try { const r = await llamar({ accion: "borrarArchivo", url: a.url }); if (!r.ok) throw 0; clase().a.splice(i, 1); clase().mod = Date.now(); pintar(); contar(); programar(); aviso.textContent = ""; }
          catch (e) { aviso.textContent = T("No se pudo eliminar. Revisa tu internet e inténtalo de nuevo.", "Não foi possível excluir. Verifique sua internet e tente de novo.", "La suppression a échoué. Vérifie ta connexion Internet et réessaie.", "It could not be deleted. Check your internet connection and try again."); }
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
      if (esEstaca()) { aviso.textContent = (VISTA ? T("Estás probando la página: no se envía nada.", "Você está experimentando a página: nada é enviado.", "Tu essaies la page : rien n’est envoyé.", "You are trying out the page: nothing is sent.") : T("En modo Estaca no se envía nada.", "No modo Estaca nada é enviado.", "En mode Pieu, rien n’est envoyé.", "In Stake mode nothing is sent.")); return; }
      if (!ABIERTO) { aviso.textContent = T("Todavía no se pueden subir fotos ni audios.", "Ainda não é possível enviar fotos nem áudios.", "Il n’est pas encore possible d’envoyer des photos ni des enregistrements.", "You cannot upload photos or audio recordings yet."); return; }
      const foto = f.type.startsWith("image/"), nombre = f.name;
      if (!foto && !f.type.startsWith("audio/")) { aviso.textContent = T("Solo se pueden subir fotos o audios.", "Só é possível enviar fotos ou áudios.", "Tu ne peux envoyer que des photos ou des enregistrements audio.", "You can only upload photos or audio recordings."); return; }
      aviso.textContent = T("Subiendo. No cierres la página.", "Enviando. Não feche a página.", "Envoi en cours. Ne ferme pas la page.", "Uploading. Do not close the page."); caja.classList.add("subir--enviando");
      try {
        if (foto) f = await achicar(f);
        if (f.size > MAX_ARCHIVO) throw new Error("grande");
        const datos = await new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(l.result.split(",")[1]); l.onerror = no; l.readAsDataURL(f); });
        const r = await llamar({ accion: "archivo", seccion: "c" + NUM, semana: "Clase " + NUM, dia: "", pasaje: document.body.dataset.titulo, tipo: f.type.split(";")[0], nombreArchivo: foto && f.type === "image/jpeg" ? "foto.jpg" : nombre, datos: datos });
        if (!r.ok) throw new Error(r.error);
        const c = clase(); c.a = c.a || []; c.a.push({ tipo: foto ? "foto" : "audio", url: r.url }); c.mod = Date.now();
        pintar(); contar(); programar(); aviso.textContent = "";
      } catch (e) { aviso.textContent = e.message === "grande" ? T("El archivo es muy grande. Prueba con uno más corto.", "O arquivo é muito grande. Tente com um mais curto.", "Le fichier est trop lourd. Essaie avec un plus court.", "The file is too large. Try a shorter one.") : T("No se pudo subir. Revisa tu internet e inténtalo de nuevo.", "Não foi possível enviar. Verifique sua internet e tente de novo.", "L’envoi a échoué. Vérifie ta connexion Internet et réessaie.", "It could not be uploaded. Check your internet connection and try again."); }
      caja.classList.remove("subir--enviando");
    });
    pintar();
    return contar;
  }

  /* ---------- La lista ---------- */
  function pintarLista() {
    $$(".t-lista li").forEach((li) => {
      const c = est.clases[li.dataset.n], e = li.querySelector(".t-estado");
      e.classList.toggle("t-estado--falta", devuelta(li.dataset.n));
      e.textContent = devuelta(li.dataset.n) ? T("Te falta completar", "Falta completar", "À compléter", "Needs completing") : !c ? "" : c.envio ? T("Enviada", "Enviada", "Envoyé", "Sent") : Object.keys(c.r || {}).length || (c.a || []).length ? T("Empezada", "Começada", "Commencé", "Started") : "";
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
      $("t-guia").textContent = hay ? T("Estas son las clases que te marcó tu maestra. Haz cada una completa.", "Estas são as aulas que sua professora marcou para você. Faça cada uma por completo.", "Voici les cours que ton instructrice t’a demandés. Fais chacun en entier.", "These are the classes your teacher assigned you. Do each one in full.") : listo ? T("Tu maestra todavía no te ha marcado clases. Habla con ella.", "Sua professora ainda não marcou aulas para você. Fale com ela.", "Ton instructrice ne t’a pas encore demandé de cours. Parle-lui.", "Your teacher has not assigned you any classes yet. Talk to your teacher.") : T("Buscando tus clases…", "Procurando suas aulas…", "Recherche de tes cours…", "Looking for your classes…");
    }
    $("t-busca").addEventListener("input", (e) => {
      const q = plano(e.target.value), n = /^\d+$/.test(q);
      filas.forEach((f) => { f.hidden = !!q && (n ? f.dataset.n !== q : !plano(f.textContent).includes(q)); });
      ocultar();
      $("t-nada").hidden = filas.some((f) => !f.hidden);
    });
    pintarTodo(!!est.tareas);
    if (enLinea()) traer().then(() => pintarTodo(true)).catch((e) => { if (e.message !== "noaprobado" && !filas.some((f) => !f.hidden)) $("t-guia").textContent = T("No pudimos ver tus clases. Revisa tu internet y vuelve a cargar la página.", "Não conseguimos ver suas aulas. Verifique sua internet e recarregue a página.", "Nous n’avons pas pu voir tes cours. Vérifie ta connexion Internet et recharge la page.", "We could not load your classes. Check your internet connection and reload the page."); });
  }

  // Al salir por el portal se sube lo último
  window.antesDeSalir = () => { clearTimeout(reloj); return enLinea() ? subir() : null; };
  pintarNombre();
  if (NUM) {
    // Al abrir se mira qué le marcó su maestra y si hay algo más nuevo de otro aparato
    const mod = () => (est.clases[NUM] || {}).mod || 0, antes = mod();
    let escribio = false;
    const contar = iniciarClase();
    document.addEventListener("input", () => { escribio = true; }, { once: true });
    if (enLinea()) traer().then(() => { if (!escribio && mod() > antes) location.reload(); else contar(); }).catch(() => {});
  }
  if ($("t-busca")) iniciarLista();
})();
