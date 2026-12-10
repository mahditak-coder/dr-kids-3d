import * as THREE from '../vendor/three.module.min.js';
import { TOOL_LABELS } from './levels.mjs';

const COLORS = {
  wall: 0xe9f6ff,
  floor: 0xffe8d2,
  rug: 0xffd1dc,
  bear: 0xf2c48d,
  bearDark: 0xd9a066,
  muzzle: 0xfff4e6,
  ink: 0x3b2a20,
  pink: 0xff9fb4,
  table: 0xf5b7a0,
  white: 0xfdfdff,
  wood: 0xc98b5e
};

/**
 * Builds the 3D clinic and returns controls for the game layer.
 * onPick({type:'tool'|'target', id}) is called on taps.
 */
export function createWorld(container, { onPick } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.wall);
  scene.fog = new THREE.Fog(COLORS.wall, 14, 26);

  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 60);
  camera.position.set(0, 2.6, 6.4);
  camera.lookAt(0, 1.15, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffd7b5, 1.05));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(3.5, 7, 4.5);
  scene.add(sun);
  const warm = new THREE.PointLight(0xffd0e0, 12, 12, 2);
  warm.position.set(-2.5, 3, 2.5);
  scene.add(warm);

  buildRoom(scene);
  const patient = buildPatient(scene);
  const tray = buildTray(scene);
  const toolLayer = new THREE.Group();
  scene.add(toolLayer);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const clock = new THREE.Clock();
  let selectedTool = null;
  let mood = { type: 'idle', until: 0 };
  let happyHeart = null;
  let blinkAt = 1.5;
  let blinking = null;
  let disposed = false;

  function pickables() {
    return [toolLayer, patient.root];
  }

  function onPointerDown(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables(), true);
    if (!hits.length) return;
    let node = hits[0].object;
    while (node && !node.userData.tool && !node.userData.target) node = node.parent;
    if (!node) return;
    if (node.userData.tool) onPick?.({ type: 'tool', id: node.userData.tool });
    else if (node.userData.target) onPick?.({ type: 'target', id: node.userData.target });
  }
  renderer.domElement.addEventListener('pointerdown', onPointerDown);

  const BASE_SCALE = 1.55;

  function setTools(toolIds) {
    for (const child of [...toolLayer.children]) {
      toolLayer.remove(child);
      disposeObject(child);
    }
    const ids = [...new Set(toolIds)];
    const spacing = ids.length > 2 ? 0.5 : 0.62;
    ids.forEach((id, index) => {
      const group = buildTool(id);
      const offset = (index - (ids.length - 1) / 2) * spacing;
      group.position.set(offset, tray.userData.topY + 0.42, tray.position.z);
      group.scale.setScalar(BASE_SCALE);
      group.rotation.y = -0.12;
      group.userData.tool = id;
      group.userData.baseY = group.position.y;
      toolLayer.add(group);
    });
  }

  function setSelectedTool(id) {
    selectedTool = id;
    for (const group of toolLayer.children) {
      const active = group.userData.tool === id;
      group.userData.selected = active;
      group.scale.setScalar(active ? BASE_SCALE * 1.25 : BASE_SCALE);
    }
  }

  function react(type) {
    if (type === 'success') {
      mood = { type: 'happy', until: performance.now() + 900 };
      spawnHearts();
    } else if (type === 'error') {
      mood = { type: 'sad', until: performance.now() + 700 };
    }
  }

  function spawnHearts() {
    const heart = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: COLORS.pink, emissive: COLORS.pink, emissiveIntensity: 0.4 });
    for (let i = 0; i < 8; i += 1) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), material);
      mesh.position.set((Math.random() - 0.5) * 0.5, 1.9 + Math.random() * 0.3, 0.2);
      mesh.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 0.8, 1 + Math.random(), 0.2);
      heart.add(mesh);
    }
    scene.add(heart);
    happyHeart = { group: heart, born: performance.now() };
  }

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    if (camera.aspect < 0.9) {
      camera.fov = 50;
      camera.position.set(0, 2.5, 8.8);
      camera.lookAt(0, 0.95, 0.3);
    } else {
      camera.fov = 42;
      camera.position.set(0, 2.5, 6.6);
      camera.lookAt(0, 1.05, 0.2);
    }
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  function animate() {
    if (disposed) return;
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const now = performance.now();

    patient.root.position.y = Math.sin(t * 1.6) * 0.025;
    patient.head.rotation.z = Math.sin(t * 0.8) * 0.03;
    patient.tummy.scale.setScalar(1 + Math.sin(t * 1.6) * 0.015);

    if (now > blinkAt && !blinking) {
      blinking = { start: now };
      blinkAt = now + 2600 + Math.random() * 2400;
    }
    if (blinking) {
      const k = Math.min(1, (now - blinking.start) / 160);
      const closed = k < 0.5 ? 1 - k * 2 : (k - 0.5) * 2;
      patient.eyes.forEach((eye) => (eye.scale.y = Math.max(0.08, closed)));
      if (k >= 1) {
        blinking = null;
        patient.eyes.forEach((eye) => (eye.scale.y = 1));
      }
    }

    if (mood.until > now) {
      if (mood.type === 'happy') patient.root.rotation.z = Math.sin((now / 1000) * 12) * 0.04;
      if (mood.type === 'sad') patient.head.rotation.y = Math.sin((now / 1000) * 18) * 0.12;
    } else if (mood.type !== 'idle') {
      mood = { type: 'idle', until: 0 };
      patient.root.rotation.z = 0;
      patient.head.rotation.y = 0;
    }

    for (const group of toolLayer.children) {
      if (group.userData.selected) group.position.y = group.userData.baseY + 0.06 + Math.sin(t * 4) * 0.025;
    }

    if (happyHeart) {
      const age = (now - happyHeart.born) / 1000;
      for (const mesh of happyHeart.group.children) {
        mesh.position.addScaledVector(mesh.userData.vel, 0.012);
        mesh.userData.vel.y -= 0.006;
        mesh.scale.setScalar(Math.max(0.1, 1 - age * 0.6));
      }
      if (age > 1.6) {
        scene.remove(happyHeart.group);
        disposeObject(happyHeart.group);
        happyHeart = null;
      }
    }

    renderer.render(scene, camera);
  }
  animate();

  function dispose() {
    disposed = true;
    resizeObserver.disconnect();
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    disposeObject(scene);
    renderer.dispose();
    renderer.domElement.remove();
  }

  return { setTools, setSelectedTool, react, dispose, debugTools, getSelectedTool: () => selectedTool };

  function debugTools() {
    return toolLayer.children.map((group) => {
      const worldPos = new THREE.Vector3();
      group.getWorldPosition(worldPos);
      const projected = worldPos.clone().project(camera);
      return {
        id: group.userData.tool,
        x: Number(projected.x.toFixed(2)),
        y: Number(projected.y.toFixed(2)),
        z: Number(projected.z.toFixed(3)),
        inView: Math.abs(projected.x) <= 0.95 && Math.abs(projected.y) <= 0.95 && projected.z < 1
      };
    });
  }
}

function buildRoom(scene) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ color: COLORS.floor, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.1, 48), new THREE.MeshStandardMaterial({ color: COLORS.rug, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.012, 0.4);
  scene.add(rug);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 8), new THREE.MeshStandardMaterial({ color: COLORS.wall, roughness: 1 }));
  backWall.position.set(0, 4, -4.2);
  scene.add(backWall);

  const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ color: 0xdff0fb, roughness: 1 }));
  sideWall.rotation.y = Math.PI / 2;
  sideWall.position.set(-6.5, 4, 0);
  scene.add(sideWall);

  const windowGroup = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: COLORS.white, roughness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xa8dcff, emissive: 0x66b7ff, emissiveIntensity: 0.25, roughness: 0.2 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 0.12), frameMat);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.9), glassMat);
  glass.position.z = 0.08;
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.14), frameMat);
  barV.position.z = 0.1;
  const barH = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 0.14), frameMat);
  barH.position.z = 0.1;
  windowGroup.add(frame, glass, barV, barH);
  windowGroup.position.set(-2.6, 3.4, -4.1);
  scene.add(windowGroup);

  const sun = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffc300, emissiveIntensity: 1 }));
  sun.position.set(-1.5, 4.2, -4.0);
  scene.add(sun);

  // shelf with jars
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: COLORS.wood, roughness: 0.8 }));
  shelf.position.set(3.4, 2.6, -3.9);
  scene.add(shelf);
  const jarColors = [0xff8fab, 0x8be0c5, 0xffd166, 0xb7a6ff];
  jarColors.forEach((color, i) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 14), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
    jar.position.set(2.7 + i * 0.45, 2.82, -3.9);
    scene.add(jar);
  });

  // plant for warmth
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.3, 14), new THREE.MeshStandardMaterial({ color: 0xe07a5f }));
  pot.position.set(-4.4, 0.15, 1.6);
  scene.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x6cc07a, roughness: 0.8 });
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), leafMat);
    leaf.scale.set(0.5, 1.6, 0.5);
    leaf.position.set(-4.4 + Math.cos(i * 1.3) * 0.15, 0.5 + Math.random() * 0.25, 1.6 + Math.sin(i * 1.3) * 0.15);
    leaf.rotation.z = Math.cos(i) * 0.5;
    scene.add(leaf);
  }
}

function buildPatient(scene) {
  const root = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: COLORS.bear, roughness: 0.85 });
  const furDark = new THREE.MeshStandardMaterial({ color: COLORS.bearDark, roughness: 0.9 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: COLORS.muzzle, roughness: 0.7 });
  const inkMat = new THREE.MeshStandardMaterial({ color: COLORS.ink, roughness: 0.4 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: COLORS.pink, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 20), fur);
  body.scale.set(1, 1.15, 0.9);
  body.position.y = 0.82;
  root.add(body);

  const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), muzzleMat);
  tummy.scale.set(1, 1.05, 0.45);
  tummy.position.set(0, 0.78, 0.36);
  root.add(tummy);

  const head = new THREE.Group();
  head.position.y = 1.52;
  root.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), fur);
  head.add(skull);

  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), fur);
  earL.position.set(-0.32, 0.32, 0);
  const earR = earL.clone();
  earR.position.x = 0.32;
  head.add(earL, earR);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), muzzleMat);
  muzzle.scale.set(1.15, 0.8, 0.7);
  muzzle.position.set(0, -0.08, 0.3);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), inkMat);
  nose.position.set(0, -0.02, 0.42);
  head.add(nose);

  const eyes = [];
  for (const x of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), inkMat);
    eye.position.set(x, 0.08, 0.36);
    head.add(eye);
    eyes.push(eye);
    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sparkle.position.set(x + 0.02, 0.1, 0.405);
    head.add(sparkle);
  }

  for (const x of [-0.24, 0.24]) {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), pinkMat);
    cheek.position.set(x, -0.12, 0.36);
    head.add(cheek);
  }

  const armMat = fur;
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.3, 6, 10), armMat);
    arm.position.set(side * 0.56, 0.92, 0.05);
    arm.rotation.z = side * -0.5;
    root.add(arm);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), furDark);
    paw.position.set(side * 0.66, 0.7, 0.08);
    root.add(paw);
  }
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), furDark);
    foot.scale.set(1, 0.6, 1.3);
    foot.position.set(side * 0.24, 0.1, 0.12);
    root.add(foot);
  }

  // soft shadow blob
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.08 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  root.add(shadow);

  // hit targets (invisible)
  const targetMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const addTarget = (id, position, radius = 0.28) => {
    const hit = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), targetMat);
    hit.position.copy(position);
    hit.userData.target = id;
    root.add(hit);
  };
  addTarget('mouth', new THREE.Vector3(0, 1.4, 0.42), 0.26);
  addTarget('ear', new THREE.Vector3(-0.36, 1.84, 0.05), 0.24);
  addTarget('arm', new THREE.Vector3(-0.66, 0.78, 0.12), 0.3);
  addTarget('teeth', new THREE.Vector3(0, 1.36, 0.4), 0.22);
  addTarget('tummy', new THREE.Vector3(0, 0.84, 0.42), 0.32);

  scene.add(root);
  return { root, head, eyes, tummy };
}

function buildTray(scene) {
  const group = new THREE.Group();
  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.16, 0.8),
    new THREE.MeshStandardMaterial({ color: COLORS.table, roughness: 0.7 })
  );
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(2.62, 0.08, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xffd7c2, roughness: 0.8 })
  );
  rim.position.y = -0.08;
  group.add(cushion, rim);
  group.position.set(0, 0.62, 1.85);
  group.userData.topY = 0.62 + 0.08;
  scene.add(group);
  return group;
}

function buildTool(id) {
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: COLORS.white, roughness: 0.35 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xcfd8e3, metalness: 0.5, roughness: 0.3 });
  const red = new THREE.MeshStandardMaterial({ color: 0xff5d73, roughness: 0.4 });
  const soft = new THREE.MeshStandardMaterial({ color: 0xffe3ef, roughness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.7, roughness: 0.1 });
  const amber = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.3, transparent: true, opacity: 0.85 });
  const green = new THREE.MeshStandardMaterial({ color: 0x6cc07a, roughness: 0.6 });

  if (id === 'thermometer') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 10), white);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), red);
    tip.position.y = -0.28;
    const display = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.05), new THREE.MeshStandardMaterial({ color: 0x1d2a4a }));
    display.position.set(0, 0.16, 0.03);
    group.add(body, tip, display);
  } else if (id === 'cotton') {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), soft);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), white);
    stick.position.y = -0.22;
    group.add(ball, stick);
  } else if (id === 'bandage') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.16), new THREE.MeshStandardMaterial({ color: 0xf6d6b8, roughness: 0.9 }));
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.14), white);
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.03), red);
    const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.1), red);
    crossA.position.y = pad.position.y = crossB.position.y = 0.06;
    group.add(base, pad, crossA, crossB);
  } else if (id === 'otoscope') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 14), metal);
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 0.08;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.3, 10), white);
    handle.position.set(0, -0.2, 0);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffe066, emissiveIntensity: 1 }));
    light.position.set(0, 0, 0.22);
    group.add(cone, handle, light);
  } else if (id === 'toothbrush') {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.04), new THREE.MeshStandardMaterial({ color: 0x4ecdc4 }));
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.05), white);
    head.position.y = 0.27;
    for (let i = 0; i < 3; i += 1) {
      const bristle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.02), soft);
      bristle.position.set(0, 0.33, 0.03 - i * 0.03);
      group.add(bristle);
    }
    group.add(handle, head);
  } else if (id === 'cup') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.2, 16, 1, true), glass);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x7fd3ff, transparent: true, opacity: 0.8 }));
    water.position.y = -0.03;
    group.add(cup, water);
  } else if (id === 'stethoscope') {
    const tube = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    tube.rotation.z = Math.PI;
    tube.position.y = 0.08;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 14), metal);
    chest.position.set(0, -0.1, 0.08);
    chest.rotation.x = Math.PI / 2;
    const earA = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), metal);
    earA.position.set(-0.14, 0.22, 0);
    const earB = earA.clone();
    earB.position.x = 0.14;
    group.add(tube, chest, earA, earB);
  } else if (id === 'syrup') {
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 16), amber);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 12), green);
    cap.position.y = 0.19;
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.01), white);
    label.position.set(0, 0.02, 0.112);
    group.add(bottle, cap, label);
  }

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  pedestal.position.y = -0.32;
  group.add(pedestal);

  group.traverse((node) => {
    if (node.isMesh) node.userData.tool = id;
  });
  group.userData.label = TOOL_LABELS[id] || id;
  return group;
}

function disposeObject(object) {
  object.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    if (node.material) {
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) material.dispose();
    }
  });
}
