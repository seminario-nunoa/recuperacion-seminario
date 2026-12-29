/* Versión en inglés: traduce los textos que app.js escribe en la página.
   Solo se carga en las páginas en inglés. Los textos fijos ya vienen traducidos en el HTML. */
(() => {
  const FIJOS = {
    "Final": "End",
    "No se pudo cargar el video aquí.": "Could not load the video here.",
    "Ábrelo en la Biblioteca del Evangelio": "Open it in Gospel Library",
    "Ver en la Biblioteca del Evangelio": "View in Gospel Library",
    "· Se abre en la Biblioteca del Evangelio.": "· Opens in Gospel Library.",
    "Estamos buscando tus tareas…": "Looking for your assignments…",
    "No pudimos abrir tus tareas. Revisa tu internet y vuelve a cargar la página.": "We could not open your assignments. Check your internet connection and reload the page.",
    "Guardando…": "Saving…",
    "Antes de continuar, completa tus datos al inicio de la página para que tu avance quede guardado.": "Before you continue, fill in your information at the top of the page so your progress is saved.",
    "Ir al final ⇥": "Go to the end ⇥",
    "⇤ Ir al inicio": "⇤ Go to the beginning",
    "✓ Completado": "✓ Completed",
    "Opcional": "Optional",
    "✓ Pasaje terminado": "✓ Passage finished",
    "¡Un pasaje más!": "One more passage!",
    "Introducción": "Introduction",
    "← Introducción": "← Introduction",
    "Empezar el Día 1 →": "Start Day 1 →",
    "Para empezar, lee la introducción y marca la casilla “Ya vi el mensaje y la introducción”.": "To begin, read the introduction and check the box “I have seen the message and the introduction.”",
    "Ese archivo no es un avance de este libro.": "That file is not progress for this book.",
    "✓ Leída": "✓ Read",
    "✓ Respondida": "✓ Answered",
    "Vista: no se guarda nada": "Preview: nothing is saved",
    "Estás probando la página: no se envían fotos ni audios.": "You are trying out the page: no photos or audio are sent.",
    "Pendiente": "Pending",
    "Modo estaca: no se guarda en la planilla": "Stake mode: nothing is saved",
    "✓ Guardado en línea": "✓ Saved online",
    "Sin conexión: se guardará cuando vuelva internet": "Offline: it will be saved when your internet is back",
    "Tus tareas todavía no están abiertas": "Your assignments are not open yet",
    "Tu maestra las abre cuando empiezas a trabajar con ella. Habla con ella y después vuelve a entrar aquí.": "Your teacher opens them when you start working together. Talk to your teacher and then come back here.",
    "🎉 ¡No debes clases de Doctrina y Convenios!": "🎉 You don’t owe any Doctrine and Covenants classes!",
    "🎉 ¡No debes clases del Antiguo Testamento!": "🎉 You don’t owe any Old Testament classes!",
    "Abajo tienes recursos adicionales, por si quieres repasar.": "Below are additional resources in case you want to review.",
    "Ir a lo que me toca ahora →": "Go to what I need to do now →",
    "¡Terminaste! 🎉": "You finished! 🎉",
    "Avísale a tu maestra.": "Let your teacher know.",
    "✓ Terminó": "✓ Finished",
    "↻ Verlo de nuevo": "↻ Watch again",
    "Reproducir": "Play",
    "Reproducir o pausar": "Play or pause",
    "Avance del fragmento": "Clip progress",
    "Pantalla completa": "Full screen",
    "Escribe aquí una respuesta breve": "Write a short answer here",
    "Eliminar": "Delete",
    "Eliminando…": "Deleting…",
    "Foto eliminada. Puedes enviar otro.": "Photo deleted. You can send another one.",
    "Audio eliminado. Puedes enviar otro.": "Audio deleted. You can send another one.",
    "No se pudo eliminar. Revisa tu internet e inténtalo de nuevo.": "Could not delete it. Check your internet connection and try again.",
    "Primero entra por el Portal estudiantes.": "First, sign in through the Student Portal.",
    "En modo Estaca no se envían fotos ni audios.": "In Stake mode, photos and audio are not sent.",
    "No se pudo enviar.": "Could not send it.",
    "Solo se pueden subir fotos o audios.": "You can only upload photos or audio.",
    "El archivo es muy grande (máximo 15 MB). Prueba con un audio más corto.": "The file is too large (15 MB maximum). Try a shorter recording.",
    "El archivo es muy grande. Prueba con uno más corto.": "The file is too large. Try a shorter one.",
    "Enviando… no cierres la página.": "Sending… do not close the page.",
    "No se pudo enviar. Revisa tu internet e inténtalo de nuevo.": "Could not send it. Check your internet connection and try again.",
    "🎤 Grabar audio": "🎤 Record audio",
    "⏹ Detener": "⏹ Stop",
    "Grabando… (máximo 5 minutos)": "Recording… (5 minutes maximum)",
    "Escucha tu audio antes de enviarlo:": "Listen to your recording before sending it:",
    "Enviar a mi maestra": "Send to my teacher",
    "Grabar de nuevo": "Record again",
    "No se pudo usar el micrófono. Puedes subir un audio grabado con tu celular.": "Could not use the microphone. You can upload an audio recorded on your phone.",
    "Lectura de esta semana": "This week’s reading",
    "Lee estos capítulos y márcalos cuando los termines.": "Read these chapters and check them off as you finish.",
    "Lectura": "Reading",
    "✓ Según tu registro de Seminario, ya tienes toda la lectura de este libro.": "✓ According to your seminary record, you have already done all the reading for this book.",
    "Te falta completar lo que está en gris. Haz clic en la semana para terminarla.": "You still need to complete what is in gray. Click the week to finish it.",
    "Curso enviado ✓": "Course sent ✓",
    "Finalizar y enviar": "Finish and send",
    "Tu maestra ya recibió tu avance.": "Your teacher has received your progress.",
    "Toma una captura de pantalla de este resumen y envíasela a tu maestra.": "Take a screenshot of this summary and send it to your teacher.",
    "No olvides la": "Don’t forget the",
    "reunión con tu maestra": "meeting with your teacher"
  };
  const REGLAS = [
    [/^(← )?Semana (\d+)$/, "$1Week $2"],
    [/^Evaluación (\d+)$/, "Assessment $1"],
    [/^Semana (\d+): (.*)$/, "Week $1: $2"],
    [/^Siguiente: Semana (\d+) →$/, "Next: Week $1 →"],
    [/^Siguiente: Día (\d+) →$/, "Next: Day $1 →"],
    [/^Siguiente: (Introduction|Assessments|Assessment \d) →$/, "Next: $1 →"],
    [/^(← )?Día (\d+)$/, "$1Day $2"],
    [/^· en total llevas (\d+) %$/, "· overall, you have done $1%"],
    [/^En total llevas (\d+) % de tu recuperación\.$/, "Overall, you have done $1% of your make-up work."],
    [/^Llevas (\d+) de (\d+) lecciones$/, "You have done $1 of $2 lessons"],
    [/^(\d+) de (\d+) pasajes terminados esta semana$/, "$1 of $2 passages finished this week"],
    [/^(✓ )?(\d+) de (\d+) pasajes$/, "$1$2 of $3 passages"],
    [/^(\d+) de (\d+) secciones · (?:sin repaso|repaso pendiente|repaso \d+ de \d+)$/, "$1 of $2 sections"],
    [/^✂️ Solo un fragmento: del minuto (\S+) al (\S+) \((.*)\)\. Se detiene solo\.$/, "✂️ Just a clip: from $1 to $2 ($3). It stops on its own."],
    [/^✓ Foto enviada a tu maestra \((.*)\)$/, "✓ Photo sent to your teacher ($1)"],
    [/^✓ Audio enviado a tu maestra \((.*)\)$/, "✓ Audio sent to your teacher ($1)"],
    [/^Sale en la (.+)$/, "Included in $1"],
    [/^¡Listo, (.*)! Terminaste la parte en línea\.$/, "All done, $1! You finished the online part."],
    [/^Ver el video: (.*)$/, "Watch the video: $1"]
  ];
  const traducir = (t) => {
    const s = t.replace(/\s+/g, " ").trim();
    if (!s) return null;
    if (Object.hasOwn(FIJOS, s)) return FIJOS[s] === s ? null : t.replace(t.trim(), () => FIJOS[s]);
    for (const [re, por] of REGLAS) if (re.test(s)) return t.replace(t.trim(), () => s.replace(re, por).replace(/undefined/g, ""));
    return null;
  };
  const ATRIB = ["placeholder", "aria-label", "title", "alt"];
  const nodo = (n) => {
    if (n.nodeType === 3) {
      if (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) return;
      const r = traducir(n.data); if (r !== null && r !== n.data) n.data = r;
      return;
    }
    if (n.nodeType !== 1) return;
    ATRIB.forEach((a) => { if (n.hasAttribute(a)) { const v = n.getAttribute(a), r = traducir(v); if (r !== null && r !== v) n.setAttribute(a, r); } });
    n.childNodes.forEach(nodo);
  };
  new MutationObserver((ms) => ms.forEach((m) => {
    if (m.type === "childList") m.addedNodes.forEach(nodo);
    else if (m.type === "characterData") nodo(m.target);
    else { const v = m.target.getAttribute(m.attributeName), r = v === null ? null : traducir(v); if (r !== null && r !== v) m.target.setAttribute(m.attributeName, r); }
  })).observe(document.body, { childList: true, characterData: true, attributes: true, attributeFilter: ATRIB, subtree: true });
  const aviso = window.alert.bind(window);
  window.alert = (t) => { const r = traducir(String(t)); aviso(r === null ? t : r); };
})();
