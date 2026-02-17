import React, { useRef, useEffect } from 'react';
import mapboxgl from 'mapbox-gl';
import * as THREE from 'three';
import { JOB_SITE_CENTER, TREATMENT_PARTS } from '../constants';
import { loadModel, placeGroupOnFloor, disposeGroup } from '../lib/modelLoader';

import 'mapbox-gl/dist/mapbox-gl.css';

const ACCENT_COLOR = 0xffc107; // #FFC107
const WHITE = 0xffffff;
const MODEL_SCALE = 140; // meters — building-sized on map (half of original)
const ORBIT_BEARING_SPEED = 8; // degrees per second — map camera orbits around pivot
const ORBIT_RESUME_DELAY_MS = 3000;
const DRAG_BEARING_SENSITIVITY = 0.3; // degrees per pixel
const DRAG_PITCH_SENSITIVITY = 0.25; // degrees per pixel (vertical drag = tilt up/down)
const PITCH_MIN = 10;  // most top-down
const PITCH_MAX = 85;  // most horizontal (~45° flex down and up from initial 55°)
const FLOOR_GREEN = 0x22c55e; // green-500
const FLOOR_RADIUS = 5.0; // units under pivot (grid area)
/** Floor plane Y in pivot space; models are flush with this. */
const FLOOR_Y = -0.002;
/** Scale applied to loaded GLB models (1/10 so they fit on the grid). */
const LOADED_MODEL_SCALE = 0.1;
const LAYER_FLOOR = 0;
const LAYER_MODELS = 1;
const FLOOR_LOOP_DURATION = 3; // repeat full animation every N seconds
const FLOOR_REVEAL_DURATION = 1.2;
const FLOOR_FADE_START = 2.0;  // within loop: start fade
const FLOOR_FADE_END = 2.6;    // within loop: end fade

const floorVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = vec2(uv.y, 1.0 - uv.x);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const floorFragmentShader = `
  precision mediump float;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float t = uTime;
    vec2 c = vUv - 0.5;
    float dist = length(c) * 2.0;
    float revealRadius = (t / 1.2) * 1.15;
    float reveal = 1.0 - smoothstep(revealRadius - 0.2, revealRadius, dist);
    float edgeFeather = 1.0 - smoothstep(0.25, 1.0, dist);
    vec2 g = vUv * 40.0;
    float lineX = smoothstep(0.028, 0.006, min(fract(g.x), 1.0 - fract(g.x)));
    float lineY = smoothstep(0.028, 0.006, min(fract(g.y), 1.0 - fract(g.y)));
    float grid = max(lineX, lineY);
    float pulse = 0.5 + 0.5 * sin(t * 2.8);
    float fade = 1.0 - smoothstep(2.0, 2.6, t);
    float a = reveal * fade * edgeFeather * (0.12 + grid * pulse * 0.88);
    vec3 yellow = vec3(1.0, 0.757, 0.027);
    gl_FragColor = vec4(yellow, a);
  }
`;

function createPartGeometry(partId: string): THREE.BufferGeometry {
  let geom: THREE.BufferGeometry;
  switch (partId) {
    case 'clarifier-1':
      geom = new THREE.CylinderGeometry(1.2, 1.2, 0.5, 32);
      break;
    case 'aeration-2':
      geom = new THREE.BoxGeometry(2, 0.15, 1.2);
      break;
    case 'uv-3':
      geom = new THREE.TorusGeometry(1.2, 0.35, 16, 48);
      break;
    case 'scrubber-4':
      geom = new THREE.ConeGeometry(0.9, 1.4, 4);
      break;
    default:
      geom = new THREE.BoxGeometry(1, 1, 1);
  }
  geom.scale(-1, 1, 1);
  geom.computeVertexNormals();
  const normals = geom.attributes.normal.array;
  for (let i = 0; i < normals.length; i++) normals[i] *= -1;
  geom.center();
  return geom;
}

function getPartColor(partId: string): number {
  return partId === 'aeration-2' ? WHITE : ACCENT_COLOR;
}

/** Place mesh so its bottom (after rotation) sits on the floor plane (FLOOR_Y), flush with the floor. */
function flushMeshToFloor(mesh: THREE.Mesh): void {
  mesh.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mesh);
  mesh.position.y = FLOOR_Y - box.min.y;
}

export interface MapWithModelProps {
  partId: string;
  className?: string;
}

export const MapWithModel: React.FC<MapWithModelProps> = ({ partId, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const partIdRef = useRef(partId);

  useEffect(() => {
    partIdRef.current = partId;
  }, [partId]);

  useEffect(() => {
    const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
    if (!token || !containerRef.current) return;

    mapboxgl.accessToken = token;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: JOB_SITE_CENTER,
      zoom: 15,
      pitch: 55,
      bearing: -20,
      attributionControl: false,
      dragPan: false,
      scrollZoom: false,
      touchZoomRotate: false,
      dragRotate: false,
    });

    mapRef.current = map;

    // Manual orbit: drag to rotate; auto-orbit resumes 3s after release
    let orbitPaused = false;
    let resumeOrbitTimeoutId: ReturnType<typeof setTimeout> | undefined;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragStartBearing = 0;
    let dragStartPitch = 0;
    let orbitCanvas: HTMLCanvasElement | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDragging = true;
      orbitPaused = true;
      if (resumeOrbitTimeoutId !== undefined) {
        clearTimeout(resumeOrbitTimeoutId);
        resumeOrbitTimeoutId = undefined;
      }
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartBearing = map.getBearing();
      dragStartPitch = map.getPitch();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - dragStartX;
      const deltaY = e.clientY - dragStartY;
      map.setBearing(dragStartBearing + deltaX * DRAG_BEARING_SENSITIVITY);
      const newPitch = dragStartPitch - deltaY * DRAG_PITCH_SENSITIVITY;
      map.setPitch(Math.max(PITCH_MIN, Math.min(PITCH_MAX, newPitch)));
    };
    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      resumeOrbitTimeoutId = setTimeout(() => {
        orbitPaused = false;
        resumeOrbitTimeoutId = undefined;
      }, ORBIT_RESUME_DELAY_MS);
    };

    const modelAsMercator = mapboxgl.MercatorCoordinate.fromLngLat(JOB_SITE_CENTER, 0);
    const metersToMercator = modelAsMercator.meterInMercatorCoordinateUnits();

    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;
    let renderer: THREE.WebGLRenderer;
    /** Pivot (empty) at camera lock location — parent for all loaded models */
    let pivot: THREE.Group;
    let floorMesh: THREE.Mesh | null = null;
    let floorStartTime = 0;
    let lastPartId: string | null = null;
    let orbitAnimationId: number | undefined;

    const customLayer: mapboxgl.CustomLayerInterface = {
      id: 'three-model-layer',
      type: 'custom',
      renderingMode: '3d',

      onAdd(map, gl) {
        const canvas = map.getCanvas();
        const width = canvas.width;
        const height = canvas.height;

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 10000);

        renderer = new THREE.WebGLRenderer({
          canvas,
          context: gl,
          antialias: true,
        });
        renderer.autoClear = false;

        const ambient = new THREE.AmbientLight(0xffffff, 0.4);
        scene.add(ambient);
        const dir = new THREE.DirectionalLight(0xffffff, 0.4);
        dir.position.set(10, 20, 10);
        scene.add(dir);
        const spot = new THREE.SpotLight(0xffffff, 2, 25, Math.PI / 6, 0.3, 1);
        spot.position.set(0, 5, 0);
        spot.target.position.set(0, 0, 0);
        scene.add(spot);
        scene.add(spot.target);
        ambient.layers.enable(LAYER_MODELS);
        dir.layers.enable(LAYER_MODELS);
        spot.layers.enable(LAYER_MODELS);

        // Empty (pivot) at map location — camera orbits this; models are children.
        // Scale pivot so 1 unit in geometry = MODEL_SCALE meters on map.
        pivot = new THREE.Group();
        pivot.position.set(0, 0, 0);
        pivot.scale.set(MODEL_SCALE, MODEL_SCALE, MODEL_SCALE);
        scene.add(pivot);

        const floorGeom = new THREE.CircleGeometry(FLOOR_RADIUS, 64);
        floorGeom.rotateZ(Math.PI / 2);
        const floorMat = new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 } },
          vertexShader: floorVertexShader,
          fragmentShader: floorFragmentShader,
          transparent: true,
          depthTest: true,
          depthWrite: true,
          side: THREE.DoubleSide,
        });
        floorMesh = new THREE.Mesh(floorGeom, floorMat);
        floorMesh.position.y = FLOOR_Y;
        floorMesh.layers.set(LAYER_FLOOR);
        floorMesh.userData.isFloor = true;
        pivot.add(floorMesh);
        floorStartTime = performance.now() / 1000;

        addModelForPart(partIdRef.current);
        lastPartId = partIdRef.current;

        // Orbit map camera around pivot; paused while user drags, resumes 3s after release
        let lastTime = performance.now();
        function orbitStep() {
          orbitAnimationId = requestAnimationFrame(orbitStep);
          if (orbitPaused) {
            lastTime = performance.now();
            return;
          }
          const now = performance.now();
          const dt = (now - lastTime) / 1000;
          lastTime = now;
          const currentBearing = map.getBearing();
          map.setBearing(currentBearing + dt * ORBIT_BEARING_SPEED);
        }
        orbitAnimationId = requestAnimationFrame(orbitStep);
      },

      render(gl, matrix) {
        const currentPartId = partIdRef.current;
        if (currentPartId !== lastPartId) {
          clearPivotChildren(pivot);
          addModelForPart(currentPartId);
          lastPartId = currentPartId;
        }
        if (floorMesh && floorMesh.material instanceof THREE.ShaderMaterial) {
          const elapsed = performance.now() / 1000 - floorStartTime;
          (floorMesh.material.uniforms.uTime as THREE.IUniform<number>).value =
            elapsed % FLOOR_LOOP_DURATION;
        }

        // Map matrix expects Mercator coords. Translate to model position, scale meters → Mercator.
        const translation = new THREE.Matrix4().makeTranslation(
          modelAsMercator.x,
          modelAsMercator.y,
          modelAsMercator.z
        );
        const scale = new THREE.Matrix4().scale(
          new THREE.Vector3(metersToMercator, -metersToMercator, metersToMercator)
        );
        const proj = new THREE.Matrix4().fromArray(matrix).multiply(translation).multiply(scale);
        camera.projectionMatrix.copy(proj);
        camera.projectionMatrixInverse.copy(proj).invert();

        renderer.resetState();
        // Clear depth so our layer draws on top of the map
        gl.clear(gl.DEPTH_BUFFER_BIT);
        // Pass 1: draw floor only (grid between map and models)
        camera.layers.set(LAYER_FLOOR);
        renderer.render(scene, camera);
        // Pass 2: draw models only (on top of grid, occluding where they sit)
        camera.layers.set(LAYER_MODELS);
        renderer.render(scene, camera);
        map.triggerRepaint();
      },
    };

    function addPlaceholderForPart(id: string) {
      const geometry = createPartGeometry(id);
      const material = new THREE.MeshLambertMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        depthTest: true,
        depthWrite: true,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.layers.set(LAYER_MODELS);
      mesh.rotation.x = Math.PI / 2;
      if (id === 'uv-3') mesh.rotation.z = Math.PI / 2;
      flushMeshToFloor(mesh);
      pivot.add(mesh);
    }

    function addModelForPart(id: string) {
      const part = TREATMENT_PARTS.find((p) => p.id === id);
      if (part?.modelPath) {
        loadModel(part.modelPath)
          .then((group) => {
            if (partIdRef.current !== id) return;
            if (id === 'clarifier-1' || id === 'aeration-2') group.rotation.x = Math.PI / 2;
            const scale = id === 'aeration-2' ? LOADED_MODEL_SCALE / 6 : LOADED_MODEL_SCALE;
            group.scale.setScalar(scale);
            group.layers.set(LAYER_MODELS);
            placeGroupOnFloor(group, FLOOR_Y);
            pivot.add(group);
          })
          .catch(() => {
            if (partIdRef.current !== id) return;
            addPlaceholderForPart(id);
          });
      } else {
        addPlaceholderForPart(id);
      }
    }

    function clearPivotChildren(group: THREE.Group) {
      const toRemove: THREE.Object3D[] = [];
      group.children.forEach((child) => {
        if ((child as THREE.Mesh & { userData?: { isFloor?: boolean } }).userData?.isFloor) return;
        toRemove.push(child);
      });
      toRemove.forEach((child) => {
        if (child instanceof THREE.Group) {
          disposeGroup(child);
        } else if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else if (child.material) {
            child.material.dispose();
          }
        }
        group.remove(child);
      });
    }

    map.on('load', () => {
      map.addLayer(customLayer);
      orbitCanvas = map.getCanvas();
      orbitCanvas.addEventListener('pointerdown', onPointerDown);
      orbitCanvas.addEventListener('pointermove', onPointerMove);
      orbitCanvas.addEventListener('pointerup', onPointerUp);
      orbitCanvas.addEventListener('pointerleave', onPointerUp);
      orbitCanvas.addEventListener('pointercancel', onPointerUp);
    });

    return () => {
      if (resumeOrbitTimeoutId !== undefined) clearTimeout(resumeOrbitTimeoutId);
      if (orbitCanvas) {
        orbitCanvas.removeEventListener('pointerdown', onPointerDown);
        orbitCanvas.removeEventListener('pointermove', onPointerMove);
        orbitCanvas.removeEventListener('pointerup', onPointerUp);
        orbitCanvas.removeEventListener('pointerleave', onPointerUp);
        orbitCanvas.removeEventListener('pointercancel', onPointerUp);
      }
      if (orbitAnimationId !== undefined) cancelAnimationFrame(orbitAnimationId);
      try {
        if (map.getLayer(customLayer.id)) map.removeLayer(customLayer.id);
      } catch (_) {}
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
  const hasToken = token && token !== 'your_mapbox_token_here';

  return (
    <div
      ref={containerRef}
      className={`mapbox-container w-full h-full min-h-[200px] border border-zinc-800 relative ${className}`}
      style={{ borderLeftWidth: '2px', borderLeftColor: '#FFC107' }}
    >
      {!hasToken && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/95 text-center p-8 z-20">
          <div className="max-w-sm space-y-2">
            <p className="text-juicy-yellow font-bold uppercase tracking-widest text-sm">Mapbox token required</p>
            <p className="text-zinc-400 text-xs">Add <code className="bg-zinc-800 px-1 rounded">VITE_MAPBOX_ACCESS_TOKEN</code> to <code className="bg-zinc-800 px-1 rounded">.env.local</code> to display the map.</p>
          </div>
        </div>
      )}
    </div>
  );
};
