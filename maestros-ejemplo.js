/* Jóvenes y respuestas INVENTADOS para maestros.html?ejemplo. Nada de esto es real ni se guarda. */
(() => {
  const dia = 864e5, hoy = Date.now();
  const l = (debe, clases, lectura, ultima) => ({ debe, clases, lectura, ultima: ultima ? hoy - ultima * dia : 0, final: false, pasajes: 0, pendientes: 0 });
  const jovenes = [
    { nombre: "Ejemplo Rojas, Martina", barrio: "Ejemplo", libros: { LDM: l(57, 14, "Leyó 6 de 18", 1), DYC: l(90, 4, "Leyó 0 de 15", 6) } },
    { nombre: "Ejemplo Soto, Benjamín", barrio: "Ejemplo", libros: { AT: l(44, 40, "Leyó 11 de 11", 3) } },
    { nombre: "Ejemplo Vera, Josefa", barrio: "Ejemplo", libros: { LDM: l(93, 0, "", 0), AT: l(88, 0, "", 0) } },
    { nombre: "Ejemplo Díaz, Tomás", barrio: "Ejemplo", libros: {} }
  ];
  const filas = {};
  let n = 0;
  const poner = (j, c, semana, d, pasaje, pregunta, respuesta, extra = {}) => (filas[j + c] ||= []).push({ id: "ej-" + (++n) + (extra.diario ? "-diario" : ""), semana, dia: d, pasaje, pregunta, respuesta, archivo: "", fecha: hoy - dia, nota: "", comentario: "", pendiente: true, revisada: 0, reviso: "", ...extra });
  const lista = { nota: "Revisada", pendiente: false, revisada: hoy };
  poner(0, "LDM", "1", "1", "2 Nefi 28:30", "¿En qué sentido es una bendición que Dios nos enseñe poco a poco en lugar de todo a la vez?", "Porque así alcanzo a practicar lo que aprendo antes de que venga lo siguiente.", { ...lista, comentario: "Muy buena idea, cuéntala en la clase." });
  poner(0, "LDM", "1", "2", "Helamán 5:12", "¿En qué sentido Jesucristo es como una roca y un fundamento seguro en nuestra vida?", "Cuando estuve mal en el colegio, orar me ayudó a no sentirme sola. Eso no cambia aunque cambie todo lo demás.");
  poner(0, "LDM", "1", "2", "Helamán 5:12", "¿Qué puedes empezar a hacer o puedes seguir haciendo para edificar tu fundamento sobre Jesucristo?", "Leer un poco todas las noches.");
  poner(0, "LDM", "2", "1", "Alma 7:11–13", "(todo el pasaje)", "", { diario: true });
  poner(0, "LDM", "2", "1", "Alma 7:11–13", "Foto subida", "", { archivo: "foto" });
  poner(0, "LDM", "2", "1", "Alma 7:11–13", "Audio subido", "", { archivo: "audio" });
  poner(0, "DYC", "1", "1", "Doctrina y Convenios 1:30", "(todo el pasaje)", "", { diario: true, nota: "Por completar", pendiente: false, comentario: "Falta que subas la foto de tu diario." });
  poner(1, "AT", "1", "1", "Amós 3:7", "¿Por qué crees que el Señor nos da profetas?", "Para que sepamos qué hacer hoy.", lista);
  const contar = () => jovenes.forEach((j, i) => Object.keys(j.libros).forEach((c) => {
    const fs = filas[i + c] || [], u = (x) => new Set(x.map((f) => f.pasaje)).size;
    j.libros[c].pasajes = u(fs); j.libros[c].pendientes = u(fs.filter((f) => f.pendiente));
  }));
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
  window.EJEMPLO_MAESTROS = async (accion, d) => {
    if (accion === "maestroEntrar") return { ok: true, sesion: "ejemplo" };
    if (accion === "maestroJovenes") { contar(); return { ok: true, nombre: "maestra de ejemplo", jovenes }; }
    if (accion === "maestroRespuestas") return { ok: true, leido: Date.now(), filas: (filas[jovenes.findIndex((j) => j.nombre === d.joven) + d.libro] || []).map((f) => ({ ...f })) };
    if (accion === "maestroRevisar") { Object.values(filas).flat().forEach((f) => { if (d.ids.includes(f.id)) Object.assign(f, { nota: d.nota, pendiente: false, comentario: f.id === d.ids[0] ? d.comentario : "" }); }); return { ok: true }; }
    if (accion === "maestroArchivo") { const f = Object.values(filas).flat().find((x) => x.id === d.id); return f.archivo === "foto" ? { ok: true, tipo: "image/jpeg", datos: foto() } : { ok: true, tipo: "audio/wav", datos: audio() }; }
    return { ok: true };
  };
})();
