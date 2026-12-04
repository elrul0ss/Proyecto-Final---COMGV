# BOX SURVIVAL 3D

Prototipo de videojuego 3D para navegador desarrollado con Three.js y WebGL. El jugador controla un personaje en una plataforma y debe esquivar obstáculos dinámicos a lo largo de tres niveles temporizados, gestionando su vida, tiempo y puntuación.

## Características implementadas

- Escena 3D renderizada con Three.js y WebGL.
- Carga de modelos 3D en formato GLB (`player.glb`, `personaje.glb`, `box.glb`, `barrel.glb`, `tire.glb`, `tnt.glb`, `block.glb`).
- Movimiento del personaje con límites dentro de la plataforma.
- Generación dinámica de obstáculos y escalado de dificultad por nivel (`boxSpawner.js`).
- Detección de colisiones radiales, daño variable, explosiones de TNT e invulnerabilidad temporal tras impacto (`gameLogic.js`, `effects.js`).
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

## Requerimientos del sistema

### Requerimientos funcionales (RF)

- **RF-01 — Renderizado de escena 3D:** Inicializar y renderizar el entorno tridimensional en el navegador mediante Three.js y WebGL, gestionando cámara, iluminación y bucle continuo (`scene.js`, `demoPlayer.js`).
- **RF-02 — Carga de modelos 3D:** Importar y posicionar activos en formato binario `.glb` correspondientes al personaje y a los distintos obstáculos del escenario (`assets/models/`).
- **RF-03 — Control y límites del jugador:** Permitir el desplazamiento fluido del personaje mediante teclado (`WASD` o flechas) restringido a los límites de la plataforma (`player.js`).
- **RF-04 — Generación dinámica de obstáculos:** Instanciar obstáculos y objetos explosivos de forma continua en función de la posición del jugador y del nivel activo (`boxSpawner.js`).
- **RF-05 — Detección de colisiones:** Evaluar en cada fotograma la distancia radial entre el jugador y los objetos activos (`distanceTo < 0.85 + item.radius`), eliminando de escena el objeto impactado y su marcador (`gameLogic.js`).
- **RF-06 — Sistema de salud, daño e invulnerabilidad:** Iniciar la partida con **100 puntos de vida**, aplicar daño al colisionar y activar una ventana de invulnerabilidad temporal (**1.1 s** para obstáculos estándar y **1.6 s** para explosiones de TNT) acompañada de efectos visuales (`gameLogic.js`, `effects.js`).
- **RF-07 — Progresión de niveles y puntuación:** Gestionar tres niveles de 30 segundos cada uno, acumulando 10 puntos por segundo activo y controlando los estados de menú, juego, pausa, nivel completado, victoria y derrota (`gameState.js`, `gameLogic.js`).
- **RF-08 — Interfaz de usuario (HUD):** Actualizar en tiempo real los indicadores de vida, nivel, tiempo y puntuación, además de desplegar el resumen al finalizar la partida (`hud.js`).

### Requerimientos no funcionales (RNF)

- **RNF-01 — Compatibilidad web:** Ejecutarse directamente en navegadores modernos con soporte para HTML5, JavaScript ES Modules y WebGL sin requerir compilación previa.
- **RNF-02 — Rendimiento y gestión de memoria:** Sincronizar la simulación mediante tiempo delta (`delta`) y liberar explícitamente de memoria mallas, marcadores y partículas al finalizar su ciclo de vida.
- **RNF-03 — Modularidad y mantenibilidad:** Separar la lógica en módulos independientes con responsabilidades bien definidas dentro de `src/` para facilitar el trabajo colaborativo con Git y GitHub.
- **RNF-04 — Optimización de activos:** Utilizar modelos tridimensionales en formato `.glb` para reducir el tamaño de descarga y agilizar la carga en escena.

## Arquitectura del proyecto

El proyecto sigue una **arquitectura modular orientada a componentes en el lado del cliente (Frontend 3D)** con **inyección de dependencias**, desacoplando el renderizado, las entidades espaciales, las reglas de simulación y la interfaz superpuesta:

```text
.
├── demo-player.html          # Punto de entrada, import map de Three.js, canvas WebGL y HUD
├── README.md                 # Documentación técnica del proyecto
├── assets/
│   └── models/               # Modelos 3D en formato GLB
│       ├── player.glb        # Modelo principal del jugador
│       ├── personaje.glb     # Modelo alternativo de personaje
│       ├── box.glb           # Obstáculo tipo caja
│       ├── barrel.glb        # Obstáculo tipo barril
│       ├── tire.glb          # Obstáculo tipo neumático
│       ├── tnt.glb           # Obstáculo explosivo de alto daño
│       └── block.glb         # Bloque estructural de escenario
└── src/
    ├── demoPlayer.js         # Orquestador principal, inyección de módulos y bucle de animación
    ├── scene.js              # Configuración de escena 3D, cámara, luces, materiales y carga GLB
    ├── player.js             # Controles, desplazamiento y límites del personaje
    ├── boxSpawner.js         # Generador dinámico de obstáculos, radios de colisión y dificultad
    ├── gameLogic.js          # Motor de reglas: colisiones radiales, salud, invulnerabilidad y Game Over
    ├── gameState.js          # Máquina de estados, niveles, temporizador y puntuación
    ├── effects.js            # Efectos visuales reutilizables (daño y explosiones de TNT)
    └── hud.js                # Controlador de interfaz de vida, nivel, tiempo y fin de partida
