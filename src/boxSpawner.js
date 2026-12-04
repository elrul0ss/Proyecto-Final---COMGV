import { createWarningMarker } from './effects.js';

// ========================================
// CONFIGURACION (ajustable)
// ========================================

// Dificultad por nivel (los niveles los controla GameManager: 30 s c/u)
export const LEVEL_CONFIG = [
  { fallSpeed: 7,  spawnEvery: 1.05, tntChance: 0.22 }, // nivel 1
  { fallSpeed: 9,  spawnEvery: 0.85, tntChance: 0.34 }, // nivel 2
  { fallSpeed: 11, spawnEvery: 0.65, tntChance: 0.46 }, // nivel 3
];

// Daño por tipo de obstaculo
// (valores originales del equipo: box 22, barrel 22, tire 22, block 30, tnt 45)
export const DAMAGE = { box: 20, barrel: 20, tire: 20, block: 20, tnt: 35 };

export const BLAST_RADIUS = 2.5;   // radio de la explosion de TNT
export const PLAYER_RADIUS = 0.5;  // radio del jugador para colisiones

const TNT_SPEED_FACTOR = 1.15;     // la TNT cae 15 % mas rapido
const SPAWN_HEIGHT = 14;           // altura minima de aparicion
const GROUND_Y = 0;

// Probabilidad relativa de los obstaculos normales
const NORMAL_TYPES = [
  { name: 'box', weight: 35 },
  { name: 'barrel', weight: 25 },
  { name: 'block', weight: 20 },
  { name: 'tire', weight: 12 },
];

// Limites de la plataforma donde pueden aparecer
const AREA_X = 7.5;
const AREA_Z = 3.5;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class BoxSpawner {
  constructor(scene, models) {
    this.scene = scene;
    this.models = models;
    this.activeBoxes = [];
    this.timeSinceLastSpawn = 0;
    this.level = 1;
    this.config = LEVEL_CONFIG[0];
  }

  // El nivel lo decide GameManager; aqui solo se aplica su dificultad
  setLevel(level) {
    this.level = level;
    this.config = LEVEL_CONFIG[Math.min(level, LEVEL_CONFIG.length) - 1];
  }

  // Genera y mueve obstaculos (las colisiones las revisa GameLogic)
  update(delta, playerPosition) {
    this.timeSinceLastSpawn += delta;

    if (this.timeSinceLastSpawn >= this.config.spawnEvery) {
      this.spawnThreat(playerPosition);
      this.timeSinceLastSpawn = 0;
    }

    for (const item of this.activeBoxes) {
      item.mesh.position.y -= item.speed * delta;
      item.mesh.rotation.y += item.spin * delta;

      if (item.marker) {
        const progress = 1 - item.mesh.position.y / item.startY;
        item.marker.update(progress);
      }
    }
  }

  pickType() {
    if (Math.random() < this.config.tntChance) return 'tnt';

    const total = NORMAL_TYPES.reduce((sum, t) => sum + t.weight, 0);
    let r = Math.random() * total;

    for (const t of NORMAL_TYPES) {
      r -= t.weight;
      if (r <= 0) return t.name;
    }

    return 'box';
  }

  spawnThreat(playerPos) {
    const type = this.pickType();
    const isTnt = type === 'tnt';

    const model = this.models[type].clone(true);
    const size = model.userData.size ?? 1.2;

    model.rotation.y = Math.random() * Math.PI * 2;

    // Aparece cerca del jugador, pero siempre sobre la plataforma
    const x = clamp(playerPos.x + (Math.random() - 0.5) * 12, -AREA_X, AREA_X);
    const z = clamp(playerPos.z + (Math.random() - 0.5) * 8, -AREA_Z, AREA_Z);
    const startY = SPAWN_HEIGHT + Math.random() * 3;

    model.position.set(x, startY, z);

    // Radio de impacto = radio del objeto + radio del jugador
    const hitRadius = size * 0.5 + PLAYER_RADIUS;

    // El anillo muestra la zona peligrosa real
    const marker = createWarningMarker(
      this.scene, x, z, isTnt ? BLAST_RADIUS : hitRadius
    );

    this.scene.add(model);

    this.activeBoxes.push({
      mesh: model,
      type,
      startY,
      marker,
      hitRadius,
      speed: this.config.fallSpeed * (isTnt ? TNT_SPEED_FACTOR : 1),
      spin: (Math.random() - 0.5) * 3,
    });
  }

  // Quita un obstaculo de la escena
  removeItem(index) {
    const item = this.activeBoxes[index];
    this.scene.remove(item.mesh);
    if (item.marker) item.marker.dispose();
    this.activeBoxes.splice(index, 1);
  }

  // Retira los que tocaron el suelo y devuelve su posicion
  // (GameLogic la usa para explotar las TNT)
  collectLanded() {
    const landed = [];

    for (let i = this.activeBoxes.length - 1; i >= 0; i--) {
      const item = this.activeBoxes[i];

      if (item.mesh.position.y <= GROUND_Y) {
        landed.push({
          type: item.type,
          x: item.mesh.position.x,
          z: item.mesh.position.z,
        });
        this.removeItem(i);
      }
    }

    return landed;
  }

  getActiveBoxes() {
    return this.activeBoxes;
  }

  getLevel() {
    return this.level;
  }

  // Quita todos los obstaculos (por ejemplo, entre niveles)
  clear() {
    for (let i = this.activeBoxes.length - 1; i >= 0; i--) {
      this.removeItem(i);
    }
    this.timeSinceLastSpawn = 0;
  }

  // Nueva partida
  reset() {
    this.clear();
    this.setLevel(1);
  }
}