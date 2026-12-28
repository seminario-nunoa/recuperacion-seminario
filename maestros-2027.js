/* ============================================================
   "Tareas de 2027" en el panel de maestros. POR AHORA ES SOLO LA DEMO (maestros.html?ejemplo=2027): jóvenes y asistencia INVENTADOS.
   Idea de Agu (28 dic): va aparte de graduación. La asistencia de WISE sugiere qué clases debe cada joven, y su maestra
   decide cuáles tiene que recuperar. El joven entra a su página y ve solo esas.
   La clase del día es una sugerencia: a veces la maestra hizo otra, y la puede cambiar.
   ============================================================ */
window.PANEL27 = (() => {
  let u, clases = [], abierto = null, sub = ""; // u: lo que presta maestros.js
  // Días de clases inventados: de lunes a viernes desde el 8 de marzo, sin el Viernes Santo
  const DIAS = [];
  for (const d = new Date(2027, 2, 8, 12); d <= new Date(2027, 3, 9, 12); d.setDate(d.getDate() + 1)) if (d.getDay() % 6 && !(d.getMonth() === 2 && d.getDate() === 26)) DIAS.push(new Date(d));
  const dado = DIAS.map((_, i) => String(i + 1)); // qué clase se hizo cada día; parte con la que tocaba según la guía
  const NUEVOS = DIAS.length - 5; // los de la última semana
  const dia = (i) => { const t = DIAS[i].toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" }).replace(",", ""); return t; };
  const Dia = (i) => dia(i).charAt(0).toUpperCase() + dia(i).slice(1);
  // falto: días; pedidas: { clase: { estado: "pedida" | "revisar" | "completar" | "recuperada", dia, resp } }
  const joven = (nombre, falto, pedidas = {}) => ({ nombre, falto, pedidas });
  const R7 = [["¿Qué te invita a hacer el Salvador cuando dice “Venid y ved”?", "A conocerlo yo, y no solo por lo que me cuentan."], ["¿A quién podrías invitar a venir y ver?", "A una compañera del colegio."]];
  const R12 = [["¿Qué aprendes de cómo respondió Jesucristo?", "Que conocía las Escrituras y las usó cuando lo necesitó."]];
  const jovenes = [
    joven("Benjamín Ejemplo Soto", [3, 21]),
    joven("Camilo Ejemplo Araya", []),
    joven("Emilia Ejemplo Carrasco", [4, 7, 8, 11, 12, 17, 18], { 5: { estado: "recuperada", dia: 4, resp: R12 }, 12: { estado: "revisar", dia: 11, resp: R12 }, 13: { estado: "pedida", dia: 12 } }),
    joven("Isidora Ejemplo Carvajal", [1, 2, 6, 9, 14, 15, 21, 22]),
    joven("Martina Ejemplo Rojas", [2, 6, 9, 11, 16, 19, 21, 23], { 7: { estado: "revisar", dia: 6, resp: R7 }, 12: { estado: "recuperada", dia: 11, resp: R12 }, 17: { estado: "pedida", dia: 16 } }),
    joven("Tomás Ejemplo Díaz", [16])
  ];
  const de = (n) => clases.find((c) => c.n === n) || { n, titulo: "", sub: "" };
  const nombre = (n) => `${n === "Pascua" ? "Clase especial" : "Clase " + n} · ${de(n).titulo}`;
  const pagina = (n) => `tareas-2027/clase-${n === "Pascua" ? "pascua" : n.padStart(3, "0")}.html`;
  const pila = (j) => j.nombre.split(" ")[0];
  // La tarea que ya se le pidió por ese día, aunque después se haya cambiado la clase
  const pedidaDe = (j, i) => Object.keys(j.pedidas).find((n) => j.pedidas[n].dia === i);
  const sinElegir = (j, desde = 0) => j.falto.filter((i) => i >= desde && !pedidaDe(j, i));
  const con = (j, ...es) => Object.keys(j.pedidas).filter((n) => es.includes(j.pedidas[n].estado));
  const cuenta = (j) => {
    const total = DIAS.length, fue = total - j.falto.length, rec = con(j, "recuperada").length, necesita = Math.ceil(total * 0.75);
    return { total, fue, rec, necesita, faltan: Math.max(0, necesita - fue - rec), va: Math.round((fue + rec) / total * 100) };
  };
  const barra = (j) => { const c = cuenta(j); return u.barra75({ necesita: c.necesita, tenia: Math.min(c.fue, c.necesita), recupero: Math.min(c.rec, Math.max(0, c.necesita - c.fue)) }); };
  const como = (j) => { const c = cuenta(j); return c.faltan ? `Va en ${c.va} %. Para llegar al 75 % ${c.faltan === 1 ? "le falta" : "le faltan"} ${u.cuantos(c.faltan, "clase", "clases")}` : `Va en ${c.va} %. Ya tiene su 75 %`; };

  /* ---------- Ayuda ---------- */
  const AYUDA = {
    inicio: ["Tareas de 2027", ["<b>Elige las clases.</b> Aquí te avisa quién faltó. Entra al joven y marca qué clases tiene que recuperar.", "<b>Avísale al joven.</b> Entra a la página de recuperación con su nombre y le salen solo las que marcaste.", "<b>Revisa su tarea</b> cuando la envíe. Te aparece aquí, en “Tareas por revisar”."], "La asistencia llega sola una vez por semana desde WISE. Pasa la lista en WISE como siempre."],
    faltas: ["Clases a las que faltó", ["Mira el día que faltó y la clase que se sugiere.", "¿Ese día hiciste otra clase? Aprieta <b>Cambiar clase</b> y elige la correcta. Se corrige para todos los que faltaron ese día.", "Marca las que quieres que recupere. Se guarda solo.", "Si te equivocaste, desmárcala. Lo que ya envió no se pierde."], "Al joven le salen solo las clases que marcaste."],
    otra: ["Agregar otra clase", ["Escribe el número de la clase o el pasaje, por ejemplo “12” o “Mateo 5”.", "Aprieta <b>Agregar</b>. Le aparece al joven en su página."], "Sirve si WISE no tiene la falta, o si quieres que haga otra clase."]
  };
  const que = (k) => `&nbsp;<button type="button" class="pm-que" data-que="${k}" aria-label="Qué hacer en: ${AYUDA[k][0]}">?</button>`;

  /* ---------- Pantallas ---------- */
  const menu = () => `<nav class="pm-menu" aria-label="Tareas de 2027"><b>Panel para maestros<span>Barrio Grecia</span></b><div><button data-inicio${abierto ? "" : ` aria-current="page"`}>Mi panel</button><button data-salir>Salir</button></div></nav>`;
  function inicio() {
    const faltaron = jovenes.filter((j) => sinElegir(j).length), porVer = jovenes.flatMap((j) => con(j, "revisar").map((n) => [j, n]));
    const i = (j) => jovenes.indexOf(j);
    u.pintar(`${u.partes()}${menu()}<h1>Tareas de 2027${que("inicio")}</h1>
      <p class="pm-suave">Para los jóvenes que faltan a clases este año. Tú eliges qué clases tiene que recuperar cada uno. Asistencia de WISE hasta el ${dia(DIAS.length - 1)}.</p>
      <section class="pm-tarjeta"><h2>1. Elegir clases a los que faltaron${faltaron.length ? ` (${faltaron.length})` : ""}</h2>${faltaron.length ? `<ul class="pm-porver">${faltaron.map((j) => {
        const xs = sinElegir(j), n = sinElegir(j, NUEVOS).length;
        return `<li><span><b>${u.esc(j.nombre)}</b><small>${u.cuantos(xs.length, "falta", "faltas")} sin elegir${n ? `, ${n === xs.length ? (n === 1 ? "de esta semana" : "todas de esta semana") : `${n} de esta semana`}` : ""}</small></span><button class="boton-borde" data-abre="${i(j)}" aria-label="Elegir clases a ${u.esc(j.nombre)}">Elegir clases</button></li>`;
      }).join("")}</ul>` : `<p class="pm-suave">No hay faltas nuevas.</p>`}</section>
      <section class="pm-tarjeta"><h2>2. Tareas por revisar${porVer.length ? ` (${porVer.length})` : ""}</h2>${porVer.length ? `<ul class="pm-porver">${porVer.map(([j, n]) => `<li><span><b>${u.esc(j.nombre)}</b><small>${u.esc(nombre(n))}</small></span><button class="boton-rojo" data-rev="${i(j)}|${n}" aria-label="Revisar ${u.esc(nombre(n))} de ${u.esc(j.nombre)}">Revisar</button></li>`).join("")}</ul>` : `<p class="pm-suave">No tienes tareas por revisar.</p>`}</section>
      <h2>Todos los jóvenes</h2><p class="pm-suave">Son los inscritos de 2027 en tu barrio. La barra muestra cuánto lleva cada uno de su 75 % de asistencia: lo que ya asistió y, en verde, lo que ha recuperado.</p>
      <ul class="pm-p27">${jovenes.map((j) => { const t = Object.keys(j.pedidas).length, h = con(j, "revisar", "recuperada").length; return `<li><button data-abre="${i(j)}"><b>${u.esc(j.nombre)}</b>${barra(j)}<small>${como(j)}.${t ? ` Hizo ${h} de ${u.cuantos(t, "tarea que le pediste", "tareas que le pediste")}.` : ""}</small></button></li>`; }).join("")}</ul>`);
  }
  const DICE = { pedida: ["Pendiente. Ya le sale en su página", ""], revisar: ["La envió y falta que la revises", "falta"], completar: ["Le falta completar", "mal"], recuperada: ["Recuperada", "lista"] };
  function fila(j, i, n) {
    const p = j.pedidas[n], hecha = p && p.estado !== "pedida", id = `${i ?? ""}|${n}`;
    const [t, k] = p ? DICE[p.estado] : ["Sin elegir", ""];
    return `<div class="pm-elegir__fila pm-p27__fila"><label><input type="checkbox" value="${id}"${p ? " checked" : ""}${hecha ? " disabled" : ""}><span>${i === undefined ? "La agregaste tú" : `Faltó el ${dia(i)}`}<small class="pm-p27__clase">${u.esc(nombre(n))}</small><small>${u.esc(de(n).sub)}</small><small class="pm-p27__est${k ? " pm-p27__est--" + k : ""}" role="status">${t}</small></span></label>
      <div class="pm-elegir__pie">${hecha ? `<button type="button" class="pm-link" data-rev="${jovenes.indexOf(j)}|${n}">${p.estado === "revisar" ? "Revisar" : "Ver tarea"}</button>` : `<a class="pm-link" href="${pagina(n)}" target="_blank" rel="noopener">Ver clase ↗</a>${i === undefined ? "" : `<button type="button" class="pm-link pm-link--quitar" data-cambia="${i}">Cambiar clase</button>`}`}</div></div>`;
  }
  function pantallaJoven() {
    const j = abierto, c = cuenta(j), dias = [...j.falto].reverse(), sueltas = Object.keys(j.pedidas).filter((n) => j.pedidas[n].dia === undefined), quedan = sinElegir(j).length;
    u.pintar(`${u.partes()}${menu()}<button class="pm-link pm-volver" data-inicio>‹ Volver</button>
      <div class="pm-fijo"><h1>${u.esc(j.nombre)}</h1><span>Tareas de 2027</span></div>
      <div class="pm-p27__va">${barra(j)}<p><b>${como(j)}.</b> Fue a ${c.fue} de ${c.total} clases${c.rec ? ` y ha recuperado ${c.rec}` : ""}.</p></div>
      <p><button class="pm-link" data-suya>Ver lo que le sale a ${u.esc(pila(j))} en su página</button></p>
      <h2>Clases a las que faltó${que("faltas")}</h2>
      ${dias.length ? `<p class="pm-suave">La clase de cada día es una sugerencia, según la guía. Marca las que quieres que recupere: se guarda solo.</p>
      ${quedan > 1 ? `<p><button class="boton-borde" data-todas>Marcar todas (${quedan})</button></p>` : ""}
      <div class="pm-elegir">${dias.map((i) => fila(j, i, pedidaDe(j, i) || dado[i])).join("")}</div>` : `<p>No ha faltado a ninguna clase.</p>`}
      <section class="pm-tarjeta pm-agregar"><h2>Agregar otra clase${que("otra")}</h2>${sueltas.length ? `<div class="pm-elegir">${sueltas.map((n) => fila(j, undefined, n)).join("")}</div>` : ""}
      <input class="pm-buscar" type="search" data-busca placeholder="Número de clase o pasaje" aria-label="Número de clase o pasaje" autocomplete="off"><div data-hallo aria-live="polite"></div></section>`);
    buscador(u.raiz.querySelector("[data-busca]"), u.raiz.querySelector("[data-hallo]"), (n) => j.pedidas[n] ? "Ya se la pediste" : "", "Agregar", (n) => {
      const i = j.falto.find((x) => dado[x] === n && !pedidaDe(j, x)); // si es la de un día que faltó, queda en ese día
      j.pedidas[n] = i === undefined ? { estado: "pedida" } : { estado: "pedida", dia: i }; redibuja();
    });
  }
  const redibuja = () => { const y = scrollY; dibujar(); window.scrollTo({ top: y, behavior: "instant" }); };
  // Busca por número, pasaje o título entre las clases del manual
  function buscador(campo, caja, ya, boton, elige, cerca = []) {
    const pinta = () => {
      const t = u.llano(campo.value).trim();
      const xs = !t ? cerca.map(de) : /^\d+$/.test(t) ? clases.filter((c) => c.n.startsWith(t)) : clases.filter((c) => t.split(" ").every((p) => u.llano(`clase ${c.n} ${c.titulo} ${c.sub}`).includes(p)));
      caja.innerHTML = xs.length ? `<ul class="pm-porver">${xs.slice(0, 8).map((c) => { const d = dado.indexOf(c.n), dice = ya(c.n); return `<li><span><b>${u.esc(nombre(c.n))}</b><small>${u.esc(c.sub)}</small>${d >= 0 ? `<small>Tocaba el ${dia(d)}</small>` : ""}</span>${dice ? `<span class="pm-suave">${dice}</span>` : `<button type="button" class="boton-borde" data-n="${c.n}" aria-label="${boton} ${u.esc(nombre(c.n))}">${boton}</button>`}</li>`; }).join("")}</ul>${xs.length > 8 ? `<p class="pm-suave">Hay ${xs.length - 8} más. Escribe algo más para encontrarla.</p>` : ""}` : t ? `<p class="pm-suave">No hay ninguna clase con eso.</p>` : "";
    };
    campo.addEventListener("input", pinta); pinta();
    caja.addEventListener("click", (ev) => { const b = ev.target.closest("[data-n]"); if (b) elige(b.dataset.n); });
  }
  // Si ese día se hizo otra clase, se corrige una vez y vale para todos los que faltaron
  function cambiar(i) {
    const otros = jovenes.filter((j) => j !== abierto && j.falto.includes(i) && !(pedidaDe(j, i) && j.pedidas[pedidaDe(j, i)].estado !== "pedida")), k = +dado[i] || i + 1;
    const caja = u.alLado({ titulo: `¿Qué clase hiciste el ${dia(i)}?`, dice: `Se sugería: ${u.esc(nombre(dado[i]))}.`,
      cuerpo: `${otros.length ? `<p class="pm-recupera">Ese día también ${otros.length === 1 ? "faltó" : "faltaron"} ${u.esc(otros.map((j) => j.nombre).join(" y "))}. Se cambia para ${otros.length === 1 ? "los dos" : "todos"}.</p>` : ""}<input class="pm-buscar" type="search" placeholder="Número de clase o pasaje" aria-label="Número de clase o pasaje" autocomplete="off"><div aria-live="polite"></div>` });
    const campo = caja.querySelector("input"), cerca = [k - 2, k - 1, k + 1, k + 2, k + 3].filter((n) => n > 0).map(String);
    buscador(campo, campo.nextElementSibling, (n) => n === dado[i] ? "Es la que está" : "", "Elegir", (n) => {
      dado[i] = n;
      [abierto, ...otros].forEach((j) => { const a = pedidaDe(j, i); if (a && a !== n && !j.pedidas[n]) { j.pedidas[n] = j.pedidas[a]; delete j.pedidas[a]; } });
      document.querySelector(".pm-lado").close(); redibuja();
    }, cerca);
  }
  function revisar(j, n) {
    const p = j.pedidas[n];
    const caja = u.alLado({ titulo: u.esc(nombre(n)), dice: u.esc(j.nombre), medio: true,
      cuerpo: `${p.resp.map(([q, r]) => `<div class="pm-resp"><p class="pm-resp__p">${u.esc(q)}</p><p class="pm-resp__r">${u.esc(r)}</p></div>`).join("")}<p><a class="pm-link" href="${pagina(n)}" target="_blank" rel="noopener">Ver clase ↗</a></p>
      ${p.estado === "recuperada" ? `<p class="pm-suave">Ya la revisaste.</p>` : `<div class="pm-botones"><button class="boton-rojo" data-pone="recuperada">Marcar como revisado</button><button class="boton-borde" data-pone="completar">Le falta completar</button></div>`}` });
    caja.querySelectorAll("[data-pone]").forEach((b) => b.addEventListener("click", () => { p.estado = b.dataset.pone; document.querySelector(".pm-lado").close(); redibuja(); }));
  }
  function suya(j) {
    const xs = con(j, "pedida", "completar"), env = con(j, "revisar", "recuperada");
    const lista = (ns, dice) => `<ul class="pm-porver">${ns.map((n) => `<li><span><b>${u.esc(nombre(n))}</b><small>${u.esc(de(n).sub)}</small></span><span class="pm-suave">${dice(n)}</span></li>`).join("")}</ul>`;
    u.alLado({ titulo: `Lo que ve ${u.esc(pila(j))}`, dice: "Al entrar con su nombre a “Tareas de 2027”",
      cuerpo: `<h3>Clases que tienes que recuperar</h3>${xs.length ? lista(xs, (n) => j.pedidas[n].estado === "completar" ? "Le falta algo" : "Empezar") : `<p>Tu maestra todavía no te ha marcado ninguna clase.</p>`}${env.length ? `<h3>Ya las enviaste</h3>${lista(env, () => "Enviada")}` : ""}` });
  }

  function dibujar() { sub = abierto ? "joven" : "inicio"; abierto ? pantallaJoven() : inicio(); }
  function escuchar() {
    u.raiz.addEventListener("click", (ev) => {
      if (!u.activa()) return;
      const b = ev.target.closest("button"); if (!b) return;
      const d = b.dataset, arriba = () => { dibujar(); window.scrollTo({ top: 0, behavior: "instant" }); };
      if ("inicio" in d) { abierto = null; arriba(); }
      else if ("salir" in d) { abierto = null; u.salir(); }
      else if (d.abre) { abierto = jovenes[+d.abre]; arriba(); }
      else if (d.rev) { const [i, n] = d.rev.split("|"); revisar(jovenes[+i], n); }
      else if (d.cambia) cambiar(+d.cambia);
      else if ("suya" in d) suya(abierto);
      else if ("todas" in d) { sinElegir(abierto).forEach((i) => { if (!abierto.pedidas[dado[i]]) abierto.pedidas[dado[i]] = { estado: "pedida", dia: i }; }); redibuja(); }
      else if (d.que) { const [t, pasos, nota] = AYUDA[d.que]; u.alLado({ titulo: t, dice: "Qué tienes que hacer", cuerpo: `<ol class="pm-pasos">${pasos.map((x) => `<li>${x}</li>`).join("")}</ol><p class="pm-pasos__nota">${nota}</p>` }); }
    });
    u.raiz.addEventListener("change", (ev) => {
      if (!u.activa() || ev.target.type !== "checkbox") return;
      const [i, n] = ev.target.value.split("|");
      if (ev.target.checked) abierto.pedidas[n] = i === "" ? { estado: "pedida" } : { estado: "pedida", dia: +i }; else delete abierto.pedidas[n];
      const v = ev.target.value; redibuja();
      u.raiz.querySelector(`input[value="${v}"]`)?.focus({ preventScroll: true });
    });
  }
  return { async iniciar(x) {
    u = x; escuchar();
    try { const r = await fetch("tareas-2027/clases.json"); if (!r.ok) throw 0; clases = await r.json(); } catch (e) {
      // Mientras no exista clases.json, los nombres salen de la lista de la página de tareas
      const h = new DOMParser().parseFromString(await (await fetch("tareas-2027/index.html")).text(), "text/html");
      clases = [...h.querySelectorAll("li[data-n]")].map((li) => ({ n: li.dataset.n, titulo: [...li.querySelector("a").childNodes].filter((y) => y.nodeType === 3).map((y) => y.textContent).join("").trim(), sub: li.querySelector("span")?.textContent || "" }));
    }
  }, dibujar, clave: () => sub + (abierto ? abierto.nombre : "") };
})();
