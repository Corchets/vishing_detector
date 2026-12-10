# Presentación de la defensa: Vishing Detector

Página web a pantalla completa para la defensa del 2026-12-11. El texto que se dice está en el guion
(`GUION-DEFENSA.md`, PR #239); esta carpeta es solo lo que se ve.

## Cómo abrirla

```bash
open -a "Google Chrome" presentacion/index.html
```

No necesita internet ni servidor. Al abrir, una tecla cualquiera o un clic habilita el sonido; `F` pone pantalla completa.

| Tecla | Qué hace |
|---|---|
| `→`, espacio, `PageDown`, clicker, clic del mouse | Avanza un paso |
| `←`, `PageUp`, clic derecho | Retrocede un paso, sin animar |
| `1` a `7` | Salta al comienzo de ese bloque del guion |
| `S` | Corta la llamada que está sonando, sin avanzar |
| `B` o `.` | Pantalla negra (el botón de pantalla negra del clicker) |
| `H` | Muestra escena y paso, para ensayar |
| `E` | Abre o cierra el modo ensayo: el guion al lado de la pantalla |
| `F` | Pantalla completa |

Mientras suena la llamada, `→` y el clic no hacen nada: así un clic de más no la corta. Dos avances
en menos de 0,3 s cuentan como uno, por si el clicker manda un doble clic.

La llamada de la apertura espera un clic en negro. La del cierre no: arranca sola al pasar «Sentamos las bases»,
así que la frase que la presenta se dice antes de ese clic. Para volver a escucharla, `7`; si se llega con `←` o
recargando la página, queda en negro y no suena.

Para ensayar sin escuchar la llamada entera: mientras suena, al mover el mouse aparece abajo a la derecha el botón
«Saltear la llamada», que la corta y pasa a lo que sigue. Si el mouse no se mueve, no se ve.

La dirección guarda la escena y el paso (`index.html#inmersion/3`): al recargar, vuelve ahí.

## Para ensayar

- **Modo ensayo:** la tecla `E` (o `index.html?ensayo`) muestra, al lado de cada pantalla, quién habla, qué dice en ese paso y qué
  hace el próximo clic, con un reloj que arranca con la primera tecla o el primer clic. Se abre con
  `open -a "Google Chrome" "file://$PWD/presentacion/index.html?ensayo"`.
  El texto de cada paso termina con la marca `[→]`: ahí se aprieta. Arriba, una barra muestra cuánto le falta a la
  animación del último clic (se habla encima, sin esperarla) y el recuadro de abajo dice qué mueve el clic que sigue
  y cuántos segundos dura.
- **Hoja por orador:** `guion.html` muestra el guion entero o el de cada uno (Mateo, Luciano, Ignacio, Evaristo),
  con cada clic marcado y la última frase del anterior. Imprimir guarda el PDF de cada uno.
- **De dónde sale el texto:** de `GUION-DEFENSA.md`, en la raíz. `notas.py` lo lee y arma `notas.js`; si el guion
  cambia, se vuelve a correr `python3 presentacion/notas.py`. En el guion, `[→]` es un clic dentro de la escena: si
  la cantidad de pasos no coincide con la de la presentación, el modo ensayo lo avisa en rojo.

## Las voces

`audio/llamada/01.mp3` a `13.mp3`, una línea por archivo, en el orden del guion. Son de ElevenLabs: dos voces
diseñadas para la defensa (Marta, una mujer de unos 80 años, y quien llama, con acento del norte argentino),
generadas frase por frase con Text to Speech sobre el texto exacto de `LINEAS`. No se cambió ninguna palabra: los
subtítulos y el anexo B del guion dependen de ese texto. Para reemplazar una voz, alcanza con reemplazar el archivo
con el mismo nombre: los subtítulos se sincronizan solos con la duración de cada uno.

Los trece archivos están un 8 % más rápidos que como salieron de ElevenLabs, para acortar la apertura, sin cambio de
tono: `ffmpeg -i NN.mp3 -af "atempo=1.08" -c:a libmp3lame -q:a 2 salida.mp3`. Una voz nueva se acelera igual antes de
reemplazar el archivo.

En la inmersión (clics 4 y 5), las líneas 01 a 04 aparecen en la conversación que lee el modelo, en silencio: ahí
habla el orador, y la llamada ya se escuchó en la apertura y vuelve en el cierre. Con `index.html?voces` además
suenan, cada una al aparecer, y `→` espera a que terminen; es la versión para comparar. En ese modo los tiempos salen
de `DURACION_VOZ`, en `escenas.js`: si se reemplazan esos cuatro audios, se actualizan ahí sus duraciones
(`afinfo archivo.mp3`). Si no coinciden, la consola del navegador lo avisa.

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

En pantalla, quien llama aparece siempre como «Número desconocido», en las dos llamadas y en la conversación de la
inmersión: que era un falso banco lo entiende el público, no se anuncia. El nombre sale de `LINEAS`, en `escenas.js`.
«Falso banco» queda solo como nombre del papel en esta tabla y en el guion. Los teléfonos no llevan rótulo: el de
Marta muestra el número que la llama y el otro, una silueta, para que ninguno de los dos se lea como el del otro.

### El timbre

El teléfono suena con el tono de llamada del iPhone («Reflection»), en `audio/timbre-iphone.mp3`; si el archivo
falta, con un arpegio sintetizado. El tono es de Apple. Se sacó de un Mac con:

```bash
ffmpeg -y -i "/System/Library/PrivateFrameworks/ToneLibrary.framework/Versions/A/Resources/Ringtones/Reflection.m4r" -af "volume=4dB" -c:a libmp3lame -q:a 2 presentacion/audio/timbre-iphone.mp3
```

En la apertura suena la frase entera (3,3 s) y en el cierre se corta antes, cuando Marta atiende.

**Estos audios están en Git aunque el repo excluye los `.mp3`**, porque son voces sintéticas, no grabaciones de personas, y la defensa tiene que poder correr desde cualquier copia. Se agregaron con `git add -f`. Al reemplazar un archivo con el mismo nombre, Git lo sigue; si se agrega uno nuevo, hace falta `git add -f` otra vez.

## Archivos

- `index.html`: las escenas, en orden. Lo que aparece en cada paso se marca con `data-paso="n"`; lo que se va,
  con `data-sale="n"`. `data-sigue="n:s"` en la sección hace que el paso `n` no espere un clic: sigue solo al
  anterior, `s` segundos después.
- `escenas.js`: las escenas con comportamiento propio: la llamada, la inmersión en el teléfono y los gráficos.
- `motor.js`: escala, pasos y teclas. `iphone.js`: el iPhone en HTML. `sonido.js`: timbre, tonos y voces.
- `vendor/`: GSAP 3.15.1 con SplitText y CustomEase (gratuitos desde 2025). `fuentes/`: Inter (licencia OFL).

## Criterios para el proyector

Están como variables al comienzo de `estilo.css`. Un proyector aclara el negro y come los grises, así que:

- Ningún texto es más oscuro que `--gris`; las líneas divisorias son de 2 px en `--linea`; lo «apagado» de un
  gráfico usa `--apagado`. Lo que hay que leer mide 30 px o más sobre el lienzo de 1920 × 1080.
- El color significa siempre lo mismo: ámbar es sospecha o aviso de más, rojo es solo el aviso, blanco es neutro.
- El detector escuchando se muestra con las cinco barras del logo en movimiento (`.oye`): al pie del teléfono de
  Marta en el cierre, donde pasan a rojo y se detienen cuando avisa. Lo que se mueve en bucle solo se mueve en la
  escena que se está viendo.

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
