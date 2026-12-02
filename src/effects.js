import * as THREE from 'three';

export function createWarningMarker(scene, x, z, radius = 1.4) {
  const geometry = new THREE.RingGeometry(radius * 0.65, radius, 32);
  const material = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });

  const marker = new THREE.Mesh(geometry, material);
  marker.rotation.x = -Math.PI / 2;
  marker.position.set(x, 0.03, z);
  scene.add(marker);

  return {
    mesh: marker,
    update(progress) {
      const clamped = Math.max(0, Math.min(1, progress));
      const scale = 0.5 + clamped * 0.65;
      marker.scale.set(scale, scale, 1);
      material.color.setHex(clamped > 0.65 ? 0xef4444 : 0xfacc15);
      material.opacity = 0.45 + clamped * 0.5;
    },
    dispose() {
      scene.remove(marker);
      geometry.dispose();
      material.dispose();
    },
  };
}

export function flashDamage(playerObject, duration = 0.22) {
  const savedMaterials = [];

  playerObject.traverse((child) => {
    if (child.isMesh && child.material) {
      savedMaterials.push({ mesh: child, originalMaterial: child.material });
      child.material = new THREE.MeshStandardMaterial({
        color: 0xff2a2a,
        emissive: 0x991111,
        roughness: 0.4,
        metalness: 0.1,
      });
    }
  });

  return new Promise((resolve) => {
    setTimeout(() => {
      savedMaterials.forEach(({ mesh, originalMaterial }) => {
        if (mesh.material && mesh.material !== originalMaterial) {
          mesh.material.dispose();
        }
        mesh.material = originalMaterial;
      });
      resolve();
    }, duration * 1000);
  });
}

export function spawnTntExplosion(scene, position, maxRadius = 4.5) {
  const ringGeo = new THREE.RingGeometry(0.2, 0.75, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xff6b00,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(position.x, 0.06, position.z);
  scene.add(ring);

  const flashLight = new THREE.PointLight(0xff8800, 6, 12);
  flashLight.position.set(position.x, position.y + 1.2, position.z);
  scene.add(flashLight);

  let elapsed = 0;
  const totalDuration = 0.45;

  return {
    update(delta) {
      elapsed += delta;
      const t = Math.min(1, elapsed / totalDuration);
      const currentScale = 1 + t * (maxRadius / 0.75);
      ring.scale.set(currentScale, currentScale, 1);
      ringMat.opacity = (1 - t) * 0.95;
      flashLight.intensity = (1 - t) * 6;
      return t >= 1;
    },
    dispose() {
      scene.remove(ring);
      scene.remove(flashLight);
      ringGeo.dispose();
      ringMat.dispose();
    },
  };
}