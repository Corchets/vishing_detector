#!/usr/bin/env python3
"""Arma notas.js a partir de GUION-DEFENSA.md: qué se dice en cada paso de cada escena y quién lo dice.

El modo ensayo (index.html?ensayo) y la hoja por orador (guion.html) leen notas.js. Cada vez que cambia el guion:

    python3 presentacion/notas.py

Convenciones del guion que se leen acá:
- «## N. Bloque · Orador»: quién dice el bloque.
- *[`id` · …]*: empieza la escena `id` de index.html.
- [→]: un clic dentro de la escena; lo que sigue va en el paso siguiente.
- *(…)*: lo que pasa en pantalla sin que nadie hable.
- **Nombre:** al principio de un párrafo: lo dice esa persona.
- Una tabla es audio de la llamada.
"""

import json
import re
from pathlib import Path

CARPETA = Path(__file__).resolve().parent
GUION = CARPETA.parent / 'GUION-DEFENSA.md'
SALIDA = CARPETA / 'notas.js'

INDICACION = re.compile(r'^\*\[`([^`]+)` · (.*)\]\*$', re.S)
NOTA = re.compile(r'\*\((.+?)\)\*', re.S)
QUIEN = re.compile(r'^\*\*([^*:]+):\*\*\s*')


def limpiar(texto):
    texto = re.sub(r'\s+', ' ', texto).strip()
    texto = re.sub(r'\*\*([^*]+)\*\*', r'\1', texto)
    texto = re.sub(r'\*([^*]+)\*', r'\1', texto)
    return texto


def segmentos(pedazo, orador):
    """Separa un pedazo de texto en lo que se dice y lo que pasa en pantalla, en orden."""
    salida = []
    pos = 0
    for m in NOTA.finditer(pedazo):
        dicho = limpiar(pedazo[pos:m.start()])
        if dicho:
            salida.append({'o': orador, 't': dicho})
        salida.append({'n': limpiar(m.group(1))})
        pos = m.end()
    dicho = limpiar(pedazo[pos:])
    if dicho:
        salida.append({'o': orador, 't': dicho})
    return salida


def audio(parrafo):
    filas = [f for f in parrafo.splitlines() if f.startswith('|') and not f.startswith('|---')]
    filas = [[c.strip() for c in f.strip('|').split('|')] for f in filas[1:]]
    if len(filas) == 1:
        quien, texto = filas[0][-2], filas[0][-1]
        return {'n': f'Audio · {quien}: «{texto}»'}
    return {'n': f'Audio de la llamada: {len(filas)} frases, hasta «{filas[-1][-1]}»'}


def leer():
    texto = GUION.read_text(encoding='utf-8')
    texto = texto[texto.index('\n## 1.'):texto.index('\n## Anexo')]
    escenas = {}
    orden = []
    actual = None

    def paso_actual():
        return escenas[actual]['pasos'][-1]

    for bloque in texto.split('\n## ')[1:]:
        cabecera, _, cuerpo = bloque.partition('\n')
        titulo, _, orador = cabecera.partition(' · ')
        orador = orador.strip()
        for parrafo in re.split(r'\n\s*\n', cuerpo):
            parrafo = parrafo.strip()
            if not parrafo or parrafo == '---':
                continue
            m = INDICACION.match(parrafo)
            if m:
                actual = m.group(1)
                escenas[actual] = {'bloque': titulo.strip(), 'pantalla': limpiar(m.group(2)), 'pasos': [[]]}
                orden.append(actual)
                continue
            if actual is None:
                raise SystemExit(f'Texto antes de la primera escena: {parrafo[:60]}')
            if parrafo.startswith('*['):
                paso_actual().append({'n': limpiar(parrafo[2:-2])})
                continue
            if parrafo.startswith('|'):
                paso_actual().append(audio(parrafo))
                continue
            quien = orador
            m = QUIEN.match(parrafo)
            if m:
                quien = m.group(1).strip()
                parrafo = parrafo[m.end():]
            parrafo = re.sub(r'(?m)^\d+\.\s+', '', parrafo)
            pedazos = parrafo.split('[→]')
            paso_actual().extend(segmentos(pedazos[0], quien))
            for pedazo in pedazos[1:]:
                escenas[actual]['pasos'].append(segmentos(pedazo, quien))
    return escenas, orden


def main():
    escenas, orden = leer()
    js = ('// Generado por notas.py a partir de GUION-DEFENSA.md. No se edita a mano: se cambia el guion y se vuelve a\n'
          '// correr python3 presentacion/notas.py.\n'
          f'const NOTAS = {json.dumps(escenas, ensure_ascii=False, indent=1)};\n'
          f'const ORDEN_NOTAS = {json.dumps(orden, ensure_ascii=False)};\n')
    SALIDA.write_text(js, encoding='utf-8')
    pasos = sum(len(e['pasos']) for e in escenas.values())
    print(f'{SALIDA.name}: {len(orden)} escenas, {pasos} pasos')


if __name__ == '__main__':
    main()
