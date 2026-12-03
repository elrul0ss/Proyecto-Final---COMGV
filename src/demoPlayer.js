import * as THREE from 'three';

import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PlayerController } from './player.js';
import { GameManager, GameState } from './gameState.js';

import {
    setupLighting,
    loadGameModels,
    updateCameraFollow
} from './scene.js';

import { createHud } from './hud.js';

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

// ========================================
// 4. INICIALIZACION DEL VIDEOJUEGO
// ========================================

async function init() {

    try {
        const loader = new GLTFLoader();

        const gltf = await loader.loadAsync('./assets/models/personaje.glb');

        const player = gltf.scene;

       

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

        // Tecla exclusiva para probar la derrota
        window.addEventListener('keydown', (event) => {

            if (
                event.code === 'KeyK' &&
                gameManager.isPlaying()
            ) {
                hud.setHealth(0);
                gameManager.gameOver();
            }
        });

        title.textContent = 'BOX SURVIVAL 3D';

        message.textContent =
            'Demostracion de movimiento y estados';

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
// 5. CONTROL DE LOS ESTADOS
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

                playerController.reset();
                hud.setHealth(100);
            }

            break;

        case GameState.PAUSED:

            panel.style.display = 'flex';

            title.textContent = 'JUEGO PAUSADO';

            message.textContent =
                'Presiona ESC para continuar';

            action.textContent = 'CONTINUAR';

            break;

        case GameState.LEVEL_COMPLETE:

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
// 6. BUCLE PRINCIPAL DE ANIMACION
// ========================================

function animate() {

    requestAnimationFrame(animate);

    const deltaTime = Math.min(
        clock.getDelta(), 0.1
    );

    // Movimiento y estados integrados
    if (gameManager.isPlaying()) {

        playerController.update(deltaTime);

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
// 7. AJUSTAR TAMANO DE VENTANA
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

// Iniciar demostracion
init();
