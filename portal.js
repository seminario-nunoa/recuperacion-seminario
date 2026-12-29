/* ============================================================
   Portal estudiantes (Agu, 28 dic)
   El joven entra una vez con su nombre y su clave; la planilla revisa y le da una sesión, que queda en este aparato
   hasta que aprieta "Salir". Este archivo dibuja los botones de arriba en todas las páginas y la página portal.html.
   Aquí no hay nombres ni claves: todo se revisa en la planilla.
   ============================================================ */
(() => {
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbypZ7tE8Ldmd-Umi1ZrmEOsA6CKqILwZ8QRbHNXbuuIn77Xoad4OoVaZSm_u68-OSU/exec";
  const K = "seminario-portal", LIBROS = ["LDM", "DYC", "AT", "NT"], T27 = "seminario-tareas-2027";
  const RAIZ = document.currentScript.src.replace(/[^/]*$/, ""), EN_PORTAL = !!document.getElementById("portal");
  // Un supervisor mira la página como la ve un joven (Agu, 28 dic). Todo vive en esta pestaña (sessionStorage), aparte de lo que
  // haya en el aparato. La planilla le da una sesión que solo lee.
  const VISTA = (() => { try { return JSON.parse(sessionStorage.getItem("seminario-vista") || "null"); } catch (e) { return null; } })(), ALMACEN = VISTA ? sessionStorage : localStorage;
  const leer = (k) => { try { return JSON.parse(ALMACEN.getItem(k) || "null"); } catch (e) { return null; } };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ");
  let ses = leer(K); // { sesion, nombre: "Nombres Apellidos", corto: "Nombre Apellido", barrio, estaca, portal }
  // (Agu, 28 y 29 dic) La misma página en varios idiomas: arriba hay una pestaña "Idioma" con la lista.
  // Aquí se anota qué páginas ya están publicadas en cada idioma: el selector solo muestra los que existen para esa página.
  const PARES = { "index.html": "index-pt.html", "nuevo-testamento.html": "novo-testamento.html", "libro-de-mormon.html": "livro-de-mormon.html", "antiguo-testamento.html": "velho-testamento.html", "doctrina-y-convenios.html": "doutrina-e-convenios.html" };
  const PARES_FR = { "index.html": "index-fr.html", "antiguo-testamento.html": "ancien-testament.html", "libro-de-mormon.html": "livre-de-mormon.html", "nuevo-testamento.html": "nouveau-testament.html", "doctrina-y-convenios.html": "doctrine-et-alliances.html" };
  const PARES_EN = { "index.html": "index-en.html", "antiguo-testamento.html": "old-testament.html", "libro-de-mormon.html": "book-of-mormon.html", "nuevo-testamento.html": "new-testament.html", "doctrina-y-convenios.html": "doctrine-and-covenants.html" };
  const VERSIONES = { pt: PARES, fr: PARES_FR, en: PARES_EN }, NOMBRE_ID = { es: "Español", pt: "Português", fr: "Français", en: "English" };
  const K_ID = "seminario-idioma", K_SITIO = "seminario-idioma-sitio", PAGINA = location.href.split(/[?#]/)[0].slice(RAIZ.length) || "index.html";
  // Las tareas de 2027 tienen el mismo nombre en la carpeta de cada idioma. Aquí van los idiomas que ya la tienen
  const CARPETA27 = ["pt", "fr", "en"];
  const enEs = (p) => Object.values(VERSIONES).flatMap(Object.entries).find((x) => x[1] === p)?.[0] || p.replace(/^tareas-2027\/(pt|fr|en)\//, "tareas-2027/");
  // La misma página en otro idioma ("" si todavía no existe)
  const enOtro = (id, p) => { const e = enEs(p); return id === "es" ? e : VERSIONES[id]?.[e] || (CARPETA27.includes(id) && /^tareas-2027\/./.test(p) ? e.replace("tareas-2027/", `tareas-2027/${id}/`) : ""); };
  const PAG_ID = document.body.dataset.idioma || "es";
  // Manda lo que eligió en el selector; si no ha elegido, el idioma que tiene en la planilla
  const elegido = () => ALMACEN.getItem(K_ID) || (ses && ses.portal ? (VERSIONES[ses.portal.idioma] ? ses.portal.idioma : "es") : "");
  if (!EN_PORTAL && elegido() && elegido() !== PAG_ID) {
    const otra = enOtro(elegido(), PAGINA);
    if (otra && otra !== PAGINA) { window.IDIOMA_CAMBIA = true; document.documentElement.style.visibility = "hidden"; location.replace(RAIZ + otra + location.search + location.hash); return; }
  }
  const deIr = () => { const x = new URLSearchParams(location.search).get("ir"); return Object.keys(VERSIONES).find((id) => x && enEs(x) !== x && enOtro(id, x) === x) || "es"; };
  const ID = PAG_ID !== "es" ? PAG_ID : elegido() || (EN_PORTAL ? deIr() : "es");
  if (EN_PORTAL && ID !== "es") document.documentElement.lang = ID === "pt" ? "pt-BR" : ID;
  if (EN_PORTAL && ID === "fr") { document.title = "Portail des élèves · Rattrapage du séminaire"; document.querySelector("footer.pie").textContent = "Rattrapage du séminaire · Pieu de Santiago Chile Ñuñoa"; }
  if (EN_PORTAL && ID === "en") { document.title = "Student Portal · Seminary Make-Up"; document.querySelector("footer.pie").textContent = "Seminary Make-Up · Santiago Chile Ñuñoa Stake"; }
  const T = (es, pt, fr, en) => ({ pt, fr, en }[ID] ?? es);
  const inicio = () => RAIZ + enOtro(ID, "index.html");

  // En la planilla los nombres van "Apellidos, Nombres"
  function guardarSesion(sesion, p) {
    const x = String(p.nombre).split(","), de = (s) => String(s || "").trim(), ap = de(x[0]), no = de(x[1]);
    ses = { sesion, nombre: `${no} ${ap}`.trim(), corto: no ? `${no.split(" ")[0]} ${ap.split(" ")[0]}` : ap, barrio: p.barrio, portal: p };
    ALMACEN.setItem(K, JSON.stringify(ses));
    // Se recuerda el idioma que eligió cada joven en este aparato
    const suyo = `${K_ID}@${plano(ses.nombre)}`, ya = ALMACEN.getItem(K_ID);
    if (ya) ALMACEN.setItem(suyo, ya); else if (ALMACEN.getItem(suyo)) ALMACEN.setItem(K_ID, ALMACEN.getItem(suyo));
  }
  function volverAlPanel() {
    Object.keys(sessionStorage).filter((k) => /^seminario-(rec-|portal|idioma|tareas|reinicio|vista)/.test(k)).forEach((k) => sessionStorage.removeItem(k));
    document.documentElement.style.visibility = "hidden";
    location.replace(RAIZ + "maestros.html" + ((VISTA && VISTA.vuelve) || ""));
  }
  // Un maestro recorre la página y prueba las tareas (Agu, 29 dic): ve todo, puede escribir y no se envía nada. Lo que escribe se borra al volver
  const RECORRE = !!(VISTA && VISTA.recorre);
  if (RECORRE && !ses) { ses = { nombre: "Estaca", corto: "", barrio: "", estaca: true }; ALMACEN.setItem(K, JSON.stringify(ses)); }
  if (VISTA && ((!VISTA.sesion && !RECORRE) || new URLSearchParams(location.search).has("salio"))) return volverAlPanel();
  if (VISTA && !ses) guardarSesion(VISTA.sesion, VISTA.portal);
  function franjaVista() {
    const f = document.createElement("div"); f.className = "po-vista"; f.setAttribute("role", "status");
    f.innerHTML = `<p><b>Así lo ve ${esc(ses.corto)}.</b> Solo es para mirar: no se guarda nada.${VISTA.abierto || !EN_PORTAL ? "" : " Ojo: su maestro todavía no lo elige, así que ve sus tareas cerradas."}</p><button type="button">Volver al panel</button>`;
    f.querySelector("button").addEventListener("click", volverAlPanel);
    document.body.prepend(f);
    // Lo que ya quedaba fijo arriba baja para no quedar tapado
    const alto = () => document.documentElement.style.setProperty("--vista", f.offsetHeight + "px");
    document.body.classList.add("con-vista"); alto(); addEventListener("resize", alto);
    // No se puede escribir, marcar, subir ni enviar
    const no = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); f.classList.remove("po-vista--ojo"); void f.offsetWidth; f.classList.add("po-vista--ojo"); };
    document.addEventListener("beforeinput", no, true);
    document.addEventListener("click", (ev) => {
      const t = ev.target.closest("input,label,button,select"); if (!t || f.contains(t)) return;
      const i = t.matches("label") ? t.control : t;
      if ((i && i.matches("input[type=checkbox],input[type=radio],input[type=file],input[type=range]")) || t.matches("#final-enviar,#t-enviar,.subir__borrar")) no(ev);
    }, true);
  }
  async function llamar(cuerpo) {
    const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(cuerpo) });
    return r.json();
  }
  // Lo de este joven se guarda aparte en el aparato, para que el siguiente que entre no lo vea ni lo pise
  function archivar() {
    for (const b of LIBROS) {
      const k = "seminario-rec-" + b, raw = ALMACEN.getItem(k), c = (leer(k) || {}).consejero;
      if (c && c.nombre && plano(c.nombre) !== "estaca") ALMACEN.setItem(`${k}@${plano(c.nombre)}`, raw);
      ALMACEN.removeItem(k);
    }
    const t = leer(T27);
    if (t && t.nombre && plano(t.nombre) !== "estaca") ALMACEN.setItem(`${T27}@${plano(t.nombre)}`, JSON.stringify(t));
    ALMACEN.removeItem(T27);
  }
  async function salir(b) {
    b.textContent = T("Saliendo…", "Saindo…", "Un instant…", "Signing out…");
    // La página del libro sube lo último antes de salir
    if (window.antesDeSalir) try { await Promise.race([window.antesDeSalir(), new Promise((ok) => setTimeout(ok, 4000))]); } catch (e) { /* queda en el aparato */ }
    archivar(); ALMACEN.removeItem(K); ALMACEN.removeItem(K_ID);
    location.href = inicio();
  }

  /* ---------- Selector de idioma ---------- */
  // En qué pasaje va y cuánto ha bajado en él, para seguir en el mismo lugar al cambiar
  const BLOQUES = ".columna p, .columna li, .columna h2, .columna h3, .columna h4, .columna h5, .columna textarea"; // las tareas no tienen secciones con id
  function sitio() {
    let el = null;
    document.querySelectorAll("section[id],.modulo[id],[data-seccion][id]").forEach((e) => { if (e.getClientRects().length && e.getBoundingClientRect().top <= innerHeight * .35 && e.getBoundingClientRect().bottom > 0) el = e; });
    if (!el) {
      const n = [...document.querySelectorAll(BLOQUES)].findIndex((e) => e.getClientRects().length && e.getBoundingClientRect().bottom > innerHeight * .35);
      return document.querySelector(".t-clase") && scrollY > 200 && n >= 0 ? { n, va: 0 } : null;
    }
    const r = el.getBoundingClientRect();
    return { id: el.id, va: (innerHeight * .35 - r.top) / r.height };
  }
  function cambiarIdioma(a) {
    if (document.activeElement) document.activeElement.blur(); // con esto se guarda el cuadro que estaba escribiendo
    ALMACEN.setItem(K_ID, a);
    if (ses && !ses.estaca) ALMACEN.setItem(`${K_ID}@${plano(ses.nombre)}`, a);
    if (EN_PORTAL) return location.reload();
    const s = sitio();
    sessionStorage.setItem(K_SITIO, JSON.stringify(s || {}));
    location.replace(RAIZ + enOtro(a, PAGINA) + location.search + (s && s.id ? "#" + s.id : ""));
  }
  // (Agu, 29 dic) Arriba queda solo la pestaña "Idioma"; la lista se despliega, como "Vista por barrio" del panel
  const GLOBO = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9S14.5 18.4 12 21c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/></svg>';
  function selector() {
    const aqui = EN_PORTAL ? ID : PAG_ID;
    const hay = Object.keys(NOMBRE_ID).filter((id) => id === aqui || enOtro(id, EN_PORTAL ? "index.html" : PAGINA));
    const op = (id) => `<li><button type="button" lang="${id}" data-idioma-ir="${id}"${id === aqui ? ' aria-current="true"' : ""}>${NOMBRE_ID[id]}</button></li>`;
    return `<span class="idiomas"><button type="button" class="idiomas__tab" data-idiomas aria-expanded="false" aria-controls="idiomas-lista">${GLOBO}<span>${T("Idioma", "Idioma", "Langue", "Language")}</span></button><ul id="idiomas-lista" hidden>${hay.map(op).join("")}</ul></span>`;
  }
  // Con mouse se abre al pasar o al hacer clic; al tacto y con teclado, al apretar. Se cierra afuera, con Escape o al salir con Tab
  function idiomas(si) {
    const b = document.querySelector("[data-idiomas]"); if (!b) return;
    b.setAttribute("aria-expanded", si); document.getElementById("idiomas-lista").hidden = !si;
  }
  let cierraIdiomas;
  const conMouse = (ev) => ev.pointerType === "mouse" && ev.target.closest?.(".idiomas");
  document.addEventListener("click", (ev) => {
    const op = ev.target.closest?.("[data-idioma-ir]");
    if (op) { idiomas(false); if (!op.hasAttribute("aria-current")) cambiarIdioma(op.dataset.idiomaIr); else document.querySelector("[data-idiomas]").focus(); return; }
    const tab = ev.target.closest?.("[data-idiomas]");
    idiomas(!!tab && (tab.getAttribute("aria-expanded") === "false" || (ev.pointerType === "mouse" && ev.detail > 0)));
  });
  document.addEventListener("pointerover", (ev) => { if (conMouse(ev)) { clearTimeout(cierraIdiomas); idiomas(true); } });
  document.addEventListener("pointerout", (ev) => { const c = conMouse(ev); if (c && !c.contains(ev.relatedTarget)) cierraIdiomas = setTimeout(() => idiomas(false), 250); });
  document.addEventListener("focusout", (ev) => { const c = ev.target.closest?.(".idiomas"); if (c && ev.relatedTarget && !c.contains(ev.relatedTarget)) idiomas(false); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && document.querySelector("[data-idiomas][aria-expanded=true]")) { idiomas(false); document.querySelector("[data-idiomas]").focus(); } });
  // Después de cambiar: vuelve al mismo lugar y sube a la planilla lo último que escribió
  try {
    const s = JSON.parse(sessionStorage.getItem(K_SITIO) || "null"); sessionStorage.removeItem(K_SITIO);
    if (s) {
      window.IDIOMA_CAMBIADO = true;
      const alCargar = (f) => document.readyState === "complete" ? f() : addEventListener("load", f);
      if (s.id || s.n >= 0) alCargar(() => setTimeout(() => {
        const e = s.id ? document.getElementById(s.id) : document.querySelectorAll(BLOQUES)[s.n]; if (!e || !e.getClientRects().length) return;
        const r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height * s.va - innerHeight * .35, behavior: "instant" });
      }, 400));
    }
  } catch (e) { /* parte arriba */ }

  /* ---------- Botones de arriba ---------- */
  function botones() {
    let nav = document.querySelector(".entrada-maestros");
    if (!nav) { nav = document.createElement("nav"); nav.className = "entrada-maestros"; (document.querySelector(".barra-sup") || document.body.firstElementChild).after(nav); }
    nav.setAttribute("aria-label", T("Entradas", "Entradas", "Accès", "Sign-in links"));
    const esInicio = /(^|\/)(index(-[a-z]{2})?\.html)?$/.test(location.pathname) && !location.pathname.includes("/tareas-2027/");
    const ini = esInicio ? "" : `<a href="${inicio()}">${T("Inicio", "Início", "Accueil", "Home")}</a>`;
    nav.innerHTML = selector() + (ses
      ? `${ini}${RECORRE ? `<a href="#" data-panel>${T("Volver al panel", "Voltar ao painel", "Retour au panneau", "Back to the panel")}</a><span class="po-sesion" title="${T("Entraste como", "Você entrou como", "Connecté en tant que", "Signed in as")}"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg>${esc(VISTA.quien || T("Líderes de estaca", "Líderes da estaca", "Dirigeants de pieu", "Stake leaders"))}</span>` : `<b>${esc(ses.corto)}</b>`}${ses.estaca ? "" : `<a href="${RAIZ}portal.html"${EN_PORTAL ? ' aria-current="page"' : ""}>${T("Mi portal", "Meu portal", "Mon portail", "My Portal")}</a>`}${VISTA ? "" : `<a href="#" data-salir>${T("Salir", "Sair", "Sortir", "Sign out")}</a>`}`
      : EN_PORTAL ? ini : `<a href="${RAIZ}maestros.html">${T("Panel de maestros", "Painel de professores", "Panneau des instructeurs", "Teacher Panel")}</a><a href="${RAIZ}portal.html${ID === "es" ? "" : "?ir=" + enOtro(ID, "index.html")}">${T("Portal estudiantes", "Portal dos alunos", "Portail des élèves", "Student Portal")}</a>`);
    nav.querySelector("[data-panel]")?.addEventListener("click", (ev) => { ev.preventDefault(); volverAlPanel(); });
    const s = nav.querySelector("[data-salir]");
    if (s) s.addEventListener("click", (ev) => { ev.preventDefault(); salir(s); }, { once: true });
    if (esInicio && RECORRE) { // las clases de 2027 siguen en "Próximamente" para los jóvenes; el maestro ya las puede ver
      const x = document.querySelector(".ficha--ancha .img-nt")?.closest("article")?.querySelector("p");
      if (x) x.insertAdjacentHTML("afterend", `<p><a href="${RAIZ}tareas-2027/${CARPETA27.includes(ID) ? ID + "/" : ""}index.html">${T("Ver las clases de 2027", "Ver as aulas de 2027", "Voir les cours de 2027", "See the 2027 classes")}</a></p>`);
    }
    if (esInicio && ses && !RECORRE) {
      const p = document.createElement("p"); p.className = "po-hola";
      p.textContent = ses.estaca ? T("Modo Estaca: puedes ver todos los libros y no se guarda nada.", "Modo Estaca: você pode ver todos os livros e nada é salvo.", "Mode Pieu : tu peux voir tous les livres et rien n’est enregistré.", "Stake mode: you can see all the books, and nothing is saved.") : T(`Hola, ${ses.corto.split(" ")[0]}. Elige más abajo el año que quieres recuperar.`, `Olá, ${ses.corto.split(" ")[0]}. Escolha abaixo o ano que você quer recuperar.`, `Bonjour ${ses.corto.split(" ")[0]}. Choisis plus bas l’année que tu veux rattraper.`, `Hello, ${ses.corto.split(" ")[0]}. Choose below the year you want to make up.`);
      nav.after(p);
    }
  }
  botones();
  if (VISTA && !RECORRE) franjaVista();
  if (!EN_PORTAL) return;

  /* ---------- portal.html: la entrada, y adentro "Mi portal" ---------- */
  const caja = document.getElementById("portal"), q = new URLSearchParams(location.search);
  // Solo páginas de este sitio: "libro-de-mormon.html" o "tareas-2027/clase-007.html"
  const ir = /^(tareas-2027\/((pt|fr|en)\/)?)?[a-z0-9-]+\.html$/.test(q.get("ir") || "") ? q.get("ir") : "";
  const FOTO = { LDM: [T("Libro de Mormón", "O Livro de Mórmon", "Le Livre de Mormon", "Book of Mormon"), 2024, "img-1", enOtro(ID, "libro-de-mormon.html") || "libro-de-mormon.html"], DYC: [T("Doctrina y Convenios", "Doutrina e Convênios", "Doctrine et Alliances", "Doctrine and Covenants"), 2025, "img-2", enOtro(ID, "doctrina-y-convenios.html") || "doctrina-y-convenios.html"],
    AT: [T("Antiguo Testamento", "Velho Testamento", "Ancien Testament", "Old Testament"), 2026, "img-3", enOtro(ID, "antiguo-testamento.html") || "antiguo-testamento.html"], NT: [T("Nuevo Testamento", "Novo Testamento", "Nouveau Testament", "New Testament"), 2023, "img-nt23", enOtro(ID, "nuevo-testamento.html") || "nuevo-testamento.html"] };
  const SIN_RED = T("No se pudo conectar. Revisa tu internet e inténtalo de nuevo.", "Não foi possível conectar. Verifique sua internet e tente de novo.", "Connexion impossible. Vérifie ta connexion Internet et réessaie.", "Could not connect. Check your internet connection and try again.");
  const SE_CERRO = T("Tu entrada se cerró. Escribe tu nombre y tu clave de nuevo.", "Seu acesso foi encerrado. Escreva seu nome e sua senha de novo.", "Ta session est terminée. Écris de nouveau ton nom et ton mot de passe.", "You were signed out. Enter your name and password again.");

  function verClave(f) {
    const ver = f.querySelector(".po-clave button");
    ver.addEventListener("click", () => { const si = f.clave.type === "password"; f.clave.type = si ? "text" : "password"; ver.textContent = si ? T("Ocultar", "Ocultar", "Masquer", "Hide") : T("Ver", "Ver", "Voir", "Show"); ver.setAttribute("aria-label", si ? T("Ocultar la clave", "Ocultar a senha", "Masquer le mot de passe", "Hide the password") : T("Ver la clave que escribí", "Ver a senha que escrevi", "Afficher le mot de passe", "Show the password I typed")); });
  }
  function entrada(aviso = "") {
    const libro = Object.values(FOTO).find((x) => x[3] && enEs(x[3]) === enEs(ir));
    caja.innerHTML = `<form class="po-entrar" novalidate><h1>${T("Portal estudiantes", "Portal dos alunos", "Portail des élèves", "Student Portal")}</h1>
      ${libro ? `<p>${T("Escribe tu nombre y tu clave para abrir", "Escreva seu nome e sua senha para abrir", "Écris ton nom et ton mot de passe pour ouvrir", "Enter your name and password to open")} ${libro[0]}.</p>` : ""}
      <label>${T("Nombre y apellido", "Nome e sobrenome", "Prénom et nom", "First and last name")}<input name="nombre" autocomplete="username" autocapitalize="words" spellcheck="false"></label>
      <label for="clave">${T("Clave", "Senha", "Mot de passe", "Password")}</label>
      <span class="po-clave"><input id="clave" name="clave" type="password" inputmode="numeric" autocomplete="current-password" aria-describedby="clave-ayuda"><button type="button" aria-label="${T("Ver la clave que escribí", "Ver a senha que escrevi", "Afficher le mot de passe", "Show the password I typed")}">${T("Ver", "Ver", "Voir", "Show")}</button></span>
      <small id="clave-ayuda" class="po-ayuda">${T("Tu clave es tu fecha de nacimiento: día, mes y año, 8 números juntos. Ejemplo: si fuera el 25 de marzo de 2012, escribe 25032012.", "Sua senha é sua data de nascimento: dia, mês e ano, 8 números juntos. Exemplo: se fosse 25 de março de 2012, escreva 25032012.", "Ton mot de passe est ta date de naissance : jour, mois et année, 8 chiffres sans espace. Exemple : pour le 25 mars 2012, écris 25032012.", "Your password is your date of birth: day first, then month and year, 8 digits with no spaces. Example: for March 25, 2012, type 25032012.")}</small>
      <button class="boton-rojo">${T("Entrar", "Entrar", "Entrer", "Sign in")}</button>
      <p class="po-error" role="alert">${esc(aviso)}</p>
      <p>${T("¿No puedes entrar? Habla con tu maestro.", "Não consegue entrar? Fale com seu professor.", "Tu n’arrives pas à entrer ? Parle à ton instructeur.", "Can’t sign in? Talk to your teacher.")}</p>
      <p class="po-otro">${T("¿Eres maestro?", "Você é professor?", "Tu es instructeur ?", "Are you a teacher?")} <a href="#" data-maestro>${T("Entrar como maestro", "Entrar como professor", "Entrer comme instructeur", "Sign in as a teacher")}</a></p></form>`;
    caja.querySelector("[data-maestro]").addEventListener("click", (ev) => {
      ev.preventDefault();
      if (!ir) { location.href = RAIZ + "maestros.html"; return; }
      // En esta pestaña ya había entrado al panel: no se le pide la clave de nuevo
      const quien = sessionStorage.getItem("seminario-maestro") && sessionStorage.getItem("seminario-maestro-quien");
      if (quien !== null && quien !== "") return recorrerComo(quien); // "-": líderes de estaca
      entradaMaestro();
    });
    const f = caja.querySelector("form"), e = f.querySelector(".po-error"), b = f.querySelector(".boton-rojo");
    verClave(f);
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nombre = f.nombre.value.trim();
      // Modo "Estaca" (Agu, 20 dic): para revisar los libros, sin datos de nadie y sin guardar nada
      if (plano(nombre) === "estaca") { archivar(); ses = { nombre: "Estaca", corto: "Estaca", barrio: "", estaca: true }; ALMACEN.setItem(K, JSON.stringify(ses)); return seguir(); }
      if (nombre.split(/\s+/).length < 2) { e.textContent = T("Escribe tu primer nombre y tu primer apellido.", "Escreva seu primeiro nome e seu primeiro sobrenome.", "Écris ton premier prénom et ton premier nom de famille.", "Enter your first name and your first last name."); return f.nombre.focus(); }
      if (!f.clave.value.trim()) { e.textContent = T("Escribe tu clave.", "Escreva sua senha.", "Écris ton mot de passe.", "Enter your password."); return f.clave.focus(); }
      b.disabled = true; b.textContent = T("Entrando…", "Entrando…", "Connexion…", "Signing in…"); e.textContent = "";
      try {
        const r = await llamar({ accion: "entrar", nombre, clave: f.clave.value });
        if (r.ok) { archivar(); guardarSesion(r.sesion, r.portal); return seguir(); }
        // El mismo mensaje si falla el nombre o la clave: así nadie averigua quién está inscrito
        e.textContent = r.error === "bloqueado" ? T("Hubo muchos intentos. Espera 15 minutos o habla con tu maestro.", "Houve muitas tentativas. Espere 15 minutos ou fale com seu professor.", "Il y a eu trop d’essais. Attends 15 minutes ou parle à ton instructeur.", "There were too many attempts. Wait 15 minutes or talk to your teacher.") : r.error === "nocoincide" || r.error === "datos" ? T("El nombre o la clave no están bien. Revísalos: la clave son 8 números, día, mes y año.", "O nome ou a senha não estão certos. Confira: a senha são 8 números, dia, mês e ano.", "Le nom ou le mot de passe est incorrect. Vérifie-les : le mot de passe comporte 8 chiffres, jour, mois et année.", "The name or password is not right. Check them: the password is 8 digits, day, month, and year.") : SIN_RED;
      } catch (x) { e.textContent = SIN_RED; }
      b.disabled = false; b.textContent = T("Entrar", "Entrar", "Entrer", "Sign in");
    });
    f.nombre.focus({ preventScroll: true });
  }
  /* Un maestro eligió un libro en el inicio (Agu, 29 dic): con la clave de su panel llega directo a ese libro, solo para probar. No se guarda ni se envía nada */
  function recorrerComo(quien) {
    sessionStorage.setItem("seminario-maestro-quien", quien);
    Object.keys(sessionStorage).filter((k) => /^seminario-(rec-|portal|idioma|tareas|reinicio|vista)/.test(k)).forEach((k) => sessionStorage.removeItem(k));
    sessionStorage.setItem("seminario-vista", JSON.stringify({ recorre: true, quien: quien === "-" ? "" : quien, vuelve: "" }));
    sessionStorage.setItem(K_ID, ID);
    location.replace(RAIZ + ir);
  }
  function entradaMaestro() {
    const libro = Object.values(FOTO).find((x) => x[3] && enEs(x[3]) === enEs(ir));
    caja.innerHTML = `<form class="po-entrar" novalidate><h1>${T("Entrar como maestro", "Entrar como professor", "Entrer comme instructeur", "Sign in as a teacher")}</h1>
      <p>${T("Escribe la clave de tu panel para abrir", "Escreva a senha do seu painel para abrir", "Écris le mot de passe de ton panneau pour ouvrir", "Enter your panel password to open")} ${libro ? libro[0] : T("las tareas de 2027", "as tarefas de 2027", "les devoirs de 2027", "the 2027 assignments")}. ${T("Puedes probar las tareas: no se guarda nada.", "Você pode experimentar as tarefas: nada é salvo.", "Tu peux essayer les devoirs : rien n’est enregistré.", "You can try the assignments: nothing is saved.")}</p>
      <label for="clave">${T("Clave", "Senha", "Mot de passe", "Password")}</label>
      <span class="po-clave"><input id="clave" name="clave" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false"><button type="button" aria-label="${T("Ver la clave que escribí", "Ver a senha que escrevi", "Afficher le mot de passe", "Show the password I typed")}">${T("Ver", "Ver", "Voir", "Show")}</button></span>
      <button class="boton-rojo">${T("Entrar", "Entrar", "Entrer", "Sign in")}</button>
      <p class="po-error" role="alert"></p>
      <p class="po-otro"><a href="#" data-joven>${T("Volver a la entrada de estudiantes", "Voltar à entrada dos alunos", "Retour à l’entrée des élèves", "Back to student sign-in")}</a></p></form>`;
    const f = caja.querySelector("form"), e = f.querySelector(".po-error"), b = f.querySelector(".boton-rojo");
    verClave(f);
    f.querySelector("[data-joven]").addEventListener("click", (ev) => { ev.preventDefault(); entrada(); });
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (!f.clave.value.trim()) { e.textContent = T("Escribe tu clave.", "Escreva sua senha.", "Écris ton mot de passe.", "Enter your password."); return f.clave.focus(); }
      b.disabled = true; b.textContent = T("Entrando…", "Entrando…", "Connexion…", "Signing in…"); e.textContent = "";
      try {
        const r = await llamar({ accion: "maestroEntrar", clave: f.clave.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "") });
        if (r.ok) {
          ["-parte", "-ver"].forEach((x) => sessionStorage.removeItem("seminario-maestro" + x)); // pudo entrar otro antes en esta pestaña
          sessionStorage.setItem("seminario-maestro", r.sesion);
          const ns = /estaca|l[ií]der/i.test(r.nombre || "") ? [] : String(r.nombre || "").split(/, | y /).map((x) => x.trim().split(" ")[0]).filter(Boolean).sort((x, y) => x.localeCompare(y, "es")), n = ns.pop();
          return recorrerComo(!n ? "-" : ns.length ? `${ns.join(", ")} ${T("y", "e", "et", "and")} ${n}` : n);
        }
        e.textContent = r.error === "bloqueado" ? T("Hubo muchos intentos con claves malas. Espera un rato y prueba otra vez.", "Houve muitas tentativas com senhas erradas. Espere um pouco e tente de novo.", "Il y a eu trop d’essais avec un mauvais mot de passe. Attends un peu et réessaie.", "There were too many attempts with a wrong password. Wait a while and try again.") : r.error === "clave" ? T("La clave no está bien. Es la misma del Panel de maestros.", "A senha não está certa. É a mesma do Painel de professores.", "Le mot de passe est incorrect. C’est le même que pour le panneau des instructeurs.", "The password is not right. It is the same one you use for the Teacher Panel.") : SIN_RED;
      } catch (x) { e.textContent = SIN_RED; }
      b.disabled = false; b.textContent = T("Entrar", "Entrar", "Entrer", "Sign in");
    });
    f.clave.focus({ preventScroll: true });
  }
  // Si había elegido un libro, va directo a ese. Si no, vuelve al inicio para elegir
  function seguir() { location.replace(RAIZ + (ir || enOtro(elegido() || (ses.estaca ? ID : "es"), "index.html"))); }

  function pintar(p, viejo) {
    const orden = Object.keys(p.libros || {}).filter((c) => FOTO[c]).sort((a, b) => FOTO[a][1] - FOTO[b][1]);
    const filas = orden.map((c) => {
      const [t, anio, img, href] = FOTO[c], { debe, clases, capitulos = 0, evaluaciones = 0 } = p.libros[c], n = Math.min(clases, debe);
      // Ya no debe clases, pero sí lectura o una evaluación
      const mas = [capitulos ? T(capitulos === 1 ? "1 capítulo de lectura" : `${capitulos} capítulos de lectura`, capitulos === 1 ? "1 capítulo de leitura" : `${capitulos} capítulos de leitura`, capitulos === 1 ? "1 chapitre à lire" : `${capitulos} chapitres à lire`, capitulos === 1 ? "1 chapter to read" : `${capitulos} chapters to read`) : "", evaluaciones ? T(evaluaciones === 1 ? "1 evaluación" : `${evaluaciones} evaluaciones`, evaluaciones === 1 ? "1 avaliação" : `${evaluaciones} avaliações`, evaluaciones === 1 ? "1 évaluation" : `${evaluaciones} évaluations`, evaluaciones === 1 ? "1 assessment" : `${evaluaciones} assessments`) : ""].filter(Boolean).join(T(" y ", " e ", " et ", " and "));
      if (!debe && mas) return `<article class="ficha po-libro"><div class="ficha__img ${img}${href ? "" : " prox"}"><span class="num">${anio}</span></div><h3>${t}</h3><p>${T("No debes clases. Este libro pide", "Você não deve aulas. Este livro pede", "Tu n’as pas de cours à rattraper. Pour ce livre, il te reste", "You don’t owe any classes. For this book you still need")} ${mas}.</p>${href ? `<a class="boton-rojo" href="${href}">${T("Abrir", "Abrir", "Ouvrir", "Open")}</a>` : ""}</article>`;
      return `<article class="ficha po-libro"><div class="ficha__img ${img}${href ? "" : " prox"}"><span class="num">${anio}</span></div><h3>${t}</h3>` + (!debe
        ? `<p>${T("No debes clases de este libro.", "Você não deve aulas deste livro.", "Tu n’as pas de cours à rattraper pour ce livre.", "You don’t owe any classes for this book.")}</p><a href="${href || "#"}"${href ? "" : " hidden"}>${T("Abrir el libro", "Abrir o livro", "Ouvrir le livre", "Open the book")}</a><span class="po-listo">${T("Listo", "Pronto", "Terminé", "Done")}</span>`
        : `<p>${n >= debe ? T(`Hiciste las ${debe} clases que debías`, `Você fez as ${debe} aulas que devia`, debe === 1 ? "Tu as fait le cours que tu devais rattraper" : `Tu as fait les ${debe} cours que tu devais rattraper`, debe === 1 ? "You made up the class you owed" : `You made up the ${debe} classes you owed`) : n ? T(`Llevas ${n} de ${debe} clases por recuperar`, `Você fez ${n} de ${debe} aulas a recuperar`, `Tu as rattrapé ${n} cours sur ${debe}`, `You have made up ${n} of ${debe} classes`) : T(`Tienes ${debe} clases por recuperar`, `Você tem ${debe} aulas a recuperar`, `Tu as ${debe} cours à rattraper`, debe === 1 ? "You have 1 class to make up" : `You have ${debe} classes to make up`)}</p><div class="po-va" aria-hidden="true"><i style="width:${Math.round(n / debe * 100)}%"></i></div>${href ? `<a class="boton-rojo" href="${href}">${n >= debe ? T("Abrir", "Abrir", "Ouvrir", "Open") : n ? T("Seguir", "Continuar", "Continuer", "Continue") : T("Empezar", "Começar", "Commencer", "Start")}</a>` : `<p>${T("Estará disponible más adelante.", "Estará disponível mais adiante.", "Ce sera disponible plus tard.", "It will be available later.")}</p>`}`) + `</article>`;
    }).join("");
    caja.innerHTML = `<div class="po-mio"><h1>${T("Mi portal", "Meu portal", "Mon portail", "My Portal")}</h1><p>${esc(ses.corto)}, ${T("barrio", "ala", "paroisse", "ward:")} ${esc(p.barrio)}</p>` + (!p.aprobado
      ? `<p class="po-aviso"><b>${T("Tus tareas todavía no están abiertas.", "Suas tarefas ainda não estão abertas.", "Tes devoirs ne sont pas encore ouverts.", "Your assignments are not open yet.")}</b> ${T("Habla con tu maestro para que te las abra.", "Fale com seu professor para que ele as abra.", "Parle à ton instructeur pour qu’il te les ouvre.", "Ask your teacher to open them for you.")}</p>`
      : `<h2>${T("Recupera un año", "Recupere um ano", "Rattrape une année", "Make up a year")}</h2>${filas ? `<div class="mosaico">${filas}</div>` : `<p class="po-aviso">${T("No debes clases de ningún libro.", "Você não deve aulas de nenhum livro.", "Tu n’as aucun cours à rattraper.", "You don’t owe classes for any book.")}</p>`}`)
      + `<h2>${T("Tareas de 2027", "Tarefas de 2027", "Devoirs de 2027", "2027 Assignments")}</h2><article class="ficha ficha--ancha"><div class="ficha__img img-nt prox"><span class="num">2027</span></div><div><h3>${T("Nuevo Testamento", "Novo Testamento", "Nouveau Testament", "New Testament")}</h3><p>${T("Si faltas a una clase durante 2027, aquí la harás.", "Se você faltar a uma aula em 2027, vai fazê-la aqui.", "Si tu manques un cours en 2027, tu le feras ici.", "If you miss a class during 2027, you will do it here.")}</p></div></article>`
      + `<p class="po-pie" role="status">${viejo || ""}</p></div>`;
  }
  async function miPortal() {
    pintar(ses.portal, T("Actualizando…", "Atualizando…", "Mise à jour…", "Updating…"));
    try {
      const r = await llamar({ accion: "portal", sesion: ses.sesion });
      if (r.ok) { guardarSesion(ses.sesion, r.portal); return pintar(r.portal); }
      if (r.error === "sesion" && VISTA) return volverAlPanel();
      if (r.error === "sesion") { ALMACEN.removeItem(K); ses = null; botones(); return entrada(SE_CERRO); }
      throw 0;
    } catch (e) { pintar(ses.portal, T("No se pudo actualizar. Revisa tu internet.", "Não foi possível atualizar. Verifique sua internet.", "Mise à jour impossible. Vérifie ta connexion Internet.", "Could not update. Check your internet connection.")); }
  }
  if (ses && !ses.estaca && !q.has("salio")) miPortal();
  else if (ses && ses.estaca) seguir();
  else entrada(q.has("salio") ? SE_CERRO : "");
})();
