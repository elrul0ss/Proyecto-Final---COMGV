import * as THREE from 'three';
import { createWarningMarker } from './effects.js';

export class BoxSpawner {
  constructor(scene, models) {
    this.scene = scene;
    this.models = models;
    this.activeBoxes = [];
    this.spawnInterval = 2.0;
    this.timeSinceLastSpawn = 0;
    this.fallSpeed = 9.5;
    this.level = 1;
    this.levelTimer = 0;
  }

  update(delta, playerPosition) {
    this.timeSinceLastSpawn += delta;
    this.levelTimer += delta;

    // Subir de nivel cada 15 segundos
    if (this.levelTimer >= 15) {
      this.levelTimer = 0;
      this.level++;
      this.spawnInterval = Math.max(0.55, this.spawnInterval - 0.22);
      this.fallSpeed += 1.4;
    }

    if (this.timeSinceLastSpawn >= this.spawnInterval) {
      this.spawnThreat(playerPosition);
      this.timeSinceLastSpawn = 0;
    }

    // Mover cajas
    for (let i = this.activeBoxes.length - 1; i >= 0; i--) {
      const item = this.activeBoxes[i];
      item.mesh.position.y -= this.fallSpeed * delta;

      if (item.marker) {
        const progress = 1 - (item.mesh.position.y / item.startY);
        item.marker.update(progress);
      }

      if (item.mesh.position.y <= 0.6) {
        this.scene.remove(item.mesh);
        if (item.marker) item.marker.dispose();
        this.activeBoxes.splice(i, 1);
      }
    }
  }

  spawnThreat(playerPos) {
    const types = [
      { name: 'box', weight: 35 },
      { name: 'barrel', weight: 25 },
      { name: 'block', weight: 20 },
      { name: 'tire', weight: 12 },
      { name: 'tnt', weight: 8 },
    ];

    const total = types.reduce((s, t) => s + t.weight, 0);
    let r = Math.random() * total;
    let chosen = 'box';
    for (const t of types) {
      r -= t.weight;
      if (r <= 0) {
        chosen = t.name;
        break;
      }
    }

    const model = this.models[chosen].clone();
    model.rotation.y = Math.random() * Math.PI * 2;
    model.scale.setScalar(1.15);

    const x = playerPos.x + (Math.random() - 0.5) * 12;
    const z = playerPos.z + (Math.random() - 0.5) * 12;
    const startY = 22 + Math.random() * 6;

    model.position.set(x, startY, z);

    const marker = createWarningMarker(this.scene, x, z, 1.5);

    this.scene.add(model);
    this.activeBoxes.push({
      mesh: model,
      type: chosen,
      startY,
      marker,
      radius: chosen === 'tnt' ? 1.3 : 1.1,
      damage: chosen === 'tnt' ? 45 : chosen === 'block' ? 30 : 22,
    });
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