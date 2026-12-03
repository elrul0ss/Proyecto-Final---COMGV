import * as THREE from 'three';

import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PlayerController } from './player.js';
import { GameManager, GameState } from './gameState.js';

import {
    setupLighting,
    updateCameraFollow
} from './scene.js';

import { createHud } from './hud.js';

import {
    createWarningMarker,
    flashDamage,
    spawnTntExplosion
} from './effects.js';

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

const grid = new THREE.GridHelper(
    18, 18, 0x38bdf8, 0x64748b
);

grid.scale.z = 10 / 18;
grid.position.y = 0.015;

scene.add(grid);

const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(platformGeometry),
    new THREE.LineBasicMaterial({
        color: 0x38bdf8
    })
);

border.position.copy(platform.position);

scene.add(border);

// ========================================
// 3. ELEMENTOS DE LA INTERFAZ Y ESTADO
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
// 4. POKEBOLAS Y ELECTRODE CAYENDO
// ========================================

const fallingObjects = [];
const explosions = [];

let playerHealth = 100;
const maxHealth = 100;
let invulnerableTimer = 0;
let spawnTimer = 0;

let pokeballTemplate = null;
let electrodeTemplate = null;

function createFallbackPokeball() {
    const group = new THREE.Group();
    const radius = 0.55;

    const topGeo = new THREE.SphereGeometry(radius, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const topMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const topHalf = new THREE.Mesh(topGeo, topMat);
    topHalf.castShadow = true;

    const botGeo = new THREE.SphereGeometry(radius, 20, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const botMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const botHalf = new THREE.Mesh(botGeo, botMat);
    botHalf.castShadow = true;

    const bandGeo = new THREE.CylinderGeometry(radius * 1.01, radius * 1.01, 0.1, 20);
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const band = new THREE.Mesh(bandGeo, bandMat);

    const btnGeo = new THREE.SphereGeometry(0.16, 12, 12);
    const btnMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const btn = new THREE.Mesh(btnGeo, btnMat);
    btn.position.z = radius * 0.95;

    group.add(topHalf, botHalf, band, btn);
    return group;
}

function createFallbackElectrode() {
    const group = new THREE.Group();
    const radius = 0.72;

    const topGeo = new THREE.SphereGeometry(radius, 24, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    const topMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const topHalf = new THREE.Mesh(topGeo, topMat);
    topHalf.castShadow = true;

    const botGeo = new THREE.SphereGeometry(radius, 24, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const botMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const botHalf = new THREE.Mesh(botGeo, botMat);
    botHalf.castShadow = true;

    const eyeGeo = new THREE.BoxGeometry(0.14, 0.06, 0.06);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.22, 0.08, radius * 0.92);
    leftEye.rotation.z = -0.25;

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.22, 0.08, radius * 0.92);
    rightEye.rotation.z = 0.25;

    group.add(topHalf, botHalf, leftEye, rightEye);
    return group;
}

async function loadPokemonDropModels(loader) {
    try {
        const pb = await loader.loadAsync('./assets/models/pokeball.glb');
        pokeballTemplate = pb.scene;
    } catch {
        pokeballTemplate = createFallbackPokeball();
    }

    try {
        const el = await loader.loadAsync('./assets/models/electrode.glb');
        electrodeTemplate = el.scene;
    } catch {
        electrodeTemplate = createFallbackElectrode();
    }
}

function spawnFallingObject() {
    const electrodeChance = Math.min(0.55, 0.22 + (gameManager.level - 1) * 0.12);
    const isElectrode = Math.random() < electrodeChance;

    const x = THREE.MathUtils.randFloat(-7.5, 7.5);
    const z = THREE.MathUtils.randFloat(-3.5, 3.5);
    const startY = 12;

    const mesh = (isElectrode ? electrodeTemplate : pokeballTemplate).clone();
    mesh.position.set(x, startY, z);
    scene.add(mesh);

    const warningRadius = isElectrode ? 1.65 : 1.15;
    const marker = createWarningMarker(scene, x, z, warningRadius);

    const baseSpeed = 7 + (gameManager.level - 1) * 2;
    const fallSpeed = isElectrode ? baseSpeed * 1.15 : baseSpeed;

    fallingObjects.push({
        type: isElectrode ? 'electrode' : 'pokeball',
        mesh,
        marker,
        startY,
        fallSpeed,
        damage: isElectrode ? 35 : 20,
        hitRadius: isElectrode ? 1.35 : 0.95
    });
}

function applyDamageToPlayer(amount, hitPosition) {
    if (invulnerableTimer > 0 || !gameManager.isPlaying()) return;

    playerHealth = Math.max(0, playerHealth - amount);
    hud.setHealth(playerHealth, maxHealth);
    invulnerableTimer = 0.8;

    flashDamage(playerController.model, 0.22);
    explosions.push(spawnTntExplosion(scene, hitPosition, 3.2));

    if (playerHealth <= 0) {
        gameManager.gameOver();
    }
}

function clearFallingObjects() {
    while (fallingObjects.length > 0) {
        const item = fallingObjects.pop();
        scene.remove(item.mesh);
        item.marker.dispose();
    }
    while (explosions.length > 0) {
        const exp = explosions.pop();
        exp.dispose();
    }
    playerHealth = maxHealth;
    hud.setHealth(playerHealth, maxHealth);
    spawnTimer = 0;
    invulnerableTimer = 0;
}

function updateFallingObjects(deltaTime) {
    if (invulnerableTimer > 0) {
        invulnerableTimer = Math.max(0, invulnerableTimer - deltaTime);
    }

    const spawnInterval = Math.max(0.35, 1.05 - (gameManager.level - 1) * 0.2);
    spawnTimer += deltaTime;
    if (spawnTimer >= spawnInterval) {
        spawnTimer = 0;
        spawnFallingObject();
    }

    const playerPos = playerController.model.position;

    for (let i = fallingObjects.length - 1; i >= 0; i--) {
        const item = fallingObjects[i];
        item.mesh.position.y -= item.fallSpeed * deltaTime;
        item.mesh.rotation.x += 4 * deltaTime;
        item.mesh.rotation.z += 3 * deltaTime;

        const progress = 1 - Math.max(0, item.mesh.position.y / item.startY);
        item.marker.update(progress);

        const dx = item.mesh.position.x - playerPos.x;
        const dz = item.mesh.position.z - playerPos.z;
        const horizDist = Math.hypot(dx, dz);

        if (item.mesh.position.y <= 1.2 && horizDist <= item.hitRadius) {
            applyDamageToPlayer(item.damage, item.mesh.position);
            scene.remove(item.mesh);
            item.marker.dispose();
            fallingObjects.splice(i, 1);
            continue;
        }

        if (item.mesh.position.y <= 0.5) {
            if (item.type === 'electrode') {
                explosions.push(spawnTntExplosion(scene, item.mesh.position, 2.6));
            }
            scene.remove(item.mesh);
            item.marker.dispose();
            fallingObjects.splice(i, 1);
        }
    }

    for (let i = explosions.length - 1; i >= 0; i--) {
        const finished = explosions[i].update(deltaTime);
        if (finished) {
            explosions[i].dispose();
            explosions.splice(i, 1);
        }
    }
}

// ========================================
// 5. INICIALIZACION DEL VIDEOJUEGO
// ========================================

async function init() {

    try {
        const loader = new GLTFLoader();

        const gltf = await loader.loadAsync('./assets/models/personaje.glb');
        await loadPokemonDropModels(loader);

        const player = gltf.scene;

        const box = new THREE.Box3().setFromObject(player);
        const size = box.getSize(new THREE.Vector3());
        const scale = 1.5 / Math.max(size.y, 0.001);
        player.scale.multiplyScalar(scale);

        const adjustedBox = new THREE.Box3().setFromObject(player);
        const center = adjustedBox.getCenter(new THREE.Vector3());

        player.position.x -= center.x;
        player.position.z -= center.z;
        player.position.y -= adjustedBox.min.y;

        const playerRoot = new THREE.Group();
        playerRoot.add(player);
        scene.add(playerRoot);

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

        gameManager = new GameManager();
        playerController.setEnabled(false);

        hud = createHud({
            onRestart: () => {
                gameManager.restart();
            }
        });

        hud.setHealth(100);
        hud.setLevel(1);
        hud.setTime(0);

        gameManager.subscribe(handleStateChange);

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

        // Comando K: probar derrota instantanea
        window.addEventListener('keydown', (event) => {

            if (
                event.code === 'KeyK' &&
                gameManager.isPlaying()
            ) {
                playerHealth = 0;
                hud.setHealth(0);
                gameManager.gameOver();
            }
        });

        title.textContent = 'BOX SURVIVAL 3D';
        message.textContent = 'Esquiva Pokébolas y Electrode';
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
            message.textContent = 'Presiona ENTER para comenzar';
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
                clearFallingObjects();
            }

            break;

        case GameState.PAUSED:

            panel.style.display = 'flex';
            title.textContent = 'JUEGO PAUSADO';
            message.textContent = 'Presiona P, ESC o ENTER para continuar';
            action.textContent = 'CONTINUAR';
            break;

        case GameState.LEVEL_COMPLETE:

            panel.style.display = 'flex';
            title.textContent = 'NIVEL COMPLETADO';
            message.textContent = `Superaste el nivel ${gameManager.level}`;
            action.textContent = 'SIGUIENTE NIVEL';
            break;

        case GameState.GAME_OVER:

            panel.style.display = 'none';
            hud.showEndScreen({
                victory: false,
                subtitle: `Puntuacion: ${gameManager.score}`
            });
            break;

        case GameState.VICTORY:

            panel.style.display = 'none';
            hud.showEndScreen({
                victory: true,
                subtitle: `Puntuacion final: ${gameManager.score}`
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

    if (gameManager.isPlaying()) {

        playerController.update(deltaTime);
        gameManager.update(deltaTime);
        updateFallingObjects(deltaTime);
    }

    updateCameraFollow(
        camera,
        playerController.model.position,
        deltaTime
    );

    hud.setLevel(gameManager.level);
    hud.setTime(gameManager.elapsedTime);
    score.textContent = `Puntos: ${gameManager.score}`;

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

init();
