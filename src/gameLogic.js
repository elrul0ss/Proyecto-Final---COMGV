import { flashDamage, spawnTntExplosion } from './effects.js';

export class GameLogic {
  constructor({ player, boxSpawner, hud, scene }) {
    this.player = player;
    this.boxSpawner = boxSpawner;
    this.hud = hud;
    this.scene = scene;

    this.health = 100;
    this.timeSurvived = 0;
    this.isPlaying = false;
    this.isGameOver = false;
    this.invulnerable = false;
    this.invulnerableTimer = 0;
    this.activeExplosions = [];
  }

  start() {
    this.health = 100;
    this.timeSurvived = 0;
    this.isPlaying = true;
    this.isGameOver = false;
    this.invulnerable = false;
    this.boxSpawner.reset();

    this.hud.hideEndScreen();
    this.hud.setHealth(100);
    this.hud.setLevel(1);
    this.hud.setTime(0);
  }

  update(delta) {
    if (!this.isPlaying || this.isGameOver) return;

    this.timeSurvived += delta;
    this.hud.setTime(this.timeSurvived);
    this.hud.setLevel(this.boxSpawner.getLevel());

    if (this.invulnerable) {
      this.invulnerableTimer -= delta;
      if (this.invulnerableTimer <= 0) this.invulnerable = false;
    }

    this.boxSpawner.update(delta, this.player.position);
    this.checkCollisions();

    // Actualizar explosiones
    for (let i = this.activeExplosions.length - 1; i >= 0; i--) {
      if (this.activeExplosions[i].update(delta)) {
        this.activeExplosions[i].dispose();
        this.activeExplosions.splice(i, 1);
      }
    }
  }

  checkCollisions() {
    if (this.invulnerable) return;

    const playerPos = this.player.position;
    const boxes = this.boxSpawner.getActiveBoxes();

    for (let i = boxes.length - 1; i >= 0; i--) {
      const item = boxes[i];
      if (playerPos.distanceTo(item.mesh.position) < 0.85 + item.radius) {
        this.takeDamage(item.damage, item.type === 'tnt');

        if (item.type === 'tnt') {
          const exp = spawnTntExplosion(this.scene, item.mesh.position.clone());
          this.activeExplosions.push(exp);
        }

        this.scene.remove(item.mesh);
        if (item.marker) item.marker.dispose();
        boxes.splice(i, 1);

        flashDamage(this.player);
        break;
      }
    }
  }

  takeDamage(amount, isExplosion = false) {
    this.health = Math.max(0, this.health - amount);
    this.hud.setHealth(this.health);
    this.invulnerable = true;
    this.invulnerableTimer = isExplosion ? 1.6 : 1.1;

    if (this.health <= 0) {
      this.gameOver(false);
    }
  }

  gameOver(victory = false) {
    this.isPlaying = false;
    this.isGameOver = true;

    const mins = Math.floor(this.timeSurvived / 60);
    const secs = Math.floor(this.timeSurvived % 60);

    this.hud.showEndScreen({
      victory,
      subtitle: `Sobreviviste ${mins}m ${secs}s · Nivel ${this.boxSpawner.getLevel()}`,
    });
  }
}