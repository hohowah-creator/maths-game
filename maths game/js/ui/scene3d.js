import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MODS } from '../config/constants.js';

let renderer = null;
let active = null;

function makeRenderer() {
  if (renderer) return renderer;
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.className = 'scene3d-canvas';
  return renderer;
}

function gradientBackground(topColor, bottomColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, topColor);
  gradient.addColorStop(1, bottomColor);
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function disposeTree(root) {
  root.traverse(object => {
    if (object.geometry) object.geometry.dispose();
    if (object.material) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        for (const value of Object.values(material)) {
          if (value?.isTexture) value.dispose();
        }
        material.dispose();
      }
    }
  });
}

export function disposeActive() {
  if (!active) return;
  cancelAnimationFrame(active.frame);
  active.resizeObserver?.disconnect();
  active.controls?.dispose();
  active.handlers.forEach(([target, name, handler]) => target.removeEventListener(name, handler));
  disposeTree(active.scene);
  if (active.scene.background?.isTexture) active.scene.background.dispose();
  active.host.classList.remove('webgl-active');
  if (renderer?.domElement.parentElement === active.host) active.host.removeChild(renderer.domElement);
  active = null;
}

function begin(host, cameraPosition = [0, 9, 15], controls = true) {
  disposeActive();
  if (!host?.isConnected) return null;
  try {
    const shared = makeRenderer();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
    camera.position.set(...cameraPosition);
    camera.lookAt(0, 0, 0);
    shared.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(shared.domElement);
    const state = { host, scene, camera, renderer: shared, frame: 0, handlers: [], controls: null };
    active = state;
    if (controls) {
      state.controls = new OrbitControls(camera, shared.domElement);
      state.controls.enableDamping = true;
      state.controls.dampingFactor = 0.06;
    }
    const resize = () => {
      if (active !== state) return;
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      shared.setSize(width, height, false);
    };
    state.resizeObserver = new ResizeObserver(resize);
    state.resizeObserver.observe(host);
    resize();
    host.classList.add('webgl-active');
    return state;
  } catch {
    disposeActive();
    host.classList.remove('webgl-active');
    return null;
  }
}

function addLights(scene, colorValue = 0xffffff) {
  scene.add(new THREE.HemisphereLight(0xb9e8ff, 0x18234c, 2.1));
  const key = new THREE.DirectionalLight(colorValue, 3.2);
  key.position.set(-7, 12, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const rim = new THREE.PointLight(0x54d9ff, 45, 28);
  rim.position.set(7, 5, -5);
  scene.add(rim);
}

function addStars(scene, count = 500, extent = 48) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * extent;
    positions[i * 3 + 1] = Math.random() * extent * 0.7;
    positions[i * 3 + 2] = (Math.random() - 0.5) * extent;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const stars = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xb9d8ff, size: 0.11, transparent: true, opacity: 0.8, sizeAttenuation: true
  }));
  scene.add(stars);
  return stars;
}

function standard(colorValue, extra = {}) {
  return new THREE.MeshStandardMaterial({ color: colorValue, roughness: 0.68, metalness: 0.12, ...extra });
}

function mesh(geometry, material, parent, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function makeCrown(parent, tint = 0xffd34e) {
  const gold = standard(tint, { metalness: 0.82, roughness: 0.28, emissive: tint, emissiveIntensity: 0.22 });
  const crown = new THREE.Group();
  parent.add(crown);
  mesh(new THREE.CylinderGeometry(0.35, 0.48, 0.16, 7), gold, crown, [0, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const spike = mesh(new THREE.ConeGeometry(0.11, 0.34, 4), gold, crown,
      [(i - 2) * 0.16, 0.2, 0], [0, 0, (i - 2) * -0.12]);
    spike.rotation.z = (i - 2) * -0.16;
  }
  return crown;
}

function landmark(group, index, tint) {
  const accent = standard(tint, { metalness: 0.38, roughness: 0.32, emissive: tint, emissiveIntensity: 0.18 });
  const stone = standard(0xe4ddca);
  const crystal = standard(tint, { metalness: 0.3, roughness: 0.24, emissive: tint, emissiveIntensity: 0.3 });
  const tower = (x, z, height, material = stone, radius = 0.32) => {
    mesh(new THREE.CylinderGeometry(radius * 0.75, radius, height, 5), material, group, [x, 0.9 + height / 2, z]);
  };
  switch (index + 1) {
    case 1: {
      tower(0, 0, 1.4);
      const rotor = new THREE.Group();
      rotor.position.set(0, 2, 0.2);
      group.add(rotor);
      group.userData.rotor = rotor;
      mesh(new THREE.SphereGeometry(0.16, 6, 5), accent, rotor);
      for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.12, 0.85, 0.1), stone, rotor, [0, 0.48, 0], [0, 0, i * Math.PI / 2]);
      break;
    }
    case 2:
      tower(-0.4, 0, 1.4, stone);
      mesh(new THREE.BoxGeometry(0.32, 1.5, 0.1), crystal, group, [0.35, 1.45, 0.15]);
      break;
    case 3:
      mesh(new THREE.OctahedronGeometry(0.72, 0), crystal, group, [0, 1.65, 0]);
      mesh(new THREE.ConeGeometry(0.48, 1.2, 5), stone, group, [0, 0.9, 0]);
      break;
    case 4:
      for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.55, 0.2, 0.55), accent, group, [(i % 2) * 0.58 - 0.29, 1 + Math.floor(i / 2) * 0.24, 0]);
      break;
    case 5: {
      const compass = mesh(new THREE.ConeGeometry(0.56, 1.4, 4), accent, group, [0, 1.5, 0]);
      compass.rotation.z = Math.PI;
      mesh(new THREE.TorusGeometry(0.76, 0.07, 6, 8), stone, group, [0, 1.1, 0], [Math.PI / 2, 0, 0]);
      break;
    }
    case 6:
      for (let i = 0; i < 5; i++) {
        mesh(new THREE.ConeGeometry(0.38 - i * 0.035, 0.85, 5), i % 2 ? accent : stone, group, [(i - 2) * 0.48, 1.25, 0]);
      }
      break;
    case 7:
      mesh(new THREE.TorusGeometry(0.85, 0.12, 5, 9, Math.PI), accent, group, [0, 1.1, 0], [0, 0, Math.PI]);
      mesh(new THREE.BoxGeometry(1.7, 0.16, 0.5), stone, group, [0, 1.05, 0]);
      break;
    case 8:
      mesh(new THREE.ConeGeometry(0.75, 1.65, 5), accent, group, [0, 1.55, 0]);
      for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(0.16, 0.5, 4), crystal, group, [(i - 1) * 0.42, 0.9, 0.52]);
      break;
    case 9:
    case 14:
      for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.28, 0.55 + i * 0.28, 0.38), i % 2 ? accent : crystal, group, [(i - 1.5) * 0.43, 0.9 + (0.55 + i * 0.28) / 2, 0]);
      break;
    case 10:
      tower(0, 0, 1.5, stone, 0.62);
      mesh(new THREE.ConeGeometry(0.68, 0.55, 4), accent, group, [0, 2, 0]);
      break;
    case 11:
      mesh(new THREE.IcosahedronGeometry(0.7, 1), crystal, group, [0, 1.55, 0]);
      break;
    case 12:
      mesh(new THREE.TorusGeometry(0.7, 0.11, 6, 10), accent, group, [0, 1.2, 0], [Math.PI / 2, 0, 0]);
      break;
    case 13:
      for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.52, 0.15 + i * 0.12, 0.52), i % 2 ? stone : accent, group, [(i % 2) * 0.55 - 0.28, 1.05 + i * 0.11, Math.floor(i / 2) * 0.55 - 0.28]);
      break;
    default:
      tower(0, 0, 1, accent);
  }
}

function islandLabel(text, tint) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  context.fillStyle = 'rgba(7, 14, 43, .82)';
  context.beginPath();
  context.rect(4, 4, 504, 88);
  context.fill();
  context.strokeStyle = `#${new THREE.Color(tint).getHexString()}`;
  context.lineWidth = 5;
  context.stroke();
  context.fillStyle = '#fff';
  context.font = 'bold 38px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 256, 49, 470);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(3.2, 0.6, 1);
  return sprite;
}

export function mountMap(host, progress, lang, onSelect) {
  const state = begin(host, [0, 18, 26]);
  if (!state) return;
  const { scene, camera, renderer: shared } = state;
  scene.background = gradientBackground('#4b78b7', '#09163c');
  scene.fog = new THREE.Fog(0x09163c, 30, 65);
  addLights(scene, 0xffe6aa);
  addStars(scene, 350, 60);
  state.controls.target.set(0, 0, 0);
  state.controls.minPolarAngle = Math.PI * 0.16;
  state.controls.maxPolarAngle = Math.PI * 0.43;
  state.controls.minDistance = 13;
  state.controls.maxDistance = 38;
  state.controls.update();

  const seaGeometry = new THREE.PlaneGeometry(60, 60, 48, 48);
  seaGeometry.rotateX(-Math.PI / 2);
  const seaPosition = seaGeometry.attributes.position;
  const seaBase = seaPosition.array.slice();
  const sea = mesh(seaGeometry, new THREE.MeshStandardMaterial({
    color: 0x087ca5, roughness: 0.34, metalness: 0.32, transparent: true, opacity: 0.93
  }), scene);
  sea.receiveShadow = true;

  const islands = [];
  const radius = 10.2;
  MODS.forEach((module, index) => {
    const angle = (index / MODS.length) * Math.PI * 2;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const record = progress[module.id] || { c: 0, t: 0 };
    const accuracy = record.t ? record.c / record.t : 0;
    const mastered = record.c >= 8 && accuracy >= 0.8;
    const started = record.t > 0;
    const tint = mastered ? 0xfbbf24 : started ? module.c : 0x858b99;
    const baseMaterial = standard(started ? 0x627b50 : 0x555966);
    const grassMaterial = standard(started ? 0x56a66b : 0x727783, { roughness: 1 });
    const island = new THREE.Group();
    island.position.set(x, 0, z);
    island.userData.moduleId = module.id;
    scene.add(island);
    mesh(new THREE.CylinderGeometry(2.2, 2.75, 1.05, 7), baseMaterial, island, [0, 0.43, 0]);
    mesh(new THREE.CylinderGeometry(2.06, 2.15, 0.35, 7), grassMaterial, island, [0, 1.05, 0]);
    landmark(island, index, tint);
    const label = islandLabel(`${module.code} · ${module.topic[lang] || module.topic.zh}`, tint);
    label.position.set(0, 3.25, 0);
    island.add(label);
    const hoverRing = mesh(new THREE.TorusGeometry(2.5, 0.07, 5, 24), standard(tint, {
      emissive: tint, emissiveIntensity: 0.5, transparent: true, opacity: 0.75
    }), island, [0, 1.16, 0], [Math.PI / 2, 0, 0]);
    hoverRing.visible = false;
    if (started && !mastered) {
      const marker = mesh(new THREE.OctahedronGeometry(0.18, 0), standard(tint, {
        emissive: tint, emissiveIntensity: 1.1
      }), island, [0, 3.8, 0]);
      island.userData.marker = marker;
    }
    if (!started) {
      const mist = new THREE.Group();
      island.add(mist);
      const fogMaterial = new THREE.MeshBasicMaterial({
        color: 0xb1b7c5, transparent: true, opacity: 0.2, depthWrite: false
      });
      for (let i = 0; i < 8; i++) {
        const theta = (i / 8) * Math.PI * 2;
        const puff = mesh(
          new THREE.SphereGeometry(0.36 + (i % 3) * 0.08, 6, 4),
          fogMaterial,
          mist,
          [Math.cos(theta) * 2.25, 1.45 + (i % 2) * 0.15, Math.sin(theta) * 2.25]
        );
        puff.castShadow = false;
      }
      island.userData.mist = mist;
    }
    if (mastered) {
      const halo = mesh(new THREE.TorusGeometry(2.8, 0.08, 7, 28), standard(0xffd448, {
        emissive: 0xffc928, emissiveIntensity: 0.8
      }), island, [0, 1.45, 0], [Math.PI / 2, 0, 0]);
      island.userData.halo = halo;
      island.userData.crown = makeCrown(island, 0xffd448);
      island.userData.crown.position.set(0, 3.9, 0);
      const particles = new THREE.BufferGeometry();
      const points = new Float32Array(24 * 3);
      for (let i = 0; i < 24; i++) {
        points[i * 3] = (Math.random() - 0.5) * 4;
        points[i * 3 + 1] = Math.random() * 3.4 + 0.6;
        points[i * 3 + 2] = (Math.random() - 0.5) * 4;
      }
      particles.setAttribute('position', new THREE.BufferAttribute(points, 3));
      const stars = new THREE.Points(particles, new THREE.PointsMaterial({ color: 0xffdf6b, size: 0.11 }));
      island.add(stars);
      island.userData.particles = stars;
      island.userData.particleBase = points.slice();
    }
    islands.push(island);
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const handlers = state.handlers;
  let hovered = null;
  let focusMotion = null;
  let focusStarted = false;
  let pointerDown = null;
  let dragged = false;
  const getIsland = event => {
    const rect = shared.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(islands, true);
    return hits.find(hit => hit.object.parent?.userData.moduleId || hit.object.userData.moduleId)?.object;
  };
  const findRoot = object => {
    while (object && !object.userData.moduleId) object = object.parent;
    return object || null;
  };
  const move = event => {
    if (pointerDown && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 8) {
      dragged = true;
    }
    hovered = findRoot(getIsland(event));
    islands.forEach(island => {
      const ring = island.children.find(child => child.geometry?.type === 'TorusGeometry' && child.geometry.parameters?.radius === 2.5);
      if (ring) ring.visible = island === hovered;
    });
    shared.domElement.style.cursor = hovered ? 'pointer' : 'grab';
  };
  const pointerStart = event => {
    pointerDown = { x: event.clientX, y: event.clientY };
    dragged = false;
  };
  const pointerEnd = event => {
    if (pointerDown && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 8) {
      dragged = true;
    }
    pointerDown = null;
  };
  const pointerCancel = () => {
    pointerDown = null;
    dragged = false;
  };
  const click = event => {
    if (dragged) {
      dragged = false;
      return;
    }
    const found = findRoot(getIsland(event));
    if (!found || focusStarted) return;
    focusStarted = true;
    const target = new THREE.Vector3(found.position.x, 1, found.position.z);
    focusMotion = {
      started: performance.now(),
      fromPosition: camera.position.clone(),
      toPosition: new THREE.Vector3(found.position.x + 5.2, 8.5, found.position.z + 7.2),
      fromTarget: state.controls.target.clone(),
      toTarget: target,
      moduleId: found.userData.moduleId
    };
    state.controls.enabled = false;
  };
  shared.domElement.addEventListener('pointerdown', pointerStart);
  shared.domElement.addEventListener('pointerup', pointerEnd);
  shared.domElement.addEventListener('pointercancel', pointerCancel);
  shared.domElement.addEventListener('pointermove', move);
  shared.domElement.addEventListener('click', click);
  handlers.push(
    [shared.domElement, 'pointerdown', pointerStart],
    [shared.domElement, 'pointerup', pointerEnd],
    [shared.domElement, 'pointercancel', pointerCancel],
    [shared.domElement, 'pointermove', move],
    [shared.domElement, 'click', click]
  );

  const clock = new THREE.Clock();
  const animate = () => {
    if (active !== state) return;
    const time = clock.getElapsedTime();
    if (focusMotion) {
      const progress = Math.min(1, (performance.now() - focusMotion.started) / 650);
      const eased = 1 - (1 - progress) ** 3;
      camera.position.lerpVectors(focusMotion.fromPosition, focusMotion.toPosition, eased);
      state.controls.target.lerpVectors(focusMotion.fromTarget, focusMotion.toTarget, eased);
      if (progress === 1) {
        const selected = focusMotion.moduleId;
        focusMotion = null;
        onSelect(selected);
      }
    }
    for (let i = 0; i < seaPosition.count; i++) {
      const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
      seaPosition.array[i * 3 + 1] = Math.sin(x * 0.34 + time * 0.8) * 0.11 + Math.cos(z * 0.27 - time * 0.6) * 0.08;
    }
    seaPosition.needsUpdate = true;
    seaGeometry.computeVertexNormals();
    islands.forEach(island => {
      island.children.forEach(child => {
        if (child.userData.moduleId) child.rotation.y += 0.001;
      });
      if (island.userData.marker) {
        island.userData.marker.position.y = 3.65 + Math.sin(time * 2 + island.position.x) * 0.16;
        island.userData.marker.rotation.y = time * 0.8;
      }
      if (island.userData.mist) island.userData.mist.rotation.y = time * 0.12;
      if (island.userData.rotor) island.userData.rotor.rotation.z = time * 0.8;
      if (island.userData.halo) island.userData.halo.rotation.z = time * 0.18;
      if (island.userData.crown) island.userData.crown.rotation.y = Math.sin(time) * 0.08;
      if (island.userData.particles) {
        const positions = island.userData.particles.geometry.attributes.position;
        const base = island.userData.particleBase;
        for (let i = 0; i < positions.count; i++) {
          positions.array[i * 3 + 1] = base[i * 3 + 1] + ((time * 0.45 + i * 0.17) % 2.2);
        }
        positions.needsUpdate = true;
      }
    });
    state.controls.update();
    shared.render(scene, camera);
    state.frame = requestAnimationFrame(animate);
  };
  animate();
}

function makeBoss(id, tint) {
  const root = new THREE.Group();
  const bId = Math.max(1, Math.min(10, Number(id) || 1));
  const bodyMat = standard(tint, { metalness: 0.35, roughness: 0.42, emissive: tint, emissiveIntensity: 0.14 });
  const darkMat = standard(0x1e1b4b, { metalness: 0.5, roughness: 0.38 });
  const slateMat = standard(0x334155, { metalness: 0.55, roughness: 0.35 });
  const outlineMat = standard(0x0f172a, { metalness: 0.2, roughness: 0.7 });
  const glowColor = bId >= 8 ? 0xfef08a : 0xfde047;
  const eyeMat = new THREE.MeshBasicMaterial({ color: glowColor });
  const redEyeMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const addBlock = (w, h, d, mat, pos, rot) => mesh(box(w, h, d), mat, root, pos, rot);

  if (bId === 1) {
    // #1 Wind & Tide Colossus: Twin-wheeled stone golem
    addBlock(1.45, 1.55, 1.25, outlineMat, [0, 1.25, 0]);
    addBlock(1.25, 1.35, 1.3, slateMat, [0, 1.25, 0]);
    addBlock(1.1, 0.75, 1.15, bodyMat, [0, 2.2, 0]); // square head
    addBlock(0.32, 0.22, 0.2, eyeMat, [-0.26, 2.25, 0.58]);
    addBlock(0.32, 0.22, 0.2, eyeMat, [0.26, 2.25, 0.58]);
    const wheels = new THREE.Group();
    for (const side of [-1, 1]) {
      mesh(box(0.34, 1.85, 0.52), outlineMat, wheels, [side * 1.15, 1.25, 0]);
      mesh(box(0.38, 0.52, 1.85), outlineMat, wheels, [side * 1.15, 1.25, 0]);
      mesh(box(0.4, 1.45, 0.36), bodyMat, wheels, [side * 1.15, 1.25, 0]);
      mesh(box(0.4, 0.36, 1.45), bodyMat, wheels, [side * 1.15, 1.25, 0]);
    }
    root.add(wheels);
    root.userData.spinGroup = wheels;
  } else if (bId === 2) {
    // #2 Emerald Waterwheel Lord: Armored sea-lord with huge spinning back waterwheel
    addBlock(1.5, 1.75, 1.1, outlineMat, [0, 1.2, 0]);
    addBlock(1.3, 1.55, 1.15, bodyMat, [0, 1.2, 0]);
    addBlock(0.9, 0.9, 0.95, darkMat, [0, 2.15, 0.05]);
    addBlock(0.28, 0.2, 0.2, eyeMat, [-0.24, 2.15, 0.5]);
    addBlock(0.28, 0.2, 0.2, eyeMat, [0.24, 2.15, 0.5]);
    addBlock(0.22, 0.75, 0.22, eyeMat, [0, 2.85, 0]); // trident center
    addBlock(0.2, 0.5, 0.2, eyeMat, [-0.38, 2.75, 0]);
    addBlock(0.2, 0.5, 0.2, eyeMat, [0.38, 2.75, 0]);
    const backWheel = new THREE.Group();
    backWheel.position.set(0, 1.45, -0.78);
    for (let i = 0; i < 4; i++) {
      mesh(box(0.35, 2.5, 0.25), bodyMat, backWheel, [0, 0, 0], [0, 0, (i * Math.PI) / 4]);
    }
    mesh(box(0.7, 0.7, 0.35), eyeMat, backWheel, [0, 0, 0]);
    root.add(backWheel);
    root.userData.wings = backWheel;
  } else if (bId === 3) {
    // #3 Prism Morph Golem: Tall stepped crystal monolith with cyclops eye & orbit shards
    addBlock(1.5, 0.75, 1.5, outlineMat, [0, 0.65, 0]);
    addBlock(1.25, 0.95, 1.25, bodyMat, [0, 1.35, 0]);
    addBlock(0.9, 0.85, 0.9, darkMat, [0, 2.1, 0]);
    addBlock(0.45, 0.6, 0.45, eyeMat, [0, 2.75, 0]); // crystal spire
    addBlock(0.56, 0.36, 0.25, eyeMat, [0, 1.4, 0.65]); // big cyclops eye
    const shards = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      mesh(box(0.38, 0.65, 0.38), bodyMat, shards, [Math.cos(a) * 1.45, 1.45, Math.sin(a) * 1.45]);
    }
    root.add(shards);
    root.userData.wings = shards;
  } else if (bId === 4) {
    // #4 Tangram Matrix Mecha: Broad heavy robot with shoulder cannons & glowing visor
    addBlock(1.9, 1.5, 1.3, outlineMat, [0, 1.2, 0]);
    addBlock(1.7, 1.3, 1.35, slateMat, [0, 1.2, 0]);
    addBlock(1.15, 0.36, 0.22, redEyeMat, [0, 1.48, 0.66]); // visor slit
    addBlock(0.7, 0.6, 0.7, bodyMat, [0, 2.15, 0]); // mech head
    addBlock(0.14, 0.6, 0.14, eyeMat, [0.25, 2.65, 0]); // antenna
    for (const side of [-1, 1]) {
      addBlock(0.75, 0.75, 1.35, bodyMat, [side * 1.32, 1.75, 0.2]); // shoulder cannons
      addBlock(0.42, 0.42, 0.25, eyeMat, [side * 1.32, 1.75, 0.9]);
      addBlock(0.65, 0.6, 0.9, darkMat, [side * 0.58, 0.18, 0.05]); // heavy feet
    }
  } else if (bId === 5) {
    // #5 Twin-Factor Hydra: Central dragon-serpent body + 2 flanking side heads
    addBlock(1.5, 1.1, 1.6, bodyMat, [0, 0.75, -0.1]);
    // 3 Hydra Necks + Heads
    for (const [hx, hy, hz, hScale] of [[0, 2.25, 0.25, 1], [-1.05, 1.75, 0.35, 0.8], [1.05, 1.75, 0.35, 0.8]]) {
      addBlock(0.48 * hScale, 1.05, 0.48 * hScale, darkMat, [hx * 0.72, hy - 0.55, 0.1]);
      addBlock(0.86 * hScale, 0.7 * hScale, 0.92 * hScale, bodyMat, [hx, hy, hz]);
      addBlock(0.22 * hScale, 0.18 * hScale, 0.2, eyeMat, [hx - 0.2 * hScale, hy + 0.08, hz + 0.44 * hScale]);
      addBlock(0.22 * hScale, 0.18 * hScale, 0.2, eyeMat, [hx + 0.2 * hScale, hy + 0.08, hz + 0.44 * hScale]);
    }
  } else if (bId === 6) {
    // #6 Starbridge Number Weaver: Floating hooded astro-mage with pointed wizard hat
    addBlock(1.4, 1.5, 1.2, darkMat, [0, 1.0, 0]); // robe
    addBlock(0.95, 0.85, 0.95, outlineMat, [0, 1.95, 0]); // hood
    addBlock(0.24, 0.22, 0.2, eyeMat, [-0.22, 1.95, 0.48]);
    addBlock(0.24, 0.22, 0.2, eyeMat, [0.22, 1.95, 0.48]);
    addBlock(1.9, 0.22, 1.9, bodyMat, [0, 2.42, 0]); // wizard hat brim
    addBlock(1.05, 0.6, 1.05, bodyMat, [0, 2.8, 0]);
    addBlock(0.55, 0.65, 0.55, eyeMat, [0, 3.35, 0]); // hat tip
    const stars = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      mesh(box(0.32, 0.32, 0.32), eyeMat, stars, [Math.cos(a) * 1.45, 1.35, Math.sin(a) * 1.45]);
    }
    root.add(stars);
    root.userData.wings = stars;
  } else if (bId === 7) {
    // #7 Neon Chrono Sphinx: Crouching lion body, Nemes headdress & front paws
    addBlock(1.45, 0.95, 2.1, bodyMat, [0, 0.72, -0.2]); // lion torso
    addBlock(1.05, 1.0, 1.0, darkMat, [0, 1.65, 0.55]); // pharaoh head
    addBlock(1.65, 1.15, 0.45, bodyMat, [0, 1.65, 0.35]); // Nemes headdress wings
    addBlock(0.24, 0.2, 0.2, eyeMat, [-0.24, 1.72, 1.05]);
    addBlock(0.24, 0.2, 0.2, eyeMat, [0.24, 1.72, 1.05]);
    addBlock(0.3, 0.36, 0.25, eyeMat, [0, 2.25, 0.9]); // uraeus crest
    for (const side of [-1, 1]) {
      addBlock(0.45, 0.42, 1.1, slateMat, [side * 0.5, 0.25, 0.9]); // front paws
    }
  } else if (bId === 8) {
    // #8 Temple Law Hierophant: Tall crowned priest with 4 angelic-shadow wings
    addBlock(1.3, 1.95, 1.05, bodyMat, [0, 1.2, 0]);
    addBlock(0.95, 0.8, 0.95, darkMat, [0, 2.25, 0]);
    addBlock(1.1, 0.65, 0.85, eyeMat, [0, 2.9, 0]); // tall golden mitre crown
    addBlock(0.24, 0.2, 0.2, eyeMat, [-0.22, 2.25, 0.48]);
    addBlock(0.24, 0.2, 0.2, eyeMat, [0.22, 2.25, 0.48]);
    const wings = new THREE.Group();
    for (const side of [-1, 1]) {
      mesh(box(1.15, 0.45, 0.2), eyeMat, wings, [side * 1.4, 2.05, -0.3], [0, 0, side * 0.35]);
      mesh(box(1.0, 0.42, 0.2), bodyMat, wings, [side * 1.25, 1.35, -0.3], [0, 0, side * -0.2]);
    }
    root.add(wings);
    root.userData.wings = wings;
  } else if (bId === 9) {
    // #9 Chaos Astral Inquisitor: Diamond core + 4 diagonal X-blades
    addBlock(1.25, 1.75, 1.25, darkMat, [0, 1.45, 0]);
    addBlock(0.55, 0.55, 0.25, eyeMat, [0, 1.55, 0.65]); // central astral eye
    addBlock(0.32, 0.68, 0.32, bodyMat, [-0.5, 2.5, 0]);
    addBlock(0.32, 0.68, 0.32, bodyMat, [0.5, 2.5, 0]);
    const xWings = new THREE.Group();
    for (const [sx, sy, rot] of [[-1, 1, 0.6], [1, 1, -0.6], [-1, -1, -0.6], [1, -1, 0.6]]) {
      mesh(box(1.25, 0.36, 0.24), bodyMat, xWings, [sx * 1.35, 1.45 + sy * 0.72, -0.2], [0, 0, rot]);
    }
    root.add(xWings);
    root.userData.wings = xWings;
  } else {
    // #10 Eclipse Void Dragon King: Projecting dragon snout, golden crown, huge bat wings & tail
    addBlock(1.65, 1.55, 1.35, outlineMat, [0, 1.15, 0]);
    addBlock(1.45, 1.35, 1.4, darkMat, [0, 1.15, 0]);
    addBlock(0.55, 0.45, 0.25, eyeMat, [0, 1.15, 0.72]); // chest core
    // Dragon Head + Projecting Snout + Crown
    addBlock(1.1, 0.88, 1.25, bodyMat, [0, 2.25, 0.25]);
    addBlock(0.78, 0.52, 0.8, darkMat, [0, 2.08, 0.95]); // dragon snout
    addBlock(0.25, 0.22, 0.2, eyeMat, [-0.36, 2.38, 0.82]);
    addBlock(0.25, 0.22, 0.2, eyeMat, [0.36, 2.38, 0.82]);
    addBlock(1.05, 0.42, 0.8, eyeMat, [0, 2.86, 0.2]); // dragon king crown
    // Tail
    addBlock(0.55, 0.55, 1.2, bodyMat, [0, 0.55, -1.05]);
    // Massive Dragon Wings
    const wings = new THREE.Group();
    for (const side of [-1, 1]) {
      mesh(box(1.35, 1.25, 0.24), outlineMat, wings, [side * 1.65, 1.72, -0.3], [0, 0, side * 0.22]);
      mesh(box(1.15, 1.0, 0.28), bodyMat, wings, [side * 1.68, 1.72, -0.3], [0, 0, side * 0.22]);
      mesh(box(0.45, 0.45, 0.3), eyeMat, wings, [side * 2.15, 2.25, -0.3]);
    }
    root.add(wings);
    root.userData.wings = wings;
  }

  const ring = mesh(new THREE.TorusGeometry(1.95, 0.055, 6, 32), standard(tint, {
    emissive: tint, emissiveIntensity: 0.75, transparent: true, opacity: 0.72
  }), root, [0, 0.12, 0], [Math.PI / 2, 0, 0]);
  root.userData.bodyMat = bodyMat;
  root.userData.ring = ring;
  return root;
}

export function mountBossArena(host, boss, getBattleState) {
  const state = begin(host, [0, 4.5, 11], false);
  if (!state) return;
  const { scene, camera, renderer: shared } = state;
  scene.background = gradientBackground('#251842', '#080b20');
  scene.fog = new THREE.Fog(0x090b20, 15, 45);
  addLights(scene, 0xffc5d0);
  addStars(scene, 600, 42);
  const floor = mesh(new THREE.CylinderGeometry(5.5, 5.9, 0.45, 12), standard(0x211c47, {
    metalness: 0.7, roughness: 0.26, emissive: boss.c, emissiveIntensity: 0.12
  }), scene, [0, -0.55, 0]);
  floor.receiveShadow = true;
  for (let i = 0; i < 3; i++) {
    mesh(new THREE.TorusGeometry(3 + i * 0.8, 0.045, 5, 40), standard(i ? 0x49477a : boss.c, {
      emissive: i ? 0x433d83 : boss.c, emissiveIntensity: 0.7
    }), scene, [0, -0.29 + i * 0.015, 0], [Math.PI / 2, 0, 0]);
  }
  const bossRoot = makeBoss(boss.id, boss.c);
  const baseColor = new THREE.Color(boss.c);
  const chargeColor = new THREE.Color(boss.id % 2 ? 0xa82cff : 0xff244f);
  const hitColor = new THREE.Color(0xff5e78);
  scene.add(bossRoot);
  const pointer = { down: false, x: 0 };
  const dragStart = event => {
    pointer.down = true;
    pointer.x = event.clientX;
    shared.domElement.setPointerCapture?.(event.pointerId);
  };
  const dragMove = event => {
    if (!pointer.down) return;
    bossRoot.rotation.y += (event.clientX - pointer.x) * 0.012;
    pointer.x = event.clientX;
  };
  const dragEnd = () => { pointer.down = false; };
  shared.domElement.addEventListener('pointerdown', dragStart);
  shared.domElement.addEventListener('pointermove', dragMove);
  shared.domElement.addEventListener('pointerup', dragEnd);
  shared.domElement.addEventListener('pointercancel', dragEnd);
  state.handlers.push(
    [shared.domElement, 'pointerdown', dragStart],
    [shared.domElement, 'pointermove', dragMove],
    [shared.domElement, 'pointerup', dragEnd],
    [shared.domElement, 'pointercancel', dragEnd]
  );
  const bossLight = new THREE.PointLight(boss.c, 24, 13);
  bossLight.position.set(0, 2.3, 0.2);
  scene.add(bossLight);
  const particleCount = 100;
  const particleGeometry = new THREE.BufferGeometry();
  const particlePositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    particlePositions[i * 3] = Math.cos(angle) * (4 + Math.random() * 7);
    particlePositions[i * 3 + 1] = Math.random() * 8 - 1;
    particlePositions[i * 3 + 2] = Math.sin(angle) * (4 + Math.random() * 7);
  }
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({ color: boss.c, size: 0.09, transparent: true, opacity: 0.85 }));
  scene.add(particles);
  const clock = new THREE.Clock();
  let prevPhase = '';
  const animate = () => {
    if (active !== state) return;
    const time = clock.getElapsedTime();
    const battle = getBattleState();
    const phase = battle?.over && battle.win ? 'defeat'
      : battle?.animB === 'anim-lunge-l' ? 'attack'
        : battle?.animB === 'anim-hit' ? 'hit'
          : battle?.chg > 0 && !battle?.paused && !battle?.ans ? 'charging' : 'idle';
    if (phase !== prevPhase) {
      prevPhase = phase;
      if (phase === 'attack') state.shakeUntil = performance.now() + 260;
      if (phase === 'hit') state.hitUntil = performance.now() + 320;
      if (phase === 'defeat') state.defeatAt = time;
    }
    const charge = Math.max(0, Math.min(1, (battle?.chg || 0) / 100));
    bossRoot.position.y = phase === 'defeat' ? Math.max(-3, -(time - (state.defeatAt || time)) * 1.5) : 0.16 + Math.sin(time * 1.65) * 0.17;
    bossRoot.rotation.y += phase === 'charging' ? 0.018 + charge * 0.09 : 0.004;
    bossRoot.rotation.z = phase === 'attack' ? Math.sin(time * 40) * 0.07 : phase === 'hit' ? Math.sin(time * 50) * 0.09 : 0;
    const attackOffset = phase === 'attack' ? Math.sin(Math.min(1, (performance.now() - (state.shakeUntil - 260)) / 260) * Math.PI) * 2.1 : 0;
    bossRoot.position.x = attackOffset;
    bossRoot.scale.setScalar(phase === 'defeat' ? Math.max(0.05, 1 - (time - (state.defeatAt || time)) * 0.65) : 1 + charge * 0.08);
    bossRoot.userData.ring.rotation.z = time * (0.25 + charge);
    bossRoot.userData.bodyMat.emissiveIntensity = phase === 'charging' ? 0.2 + charge * 1.9 : phase === 'hit' ? 1.8 : 0.16;
    bossRoot.userData.bodyMat.color.copy(baseColor);
    if (phase === 'charging') bossRoot.userData.bodyMat.emissive.copy(chargeColor);
    else bossRoot.userData.bodyMat.emissive.copy(baseColor);
    if (phase === 'hit') {
      const pulse = (1 + Math.sin(time * 10)) * 0.375;
      bossRoot.userData.bodyMat.color.lerp(hitColor, pulse);
    }
    bossLight.intensity = phase === 'charging' ? 24 + charge * 100 : phase === 'hit' ? 100 : 24;
    bossLight.color.copy(phase === 'charging' ? chargeColor : baseColor);
    particles.rotation.y = time * 0.025;
    if (phase === 'defeat') particles.scale.setScalar(1 + Math.max(0, time - (state.defeatAt || time)) * 2.5);
    const shake = performance.now() < (state.shakeUntil || 0);
    camera.position.x = shake ? Math.sin(time * 68) * 0.17 : 0;
    camera.position.y = 4.5 + (shake ? Math.cos(time * 59) * 0.12 : 0);
    shared.render(scene, camera);
    state.frame = requestAnimationFrame(animate);
  };
  animate();
}

export function mountBossPreview(host, boss) {
  const state = begin(host, [0, 3.6, 8.6], true);
  if (!state) return;
  const { scene, camera, renderer: shared, controls } = state;
  scene.background = gradientBackground('#5fa3dc', '#184b68');
  addLights(scene, 0xfff5db);
  if (controls) {
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.target.set(0, 1.15, 0);
    controls.update();
  }

  // Sunlit 2.5D floating pixel-RPG island pedestal
  const islandGroup = new THREE.Group();
  mesh(new THREE.BoxGeometry(5.6, 0.55, 5.6), standard(0xf3d184, { roughness: 0.85, metalness: 0.05 }), islandGroup, [0, -0.58, 0]);
  mesh(new THREE.BoxGeometry(5.0, 0.36, 5.0), standard(0x52c45e, { roughness: 0.8, metalness: 0.05 }), islandGroup, [0, -0.22, 0]);
  mesh(new THREE.BoxGeometry(3.3, 0.22, 3.3), standard(0xe2d7c5, { roughness: 0.7, metalness: 0.08 }), islandGroup, [0, -0.02, 0]);
  // Decorative pixel clouds around horizon
  for (const [cx, cy, cz, sx] of [[-5.4, 2.2, -3.5, 1.8], [5.2, 2.6, -4.2, 2.1], [-2.5, 3.4, -5.8, 1.5], [3.1, 1.8, -3.2, 1.4]]) {
    mesh(new THREE.BoxGeometry(sx, 0.55, 0.9), standard(0xffffff, { roughness: 0.9, emissive: 0xe0f2fe, emissiveIntensity: 0.2 }), scene, [cx, cy, cz]);
  }
  scene.add(islandGroup);

  const bossRoot = makeBoss(boss.id, boss.c);
  scene.add(bossRoot);
  const clock = new THREE.Clock();
  const animate = () => {
    if (active !== state) return;
    const t = clock.getElapsedTime();
    bossRoot.position.y = 0.14 + Math.sin(t * 2.1) * 0.14;
    bossRoot.rotation.y += 0.007;
    if (bossRoot.userData.spinGroup) bossRoot.userData.spinGroup.children.forEach(w => { w.rotation.x = t * 1.6; });
    if (bossRoot.userData.wings) {
      if (boss.id === 2) bossRoot.userData.wings.rotation.z = t * 1.4;
      else if (boss.id === 3 || boss.id === 6) bossRoot.userData.wings.rotation.y = t * 1.2;
      else bossRoot.userData.wings.position.y = Math.sin(t * 4) * 0.08;
    }
    if (bossRoot.userData.ring) bossRoot.userData.ring.rotation.z = t * 0.45;
    controls?.update();
    shared.render(scene, camera);
    state.frame = requestAnimationFrame(animate);
  };
  animate();
}

function makeGear(category, tier) {
  const root = new THREE.Group();
  const categoryIndex = ['weapon', 'cape', 'pet'].indexOf(category);
  const gearIndex = categoryIndex * 10 + tier;
  const tint = new THREE.Color().setHSL((0.08 + gearIndex * 0.61803398875) % 1, 0.78, 0.58);
  const metal = standard(tint, { metalness: 0.86, roughness: 0.22, emissive: tint, emissiveIntensity: 0.3 });
  const trim = standard(new THREE.Color().copy(tint).offsetHSL(0.12, -0.12, 0.2), {
    metalness: 0.9, roughness: 0.2, emissive: tint, emissiveIntensity: 0.18
  });
  const dark = standard(0x20233e, { metalness: 0.75, roughness: 0.3 });
  if (category === 'weapon') {
    const shaftLength = 0.9 + (tier % 4) * 0.16 + (tier === 4 || tier === 5 ? 0.45 : 0);
    const bladeLength = [0.72, 0.58, 0.8, 1.05, 0.74, 0.82, 1.28, 0.68, 1.35, 1.48][tier];
    const bladeWidth = [0.22, 0.3, 0.18, 0.3, 0.2, 0.28, 0.44, 0.25, 0.36, 0.46][tier];
    mesh(new THREE.CylinderGeometry(0.065, 0.095, shaftLength, 6), dark, root, [0, -0.2, 0]);
    mesh(new THREE.OctahedronGeometry(0.13 + tier * 0.012, 0), trim, root, [0, shaftLength / 2 - 0.04, 0]);
    mesh(new THREE.BoxGeometry(0.3 + (tier % 3) * 0.12, 0.1, 0.13), trim, root, [0, -shaftLength / 2 + 0.12, 0]);
    const blade = mesh(new THREE.ConeGeometry(bladeWidth, bladeLength, 4 + tier % 4), metal, root,
      [0, shaftLength / 2 + bladeLength / 2 - 0.08, 0]);
    blade.rotation.z = Math.PI;
    if (tier === 0) {
      mesh(new THREE.SphereGeometry(0.3, 7, 5), metal, root, [0, shaftLength / 2 + 0.24, 0]);
      for (const side of [-1, 1]) mesh(new THREE.ConeGeometry(0.1, 0.38, 4), trim, root, [side * 0.22, shaftLength / 2 + 0.39, 0]);
    } else if (tier === 1) {
      mesh(new THREE.DodecahedronGeometry(0.32, 0), metal, root, [0, shaftLength / 2 + 0.16, 0]);
    } else if (tier === 5) {
      for (const side of [-1, 1]) {
        const crescent = mesh(new THREE.ConeGeometry(0.24, 0.72, 4), trim, root, [side * 0.35, 0.25, 0]);
        crescent.rotation.z = side * -Math.PI / 2;
      }
    } else if (tier === 7) {
      mesh(new THREE.SphereGeometry(0.3, 7, 5), metal, root, [0, shaftLength / 2 + 0.15, 0]);
      mesh(new THREE.TorusGeometry(0.42, 0.055, 5, 9), trim, root, [0, shaftLength / 2 + 0.15, 0], [Math.PI / 2, 0, 0]);
    } else if (tier >= 8) {
      for (const side of [-1, 1]) {
        const wing = mesh(new THREE.OctahedronGeometry(0.3 + (tier - 8) * 0.1, 0), trim, root, [side * (bladeWidth + 0.18), 0.75, 0]);
        wing.rotation.z = side * -0.4;
      }
    } else {
      mesh(new THREE.OctahedronGeometry(0.14 + (tier % 3) * 0.06, 0), trim, root, [0, shaftLength / 2 + bladeLength - 0.16, 0]);
    }
  } else if (category === 'cape') {
    const capeHeight = 1.15 + tier * 0.09;
    const capeWidth = 0.56 + tier * 0.065;
    mesh(new THREE.CylinderGeometry(0.12 + (tier % 3) * 0.05, capeWidth, capeHeight, 4 + tier % 6, 1, true),
      metal, root, [0, 0, 0], [0.18, 0, 0]);
    mesh(new THREE.TorusGeometry(0.34 + (tier % 4) * 0.08, 0.065, 5, 8 + tier), trim, root, [0, capeHeight / 2 - 0.05, 0]);
    const hemCount = 3 + tier % 5;
    for (let i = 0; i < hemCount; i++) {
      const x = (i / (hemCount - 1) - 0.5) * capeWidth * 1.6;
      mesh(tier % 2 ? new THREE.ConeGeometry(0.12, 0.3 + (i % 2) * 0.12, 4) : new THREE.OctahedronGeometry(0.12, 0),
        trim, root, [x, -capeHeight / 2, 0.02]);
    }
    mesh(tier % 2 ? new THREE.OctahedronGeometry(0.25, 0) : new THREE.SphereGeometry(0.22, 6, 5),
      trim, root, [0, 0.24, 0.1]);
  } else {
    const petGeometry = [
      new THREE.SphereGeometry(0.52, 7, 5),
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.IcosahedronGeometry(0.58, 0),
      new THREE.DodecahedronGeometry(0.58, 0),
      new THREE.ConeGeometry(0.55, 1.05, 5),
      new THREE.TetrahedronGeometry(0.74, 0),
      new THREE.IcosahedronGeometry(0.62, 1),
      new THREE.OctahedronGeometry(0.7, 1),
      new THREE.DodecahedronGeometry(0.7, 1),
      new THREE.SphereGeometry(0.67, 9, 6)
    ][tier];
    mesh(petGeometry, metal, root);
    mesh(new THREE.SphereGeometry(0.26, 7, 5), trim, root, [0, -0.17, 0.42]);
    for (const side of [-1, 1]) {
      mesh(new THREE.SphereGeometry(0.075, 6, 5), dark, root, [side * 0.2, 0.18, 0.52]);
      const ear = mesh(new THREE.ConeGeometry(0.16 + (tier % 3) * 0.07, 0.38 + tier % 4 * 0.08, 4), metal, root,
        [side * 0.39, 0.48, 0], [0, 0, side * -0.38]);
      ear.rotation.x = side * -0.12;
      const wing = mesh(tier % 2 ? new THREE.ConeGeometry(0.36, 0.76, 4) : new THREE.OctahedronGeometry(0.34 + tier * 0.02, 0),
        trim, root, [side * (0.57 + tier * 0.018), -0.12, -0.08]);
      wing.rotation.z = side * -0.5;
    }
  }
  return root;
}

function makeHero(equipment) {
  const hero = new THREE.Group();
  const skin = standard(0xf0b77e, { roughness: 0.85 });
  const cloth = standard(0x23356e, { roughness: 0.64, metalness: 0.2 });
  const trim = standard(0xffd45e, { metalness: 0.7, roughness: 0.3 });
  const boots = standard(0x211c38, { metalness: 0.35 });

  mesh(new THREE.CylinderGeometry(0.38, 0.58, 0.95, 7), cloth, hero, [0, 0.56, 0]);
  mesh(new THREE.TorusGeometry(0.44, 0.07, 5, 8), trim, hero, [0, 0.08, 0]);
  mesh(new THREE.SphereGeometry(0.39, 8, 6), skin, hero, [0, 1.42, 0]);
  mesh(new THREE.SphereGeometry(0.4, 8, 5), boots, hero, [0, 1.61, -0.03]);
  mesh(new THREE.BoxGeometry(0.5, 0.17, 0.12), trim, hero, [0, 1.9, 0.13]);
  for (const side of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.055, 6, 4), darkMaterial(), hero, [side * 0.14, 1.43, 0.35]);
    mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.75, 6), cloth, hero, [side * 0.53, 0.6, 0], [0, 0, side * -0.22]);
    mesh(new THREE.SphereGeometry(0.14, 6, 4), skin, hero, [side * 0.65, 0.18, 0.12]);
    mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.63, 6), boots, hero, [side * 0.23, -0.19, 0]);
    mesh(new THREE.BoxGeometry(0.28, 0.16, 0.38), boots, hero, [side * 0.23, -0.56, 0.08]);
  }

  const cape = makeGear('cape', equipment.cape);
  cape.scale.set(0.72, 0.72, 0.48);
  cape.position.set(0, 0.42, -0.42);
  hero.add(cape);

  const weapon = makeGear('weapon', equipment.weapon);
  weapon.scale.setScalar(0.48);
  weapon.position.set(0.72, 0.04, 0.16);
  weapon.rotation.z = -0.18;
  hero.add(weapon);

  const pet = makeGear('pet', equipment.pet);
  pet.scale.setScalar(0.42);
  pet.position.set(-0.88, 0.16, 0.12);
  hero.add(pet);
  return hero;
}

function darkMaterial() {
  return new THREE.MeshBasicMaterial({ color: 0x18203e });
}

export function mountEquipment(host, equipped, previewCategory, previewTier) {
  const state = begin(host, [0, 2.25, 6.7], false);
  if (!state) return;
  const { scene, camera, renderer: shared } = state;
  scene.background = gradientBackground('#536ab8', '#111635');
  addLights(scene, 0xffe5a0);
  const gearIndex = ['weapon', 'cape', 'pet'].indexOf(previewCategory) * 10 + previewTier;
  const previewTint = new THREE.Color().setHSL((0.08 + gearIndex * 0.61803398875) % 1, 0.78, 0.58);
  const previewLight = new THREE.PointLight(previewTint, 34, 12);
  previewLight.position.set(0, 2.4, 2.4);
  scene.add(previewLight);
  const platform = mesh(new THREE.CylinderGeometry(2.45, 2.6, 0.3, 12), standard(0x2a3264, {
    metalness: 0.65, roughness: 0.25, emissive: 0x243b8a, emissiveIntensity: 0.32
  }), scene, [0, -0.83, 0]);
  platform.receiveShadow = true;
  mesh(new THREE.TorusGeometry(2.1, 0.045, 5, 32), standard(0xffd462, { emissive: 0xffb52c, emissiveIntensity: 0.75 }), scene, [0, -0.64, 0], [Math.PI / 2, 0, 0]);
  const halo = mesh(new THREE.TorusGeometry(1.35, 0.035, 6, 36), standard(0x7dd3fc, {
    metalness: 0.42, roughness: 0.2, emissive: previewTint, emissiveIntensity: 0.72
  }), scene, [0, 1.02, -0.82]);
  const haloOuter = mesh(new THREE.TorusGeometry(1.68, 0.022, 5, 36), standard(0xffd462, {
    metalness: 0.7, roughness: 0.22, emissive: 0xffb52c, emissiveIntensity: 0.55
  }), scene, [0, 1.02, -0.84], [0.12, 0.16, 0]);
  haloOuter.scale.set(1, 0.74, 1);
  const previewEquipment = { ...equipped, [previewCategory]: previewTier };
  const hero = makeHero(previewEquipment);
  scene.add(hero);
  addStars(scene, 150, 18);
  const pointer = { down: false, x: 0 };
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const down = event => { pointer.down = true; pointer.x = event.clientX; shared.domElement.setPointerCapture?.(event.pointerId); };
  const move = event => {
    if (!pointer.down) return;
    hero.rotation.y += (event.clientX - pointer.x) * 0.012;
    pointer.x = event.clientX;
  };
  const up = () => { pointer.down = false; };
  shared.domElement.addEventListener('pointerdown', down);
  shared.domElement.addEventListener('pointermove', move);
  shared.domElement.addEventListener('pointerup', up);
  shared.domElement.addEventListener('pointercancel', up);
  state.handlers.push(
    [shared.domElement, 'pointerdown', down], [shared.domElement, 'pointermove', move],
    [shared.domElement, 'pointerup', up], [shared.domElement, 'pointercancel', up]
  );
  const clock = new THREE.Clock();
  const animate = () => {
    if (active !== state) return;
    const time = clock.getElapsedTime();
    if (!pointer.down && !reducedMotion) hero.rotation.y += 0.006;
    hero.position.y = 0.08 + (reducedMotion ? 0 : Math.sin(time * 1.4) * 0.08);
    if (!reducedMotion) {
      halo.rotation.y += 0.003;
      haloOuter.rotation.z -= 0.002;
    }
    shared.render(scene, camera);
    state.frame = requestAnimationFrame(animate);
  };
  animate();
}
