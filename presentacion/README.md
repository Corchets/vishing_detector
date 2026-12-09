# Presentación de la defensa: Vishing Detector

Página web a pantalla completa para la defensa del 2026-12-11. El texto que se dice está en el guion
(`GUION-DEFENSA.md`, PR #239); esta carpeta es solo lo que se ve.

## Cómo abrirla

```bash
open -a "Google Chrome" presentacion/index.html
```

No necesita internet ni servidor. Al abrir, una tecla cualquiera habilita el sonido; `F` pone pantalla completa.

| Tecla | Qué hace |
|---|---|
| `→`, espacio, `PageDown`, clicker | Avanza un paso |
| `←`, `PageUp` | Retrocede un paso, sin animar |
| `1` a `7` | Salta al comienzo de ese bloque del guion |
| `S` | Corta la llamada que está sonando |
| `B` o `.` | Pantalla negra (el botón de pantalla negra del clicker) |
| `H` | Muestra escena y paso, para ensayar |
| `F` | Pantalla completa |

Mientras suena la llamada, o las voces de la inmersión, `→` no hace nada: así un clic de más no la corta.

La dirección guarda la escena y el paso (`index.html#inmersion/3`): al recargar, vuelve ahí.

## Para ensayar

- **Modo ensayo:** `index.html?ensayo` muestra, al lado de cada pantalla, quién habla, qué dice en ese paso y qué
  hace el próximo clic, con un reloj que arranca con la primera tecla. Se abre con
  `open -a "Google Chrome" "file://$PWD/presentacion/index.html?ensayo"`.
- **Hoja por orador:** `guion.html` muestra el guion entero o el de cada uno (Mateo, Luciano, Ignacio, Evaristo),
  con cada clic marcado y la última frase del anterior. Imprimir guarda el PDF de cada uno.
- **De dónde sale el texto:** de `GUION-DEFENSA.md`, en la raíz. `notas.py` lo lee y arma `notas.js`; si el guion
  cambia, se vuelve a correr `python3 presentacion/notas.py`. En el guion, `[→]` es un clic dentro de la escena: si
  la cantidad de pasos no coincide con la de la presentación, el modo ensayo lo avisa en rojo.

## Las voces

`audio/llamada/01.mp3` a `13.mp3`, una línea por archivo, en el orden del guion. Las actuales son
provisorias, hechas con las voces de macOS (Grandma y Reed, en español de México). Para cambiarlas por las de
ElevenLabs, alcanza con reemplazar los archivos con el mismo nombre: los subtítulos se sincronizan solos con la
duración de cada uno.

Las líneas 01 a 04 también suenan en la inmersión (pasos 6 y 7), a medida que aparecen en la conversación que lee el
modelo. Esos pasos arman sus tiempos con `DURACION_VOZ`, en `escenas.js`: si se reemplazan esos cuatro audios, se
actualizan ahí sus duraciones (`afinfo archivo.mp3`). Si no coinciden, la consola del navegador lo avisa.

| Archivo | Quién | Línea |
|---|---|---|
| 01 | Marta | ¿Hola? |
| 02 | Falso banco | Buenas tardes, ¿hablo con la señora Marta Ruiz? |
| 03 | Marta | Sí, ¿quién habla? |
| 04 | Falso banco | La llamo del banco. Hubo un problema con su cuenta… |
| 05 | Marta | Ah, no, no. Mire, yo no les voy a dar ningún dato. |
| 06 | Falso banco | No, señora, no queremos que nos comparta nada… |
| 07 | Marta | Bueno… espere que busco la tarjeta. |
| 08 | Falso banco | Tarjeta número cuatro, cinco, nueve, uno… |
| 09 | Marta | Sí, esa es. |
| 10 | Falso banco | Y el código de seguridad, los tres números de atrás… |
| 11 | Marta | No, es ocho, siete, tres. |
| 12 | Falso banco | Perfecto, señora. Ya quedó resuelto. |
| 13 | Marta | …Mire, mejor llamo yo al banco. (solo en el cierre) |

El texto de cada línea está en `escenas.js` (`LINEAS`): si el guion cambia una frase, se cambia ahí y en el audio.

**Estos audios están en Git aunque el repo excluye los `.mp3`**, porque son voces sintéticas, no grabaciones de personas, y la defensa tiene que poder correr desde cualquier copia. Se agregaron con `git add -f`. Al reemplazar un archivo con el mismo nombre, Git lo sigue; si se agrega uno nuevo, hace falta `git add -f` otra vez.

## Archivos

- `index.html`: las escenas, en orden. Lo que aparece en cada paso se marca con `data-paso="n"`; lo que se va,
  con `data-sale="n"`.
- `escenas.js`: las escenas con comportamiento propio: la llamada, la inmersión en el teléfono y los gráficos.
- `motor.js`: escala, pasos y teclas. `iphone.js`: el iPhone en HTML. `sonido.js`: timbre, tonos y voces.
- `vendor/`: GSAP 3.15.1 con SplitText y CustomEase (gratuitos desde 2025). `fuentes/`: Inter (licencia OFL).

## Qué dice la inmersión y de dónde sale

- El reconocedor (Parakeet) corre en la CPU y el modelo (Gemma 4 E4B) en la GPU con Metal: informe, capítulo 6 y
  sección 9.5. El dibujo del A17 Pro es esquemático: CPU de 6 núcleos, GPU de 6 y Neural Engine de 16.
- Los riesgos 0,1 y 0,6, las tres partes que se marcan en la frase 4 y el motivo del aviso salen de la corrida de la
  llamada de la apertura (anexo B del guion).

## Alternativas para comparar

Cada una se abre sola en Chrome y reusa los mismos archivos.

| Archivo | Qué cambia | Cómo se maneja |
|---|---|---|
| `alt-scroll.html` | La inmersión manejada por scroll, como las páginas de producto: se puede ir para adelante y para atrás a cualquier velocidad y frena en cada paso | Trackpad, ruedita o flechas |
| `alt-un-telefono.html` | La llamada vista solo del lado de Marta: quien llama no se ve y la conversación se acumula al costado | Flechas; `1` apertura, `7` cierre |
