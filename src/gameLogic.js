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
}