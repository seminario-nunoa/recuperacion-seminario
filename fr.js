/* Versión en francés: traduce los textos que app.js escribe en la página.
   Solo se carga en las páginas en francés. Los textos fijos ya vienen traducidos en el HTML. */
(() => {
  const FIJOS = {
    "No se pudo cargar el video aquí.": "Impossible de charger la vidéo ici.",
    "Ábrelo en la Biblioteca del Evangelio": "Ouvre-la dans la Médiathèque de l’Évangile",
    "Ver en la Biblioteca del Evangelio": "Voir dans la Médiathèque de l’Évangile",
    "· Se abre en la Biblioteca del Evangelio.": "· S’ouvre dans la Médiathèque de l’Évangile.",
    "Estamos buscando tus tareas…": "Nous cherchons tes devoirs…",
    "No pudimos abrir tus tareas. Revisa tu internet y vuelve a cargar la página.": "Impossible d’ouvrir tes devoirs. Vérifie ta connexion Internet et recharge la page.",
    "Guardando…": "Enregistrement…",
    "Antes de continuar, completa tus datos al inicio de la página para que tu avance quede guardado.": "Avant de continuer, remplis tes données en haut de la page pour que ta progression soit enregistrée.",
    "Ir al final ⇥": "Aller à la fin ⇥",
    "⇤ Ir al inicio": "⇤ Aller au début",
    "✓ Completado": "✓ Terminé",
    "Opcional": "Facultatif",
    "✓ Pasaje terminado": "✓ Passage terminé",
    "¡Un pasaje más!": "Encore un passage !",
    "Introducción": "Introduction",
    "← Introducción": "← Introduction",
    "Empezar el Día 1 →": "Commencer le jour 1 →",
    "Para empezar, lee la introducción y marca la casilla “Ya vi el mensaje y la introducción”.": "Pour commencer, lis l’introduction et coche la case « J’ai vu le message et l’introduction ».",
    "Ese archivo no es un avance de este libro.": "Ce fichier ne correspond pas à une progression de ce livre.",
    "✓ Leída": "✓ Lue",
    "✓ Respondida": "✓ Faite",
    "Vista: no se guarda nada": "Aperçu : rien n’est enregistré",
    "Estás probando la página: no se envían fotos ni audios.": "Tu essaies la page : ni photos ni enregistrements ne sont envoyés.",
    "Pendiente": "À faire",
    "Modo estaca: no se guarda en la planilla": "Mode pieu : rien n’est enregistré",
    "✓ Guardado en línea": "✓ Enregistré en ligne",
    "Sin conexión: se guardará cuando vuelva internet": "Hors connexion : ce sera enregistré au retour d’Internet",
    "Tus tareas todavía no están abiertas": "Tes devoirs ne sont pas encore ouverts",
    "Tu maestra las abre cuando empiezas a trabajar con ella. Habla con ella y después vuelve a entrar aquí.": "Ton instructrice les ouvre quand tu commences à travailler avec elle. Parle-lui, puis reviens ici.",
    "🎉 ¡No debes clases de Doctrina y Convenios!": "🎉 Tu n’as aucun cours de Doctrine et Alliances à rattraper !",
    "🎉 ¡No debes clases del Antiguo Testamento!": "🎉 Tu n’as aucun cours de l’Ancien Testament à rattraper !",
    "Abajo tienes recursos adicionales, por si quieres repasar.": "Tu trouveras plus bas des ressources supplémentaires, si tu veux réviser.",
    "Ir a lo que me toca ahora →": "Aller à ce que je dois faire maintenant →",
    "¡Terminaste! 🎉": "Tu as terminé ! 🎉",
    "Avísale a tu maestra.": "Préviens ton instructrice.",
    "✓ Terminó": "✓ Terminé",
    "↻ Verlo de nuevo": "↻ Revoir",
    "Reproducir": "Lire",
    "Reproducir o pausar": "Lire ou mettre en pause",
    "Avance del fragmento": "Progression de l’extrait",
    "Pantalla completa": "Plein écran",
    "Escribe aquí una respuesta breve": "Écris ici une courte réponse",
    "Eliminar": "Supprimer",
    "Eliminando…": "Suppression…",
    "Foto eliminada. Puedes enviar otro.": "Photo supprimée. Tu peux en envoyer une autre.",
    "Audio eliminado. Puedes enviar otro.": "Enregistrement supprimé. Tu peux en envoyer un autre.",
    "No se pudo eliminar. Revisa tu internet e inténtalo de nuevo.": "Suppression impossible. Vérifie ta connexion Internet et réessaie.",
    "Primero entra por el Portal estudiantes.": "Entre d’abord par le Portail des élèves.",
    "En modo Estaca no se envían fotos ni audios.": "En mode Pieu, on n’envoie ni photos ni enregistrements.",
    "No se pudo enviar.": "Envoi impossible.",
    "Solo se pueden subir fotos o audios.": "Tu ne peux envoyer que des photos ou des enregistrements audio.",
    "El archivo es muy grande (máximo 15 MB). Prueba con un audio más corto.": "Le fichier est trop lourd (15 Mo maximum). Essaie avec un enregistrement plus court.",
    "El archivo es muy grande. Prueba con uno más corto.": "Le fichier est trop lourd. Essaie avec un plus court.",
    "Enviando… no cierres la página.": "Envoi en cours… ne ferme pas la page.",
    "No se pudo enviar. Revisa tu internet e inténtalo de nuevo.": "Envoi impossible. Vérifie ta connexion Internet et réessaie.",
    "🎤 Grabar audio": "🎤 Enregistrer un audio",
    "⏹ Detener": "⏹ Arrêter",
    "Grabando… (máximo 5 minutos)": "Enregistrement… (5 minutes maximum)",
    "Escucha tu audio antes de enviarlo:": "Écoute ton enregistrement avant de l’envoyer :",
    "Enviar a mi maestra": "Envoyer à mon instructrice",
    "Grabar de nuevo": "Recommencer",
    "No se pudo usar el micrófono. Puedes subir un audio grabado con tu celular.": "Impossible d’utiliser le micro. Tu peux envoyer un audio enregistré avec ton téléphone.",
    "Lectura de esta semana": "Lecture de cette semaine",
    "Lee estos capítulos y márcalos cuando los termines.": "Lis ces chapitres et coche-les quand tu les as terminés.",
    "Lectura": "Lecture",
    "✓ Según tu registro de Seminario, ya tienes toda la lectura de este libro.": "✓ D’après ton dossier du séminaire, tu as déjà fait toute la lecture de ce livre.",
    "Te falta completar lo que está en gris. Haz clic en la semana para terminarla.": "Il te reste à faire ce qui est en gris. Clique sur la semaine pour la terminer.",
    "Curso enviado ✓": "Cours envoyé ✓",
    "Finalizar y enviar": "Terminer et envoyer",
    "Tu maestra ya recibió tu avance.": "Ton instructrice a bien reçu ta progression.",
    "Toma una captura de pantalla de este resumen y envíasela a tu maestra.": "Fais une capture d’écran de ce résumé et envoie-la à ton instructrice.",
    "No olvides la": "N’oublie pas la",
    "reunión con tu maestra": "rencontre avec ton instructrice"
  };
  const REGLAS = [
    [/^(← )?Semana (\d+)$/, "$1Semaine $2"],
    [/^Evaluación (\d+)$/, "Évaluation $1"],
    [/^Semana (\d+): (.*)$/, "Semaine $1 : $2"],
    [/^Siguiente: Semana (\d+) →$/, "Suivant : Semaine $1 →"],
    [/^Siguiente: Día (\d+) →$/, "Suivant : Jour $1 →"],
    [/^Siguiente: (Introduction|Évaluations|Évaluation \d) →$/, "Suivant : $1 →"],
    [/^(← )?Día (\d+)$/, "$1Jour $2"],
    [/^· en total llevas (\d+) %$/, "· au total, tu as fait $1 %"],
    [/^En total llevas (\d+) % de tu recuperación\.$/, "Au total, tu as fait $1 % de ton rattrapage."],
    [/^Llevas (\d+) de (\d+) lecciones$/, (_, a, b) => `Tu as fait ${a} leçon${a > 1 ? "s" : ""} sur ${b}`],
    [/^(\d+) de (\d+) pasajes terminados esta semana$/, (_, a, b) => `${a} passage${a > 1 ? "s" : ""} sur ${b} terminé${a > 1 ? "s" : ""} cette semaine`],
    [/^(✓ )?(\d+) de (\d+) pasajes$/, (_, c = "", a, b) => `${c}${a} passage${a > 1 ? "s" : ""} sur ${b}`],
    [/^(\d+) de (\d+) secciones · (?:sin repaso|repaso pendiente|repaso \d+ de \d+)$/, (_, a, b) => `${a} section${a > 1 ? "s" : ""} sur ${b}`],
    [/^✂️ Solo un fragmento: del minuto (\S+) al (\S+) \((.*)\)\. Se detiene solo\.$/, "✂️ Seulement un extrait : de $1 à $2 ($3). Il s’arrête tout seul."],
    [/^✓ Foto enviada a tu maestra \((.*)\)$/, "✓ Photo envoyée à ton instructrice ($1)"],
    [/^✓ Audio enviado a tu maestra \((.*)\)$/, "✓ Enregistrement envoyé à ton instructrice ($1)"],
    [/^Sale en la (.+)$/, "Au programme de l’$1"],
    [/^¡Listo, (.*)! Terminaste la parte en línea\.$/, "Bravo, $1 ! Tu as terminé la partie en ligne."],
    [/^Ver el video: (.*)$/, "Voir la vidéo : $1"]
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
