/* Versión en portugués: traduce los textos que app.js escribe en la página.
   Solo se carga en las páginas en portugués. Los textos fijos ya vienen traducidos en el HTML. */
(() => {
  const FIJOS = {
    "No se pudo cargar el video aquí.": "Não foi possível carregar o vídeo aqui.",
    "Ábrelo en la Biblioteca del Evangelio": "Abra-o na Biblioteca do Evangelho",
    "Ver en la Biblioteca del Evangelio": "Ver na Biblioteca do Evangelho",
    "· Se abre en la Biblioteca del Evangelio.": "· Abre na Biblioteca do Evangelho.",
    "Estaca (modo revisión: puedes ver todos los libros y semanas; nada se guarda en la planilla)": "Estaca (modo de revisão: você pode ver todos os livros e semanas; nada é salvo na planilha)",
    "Revisando…": "Verificando…",
    "No encontramos ese nombre. Escribe tu primer nombre y tu primer apellido. Si sigue sin aparecer, habla con tu maestra.": "Não encontramos esse nome. Escreva seu primeiro nome e seu primeiro sobrenome. Se continuar sem aparecer, fale com sua professora.",
    "Guardando…": "Salvando…",
    "Antes de continuar, completa tus datos al inicio de la página para que tu avance quede guardado.": "Antes de continuar, preencha seus dados no início da página para que seu progresso fique salvo.",
    "Ir al final ⇥": "Ir para o final ⇥",
    "⇤ Ir al inicio": "⇤ Ir para o início",
    "✓ Completado": "✓ Concluído",
    "Obligatoria": "Obrigatória",
    "Opcional": "Opcional",
    "✓ Pasaje terminado": "✓ Passagem concluída",
    "¡Un pasaje más!": "Mais uma passagem!",
    "Introducción": "Introdução",
    "← Introducción": "← Introdução",
    "Empezar el Día 1 →": "Começar o Dia 1 →",
    "Para empezar, lee la introducción y marca la casilla “Ya vi el mensaje y la introducción”.": "Para começar, leia a introdução e marque a caixa “Já vi a mensagem e a introdução”.",
    "Ese archivo no es un avance de este libro.": "Esse arquivo não é um progresso deste livro.",
    "✓ Leída": "✓ Lida",
    "✓ Respondida": "✓ Respondida",
    "Pendiente": "Pendente",
    "Modo estaca: no se guarda en la planilla": "Modo estaca: não é salvo na planilha",
    "✓ Guardado en línea": "✓ Salvo on-line",
    "Sin conexión: se guardará cuando vuelva internet": "Sem conexão: será salvo quando a internet voltar",
    "Tus tareas todavía no están abiertas": "Suas tarefas ainda não estão abertas",
    "Tu maestra las abre cuando empiezas a trabajar con ella. Habla con ella y después vuelve a entrar aquí.": "Sua professora as abre quando você começa a trabalhar com ela. Fale com ela e depois volte a entrar aqui.",
    "🎉 ¡No debes clases de Doctrina y Convenios!": "🎉 Você não deve aulas de Doutrina e Convênios!",
    "🎉 ¡No debes clases del Antiguo Testamento!": "🎉 Você não deve aulas do Velho Testamento!",
    "Abajo tienes recursos adicionales, por si quieres repasar.": "Abaixo há recursos adicionais, caso queira revisar.",
    "Ir a lo que me toca ahora →": "Ir para o que devo fazer agora →",
    "¡Terminaste! 🎉": "Você terminou! 🎉",
    "Avísale a tu maestra.": "Avise sua professora.",
    "✓ Terminó": "✓ Terminou",
    "↻ Verlo de nuevo": "↻ Ver de novo",
    "Reproducir": "Reproduzir",
    "Reproducir o pausar": "Reproduzir ou pausar",
    "Avance del fragmento": "Progresso do trecho",
    "Pantalla completa": "Tela cheia",
    "Escribe aquí una respuesta breve": "Escreva aqui uma resposta curta",
    "Eliminar": "Excluir",
    "Eliminando…": "Excluindo…",
    "Foto eliminada. Puedes enviar otro.": "Foto excluída. Você pode enviar outra.",
    "Audio eliminado. Puedes enviar otro.": "Áudio excluído. Você pode enviar outro.",
    "No se pudo eliminar. Revisa tu internet e inténtalo de nuevo.": "Não foi possível excluir. Verifique sua internet e tente novamente.",
    "Primero escribe tu nombre arriba.": "Primeiro, escreva seu nome acima.",
    "En modo Estaca no se envían fotos ni audios.": "No modo Estaca, não são enviadas fotos nem áudios.",
    "No se pudo enviar.": "Não foi possível enviar.",
    "Solo se pueden subir fotos o audios.": "Só é possível enviar fotos ou áudios.",
    "El archivo es muy grande (máximo 15 MB). Prueba con un audio más corto.": "O arquivo é muito grande (máximo de 15 MB). Tente com um áudio mais curto.",
    "El archivo es muy grande. Prueba con uno más corto.": "O arquivo é muito grande. Tente com um mais curto.",
    "Enviando… no cierres la página.": "Enviando… não feche a página.",
    "No se pudo enviar. Revisa tu internet e inténtalo de nuevo.": "Não foi possível enviar. Verifique sua internet e tente novamente.",
    "🎤 Grabar audio": "🎤 Gravar áudio",
    "⏹ Detener": "⏹ Parar",
    "Grabando… (máximo 5 minutos)": "Gravando… (máximo de 5 minutos)",
    "Escucha tu audio antes de enviarlo:": "Ouça seu áudio antes de enviá-lo:",
    "Enviar a mi maestra": "Enviar à minha professora",
    "Grabar de nuevo": "Gravar de novo",
    "No se pudo usar el micrófono. Puedes subir un audio grabado con tu celular.": "Não foi possível usar o microfone. Você pode enviar um áudio gravado com seu celular.",
    "Lectura de esta semana": "Leitura desta semana",
    "Lee estos capítulos y márcalos cuando los termines.": "Leia estes capítulos e marque-os quando terminar.",
    "Lectura": "Leitura",
    "✓ Según tu registro de Seminario, ya tienes toda la lectura de este libro.": "✓ De acordo com seu registro do seminário, você já tem toda a leitura deste livro.",
    "Te falta completar lo que está en gris. Haz clic en la semana para terminarla.": "Falta completar o que está em cinza. Clique na semana para terminá-la.",
    "Curso enviado ✓": "Curso enviado ✓",
    "Finalizar y enviar": "Finalizar e enviar",
    "Tu maestra ya recibió tu avance.": "Sua professora já recebeu seu progresso.",
    "Toma una captura de pantalla de este resumen y envíasela a tu maestra.": "Faça uma captura de tela deste resumo e envie-a à sua professora.",
    "No olvides la": "Não se esqueça da",
    "reunión con tu maestra": "reunião com sua professora"
  };
  const REGLAS = [
    [/^Siguiente: Semana (\d+) →$/, "Próximo: Semana $1 →"],
    [/^Siguiente: Día (\d+) →$/, "Próximo: Dia $1 →"],
    [/^Siguiente: (Introdução|Avaliações|Avaliação \d) →$/, "Próximo: $1 →"],
    [/^(← )?Día (\d+)$/, "$1Dia $2"],
    [/^· en total llevas (\d+) %$/, "· no total, você já fez $1%"],
    [/^En total llevas (\d+) % de tu recuperación\.$/, "No total, você já fez $1% da sua recuperação."],
    [/^Llevas (\d+) de (\d+) lecciones$/, "Você fez $1 de $2 lições"],
    [/^(\d+) de (\d+) pasajes terminados esta semana$/, "$1 de $2 passagens concluídas nesta semana"],
    [/^(✓ )?(\d+) de (\d+) pasajes$/, "$1$2 de $3 passagens"],
    [/^(\d+) de (\d+) secciones · (?:sin repaso|repaso pendiente|repaso \d+ de \d+)$/, "$1 de $2 seções"],
    [/^✂️ Solo un fragmento: del minuto (\S+) al (\S+) \((.*)\)\. Se detiene solo\.$/, "✂️ Só um trecho: do minuto $1 ao $2 ($3). Ele para sozinho."],
    [/^✓ Foto enviada a tu maestra \((.*)\)$/, "✓ Foto enviada à sua professora ($1)"],
    [/^✓ Audio enviado a tu maestra \((.*)\)$/, "✓ Áudio enviado à sua professora ($1)"],
    [/^Sale en la (.+)$/, "Cai na $1"],
    [/^¡Listo, (.*)! Terminaste la parte en línea\.$/, "Pronto, $1! Você terminou a parte on-line."],
    [/^Ver el video: (.*)$/, "Ver o vídeo: $1"]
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
