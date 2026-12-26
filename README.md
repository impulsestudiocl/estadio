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
| Fachada, gradas y terrazas | `js/estadio.js` |
| Butacas y mosaicos | `js/butacas.js` |
| Cámaras, vuelos y nivel de calidad | `js/motor.js` |

La página mide la tarjeta de video al abrir y elige sola la calidad. Para probar cada nivel, agrega `#calidad=0`, `#calidad=1` o `#calidad=2` al final de la dirección.

Para ver a cuántos cuadros por segundo va y qué tarjeta de video usa el navegador, agrega `#fps`. Si ahí aparece "SwiftShader" o "Basic Render", el navegador no está usando la tarjeta: en Chrome se activa en Configuración, Sistema, aceleración gráfica.

## Antes de usarlo con un cliente

- **Precios:** son de ejemplo.
- **Fechas y horas:** se revisaron el 26 de diciembre de 2026 y la liga puede cambiarlas.
- **Logos:** el escudo del FC Barcelona y el logo de Spotify son de sus dueños. Usarlos en público requiere su permiso.

## Créditos

- Mapa de los alrededores: © colaboradores de OpenStreetMap y Overture Maps Foundation (ODbL).
- Calendario: openfootball, dominio público.
- Tipografía Archivo: licencia OFL, en `css/archivo-LICENSE.txt`.
- three.js: licencia MIT.
