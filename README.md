# BOX SURVIVAL 3D

Prototipo de videojuego 3D para navegador desarrollado con Three.js y WebGL. El jugador controla un personaje en una plataforma y puede recorrer tres niveles temporizados, pausar la partida y consultar su vida, tiempo y puntuación.

> **Estado de esta versión:** incluye el movimiento del personaje, la cámara, la interfaz y el sistema de niveles. El ZIP revisado todavía no conecta la aparición de obstáculos ni el daño por colisiones o TNT a la partida. La tecla `K` simula la derrota durante la demostración.

## Características implementadas

- Escena 3D renderizada con Three.js y WebGL.
- Carga de modelos 3D en formato GLB.
- Movimiento del personaje con límites dentro de la plataforma.
- Tres niveles de 30 segundos cada uno.
- Puntuación de 10 puntos por cada segundo de juego activo.
- Estados de menú, juego, pausa, nivel completado, derrota y victoria.
- HUD con vida, nivel, tiempo y puntuación.

## Controles

| Acción | Control |
| --- | --- |
| Mover al personaje | `W`, `A`, `S`, `D` o flechas |
| Iniciar partida | `Enter` o botón **Jugar** |
| Pausar / reanudar | `Esc` |
| Avanzar al siguiente nivel | `Enter` o botón **Siguiente nivel** |
| Reiniciar después de victoria o derrota | `R` o botón **Reintentar** |
| Simular derrota para la demostración | `K` |

## Requisitos

- Python 3 para iniciar un servidor HTTP local.
- Navegador moderno compatible con WebGL.
- Conexión a internet para cargar Three.js desde jsDelivr, según el import map de `demo-player.html`.

## Cómo ejecutar

Abre una terminal en la carpeta raíz del proyecto, donde están `demo-player.html`, `src/` y `assets/`, y ejecuta:

```powershell
py -m http.server 8000
```

Si `py` no está disponible, prueba:

```powershell
python -m http.server 8000
```

Luego abre esta dirección en el navegador:

```text
http://localhost:8000/demo-player.html
```

Para detener el servidor, vuelve a la terminal y presiona `Ctrl+C`.

## Estructura principal

```text
.
├── demo-player.html
├── assets/
│   └── models/       # Modelos 3D GLB
└── src/
    ├── demoPlayer.js # Inicialización de la demostración y bucle principal
    ├── effects.js    # Efectos visuales reutilizables
    ├── gameState.js  # Estados, niveles, temporizador y puntuación
    ├── hud.js        # Interfaz de vida, nivel, tiempo y fin de partida
    ├── player.js     # Controles y movimiento del personaje
    └── scene.js      # Cámara, luces, materiales y carga de modelos
```

## Repositorio

[Proyecto-Final---COMGV](https://github.com/elrul0ss/Proyecto-Final---COMGV/)
