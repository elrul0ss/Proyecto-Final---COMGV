import { flashDamage, spawnTntExplosion } from './effects.js';
import { DAMAGE, BLAST_RADIUS } from './boxSpawner.js';

const HIT_HEIGHT = 1.2;           // altura maxima para contar impacto
const INVULNERABLE_SECONDS = 0.8; // proteccion tras recibir daño

// Logica de salud, colisiones y daño.
// El tiempo, el puntaje y los niveles los maneja GameManager (gameState.js).
export class GameLogic {
  constructor({ player, boxSpawner, hud, scene, gameManager }) {
    this.player = player; // Object3D del jugador (tiene .position)
    this.boxSpawner = boxSpawner;
    this.hud = hud;
    this.scene = scene;
    this.gameManager = gameManager;

    this.health = 100;
    this.invulnerable = false;
    this.invulnerableTimer = 0;
    this.activeExplosions = [];
  }

  // Nueva partida
  start() {
    this.health = 100;
    this.invulnerable = false;
    this.invulnerableTimer = 0;

    this.clearExplosions();
    this.boxSpawner.reset();

    this.hud.hideEndScreen();
    this.hud.setHealth(100);
  }

  // Limpiar el campo (entre niveles)
  clearField() {
    this.clearExplosions();
    this.boxSpawner.clear();
  }

  clearExplosions() {
    while (this.activeExplosions.length > 0) {
      this.activeExplosions.pop().dispose();
    }
  }

  getHealth() {
    return this.health;
  }

  // Se llama en cada fotograma
  update(delta) {
    this.updateExplosions(delta);

    if (!this.gameManager.isPlaying()) return;

    if (this.invulnerable) {
      this.invulnerableTimer -= delta;
      if (this.invulnerableTimer <= 0) this.invulnerable = false;
    }

    // La dificultad la define el nivel de GameManager
    this.boxSpawner.setLevel(this.gameManager.level);
    this.boxSpawner.update(delta, this.player.position);

    this.checkCollisions();
    this.handleLanded();
  }

  updateExplosions(delta) {
    for (let i = this.activeExplosions.length - 1; i >= 0; i--) {
      if (this.activeExplosions[i].update(delta)) {
        this.activeExplosions[i].dispose();
        this.activeExplosions.splice(i, 1);
      }
    }
  }

  // Impacto directo: altura <= 1.2 y distancia XZ dentro del radio
  checkCollisions() {
    if (this.invulnerable) return;

    const playerPos = this.player.position;
    const boxes = this.boxSpawner.getActiveBoxes();

    for (let i = boxes.length - 1; i >= 0; i--) {
      const item = boxes[i];

      const distanceXZ = Math.hypot(
        playerPos.x - item.mesh.position.x,
        playerPos.z - item.mesh.position.z
      );

      const touches =
        item.mesh.position.y <= HIT_HEIGHT &&
        distanceXZ < item.hitRadius;

      if (!touches) continue;

      if (item.type === 'tnt') {
        this.explodeTnt(item.mesh.position.x, item.mesh.position.z);
      } else {
        this.takeDamage(DAMAGE[item.type]);
      }

      this.boxSpawner.removeItem(i);
      break;
    }
  }

  // Obstaculos que llegaron al suelo: la TNT explota igual
  handleLanded() {
    const landed = this.boxSpawner.collectLanded();

    for (const item of landed) {
      if (item.type === 'tnt') {
        this.explodeTnt(item.x, item.z);
      }
    }
  }

  // Explosion: onda expansiva + luz, daña si el jugador esta cerca
  explodeTnt(x, z) {
    // El anillo termina con radio = 0.75 + maxRadius
    this.activeExplosions.push(
      spawnTntExplosion(this.scene, { x, y: 0, z }, BLAST_RADIUS - 0.75)
    );

    const playerPos = this.player.position;
    const distance = Math.hypot(playerPos.x - x, playerPos.z - z);

    if (distance < BLAST_RADIUS) {
      this.takeDamage(DAMAGE.tnt);
    }
  }

  takeDamage(amount) {
    if (this.invulnerable || !this.gameManager.isPlaying()) return;

    this.health = Math.max(0, this.health - amount);
    this.hud.setHealth(this.health);

    this.invulnerable = true;
    this.invulnerableTimer = INVULNERABLE_SECONDS;

    flashDamage(this.player);

    if (this.health <= 0) {
      this.gameManager.gameOver();
    }
  }

  // Derrota de prueba (tecla K)
  forceDefeat() {
    if (!this.gameManager.isPlaying()) return;

    this.health = 0;
    this.hud.setHealth(0);
    this.gameManager.gameOver();
  }
}