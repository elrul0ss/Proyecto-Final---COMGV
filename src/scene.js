import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export function setupLighting(scene) {
  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);

  const dirLight = new THREE.DirectionalLight(0xfff4e0, 1.8);
  dirLight.position.set(12, 22, 12);
  dirLight.castShadow = true;

  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 60;

  const d = 16;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0005;

  scene.add(dirLight);
  return { ambient, dirLight };
}

export function applyStandardMaterials(model, { roughness = 0.65, metalness = 0.05 } = {}) {
  model.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material) {
        child.material = new THREE.MeshStandardMaterial({
          map: child.material.map || null,
          color: child.material.color ? child.material.color.clone() : new THREE.Color(0xffffff),
          roughness,
          metalness,
        });
      }
    }
  });
  return model;
}

export function loadGameModels(basePath = './assets/models/') {
  const loader = new GLTFLoader();
  const names = ['player', 'box', 'barrel', 'tire', 'block', 'tnt'];
  const models = {};

  return Promise.all(
    names.map(
      (name) =>
        new Promise((resolve, reject) => {
          loader.load(
            `${basePath}${name}.glb`,
            (gltf) => {
              models[name] = applyStandardMaterials(gltf.scene);
              resolve(models[name]);
            },
            undefined,
            reject
          );
        })
    )
  ).then(() => models);
}

export function updateCameraFollow(camera, targetPos, delta, offset = new THREE.Vector3(0, 11, 13)) {
  const desiredPos = targetPos.clone().add(offset);
  const smoothFactor = 1 - Math.exp(-6 * delta);
  camera.position.lerp(desiredPos, smoothFactor);
  camera.lookAt(targetPos.x, targetPos.y + 1, targetPos.z);
}