import * as THREE from 'three';
import { createWarningMarker } from './effects.js';

export class BoxSpawner {
  constructor(scene, models) {
    this.scene = scene;
    this.models = models;
    this.activeBoxes = [];
    this.spawnInterval = 2.1;
    this.timeSinceLastSpawn = 0;
    this.fallSpeed = 9;
    this.level = 1;
    this.levelTimer = 0;
  }

  getActiveBoxes() {
    return this.activeBoxes;
  }

  getLevel() {
    return this.level;
  }

  reset() {
    this.activeBoxes.forEach(item => {
      this.scene.remove(item.mesh);
      if (item.marker) item.marker.dispose();
    });
    this.activeBoxes = [];
    this.spawnInterval = 2.1;
    this.fallSpeed = 9;
    this.level = 1;
    this.levelTimer = 0;
    this.timeSinceLastSpawn = 0;
  }
}