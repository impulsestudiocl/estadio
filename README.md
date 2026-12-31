# Estadio

Visor de asientos en 3D del Spotify Camp Nou. Eliges partido, sector y asiento, y miras la cancha desde ahí. Hecho por Impulse Studio.

Es un concepto: no es un sitio oficial, no vende entradas y no guarda datos.

## Verlo en tu computador

Los navegadores no abren módulos con doble clic, así que hay que servir la carpeta. Abre una terminal en ella y ejecuta:

```bash
python3 -m http.server 8000
```

Después entra a http://localhost:8000. No hay que instalar ni compilar nada.

## Qué tocar

| Quiero cambiar | Archivo |
| --- | --- |
| Partidos, fechas y precios | `js/datos.js` |
| Textos de la página | `index.html` y `js/app.js` |
| Colores, tamaños y orden en cada pantalla | `css/estilo.css` |
| Luces y sombras | `js/luz.js` |
| Techo y focos | `js/techo.js` |
| Butacas y mosaicos | `js/butacas.js` |
| Cámaras y nivel de calidad | `js/motor.js` |
| Mapa de sectores y miniaturas | `js/mapa.js` |
| Caminos y duración de los vuelos | `js/rutas.js` |
| Nombres, números, uniformes y festejos del gol | `js/jugada.js` y `js/gol.js` |
| Público en las gradas | `js/publico.js` |
| Animación de los focos, cuando no se puede volar | `js/aro.js` |

## Cómo funciona

- **Vistas quietas:** la portada, el mapa y el final son fotos en `img/`. El sector y la butaca son fotos que el 3D prepara escondido. Con la página quieta, la tarjeta de video descansa.
- **Vuelos:** entre una vista y otra la cámara vuela en 3D en vivo. Parte calzada punto por punto con la foto y al llegar la imagen nítida entra fundida. Los caminos están en `js/rutas.js`.
- **Fluidez:** cada vuelo mide la tarjeta y baja o sube la resolución solo. En pantallas de 120 Hz o más, si no alcanza, dibuja un cuadro sí y uno no.
- **Equipos sin tarjeta de video:** en vez de volar, se encienden los focos y aparece la foto siguiente. Lo mismo si la persona pidió menos movimiento en su sistema.
- **Elegir butaca:** se arrastra para recorrer las tres graderías, y con la rueda o dos dedos se acerca. Mientras se mueve va en vivo; al detenerse queda la foto nítida de ese lugar.
- **El gol de Messi al Getafe:** es una animación propia de la jugada del 18 de abril de 2007. No usa imágenes del partido ni tiene sonido. La cámara queda en la butaca elegida y la mirada sigue la pelota; con la rueda o dos dedos se acerca o se aleja.
  - **Movimientos:** los pasos, toques y gestos de Messi, de los defensas Paredes, Nacho, Alexis, Belenguer y Cortés, y del arquero se leyeron cuadro a cuadro en tres tomas: la transmisión, un acercamiento y otra desde atrás del arco. Están en `mod/jugada.json`. Los demás siguen su recorrido real con una carrera genérica (`js/gestos.js`).
  - **Inventado:** el golpe del pase de Xavi, que ocurre antes de que parta el video; lo que hacen los jugadores mientras ninguna cámara los muestra, y el festejo desde el segundo 14.
  - **Alineaciones y números:** salen de la ficha del partido en ESPN. Los de Casquero, Cotelo, Manu y Aguilar se asignaron por descarte.
  - **Caras:** son genéricas, no retratos de los jugadores.
- **Mirar alrededor:** se mueve dentro de una foto de 360°, así que cuesta lo mismo que mostrar una imagen.
- **Barrio:** edificios, árboles, calles y cerros salen de datos abiertos, en `js/ciudad.js`. Desde adentro del estadio no se dibujan.

Si cambias el modelo del exterior, hay que volver a sacar las fotos aéreas: `deFoto` en `js/motor.js` tiene la cámara de cada una y `ABARCA` en `js/app.js` dice cuánto cubre la foto.

La página mide la tarjeta de video al abrir y elige sola la calidad. Para probar cada nivel, agrega `#calidad=0`, `#calidad=1` o `#calidad=2` al final de la dirección. Con `#vuelo=0` se ven los focos en vez del vuelo.

Para ver a cuántos cuadros por segundo va y qué tarjeta de video usa el navegador, agrega `#fps`. Si ahí aparece "SwiftShader" o "Basic Render", el navegador no está usando la tarjeta: en Chrome se activa en Configuración, Sistema, aceleración gráfica.

## Antes de usarlo con un cliente

- **Precios:** son de ejemplo.
- **Fechas y horas:** se revisaron el 26 de diciembre de 2026 y la liga puede cambiarlas.
- **Logos:** el escudo del FC Barcelona y el logo de Spotify son de sus dueños. Usarlos en público requiere su permiso.
- **El gol:** nombra a Lionel Messi y muestra uniformes de los dos clubes. Para uso comercial hay que revisar los derechos de imagen.

## Créditos

- Calendario: openfootball, dominio público.
- Barrio: Overture Maps, © colaboradores de OpenStreetMap y Terrain Tiles.
- Tipografía Archivo: licencia OFL, en `css/archivo-LICENSE.txt`.
- three.js: licencia MIT.
- Cuerpos y carrera de los jugadores: Microsoft Rocketbox, licencia MIT.
- Alineaciones: [ficha del partido en ESPN](https://www.espn.nl/voetbal/lineups/_/wedstrijdId/215505).
