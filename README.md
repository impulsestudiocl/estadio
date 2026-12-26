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
| Animación de los focos entre vistas | `js/aro.js` |

## Cómo funciona

- **Portada, mapa y final:** son fotos del estadio en `img/`. Pasar de la portada al mapa es un video de 1,7 segundos. Nada de eso usa 3D en vivo.
- **Sector y asiento:** el 3D prepara la vista escondido, por partes, mientras se encienden los focos. Aparece cuando ya es una imagen terminada.
- **Mirar alrededor:** se mueve dentro de una foto de 360°, así que cuesta lo mismo que mostrar una imagen.
- **Exterior del estadio:** el 3D que se usó para sacar las fotos y el video está en el historial, en la versión `18643b0`.

La página mide la tarjeta de video al abrir y elige sola la calidad. Para probar cada nivel, agrega `#calidad=0`, `#calidad=1` o `#calidad=2` al final de la dirección.

Para ver a cuántos cuadros por segundo va y qué tarjeta de video usa el navegador, agrega `#fps`. Si ahí aparece "SwiftShader" o "Basic Render", el navegador no está usando la tarjeta: en Chrome se activa en Configuración, Sistema, aceleración gráfica.

## Antes de usarlo con un cliente

- **Precios:** son de ejemplo.
- **Fechas y horas:** se revisaron el 26 de diciembre de 2026 y la liga puede cambiarlas.
- **Logos:** el escudo del FC Barcelona y el logo de Spotify son de sus dueños. Usarlos en público requiere su permiso.

## Créditos

- Calendario: openfootball, dominio público.
- Tipografía Archivo: licencia OFL, en `css/archivo-LICENSE.txt`.
- three.js: licencia MIT.
