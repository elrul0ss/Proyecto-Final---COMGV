import * as THREE from 'three';

import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PlayerController } from './player.js';
import { GameManager, GameState } from './gameState.js';

import {
    setupLighting,
    applyStandardMaterials,
    applyStandardMaterials,
    updateCameraFollow
} from './scene.js';

import { createHud } from './hud.js';
import { BoxSpawner } from './boxSpawner.js';
import { GameLogic } from './gameLogic.js';

// ========================================
// 0. MODELOS DE OBSTACULOS
// ========================================

// Archivo .glb y altura final (en unidades) de cada obstaculo
const OBSTACLE_TYPES = {
    box:    { file: 'box.glb',    size: 1.2 },
    barrel: { file: 'barrel.glb', size: 1.3 },
    tire:   { file: 'tire.glb',   size: 1.0 },
    block:  { file: 'block.glb',  size: 1.6 },
    tnt:    { file: 'tnt.glb',    size: 1.2 }
};

// ========================================
// 1. CONFIGURACION DE LA ESCENA
// ========================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x172554);
scene.fog = new THREE.Fog(0x172554, 30, 80);

const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);

camera.position.set(0, 11, 13);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(
    window.innerWidth,
    window.innerHeight
);

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.body.appendChild(renderer.domElement);

// Iluminacion desarrollada por el equipo
setupLighting(scene);

// ========================================
// 2. PLATAFORMA DE PRUEBA
// ========================================

const platformGeometry = new THREE.BoxGeometry(
    18, 0.5, 10
);

const platformMaterial = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.7
});

const platform = new THREE.Mesh(
    platformGeometry,
    platformMaterial
);

platform.position.y = -0.25;
platform.receiveShadow = true;

scene.add(platform);

// Cuadricula de referencia
const grid = new THREE.GridHelper(
    18, 18, 0x38bdf8, 0x64748b
);

grid.scale.z = 10 / 18;
grid.position.y = 0.015;

scene.add(grid);

// Bordes de la plataforma
const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(platformGeometry),
    new THREE.LineBasicMaterial({
        color: 0x38bdf8
    })
);

border.position.copy(platform.position);

scene.add(border);

// ========================================
// 3. ELEMENTOS DE LA INTERFAZ
// ========================================

const panel = document.getElementById('panel');
const title = document.getElementById('title');
const message = document.getElementById('message');
const action = document.getElementById('action');
const score = document.getElementById('score');

const clock = new THREE.Clock();

let playerController;
let gameManager;
let hud;
let boxSpawner;
let gameLogic;

// ========================================
// 4. CARGA DE MODELOS GLB
// ========================================

// Escala el modelo a una altura fija, lo centra y lo apoya en y = 0
function normalizeModel(model, targetSize) {

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());

    const scale = targetSize / Math.max(size.y, 0.001);
    model.scale.multiplyScalar(scale);

    const adjusted = new THREE.Box3().setFromObject(model);
    const center = adjusted.getCenter(new THREE.Vector3());

    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= adjusted.min.y;

    const group = new THREE.Group();
    group.add(model);
    group.userData.size = targetSize;

    return group;
}

// Modelo de respaldo por si falta algun .glb
function createFallbackModel(type, size) {

    let geometry;
    let color = 0x94a3b8;

    switch (type) {
        case 'barrel':
            geometry = new THREE.CylinderGeometry(
                size * 0.4, size * 0.4, size, 20
            );
            color = 0x92400e;
            break;
        case 'tire':
            geometry = new THREE.TorusGeometry(
                size * 0.35, size * 0.15, 12, 24
            );
            color = 0x1f2937;
            break;
        case 'tnt':
            geometry = new THREE.BoxGeometry(size, size, size);
            color = 0xdc2626;
            break;
        default:
            geometry = new THREE.BoxGeometry(size, size, size);
            color = type === 'block' ? 0x64748b : 0xb45309;
    }

    const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
    );

    mesh.castShadow = true;
    mesh.position.y = size / 2;

    const group = new THREE.Group();
    group.add(mesh);
    group.userData.size = size;

    return group;
}

async function loadObstacleModels() {

    const loader = new GLTFLoader();
    const models = {};

    await Promise.all(
        Object.entries(OBSTACLE_TYPES).map(
            async ([type, config]) => {

                try {
                    const gltf = await loader.loadAsync(
                        `./assets/models/${config.file}`
                    );

                    applyStandardMaterials(gltf.scene);

                    models[type] = normalizeModel(
                        gltf.scene,
                        config.size
                    );

                } catch (error) {

                    console.warn(
                        `No se pudo cargar ${config.file}, ` +
                        'se usa un modelo de respaldo.',
                        error
                    );

                    models[type] = createFallbackModel(
                        type,
                        config.size
                    );
                }
            }
        )
    );

    return models;
}

// Suelo en .glb: se ajusta al tamano de la plataforma (18 x 10)
// y deja su superficie en y = 0. Si falla, se queda la plataforma de prueba.
async function loadFloor() {

    try {
        const gltf = await new GLTFLoader().loadAsync(
            './assets/models/suelo.glb'
        );

        const floor = gltf.scene;

        floor.traverse((child) => {
            if (child.isMesh) {
                child.receiveShadow = true;
            }
        });

        // Ajustar el modelo al ancho, grosor y fondo de la plataforma
        const box = new THREE.Box3().setFromObject(floor);
        const size = box.getSize(new THREE.Vector3());

        floor.scale.set(
            18 / Math.max(size.x, 0.001),
            0.5 / Math.max(size.y, 0.001),
            10 / Math.max(size.z, 0.001)
        );

        // Centrar y dejar la superficie en y = 0
        const adjusted = new THREE.Box3().setFromObject(floor);
        const center = adjusted.getCenter(new THREE.Vector3());

        floor.position.x -= center.x;
        floor.position.z -= center.z;
        floor.position.y -= adjusted.max.y;

        scene.add(floor);

        // Ocultar la plataforma de prueba
        platform.visible = false;
        grid.visible = false;
        border.visible = false;

    } catch (error) {

        console.warn(
            'No se pudo cargar suelo.glb, se usa la plataforma de prueba.',
            error
        );
    }
}

// ========================================
// 5. INICIALIZACION DEL VIDEOJUEGO
// ========================================

async function init() {

    try {
        const loader = new GLTFLoader();

        const gltf = await loader.loadAsync('./assets/models/personaje.glb');

        const player = gltf.scene;

        player.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
            }
        });

        // Ajustar el tamano del personaje
        const box = new THREE.Box3().setFromObject(player);

        const size = box.getSize(new THREE.Vector3());

        const scale = 1.5 / Math.max(
            size.y, 0.001
        );

        player.scale.multiplyScalar(scale);

        // Colocar personaje sobre la plataforma
        const adjustedBox = new THREE.Box3()
            .setFromObject(player);

        const center = adjustedBox.getCenter(
            new THREE.Vector3()
        );

        player.position.x -= center.x;
        player.position.z -= center.z;
        player.position.y -= adjustedBox.min.y;

        const playerRoot = new THREE.Group();

        playerRoot.add(player);
        scene.add(playerRoot);

        // Suelo en .glb (si no existe suelo.glb, usa la plataforma de prueba)
        await loadFloor();

        // Modelos de los obstaculos (.glb)
        const obstacleModels = await loadObstacleModels();

        // Controlador desarrollado por nosotros
        playerController = new PlayerController(
            playerRoot,
            {
                speed: 6,
                minX: -8,
                maxX: 8,
                minZ: -4,
                maxZ: 4
            }
        );

        // Administrador de estados
        gameManager = new GameManager();

        playerController.setEnabled(false);

        // HUD desarrollado por el equipo
        hud = createHud({
            onRestart: () => {
                gameManager.restart();
            }
        });

        hud.setHealth(100);
        hud.setLevel(1);
        hud.setTime(0);

        // Generador de obstaculos y logica de daño
        boxSpawner = new BoxSpawner(scene, obstacleModels);

        gameLogic = new GameLogic({
            player: playerRoot,
            boxSpawner,
            hud,
            scene,
            gameManager
        });

        // Escuchar cambios de estado
        gameManager.subscribe(handleStateChange);

        // Boton principal
        action.addEventListener('click', () => {

            switch (gameManager.state) {

                case GameState.MENU:
                    gameManager.start();
                    break;

                case GameState.PAUSED:
                    gameManager.resume();
                    break;

                case GameState.LEVEL_COMPLETE:
                    gameManager.nextLevel();
                    break;

                case GameState.GAME_OVER:
                case GameState.VICTORY:
                    gameManager.restart();
                    break;
            }
        });

        window.addEventListener('keydown', (event) => {

            if (event.repeat) return;

            // Tecla exclusiva para probar la derrota
            if (event.code === 'KeyK') {
                gameLogic.forceDefeat();
            }

            // P tambien pausa / reanuda (ESC lo maneja gameState.js)
            if (event.code === 'KeyP') {

                if (gameManager.state === GameState.PLAYING) {
                    gameManager.pause();
                } else if (gameManager.state === GameState.PAUSED) {
                    gameManager.resume();
                }
            }
        });

        title.textContent = 'BOX SURVIVAL 3D';

        message.textContent =
            'Presiona ENTER para comenzar';

        action.textContent = 'JUGAR';
        action.disabled = false;

        animate();

    } catch (error) {

        console.error(error);

        message.textContent =
            'Error al cargar los modelos. Revisa la consola.';
    }
}

// ========================================
// 6. CONTROL DE LOS ESTADOS
// ========================================

function handleStateChange(state, previousState) {

    playerController.setEnabled(
        state === GameState.PLAYING
    );

    hud.hideEndScreen();

    switch (state) {

        case GameState.MENU:

            panel.style.display = 'flex';

            title.textContent = 'BOX SURVIVAL 3D';

            message.textContent =
                'Presiona ENTER para comenzar';

            action.textContent = 'JUGAR';

            break;

        case GameState.PLAYING:

            panel.style.display = 'none';

            if (
                previousState === GameState.MENU ||
                previousState === GameState.GAME_OVER ||
                previousState === GameState.VICTORY
            ) {

                // Nueva partida: reiniciar jugador, vida y obstaculos
                playerController.reset();
                gameLogic.start();
            }

            break;

        case GameState.PAUSED:

            panel.style.display = 'flex';

            title.textContent = 'JUEGO PAUSADO';

            message.textContent =
                'Presiona ESC o P para continuar';

            action.textContent = 'CONTINUAR';

            break;

        case GameState.LEVEL_COMPLETE:

            // Limpiar obstaculos antes del siguiente nivel
            gameLogic.clearField();

            panel.style.display = 'flex';

            title.textContent = 'NIVEL COMPLETADO';

            message.textContent =
                `Superaste el nivel ${gameManager.level}`;

            action.textContent = 'SIGUIENTE NIVEL';

            break;

        case GameState.GAME_OVER:

            panel.style.display = 'none';

            hud.showEndScreen({
                victory: false,
                subtitle:
                    `Puntuacion: ${gameManager.score}`
            });

            break;

        case GameState.VICTORY:

            panel.style.display = 'none';

            hud.showEndScreen({
                victory: true,
                subtitle:
                    `Puntuacion final: ${gameManager.score}`
            });

            break;
    }
}

// ========================================
// 7. BUCLE PRINCIPAL DE ANIMACION
// ========================================

function animate() {

    requestAnimationFrame(animate);

    const deltaTime = Math.min(
        clock.getDelta(), 0.1
    );

    // Movimiento del jugador
    if (gameManager.isPlaying()) {
        playerController.update(deltaTime);
    }

    // Obstaculos, colisiones, daño y explosiones
    gameLogic.update(deltaTime);

    // Tiempo, puntaje y niveles
    // (se vuelve a comprobar: el jugador pudo morir en este fotograma)
    if (gameManager.isPlaying()) {
        gameManager.update(deltaTime);
    }

    // Seguimiento de la camara
    updateCameraFollow(
        camera,
        playerController.model.position,
        deltaTime
    );

    // Actualizar interfaz
    hud.setLevel(gameManager.level);

    hud.setTime(gameManager.elapsedTime);

    score.textContent =
        `Puntos: ${gameManager.score}`;

    // Renderizar escena 3D
    renderer.render(scene, camera);
}

// ========================================
// 8. AJUSTAR TAMANO DE VENTANA
// ========================================

window.addEventListener('resize', () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});

// Iniciar videojuego
init();