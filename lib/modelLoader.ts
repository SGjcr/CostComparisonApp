import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Load a GLB/GLTF model from url. Returns the scene root as a Group so it can be
 * added to the map pivot. Uses the model's built-in materials/textures.
 */
export function loadModel(url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        if (!(root instanceof THREE.Group)) {
          const group = new THREE.Group();
          group.add(root);
          resolve(group);
        } else {
          resolve(root);
        }
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(String(err)))
    );
  });
}

/**
 * Place a group so its bottom (world AABB) sits on the given floor Y.
 * Call after the group is added to the scene and has no parent scale/rotation.
 */
export function placeGroupOnFloor(group: THREE.Object3D, floorY: number): void {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  group.position.y = floorY - box.min.y;
}

/**
 * Dispose all geometries and materials in a group (and descendants).
 * Call when swapping parts so the previous model is freed.
 */
export function disposeGroup(group: THREE.Object3D): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else if (obj.material) {
        obj.material.dispose();
      }
    }
  });
}
