#!/usr/bin/env python3
"""Comprueba que cada página esté igual en español, en portugués, en francés y en inglés.

  python3 herramientas/comprobar-idiomas.py            avisa si algo no calza (termina en 1)
  python3 herramientas/comprobar-idiomas.py --anotar   después de actualizar los otros idiomas: anota cómo quedó el español

Revisa dos cosas:
1. Mismas semanas, pasajes, cuadros, preguntas, casillas y alternativas, en el mismo orden.
2. Que el español no haya cambiado desde la última vez que se actualizaron los otros idiomas (idiomas.json).
Las parejas de páginas se leen de PARES, PARES_FR y PARES_EN, en portal.js.
"""
import hashlib, json, re, sys
from html.parser import HTMLParser
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
NOTA = Path(__file__).with_name("idiomas.json")
VACIAS = set("area base br col embed hr img input link meta source track wbr".split())
MIRA = ("id", "data-resp", "data-pregunta", "data-seccion", "data-modulo", "data-diario", "data-para", "data-ops", "data-clase", "name", "type", "value", "required")


class Pagina(HTMLParser):
    """Junta, por sección, los cuadros en orden y el contenido completo."""

    def __init__(self, texto):
        super().__init__()
        self.pila, self.cuadros, self.contenido, self.mudo = [], [], {}, 0
        self.feed(texto)

    def lugar(self):
        return next((i for _, i in reversed(self.pila) if i), "(resto de la página)")

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style", "head"):
            self.mudo += 1
        if tag not in VACIAS:
            self.pila.append((tag, a.get("id") if tag == "section" or "modulo" in (a.get("class") or "").split() else None))
        if self.mudo:
            return
        datos = [(k, a[k] or "") for k in MIRA if k in a]
        # Los botones sin datos no cuentan: son los de reproducir, y hay videos que no existen en portugués
        if tag in ("textarea", "input", "select", "section") or any(k.startswith("data-") for k, _ in datos):
            self.cuadros.append((self.lugar(), tag, tuple(datos)))
        self.contenido.setdefault(self.lugar(), []).append(tag + json.dumps(sorted((k, v) for k, v in ((k, v or "") for k, v in a.items()) if k != "class"), ensure_ascii=False))

    def handle_endtag(self, tag):
        if tag in ("script", "style", "head"):
            self.mudo -= 1
        for n in range(len(self.pila) - 1, -1, -1):
            if self.pila[n][0] == tag:
                del self.pila[n:]
                break

    def handle_data(self, t):
        if not self.mudo and t.strip():
            self.contenido.setdefault(self.lugar(), []).append(" ".join(t.split()))

    def huellas(self):
        return {k: hashlib.md5("\n".join(v).encode()).hexdigest()[:10] for k, v in self.contenido.items()}


def parejas():
    js = (RAIZ / "portal.js").read_text()
    for lista in ("PARES", "PARES_FR", "PARES_EN"):
        yield from re.findall(r'"([^"]+)": "([^"]+)"', re.search(r"const %s = \{(.*?)\};" % lista, js, re.S)[1])
    for i in re.findall(r'"(\w+)"', re.search(r"const CARPETA27 = \[(.*?)\]", js)[1]):
        for f in sorted((RAIZ / "tareas-2027").glob("*.html")):
            yield f"tareas-2027/{f.name}", f"tareas-2027/{i}/{f.name}"


def main():
    anotar = "--anotar" in sys.argv
    nota = json.loads(NOTA.read_text()) if NOTA.exists() else {}
    avisos, n = [], 0
    for es, pt in parejas():
        n += 1
        if not (RAIZ / pt).exists():
            avisos.append(f"{es}: falta {pt}")
            continue
        a, b = (Pagina((RAIZ / f).read_text()) for f in (es, pt))
        if "index" not in es:
            dif = [(x, y) for x, y in zip(a.cuadros, b.cuadros) if x != y]
            if dif:
                avisos.append(f"{es} y {pt} no tienen los mismos cuadros. Primera diferencia, en {dif[0][0][0]}:\n     es {dif[0][0][1:]}\n     {pt} {dif[0][1][1:]}")
            elif len(a.cuadros) != len(b.cuadros):
                avisos.append(f"{es} tiene {len(a.cuadros)} cuadros y {pt} tiene {len(b.cuadros)}")
        h, antes = a.huellas(), nota.get(es, {})
        if anotar:
            nota[es] = h
        else:
            cambio = [k for k in dict.fromkeys([*h, *antes]) if h.get(k) != antes.get(k)]
            if cambio:
                avisos.append(f"{es} cambió y {pt} no se ha actualizado: {', '.join(cambio)}")
    if anotar:
        NOTA.write_text(json.dumps(nota, ensure_ascii=False, indent=0, sort_keys=True) + "\n")
    print("\n".join("AVISO " + x for x in avisos) or f"Las {n} páginas están iguales en sus idiomas.")
    return 1 if avisos else 0


if __name__ == "__main__":
    sys.exit(main())
