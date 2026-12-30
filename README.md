# Colonias: El Imperio Diminuto

Juego de colonia de abejas, hecho como un solo archivo HTML (sin librerías). Pensado para jugar en el móvil en vertical.

**Juega aquí:** https://efrazook.github.io/Efrazook-colony-abeja/

## Cómo subir una versión nueva

Todo el juego vive en `index.html`. Para publicar una versión nueva basta con reemplazar ese archivo en la rama `main`: GitHub Pages actualiza el link solo en uno o dos minutos.

## PVP con amigos

`pvp.html` es el modo de 2 a 4 jugadores en vivo, estilo estrategia en tiempo real. Usa las mismas imágenes de `img/` y estos archivos de `pvp/`:

- `sim.js`: las reglas (costos, vida, daño, edades) y la máquina. El balance está en `UNITS`, `BUILDS`, `AGES` y `EMP`, al inicio.
- `red.js`: la conexión. Los teléfonos se conectan directo (WebRTC con PeerJS) y, si la red no deja, por un repetidor público de MQTT. No hay servidor propio ni cuentas.
- `arte.js`: los edificios y árboles con volumen, dibujados por código.
- Imágenes: `img/pvp/<civilización>-<edificio>.webp` y los insectos especiales del criadero en `img/sprites/especial/` e `img/cartas/especial/`. Si falta la imagen de un edificio, `arte.js` lo dibuja.
- `juego.js`: la sala, el dibujo y los controles. Si cambian las reglas, hay que subir `VER` y el `?v=` de los scripts en `pvp.html`.
- `peerjs.min.js`: PeerJS 1.5.5 (licencia MIT).

El teléfono que crea la sala es el anfitrión: marca el ritmo y, si se cierra, la partida termina.
