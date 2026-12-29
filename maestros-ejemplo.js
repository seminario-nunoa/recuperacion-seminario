/* Jóvenes y respuestas INVENTADOS para maestros.html?ejemplo. Nada de esto es real ni se guarda. */
(() => {
  const dia = 864e5, hoy = Date.now();
  // De 60 clases hay que tener 45 (75 %): fue a las que no debe
  const asistencia = (dias) => ({ dias, como: dias >= 45 ? "No lo cursó" : "En nuestras clases", asis: `${Math.max(0, 45 - dias)} de 60` });
  // sem: [semestre, capítulos que debe, debe la evaluación]
  const l = (debe, clases, lectura, ultima, ...sem) => ({ debe, clases, lectura, ultima: ultima ? hoy - ultima * dia : 0, final: false, pasajes: 0, pendientes: 0, sem: sem.map(([s, cap, ev]) => ({ sem: s, cap, ev, ...asistencia(Math.round(debe / sem.length)) })), evs: {} });
  let YO = "Ana Ejemplo y Rosa Ejemplo"; // maestras inventadas
  const jovenes = [
    { nombre: "Ejemplo Rojas, Martina", barrio: "Grecia", libros: { LDM: l(57, 14, "Leyó 6 de 18", 1, ["2024-1", 6, false], ["2024-2", 12, true]), DYC: l(90, 4, "Leyó 0 de 15", 6, ["2025-1", 8, true], ["2025-2", 7, true]) } },
    { nombre: "Ejemplo Soto, Benjamín", barrio: "Grecia", libros: { AT: l(44, 44, "Leyó 11 de 11", 3, ["2026-1", 11, true]) } },
    { nombre: "Ejemplo Vera, Josefa", barrio: "Grecia", libros: { LDM: l(93, 0, "", 0, ["2024-1", 10, true], ["2024-2", 12, true]), AT: l(88, 0, "", 0, ["2026-1", 11, true], ["2026-2", 18, true]) } },
    { nombre: "Ejemplo Díaz, Tomás", barrio: "Grecia", libros: {} },
    { nombre: "Ejemplo Pino, Camila", barrio: "Ñuñoa 1", libros: { LDM: l(60, 60, "Leyó 14 de 14", 2, ["2024-1", 7, false], ["2024-2", 7, false]), DYC: l(80, 32, "Leyó 5 de 12", 2, ["2025-1", 12, false]) } },
    { nombre: "Ejemplo Lagos, Matías", barrio: "Ñuñoa 1", libros: { AT: l(70, 21, "Leyó 4 de 16", 4, ["2026-2", 16, true]) } },
    { nombre: "Ejemplo Reyes, Valentina", barrio: "Ñuñoa 2", libros: { DYC: l(96, 48, "Leyó 9 de 15", 1, ["2025-1", 8, true], ["2025-2", 7, true]) } },
    { nombre: "Ejemplo Mora, Joaquín", barrio: "Ñuñoa 2", libros: { LDM: l(75, 0, "", 0, ["2024-2", 12, true]) } },
    { nombre: "Ejemplo Silva, Antonia", barrio: "Macul 2", libros: { AT: l(66, 50, "Leyó 12 de 14", 1, ["2026-1", 14, true]) } },
    { nombre: "Ejemplo Bravo, Diego", barrio: "Los Plátanos", libros: { LDM: l(88, 9, "Leyó 2 de 20", 8, ["2024-1", 9, true], ["2024-2", 11, true]) } }
  ];
  // Lo que saldría de la hoja "Resumen" de la S4 (inventado)
  jovenes.forEach((j) => {
    const debe = Object.values(j.libros).flatMap((x) => x.sem.map((s) => s.sem)), por = {};
    ["2024", "2025", "2026"].forEach((a) => { const n = debe.filter((s) => s.startsWith(a)).length; por[a] = n === 2 ? ["18%", "10%", "0,0"] : n ? ["62%", "50%", "0,5"] : ["88%", "100%", "1,0"]; });
    const t = (n) => n.toFixed(1).replace(".", ",");
    j.s4 = { miembro: "Sí", anios: "2024, 2025, 2026", por, tiene: t(3 - debe.length / 2), recuperar: t(debe.length / 2) };
  });
  let vio = false;
  const NUEVO = new URLSearchParams(location.search).get("ejemplo") === "nuevo"; // ?ejemplo=nuevo: maestras que todavía no eligen a nadie
  const MIRA = /^(estaca|2027e)$/.test(new URLSearchParams(location.search).get("ejemplo")); // los líderes de estaca: el mismo panel que los supervisores, solo para mirar
  let ESTACA = new URLSearchParams(location.search).get("ejemplo").match(/^(estaca|2027e)$/) !== null; // ?ejemplo=estaca: lo que ven los líderes de estaca
  const OTRAS = { "Ñuñoa 1": "Elena Ejemplo", "Ñuñoa 2": "Marta Ejemplo", "Macul 2": "Pedro Ejemplo" }; // Los Plátanos todavía no elige
  jovenes.forEach((j, i) => { j.con = i < 3 ? (NUEVO ? [] : [YO]) : OTRAS[j.barrio] && !j.nombre.includes("Mora") ? [OTRAS[j.barrio]] : []; });
  // Alumnos que no están en edad de graduación: se buscan y se agregan. En la demo de estaca ya hay uno agregado
  const otros = [
    { nombre: "Ejemplo Carrasco, Emilia", barrio: "Grecia", situacion: "S3 en 2027", cursos: ["2025-1", "2025-2", "2026-1", "2026-2"], libros: { DYC: l(57, 0, "", 0, ["2025-1", 8, true], ["2025-2", 0, false]) } },
    { nombre: "Ejemplo Burgos, Gaspar", barrio: "Grecia", situacion: "Ya salió de Seminario", cursos: ["2023-1", "2023-2", "2024-1", "2024-2"], libros: { NT: l(60, 0, "", 0, ["2023-1", 0, true], ["2023-2", 16, true]), LDM: l(30, 0, "", 0, ["2024-2", 12, false]) } },
    { nombre: "Ejemplo Carvajal, Isidora", barrio: "Grecia", situacion: "S2 en 2027", cursos: ["2026-1", "2026-2"], libros: {} },
    { nombre: "Ejemplo Leiva, Bruno", barrio: "Grecia", s5: true, situacion: "Ya salió de Seminario", cursos: ["2022-1", "2022-2", "2023-1", "2023-2", "2024-1", "2024-2", "2025-1", "2025-2"], libros: { DYC: l(52, 0, "", 0, ["2025-1", 8, true], ["2025-2", 7, false]) } },
    { nombre: "Ejemplo Tapia, Renata", barrio: "Ñuñoa 1", situacion: "S3 en 2027", cursos: ["2025-1", "2025-2", "2026-1", "2026-2"], libros: { AT: l(40, 0, "", 0, ["2026-2", 18, true]) } }
  ].map((j) => { const n = Object.values(j.libros).reduce((x, y) => x + y.sem.length, 0) / 2; return { ...j, otro: true, con: [], s4: { tiene: j.cursos.length / 2 - n, recuperar: n } }; });
  jovenes.push(Object.assign(otros[4], { con: ["Elena Ejemplo"] }));
  // Un "S5": ya pasó su 4.º año y todavía se puede graduar. Sale en la lista sin que lo agreguen
  jovenes.push({ nombre: "Ejemplo Rivas, Damián", barrio: "Grecia", otro: true, s5: true, situacion: "Ya salió de Seminario", cursos: ["2025-1", "2025-2", "2026-1", "2026-2"], con: [], s4: { tiene: 2.5, recuperar: 1.5 }, libros: { DYC: l(48, 0, "", 0, ["2025-2", 7, true]), AT: l(70, 0, "", 0, ["2026-1", 11, true], ["2026-2", 18, false]) } });
  jovenes.find((j) => j.nombre.includes("Mora")).quitado = { motivo: "No hemos podido hablar con el joven" };
  const filas = {};
  let n = 0;
  const poner = (j, c, semana, d, pasaje, pregunta, respuesta, extra = {}) => (filas[j + c] ||= []).push({ id: "ej|" + (extra.ev ? `eval${extra.ev}-` : "") + (++n) + (extra.diario ? "-diario" : ""), semana, dia: d, pasaje, pregunta, respuesta, archivo: "", fecha: hoy - dia, nota: "", comentario: "", pendiente: true, revisada: 0, reviso: "", ...extra });
  const lista = { nota: "Revisada", pendiente: false, revisada: hoy };
  poner(0, "LDM", "1", "1", "2 Nefi 28:30", "¿En qué sentido es una bendición que Dios nos enseñe poco a poco en lugar de todo a la vez?", "Porque así alcanzo a practicar lo que aprendo antes de que venga lo siguiente.", { ...lista, comentario: "Muy buena idea, cuéntala en la clase." });
  poner(0, "LDM", "1", "2", "Helamán 5:12", "¿En qué sentido Jesucristo es como una roca y un fundamento seguro en nuestra vida?", "Cuando estuve mal en el colegio, orar me ayudó a no sentirme sola. Eso no cambia aunque cambie todo lo demás.");
  poner(0, "LDM", "1", "2", "Helamán 5:12", "¿Qué puedes empezar a hacer o puedes seguir haciendo para edificar tu fundamento sobre Jesucristo?", "Leer un poco todas las noches.");
  poner(0, "LDM", "2", "1", "Alma 7:11–13", "(todo el pasaje)", "", { diario: true });
  poner(0, "LDM", "2", "1", "Alma 7:11–13", "Foto subida", "", { archivo: "foto" });
  poner(0, "LDM", "2", "1", "Alma 7:11–13", "Audio subido", "", { archivo: "audio" });
  poner(0, "DYC", "1", "1", "Doctrina y Convenios 1:30", "(todo el pasaje)", "", { diario: true, nota: "Por completar", pendiente: false, comentario: "Falta que subas la foto de tu diario." });
  poner(1, "AT", "1", "1", "Amós 3:7", "¿Por qué crees que el Señor nos da profetas?", "Para que sepamos qué hacer hoy.", lista);
  poner(1, "AT", "5", "", "Evalúa tu aprendizaje 5", "¿Cómo demuestra Jesucristo ese título en el Antiguo Testamento?", "Como Pastor, porque guio a Israel en el desierto y nunca los dejó.", { ev: 1 });
  poner(4, "LDM", "1", "1", "1 Nefi 3:7", "¿Qué aprendes de la fe de Nefi?", "Que si el Señor me pide algo, también me prepara el camino.", lista);
  poner(4, "DYC", "1", "2", "Doctrina y Convenios 6:36", "¿Cómo puedes confiar más en el Señor?", "Orando antes de decidir y no después.");
  poner(5, "AT", "1", "1", "Moisés 1:39", "¿Qué te enseña este pasaje sobre lo que Dios quiere para ti?", "Que quiere que vuelva a vivir con Él.");
  poner(6, "DYC", "1", "1", "Doctrina y Convenios 1:30", "¿Qué significa para ti que la Iglesia sea viva?", "Que el Señor la sigue guiando hoy.", lista);
  poner(6, "DYC", "2", "1", "Doctrina y Convenios 18:10–11", "¿Cuánto vales para Dios?", "Tanto que Jesucristo murió por mí.");
  poner(8, "AT", "1", "1", "Amós 3:7", "¿Por qué crees que el Señor nos da profetas?", "Para no andar perdidos.", lista);
  jovenes[4].libros.LDM.proy = { 1: { que: "Dio una noche de hogar a su familia sobre la fe de Nefi.", cuando: Date.now() - 2 * 864e5, reviso: "Elena Ejemplo" } };
  const contar = () => jovenes.forEach((j, i) => Object.keys(j.libros).forEach((c) => {
    const fs = filas[i + c] || [], u = (x) => new Set(x.map((f) => f.pasaje)).size;
    // Igual que la planilla: tareas hechas y por ver de cada semana
    j.libros[c].sems = {}; new Set(fs.filter((f) => !f.ev && /^[1-4]$/.test(f.semana)).map((f) => f.semana + "|" + f.pasaje)).forEach((k) => { const n = k.split("|")[0], s = j.libros[c].sems[n] = j.libros[c].sems[n] || { hechas: 0, faltan: 0 }; s.hechas++; if (fs.some((f) => f.semana + "|" + f.pasaje === k && (f.pendiente || f.nota === "Por completar"))) s.faltan++; });
    j.libros[c].pasajes = u(fs); j.libros[c].pendientes = u(fs.filter((f) => f.pendiente));
    [1, 2].forEach((k) => { const e = fs.filter((f) => f.ev === k); if (e.length) j.libros[c].evs[k] = e.some((f) => f.pendiente) ? "revisar" : e.some((f) => f.nota === "Por completar") ? "completar" : "revisada"; });
  }));
  // A cada "Leyó N de M" le pone los títulos de los N primeros capítulos que debe
  const leer = (lecturasDe) => Promise.all(jovenes.flatMap((j) => Object.entries(j.libros).map(async ([c, x]) => {
    const n = +(x.lectura.match(/^Leyó (\d+) de \d+$/) || [])[1];
    if (!n) return;
    const debe = (await lecturasDe(c)).flatMap((s) => { const y = x.sem.find((z) => z.sem === s.sem); return y ? s.caps.slice(s.caps.length - Math.min(s.caps.length, y.cap)) : []; });
    x.lectura += ": " + debe.slice(0, n).map((k) => k.t).join(", ");
  })));
  const b64 = (bytes) => { let s = ""; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); };
  function foto() {
    const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 640; c.height = 400;
    x.fillStyle = "#fffdf4"; x.fillRect(0, 0, 640, 400); x.strokeStyle = "#cfe0ea";
    for (let y = 70; y < 400; y += 40) { x.beginPath(); x.moveTo(0, y); x.lineTo(640, y); x.stroke(); }
    x.fillStyle = "#223a6b"; x.font = "italic 26px Georgia, serif";
    ["Alma 7:11–13", "El Salvador sabe lo que siento", "porque Él también lo sufrió.", "(foto de ejemplo)"].forEach((t, i) => x.fillText(t, 40, 62 + i * 80));
    return c.toDataURL("image/jpeg", 0.85).split(",")[1];
  }
  function audio() { // un tono suave de 2 segundos
    const r = 8000, m = r * 2, b = new Uint8Array(44 + m), v = new DataView(b.buffer), t = (o, s) => [...s].forEach((ch, i) => { b[o + i] = ch.charCodeAt(0); });
    t(0, "RIFF"); v.setUint32(4, 36 + m, true); t(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, r, true); v.setUint32(28, r, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, "data"); v.setUint32(40, m, true);
    for (let i = 0; i < m; i++) b[44 + i] = 128 + 30 * Math.sin(i / r * 2 * Math.PI * 330) * Math.min(1, (m - i) / r);
    return b64(b);
  }
  // ?ejemplo=supervisor: lo mismo que los maestros, cambiando de barrio arriba
  const SUPERVISOR = new URLSearchParams(location.search).get("ejemplo") === "supervisor", MAESTROS = { Grecia: YO, "Los Plátanos": "Luis Ejemplo", ...OTRAS };
  let B = "Grecia";
  /* ---------- Tareas de 2027: asistencia y tareas INVENTADAS, de martes a viernes desde el 9 de marzo ---------- */
  const DIAS27 = "2027-03-09 2027-03-10 2027-03-11 2027-03-12 2027-03-16 2027-03-17 2027-03-18 2027-03-19 2027-03-23 2027-03-24 2027-03-25 2027-03-30 2027-03-31 2027-04-01 2027-04-02 2027-04-06 2027-04-07 2027-04-08 2027-04-09".split(" ");
  const a27 = (nombre, barrio, falto, pedidas = {}, entra = true) => ({ nombre, barrio, marcas: DIAS27.map((f, i) => f + (falto.includes(i) ? "F" : "S")).join(" "), pedidas: Object.fromEntries(Object.entries(pedidas).map(([n, [estado, i]]) => [n, { estado, dia: i === undefined ? "" : DIAS27[i], cuando: "2027-04-03" }])), entra });
  const js27 = [
    a27("Ejemplo Soto, Benjamín", "Grecia", [2, 17]), a27("Ejemplo Araya, Camilo", "Grecia", []),
    a27("Ejemplo Carrasco, Emilia", "Grecia", [1, 4, 5, 8, 11, 13, 14], { 33: ["recuperada", 1], 38: ["revisar", 11], 35: ["pedida", 4] }),
    a27("Ejemplo Carvajal, Isidora", "Grecia", [0, 1, 3, 6, 12, 15, 17, 18], {}, false),
    a27("Ejemplo Rojas, Martina", "Grecia", [0, 2, 3, 5, 11, 12, 15, 16, 17], { 32: ["revisar", 0], 36: ["recuperada", 5], 38: ["pedida", 11] }), a27("Ejemplo Díaz, Tomás", "Grecia", [13]),
    a27("Ejemplo Pino, Camila", "Ñuñoa 1", [4, 9], { 35: ["recuperada", 4] }), a27("Ejemplo Reyes, Valentina", "Ñuñoa 2", [1, 2, 6]), a27("Ejemplo Silva, Antonia", "Macul 2", [5]), a27("Ejemplo Bravo, Diego", "Los Plátanos", [0, 1, 2, 3, 4, 8, 9, 15])
  ];
  // Lectura (0 a 1) y evaluación (0 a 100), como las entrega WISE
  [[1, 97], [1, 100], [0.4, ""], [0.2, ""], [0, ""], [0.8, 94], [1, 88], [0.5, ""], [1, 100], [0, ""]].forEach(([l, e], i) => { js27[i].lectura = String(l); js27[i].evaluacion = String(e); });
  const dado27 = {}, resp27 = {};
  js27.forEach((j, i) => Object.entries(j.pedidas).forEach(([n, p]) => { if (p.estado !== "pedida") resp27[i] = (resp27[i] || []).concat([["¿Qué aprendiste del Salvador en esta clase?", "Que se preocupa de cada persona, también cuando está cansada o sola."], ["¿Qué quieres hacer esta semana con lo que aprendiste?", "Orar en la mañana y no solo en la noche."]].map(([pregunta, respuesta], k) => ({ id: `27|${i}|${n}|${k}`, semana: "Clase " + n, pregunta, respuesta, archivo: "" })), n === "32" ? [{ id: `27|${i}|${n}|foto`, semana: "Clase " + n, pregunta: "Foto subida", respuesta: "", archivo: "foto" }] : []); }));
  const quienVe = () => SUPERVISOR || MIRA ? { nombre: MIRA ? "" : "Sara Ejemplo", mira: MIRA, barrio: ESTACA ? "" : B, barrios: Object.keys(MAESTROS).sort((a, b) => a.localeCompare(b, "es")) } : null;
  const ver27 = () => structuredClone({ ok: true, elige: !ESTACA && !MIRA, supervisor: quienVe(), dado: dado27, jovenes: js27.filter((j) => ESTACA || j.barrio === B) });
  function demo27(accion, d) {
    const j = js27.find((x) => x.nombre === d.joven && x.barrio === d.barrio);
    if (accion === "maestro27") return ver27();
    if (accion === "maestro27Marcar") { d.cambios.forEach((c) => { if (c.si) j.pedidas[c.n] = { estado: "pedida", dia: c.dia, cuando: "2027-04-10" }; else delete j.pedidas[c.n]; }); return { ok: true }; }
    if (accion === "maestro27Dia") {
      (dado27[d.barrio] ||= {})[d.dia] = d.n;
      js27.filter((x) => x.barrio === d.barrio).forEach((x) => { const a = Object.keys(x.pedidas).find((n) => x.pedidas[n].dia === d.dia && x.pedidas[n].estado === "pedida"); if (a && a !== d.n && !x.pedidas[d.n]) { x.pedidas[d.n] = x.pedidas[a]; delete x.pedidas[a]; } });
      return ver27();
    }
    if (accion === "maestroRespuestas") return { ok: true, leido: Date.now(), filas: resp27[js27.indexOf(j)] || [] };
    const [, i, n] = d.ids[0].split("|"); js27[i].pedidas[n].estado = d.nota === "Revisada" ? "recuperada" : "completar"; return { ok: true };
  }
  window.EJEMPLO_MAESTROS = async (accion, d, lecturasDe) => {
    if (SUPERVISOR || MIRA) { ESTACA = !d.verBarrio || d.verBarrio === "estaca"; B = ESTACA ? "" : d.verBarrio; YO = MAESTROS[B]; }
    if (/^maestro27/.test(accion) || d.libro === "T27" || (d.ids && /^27/.test(d.ids[0]))) return demo27(accion, d);
    if (accion === "maestroArchivo" && /^27/.test(d.id)) return { ok: true, tipo: "image/jpeg", datos: foto() };
    if (accion === "maestroClave") return d.clave === "00000000" ? { ok: false, error: "clave" } : { ok: true };
    if (accion === "maestroEntrar") return { ok: true, sesion: "ejemplo" };
    if (accion === "maestroJovenes") { if (!vio) { vio = true; await new Promise((si) => setTimeout(si, 1600)); } contar(); // la primera vez demora un poco, como la de verdad
      await leer(lecturasDe); return { ok: true, nombre: ESTACA ? "Líderes de estaca" : YO, supervisor: quienVe(), elige: !ESTACA && !MIRA, ingreso: true, jovenes: jovenes.filter((j) => (ESTACA || j.barrio === B) && (!j.otro || j.s5 || j.con.length) && (ESTACA || MIRA || !j.quitado)).map((j) => ({ ...j, mio: j.con.includes(YO) })), quitados: ESTACA || MIRA ? [] : jovenes.filter((j) => j.quitado && j.barrio === B).map((j) => ({ nombre: j.nombre, barrio: j.barrio, motivo: j.quitado.motivo })) }; }
    if (accion === "maestroBuscar") { const llano = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), xs = otros.filter((j) => j.barrio === B && llano(d.texto).split(/\s+/).every((t) => llano(j.nombre).split(/[ ,]+/).some((p) => p.startsWith(t)))); return { ok: true, total: xs.length, alumnos: xs.map((j) => ({ nombre: j.nombre, barrio: j.barrio, situacion: j.situacion, joven: j, libros: Object.keys(j.libros), debe: Object.fromEntries(Object.entries(j.libros).map(([c, x]) => [c, [x.debe > 0, x.sem.some((s) => s.cap > 0), x.sem.some((s) => s.ev)]])), ya: j.con.includes(YO) })) }; }
    if (accion === "maestroAgregar") { const j = [...otros, ...jovenes].find((x) => x.nombre === d.nombre); delete j.quitado; if (!j.con.includes(YO)) j.con.push(YO); if (!jovenes.includes(j)) jovenes.push(j); contar(); return { ok: true, joven: { ...j, mio: true } }; }
    if (accion === "maestroQuitar") { const j = jovenes.find((x) => x.nombre === d.nombre); j.con = j.con.filter((n) => n !== YO); if (j.otro && !j.s5) return { ok: true }; j.quitado = { motivo: d.motivo }; return { ok: true, quitado: { nombre: j.nombre, barrio: j.barrio, motivo: d.motivo } }; }
    if (accion === "maestroElegir" && d.cambios) { d.cambios.forEach((c) => { const j = jovenes.find((x) => x.nombre === c.nombre && x.barrio === c.barrio); j.con = j.con.filter((n) => n !== YO).concat(c.si ? [YO] : []); }); return { ok: true }; }
    if (accion === "maestroElegir") { const yo = YO; jovenes.forEach((j) => { j.con = j.con.filter((n) => n !== yo); if (d.jovenes.some((x) => x.nombre === j.nombre && x.barrio === j.barrio)) j.con.push(yo); }); return { ok: true }; }
    if (accion === "maestroRespuestas") return { ok: true, leido: Date.now(), filas: (filas[jovenes.findIndex((j) => j.nombre === d.joven) + d.libro] || []).map((f) => ({ ...f })) };
    if (accion === "maestroClases") {
      const c = d.libro, j = [...jovenes, ...otros].find((x) => x.nombre === d.joven), L = { LDM: ["Helamán 5:1–13", "Dominio de la doctrina: Helamán 5:12", "2 Nefi 28:27–32", "Alma 7:1–13", "Mosíah 28", "Repaso del Dominio de la doctrina 1"], DYC: ["Doctrina y Convenios 21", "Doctrina y Convenios 64:1–17", "Fijar metas"], AT: ["Génesis 39", "Éxodo 20:12–17", "Rut"], NT: ["Lección 32: Mateo 11:28–30: “Venid a mí”", "Lección 33: Marcos 2:23–28", "Lección 34: Lucas 11:1–13"] }[c];
      // Las primeras clases del primer semestre son de verdad del libro; el resto completa las 60
      return { ok: true, clases: j.libros[c].sem.flatMap((s, k) => {
        const [a, m] = s.sem.split("-"), va = Math.max(0, 45 - s.dias), xs = [], d = new Date(+a, m === "1" ? 2 : 6, 5);
        for (let fue = 0; xs.length < 60; d.setDate(d.getDate() + 1)) {
          const i = xs.length; if (d.getDay() % 6 === 0) continue;
          const si = fue < va && (!k && i < L.length ? i % 3 === 1 : true); if (si) fue++;
          xs.push({ sem: s.sem, fecha: [d.getDate(), d.getMonth() + 1, a].map((x) => String(x).padStart(2, "0")).join("-"), leccion: (!k && L[i]) || `Clase de ejemplo ${i + 1}`, link: "", estado: si ? "fue" : "falto" });
        }
        return xs;
      }) };
    }
    if (accion === "maestroLectura") return { ok: true };
    if (accion === "maestroProyecto") { const l = jovenes.find((j) => j.nombre === d.joven && j.barrio === d.barrio).libros[d.libro]; l.proy = l.proy || {}; if (d.que) l.proy[d.semana] = { que: d.que, cuando: Date.now(), reviso: YO }; else delete l.proy[d.semana]; return { ok: true }; }
    if (accion === "maestroRevisar") { Object.values(filas).flat().forEach((f) => { if (d.ids.includes(f.id)) Object.assign(f, { nota: d.nota, pendiente: false, comentario: f.id === d.ids[0] ? d.comentario : "" }); }); return { ok: true }; }
    if (accion === "maestroArchivo") { const f = Object.values(filas).flat().find((x) => x.id === d.id); return f.archivo === "foto" ? { ok: true, tipo: "image/jpeg", datos: foto() } : { ok: true, tipo: "audio/wav", datos: audio() }; }
    return { ok: true };
  };
})();
