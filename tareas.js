/* Tareas de 2027: cuenta los cuadros de una clase y busca en la lista. Todavía no guarda ni envía. */
(function () {
  const $ = (id) => document.getElementById(id);
  const cajas = [...document.querySelectorAll(".t-resp")], marcas = [...document.querySelectorAll(".t-chk")];
  const grupos = [...document.querySelectorAll(".t-basta")];
  const lleno = (t) => t.value.trim() !== "";
  function contar() {
    cajas.forEach((t) => { t.nextElementSibling.textContent = t.value.length + " / 500"; });
    const solas = cajas.filter((t) => !t.dataset.grupo && !t.dataset.opcional);
    let total = solas.length + marcas.length, hechas = solas.filter(lleno).length + marcas.filter((m) => m.checked).length;
    grupos.forEach((g) => {
      const min = +g.dataset.min;
      total += min;
      hechas += Math.min(min, cajas.filter((t) => t.dataset.grupo === g.dataset.g && lleno(t)).length);
    });
    $("t-cuenta").textContent = hechas >= total ? "Ya respondiste todo lo de esta clase." : "Te " + (total - hechas === 1 ? "falta 1 respuesta." : "faltan " + (total - hechas) + " respuestas.");
    $("t-enviar").disabled = hechas < total;
  }
  if ($("t-enviar")) {
    cajas.concat(marcas).forEach((t) => t.addEventListener("input", contar));
    contar();
    $("t-enviar").addEventListener("click", () => { $("t-msg").textContent = "Así se enviaría. Todavía no se mandó nada."; });
  }
  if ($("t-busca")) {
    const plano = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const filas = [...document.querySelectorAll(".t-lista li")];
    $("t-busca").addEventListener("input", (e) => {
      const q = plano(e.target.value), n = /^\d+$/.test(q);
      filas.forEach((f) => { f.hidden = !!q && (n ? !f.querySelector("b").textContent.endsWith(" " + q) : !plano(f.textContent).includes(q)); });
      document.querySelectorAll(".t-lista").forEach((l) => { l.previousElementSibling.hidden = l.hidden = ![...l.children].some((x) => !x.hidden); });
      $("t-nada").hidden = filas.some((f) => !f.hidden);
    });
  }
})();
