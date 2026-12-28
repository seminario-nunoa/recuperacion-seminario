/* ============================================================
   Ficha de recuperación de un joven: el mismo diseño de la ficha PDF de la S4 2027 (Agu, 10 y 27 dic).
   Se dibuja una sola vez, como una lista de textos, líneas y cuadros por página, y de ahí salen
   la que se ve en pantalla (SVG) y el PDF, así que las dos son siempre iguales.
   Aquí no hay datos de nadie: maestros.js entrega lo del joven, ya puesto al día.
   Letra: Carlito (licencia OFL). PDF: jsPDF (licencia MIT).
   ============================================================ */
window.FICHA = (() => {
  const CM = 72 / 2.54, W = 595.28, H = 841.89, IZQ = 1.8 * CM, X = IZQ + 6, ANCHO = W - 2 * X, ARRIBA = 1.8 * CM + 6, ABAJO = H - 1.9 * CM - 6;
  const AZUL = "#1f5f7f", CELESTE = "#e8f1f5", LINEA = "#c8c8c8", GRIS = "#595959", VERDE = "#2e7d32", ROJO = "#c00000", CEBRA = "#f5f8fa";
  const AQUI = document.currentScript?.src.replace(/[^/]*$/, "") || "";
  const LIBRO = { 2023: "Nuevo Testamento", 2024: "Libro de Mormón", 2025: "Doctrina y Convenios", 2026: "Antiguo Testamento", 2027: "Nuevo Testamento" };
  const SEM = { 1: "1.er semestre", 2: "2.º semestre" }, SEMC = { 1: "1.er sem.", 2: "2.º sem." };
  const pl = (n, s, p) => `${n} ${n === 1 ? s : p || s + "s"}`, coma = (n) => String(n).replace(".", ","), union = (xs) => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs.at(-1);

  /* ---------- Letra y PDF: se cargan la primera vez que se abre una ficha ---------- */
  const b64 = async (f) => { const b = new Uint8Array(await f.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  let letras, lapiz;
  function cargar() {
    return letras ||= (async () => {
      const f = window.FICHA_LETRAS || await Promise.all(["Regular", "Bold"].map(async (v) => { const r = await fetch(`${AQUI}carlito-${v}.ttf`); if (!r.ok) throw new Error("letra"); return b64(r); }));
      await Promise.all(f.map(async (x, i) => document.fonts.add(await new FontFace("Ficha", `url(data:font/ttf;base64,${x})`, { weight: i ? "700" : "400" }).load())));
      lapiz = document.createElement("canvas").getContext("2d");
      return f;
    })().catch((e) => { letras = null; throw e; });
  }
  const mide = (t, z, b) => { lapiz.font = `${b ? 700 : 400} 100px Ficha`; return lapiz.measureText(t).width * z / 100; };

  /* ---------- Textos: **negrita** y ajuste al ancho ---------- */
  function renglones(texto, ancho, z, negrita) {
    const palabras = [];
    String(texto).split("**").forEach((t, i) => t.split(/( )/).forEach((p) => { if (p) palabras.push({ t: p, b: negrita || i % 2 === 1 }); }));
    const out = [[]]; let x = 0;
    for (let i = 0; i < palabras.length; i++) {
      const p = palabras[i], w = mide(p.t, z, p.b);
      // Una palabra pegada a la siguiente (cambia a negrita sin espacio) baja junta
      let junto = w; for (let k = i + 1; p.t !== " " && k < palabras.length && palabras[k].t !== " "; k++) junto += mide(palabras[k].t, z, palabras[k].b);
      if (x && p.t !== " " && palabras[i - 1].t === " " && x + junto > ancho) { out.push([]); x = 0; }
      if (!x && p.t === " ") continue;
      const u = out.at(-1).at(-1);
      if (u && u.b === p.b) { u.t += p.t; u.w += w; } else out.at(-1).push({ t: p.t, b: p.b, w });
      x += w;
    }
    return out;
  }

  /* ---------- Dibujo ---------- */
  function dibujar(d) {
    const paginas = []; let P, y, pendiente = 0;
    const nueva = () => { paginas.push(P = []); y = ARRIBA; pendiente = 0; };
    const aire = (n) => { pendiente = Math.max(pendiente, n); };
    const baja = () => { if (y > ARRIBA) y += pendiente; pendiente = 0; };
    const texto = (t, x, y0, ancho, o) => { // devuelve el alto
      const rs = renglones(t, ancho, o.z, o.b);
      rs.forEach((r, i) => {
        const w = r.reduce((n, p) => n + p.w, 0); let px = o.centro ? x + (ancho - w) / 2 : x;
        r.forEach((p) => { P.push({ o: "t", x: px, y: y0 + i * o.l + o.z, t: p.t, z: o.z, b: p.b, c: o.c || "#000", u: o.u }); px += p.w; });
      });
      return rs.length * o.l;
    };
    const alto = (t, ancho, o) => renglones(t, ancho, o.z, o.b).length * o.l;
    const parrafo = (t, o) => { aire(o.antes || 0); baja(); const s = o.s || 0; if (o.bala) P.push({ o: "t", x: X + 2, y: y + o.z, t: "•", z: 8, c: "#000" }); y += texto(t, X + s, y, ANCHO - s, o); aire(o.despues || 0); };
    const raya = () => { aire(2); baja(); P.push({ o: "l", x: X, y, x2: X + ANCHO, y2: y, g: 1.4, c: AZUL }); aire(8); };
    const N = { z: 11, l: 14.5 }, S = { z: 10, l: 12.5 }, ROT = { z: 10.5, l: 13, b: true, c: AZUL }, TIT = { z: 10, l: 12.5, b: true, c: "#fff", centro: true };
    const titulo = (t) => { parrafo(t, { z: 15, l: 18, b: true, c: AZUL, antes: 14, despues: 2 }); raya(); };
    // Recuadro celeste con rótulo y dato, de a dos por fila
    function recuadro(filas, cols, aireV) {
      baja();
      const an = cols.map((c) => c * CM), x0 = (W - an.reduce((a, b) => a + b)) / 2, y0 = y, fondo = P.push(null) - 1;
      filas.forEach((f) => {
        const celdas = f.length === 2 ? [[f[0], ROT, x0, an[0]], [f[1], N, x0 + an[0], an[1] + an[2] + an[3]]] : f.map((t, i) => [t, i % 2 ? N : ROT, x0 + an.slice(0, i).reduce((a, b) => a + b, 0), an[i]]);
        const h = Math.max(...celdas.map(([t, o, , w]) => alto(t, w - 14, o))) + 2 * aireV;
        celdas.forEach(([t, o, x, w]) => texto(t, x + 8, y + (h - alto(t, w - 14, o)) / 2, w - 14, o));
        y += h;
      });
      P[fondo] = { o: "r", x: x0, y: y0, w: an.reduce((a, b) => a + b), h: y - y0, f: CELESTE, c: AZUL, g: 0.6 };
    }
    // Tabla con encabezado azul, que se repite si pasa a otra página
    function tabla(cab, filas, cols, { total = false } = {}) {
      baja();
      const an = cols.map((c) => c * CM), tot = an.reduce((a, b) => a + b), x0 = (W - tot) / 2;
      const fila = (cs, fondo) => {
        if (cs.banda) { // título que ocupa todo el ancho; no se queda solo al final de la página
          if (y + 70 > ABAJO) { nueva(); fila(cab.map((t) => ({ t, ...TIT })), AZUL); }
          P.push({ o: "r", x: x0, y, w: tot, h: 21, f: CELESTE, c: LINEA, g: 0.5 }); texto(cs.banda, x0 + 6, y + 4, tot - 12, { ...ROT, u: cs.u }); y += 21; return;
        }
        const h = Math.max(...cs.map((c, i) => c.caja ? 19 : alto(c.t, an[i] - 12, c) + 8));
        if (y + h > ABAJO) { nueva(); if (fondo !== AZUL) fila(cab.map((t) => ({ t, ...TIT })), AZUL); }
        if (fondo) P.push({ o: "r", x: x0, y, w: tot, h, f: fondo });
        let x = x0;
        cs.forEach((c, i) => {
          P.push({ o: "r", x, y, w: an[i], h, c: LINEA, g: 0.5 });
          if (c.caja) {
            const cx = x + (an[i] - 11) / 2, cy = y + (h - 11) / 2;
            P.push({ o: "r", x: cx, y: cy, w: 11, h: 11, c: "#9e9e9e", g: 0.9 });
            if (c.ok) P.push({ o: "p", pts: [[cx + 2.2, cy + 5.4], [cx + 4.6, cy + 8.4], [cx + 9.4, cy + 1.8]], c: VERDE, g: 1.8 });
          } else texto(c.t, x + 6, y + (h - alto(c.t, an[i] - 12, c)) / 2, an[i] - 12, c);
          x += an[i];
        });
        y += h;
      };
      fila(cab.map((t) => ({ t, ...TIT })), AZUL);
      filas.forEach((f, i) => {
        const ultima = total && i === filas.length - 1;
        fila(f, ultima ? CELESTE : i % 2 ? CEBRA : "");
        if (ultima) { const h = alto("0", 50, S) + 8; P.push({ o: "l", x: x0, y: y - h, x2: x0 + tot, y2: y - h, g: 1, c: AZUL }); }
      });
    }
    const C = (t, o) => ({ t: String(t), ...S, centro: true, ...o });

    /* Portada */
    const sems = d.sems, debe = new Set(sems.map((x) => x.s)), cursos = d.cursos || ["2024-1", "2024-2", "2025-1", "2025-2", "2026-1", "2026-2"], AÑOS = [...new Set(cursos.map((x) => x.slice(0, 4)))], salio = /^Ya sali/.test(d.situacion || ""), de = (a) => sems.filter((x) => x.s.startsWith(a));
    const suma = (xs, k) => xs.reduce((n, x) => n + Number(x[k]), 0), dias = suma(sems, "dias"), caps = suma(sems, "cap"), evs = suma(sems, "ev"), hechas = suma(sems, "recuperadas");
    nueva();
    parrafo("Ficha de recuperación de Seminario", { z: 24, l: 28, b: true, c: AZUL }); aire(4);
    parrafo("Estaca Santiago Chile Ñuñoa", { z: 12.5, l: 16, c: GRIS }); aire(8); raya();
    recuadro([["Nombre", d.nombre, "Barrio", d.barrio], ["Año en 2027", d.situacion ? d.situacion.replace(" en 2027", "") : "S4 (último año)", "Créditos", `${coma(d.tiene)} de 4`]], [2.9, 5.6, 2.4, 6.5], 6);
    titulo("Resumen");
    const enteros = [], medios = [];
    AÑOS.forEach((a) => { const ok = [1, 2].filter((n) => cursos.includes(`${a}-${n}`) && !debe.has(`${a}-${n}`)); if (ok.length === 2) enteros.push(a); else if (ok.length) medios.push(`el ${SEM[ok[0]]} de ${a}`); });
    const aprobo = [...enteros, ...medios], cred = (n) => `**${coma(n)} crédito${n === 1 ? "" : "s"}**`, listo = !dias && !caps && !evs;
    const puntos = ["Para graduarse se necesitan **4 créditos**. Cada semestre aprobado da 0,5 crédito (75 % de asistencia, lectura asignada y evaluación).",
      `Tiene ${cred(d.tiene)}${(cursos.length - debe.size) * 0.5 === d.tiene && aprobo.length ? `: aprobó ${union(aprobo)}` : ""}.`];
    if (debe.size) {
      const partes = AÑOS.flatMap((a) => { const xs = de(a); return xs.length === 2 ? [a] : xs.length ? [`el ${SEM[xs[0].s.slice(-1)]} de ${a}`] : []; }), solos = partes.every((q) => /^\d{4}$/.test(q));
      puntos.push(`Debe recuperar ${cred(d.recuperar)}: ${solos ? (partes.length === 1 ? `el año ${partes[0]}` : `los ${debe.size} semestres de ${union(partes)}`) : union(partes.map((q) => /^\d{4}$/.test(q) ? q + " completo" : q))}${sems.every((x) => x.como === "No lo cursó") ? ", que no cursó" : ""}.`);
    } else puntos.push("No debe nada de años anteriores.");
    puntos.push(d.situacion ? (salio ? `Con eso llega a ${cred(Math.min(4, d.tiene + d.recuperar))}.` : "Los créditos que faltan los gana cursando los años que le quedan de Seminario.") : d.tiene + d.recuperar < 4 ? "El último crédito lo gana cursando **2027**." : "Con eso completa los 4 créditos. En 2027 sigue en clases.");
    if (hechas) puntos.push(`Ya recuperó **${pl(hechas, "día")} de clase** con sus tareas.`);
    if (debe.size) puntos.push(listo ? "**Ya completó todo lo que debía.** Falta que Seminario registre sus créditos." : `Total a recuperar: **${pl(dias, "día")} de clase, ${pl(caps, "capítulo")} de lectura y ${pl(evs, "evaluación", "evaluaciones")}**.`);
    puntos.forEach((t) => parrafo(t, { ...N, s: 12, bala: true, despues: 3 }));
    aire(8); if (pendiente < 11) pendiente = 11;
    tabla(["Año", "Libro", "Estado", "Días a recuperar", "Lectura", "Evaluaciones"], [
      ...AÑOS.map((a) => {
        const xs = de(a), n = suma(xs, "dias"), c = suma(xs, "cap"), e = suma(xs, "ev");
        const estado = !xs.length ? C("Aprobado", { c: VERDE, b: true }) : !n && !c && !e ? C("Recuperado", { c: VERDE, b: true }) : C(`Por recuperar${xs.length === 1 ? ` (${SEMC[xs[0].s.slice(-1)]})` : ""}`, { c: ROJO });
        return [C(a), C(LIBRO[a]), estado, C(n || "—"), C(c ? pl(c, "capítulo") : "—"), C(e || "—")];
      }),
      ...(salio ? [] : [[C("2027"), C(LIBRO[2027]), C("Por cursar"), C("75 % del año"), C("Asignada en 2027"), C("2")]]),
      [C("Total", { b: true }), C(""), C(""), C(dias, { b: true }), C(caps ? pl(caps, "capítulo") : "—", { b: true }), C(evs, { b: true })]
    ], [1.6, 3.6, 2.8, 3, 3.2, 3.2], { total: true });

    /* El plan de la página, un libro por hoja */
    (d.planes || []).filter((q) => q.semanas.length || q.lectura?.caps || q.evs.length).forEach((q) => {
      const libro = LIBRO[q.anio], liga = (id) => q.url ? { c: AZUL, u: `${q.url}#${id}` } : {}, n = q.semanas.length;
      nueva(); titulo(`Plan para recuperar ${q.anio} · ${libro}`);
      parrafo(n ? `Es lo mismo que ve en la página al entrar con su nombre: ${n === 1 ? "1 semana" : `${n} semanas`}, con los pasajes que le tocan. Cada pasaje incluye clases del manual y preguntas para responder. Aprieta un día para abrirlo.` : "De este año ya no debe clases. Le falta solo lo que sigue.", { ...S, c: GRIS, despues: 5 });
      const f = (dia, que, ok, o) => [C(dia), { t: que, ...S, ...o }, { caja: true, ok }], filas = [];
      q.semanas.forEach((s) => {
        filas.push({ banda: `Semana ${s.n}: ${s.tema}` });
        if (s.lectura.caps) filas.push(f("Lectura", s.lectura.caps, s.lectura.ok, liga(`modulo-${s.n}`)));
        s.dias.forEach((x, i) => filas.push(f(`Día ${i + 1}`, x.pasajes.join("  ·  "), x.ok, liga(x.id))));
        filas.push(f(`Día ${s.dias.length + 1}`, "Práctica del Dominio de la doctrina y proyecto de la semana", s.proyecto, liga(`semana-${s.n}-repaso`)));
      });
      if (q.lectura?.caps) filas.push(f("Lectura", q.lectura.caps, q.lectura.ok));
      if (q.evs.length) { if (n) filas.push({ banda: "Al terminar" }); q.evs.forEach((e) => filas.push(f(`Evaluación ${e.n}`, `Evaluación del ${SEM[e.n]}`, e.ok, n ? liga(`evaluacion-${e.n}`) : {}))); }
      tabla(["Cuándo", "Qué tiene que hacer", "Completado"], filas, [2.9, 11.9, 2.6]);
    });

    /* Una página por semestre */
    sems.forEach((x) => {
      const a = x.s.slice(0, 4), otra = x.como.startsWith("En otra"), completas = x.clases.filter((z) => z.ok).length;
      nueva(); titulo(`${a} · ${SEM[x.s.slice(-1)]} · ${LIBRO[a]}`);
      const pide = x.dias + completas, cuadra = Math.abs(pide - x.clases.length * 0.75) <= 2;
      const cuenta = !cuadra && !otra ? "" : otra ? (x.recuperadas ? ` (ya recuperó ${x.recuperadas})` : "") : completas ? ` (75 % de ${x.clases.length} = ${pide}, menos ${completas} hechas)` : ` (75 % de ${x.clases.length})`;
      recuadro([["Total de clases", String(x.clases.length), "Asistió", x.como === "No lo cursó" ? "0 (no cursó)" : otra ? "En otra unidad o estaca" : String(x.fue)],
        ["Días a recuperar", `**${x.dias}**${cuenta}`, "Evaluación", x.ev ? "Pendiente" : "Rendida"],
        ["Lectura asignada", x.cap ? (x.lectura ? `${x.lectura} (${pl(x.cap, "capítulo")})` : pl(x.cap, "capítulo")) : x.s === "2023-1" ? "WISE no tiene lecturas de este semestre" : "Cumplida"]], [3.6, 6.6, 2.4, 4.8], 5);
      aire(8);
      parrafo(`Total de clases del semestre, ${a === "2023" ? "con la fecha de ese año y la lección de esa semana en Nuevo Testamento 2027." : "con la lección que correspondía según la guía de ritmo de avance."} ${x.dias ? `Debe recuperar ${x.dias} de las que tienen el cuadro vacío.` : "No debe días de este semestre."} Aprieta la lección para abrirla.`, { ...S, c: GRIS, despues: 5 });
      tabla(["N.º", "Fecha", "Lección según la guía", "Completada"], x.clases.map((z, i) => [C(i + 1), C(z.fecha), { t: z.leccion, ...S, ...(z.link ? { c: AZUL, u: z.link } : {}) }, { caja: true, ok: z.ok }]), [1.1, 2.8, 10.9, 2.6]);
    });
    paginas.forEach((p, i) => {
      const t = `Página ${i + 1} de ${paginas.length}`, o = { o: "t", y: H - 1.05 * CM, z: 8.5, c: GRIS };
      p.push({ o: "l", x: IZQ, y: H - 1.45 * CM, x2: W - IZQ, y2: H - 1.45 * CM, g: 0.5, c: LINEA }, { ...o, x: IZQ, t: `Ficha de recuperación de Seminario · ${d.nombre} · ${d.barrio}` }, { ...o, x: W - IZQ - mide(t, 8.5), t });
    });
    return paginas;
  }

  /* ---------- Salidas ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])), r = (n) => +n.toFixed(2);
  const svg = (ops, i, n) => `<svg class="ficha-hoja" viewBox="0 0 ${W} ${H}" role="group" aria-label="Página ${i + 1} de ${n}" font-family="Ficha, Carlito, Calibri, sans-serif">${ops.map((q) => {
    if (q.o === "r") return `<rect x="${r(q.x)}" y="${r(q.y)}" width="${r(q.w)}" height="${r(q.h)}" fill="${q.f || "none"}"${q.c ? ` stroke="${q.c}" stroke-width="${q.g}"` : ""}/>`;
    if (q.o === "l") return `<path d="M${r(q.x)} ${r(q.y)}L${r(q.x2)} ${r(q.y2)}" stroke="${q.c}" stroke-width="${q.g}"/>`;
    if (q.o === "p") return `<path d="M${q.pts.map((p) => p.map(r).join(" ")).join("L")}" fill="none" stroke="${q.c}" stroke-width="${q.g}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const t = `<text x="${r(q.x)}" y="${r(q.y)}" font-size="${q.z}" fill="${q.c}"${q.b ? ` font-weight="700"` : ""} xml:space="preserve">${esc(q.t)}</text>`;
    return q.u ? `<a href="${esc(q.u)}" target="_blank" rel="noopener">${t}</a>` : t;
  }).join("")}</svg>`;
  async function pdf(paginas, titulo) {
    if (!window.jspdf) await new Promise((si, no) => { const s = document.createElement("script"); s.src = AQUI + "jspdf.min.js"; s.onload = si; s.onerror = () => { s.remove(); no(new Error("pdf")); }; document.head.appendChild(s); });
    const f = await cargar(), D = new window.jspdf.jsPDF({ unit: "pt", format: "a4", compress: true, putOnlyUsedFonts: true });
    D.setProperties({ title: titulo });
    ["normal", "bold"].forEach((v, i) => { D.addFileToVFS(`f${i}.ttf`, f[i]); D.addFont(`f${i}.ttf`, "Ficha", v); });
    paginas.forEach((ops, i) => {
      if (i) D.addPage();
      ops.forEach((q) => {
        if (q.c && q.o !== "t") { D.setDrawColor(q.c); D.setLineWidth(q.g); }
        if (q.o === "r") { if (q.f) D.setFillColor(q.f); D.rect(q.x, q.y, q.w, q.h, q.f ? (q.c ? "FD" : "F") : "S"); }
        else if (q.o === "l") D.line(q.x, q.y, q.x2, q.y2);
        else if (q.o === "p") { D.setLineCap("round"); D.setLineJoin("round"); D.lines(q.pts.slice(1).map((p, k) => [p[0] - q.pts[k][0], p[1] - q.pts[k][1]]), q.pts[0][0], q.pts[0][1]); D.setLineCap("butt"); D.setLineJoin("miter"); }
        else {
          D.setFont("Ficha", q.b ? "bold" : "normal"); D.setFontSize(q.z); D.setTextColor(q.c); D.text(q.t, q.x, q.y);
          if (q.u) D.link(q.x, q.y - q.z, mide(q.t, q.z, q.b), q.z * 1.25, { url: q.u });
        }
      });
    });
    return D.output("blob");
  }
  return { hacer: async (d) => { await cargar(); const ps = dibujar(d); return { svg: ps.map((p, i) => svg(p, i, ps.length)).join(""), pdf: () => pdf(ps, `Ficha de recuperación – ${d.nombre}`) }; } };
})();
