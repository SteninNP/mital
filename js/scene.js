import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const scenes = new Map();

function hexCrystalGeometry() {
  const positions = [];
  const indices = [];
  const top = [0, 1.15, 0];
  const bottom = [0, -1.15, 0];
  const upper = [];
  const lower = [];

  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    upper.push([Math.cos(angle) * 0.52, 0.38, Math.sin(angle) * 0.52]);
    lower.push([Math.cos(angle) * 0.52, -0.38, Math.sin(angle) * 0.52]);
  }

  const verts = [top, bottom, ...upper, ...lower];
  verts.forEach((v) => positions.push(...v));

  for (let i = 0; i < 6; i += 1) {
    const next = (i + 1) % 6;
    indices.push(0, 2 + i, 2 + next);
    indices.push(1, 8 + next, 8 + i);
    indices.push(2 + i, 8 + i, 2 + next);
    indices.push(2 + next, 8 + i, 8 + next);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function crystalMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.05,
    roughness: 0.08,
    transmission: 0.72,
    thickness: 1.2,
    ior: 1.54,
    transparent: true,
    opacity: 0.95,
    clearcoat: 0.6,
    clearcoatRoughness: 0.12,
    attenuationColor: new THREE.Color(color),
    attenuationDistance: 1.4
  });
}

function addLights(scene, tint = 0xc4a574) {
  scene.add(new THREE.AmbientLight(0xf3eee6, 0.45));
  const key = new THREE.DirectionalLight(0xfff4e0, 1.4);
  key.position.set(3, 4, 5);
  scene.add(key);
  const fill = new THREE.PointLight(tint, 12, 18);
  fill.position.set(-3, 1.5, 2);
  scene.add(fill);
  const rim = new THREE.PointLight(0x8fb4c9, 8, 16);
  rim.position.set(2, -1, -3);
  scene.add(rim);
}

function makeStars(count = 280) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: 0xf3eee6, size: 0.025, transparent: true, opacity: 0.7 })
  );
}

function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

function applyEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
}

function resize(entry) {
  const { canvas, renderer, camera } = entry;
  const width = canvas.clientWidth || canvas.parentElement.clientWidth;
  const height = canvas.clientHeight || canvas.parentElement.clientHeight || 420;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
}

function startLoop(id, entry) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = (time) => {
    if (!scenes.has(id)) return;
    entry.frame = requestAnimationFrame(tick);
    const t = time * 0.001;
    entry.update?.(t, reduce);
    rendererRender(entry);
  };
  entry.frame = requestAnimationFrame(tick);
}

function rendererRender(entry) {
  entry.renderer.render(entry.scene, entry.camera);
}

export function disposeScene(id) {
  const entry = scenes.get(id);
  if (!entry) return;
  cancelAnimationFrame(entry.frame);
  entry.renderer.dispose();
  scenes.delete(id);
}

function drawEngraving(ctx, size, kind) {
  const cx = size / 2;
  const cy = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "moon") {
    ctx.beginPath();
    ctx.arc(-6, 0, 46, 0.4, Math.PI * 1.7);
    ctx.arc(10, -4, 34, Math.PI * 1.55, 0.55, true);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "sun") {
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.lineTo(Math.cos(a) * 52, Math.sin(a) * 52);
      ctx.stroke();
    }
  } else if (kind === "star") {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 50 : 18;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === "monogram") {
    ctx.font = "700 92px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("M", 0, 6);
  } else {
    const points = [
      [-34, 18], [-12, -8], [8, 10], [28, -22], [40, 4], [6, 32]
    ];
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    points.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function makeStoneMaps(base, accent, kind) {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = colorCanvas.height = bumpCanvas.width = bumpCanvas.height = size;
  const color = colorCanvas.getContext("2d");
  const bump = bumpCanvas.getContext("2d");

  const gradient = color.createRadialGradient(size * 0.35, size * 0.3, 20, size * 0.5, size * 0.5, size * 0.55);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.18, base);
  gradient.addColorStop(1, accent);
  color.fillStyle = gradient;
  color.fillRect(0, 0, size, size);

  for (let i = 0; i < 90; i += 1) {
    color.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`;
    color.beginPath();
    color.arc(Math.random() * size, Math.random() * size, Math.random() * 18, 0, Math.PI * 2);
    color.fill();
  }

  bump.fillStyle = "#ececec";
  bump.fillRect(0, 0, size, size);
  bump.strokeStyle = "#111111";
  bump.fillStyle = "#111111";
  bump.lineWidth = 16;
  drawEngraving(bump, size, kind);

  color.strokeStyle = "rgba(18,10,8,0.62)";
  color.fillStyle = "rgba(18,10,8,0.5)";
  color.lineWidth = 16;
  drawEngraving(color, size, kind);
  color.strokeStyle = "rgba(255,255,255,0.38)";
  color.fillStyle = "rgba(255,255,255,0.12)";
  color.lineWidth = 5;
  color.save();
  color.translate(-3, -3);
  drawEngraving(color, size, kind);
  color.restore();

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  bumpMap.anisotropy = 8;
  return { map, bumpMap };
}

function stoneBeadMaterial(base, accent, kind, extras = {}) {
  const { map, bumpMap } = makeStoneMaps(base, accent, kind);
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap,
    bumpScale: 0.16,
    color: 0xffffff,
    metalness: 0.04,
    roughness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    reflectivity: 0.7,
    envMapIntensity: 1.15,
    ...extras
  });
}

function goldMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xd4b483,
    metalness: 1,
    roughness: 0.18,
    clearcoat: 0.45,
    envMapIntensity: 1.3
  });
}

function createEngravedBracelet() {
  const bracelet = new THREE.Group();
  const beads = new THREE.Group();
  const radius = 1.18;
  const stones = [
    { base: "#8d6bb8", accent: "#3d2860", kind: "star", extras: { transmission: 0.18, thickness: 0.6, ior: 1.54 } },
    { base: "#e7eef4", accent: "#9aafc0", kind: "moon", extras: { iridescence: 0.7, iridescenceIOR: 1.3, roughness: 0.12 } },
    { base: "#e8b7c1", accent: "#b56d7c", kind: "constellation", extras: { transmission: 0.12, thickness: 0.5 } },
    { base: "#d9e4ea", accent: "#8aa0ae", kind: "sun", extras: { transmission: 0.35, thickness: 0.7, roughness: 0.08 } },
    { base: "#3f5364", accent: "#1c2830", kind: "monogram", extras: { iridescence: 0.85, roughness: 0.2 } },
    { base: "#c9a15a", accent: "#7a5420", kind: "star", extras: { transmission: 0.16, thickness: 0.55 } }
  ];

  const gold = goldMaterial();
  const beadCount = 18;

  for (let i = 0; i < beadCount; i += 1) {
    const angle = (i / beadCount) * Math.PI * 2;
    const stone = stones[i % stones.length];
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.188, 64, 64),
      stoneBeadMaterial(stone.base, stone.accent, stone.kind, stone.extras)
    );
    bead.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    bead.lookAt(Math.cos(angle) * 2.4, Math.sin(angle) * 2.4, 1.15);
    bead.castShadow = true;
    bead.receiveShadow = true;
    beads.add(bead);

    const spacerAngle = angle + Math.PI / beadCount;
    const spacer = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 12, 24), gold);
    spacer.position.set(Math.cos(spacerAngle) * radius, Math.sin(spacerAngle) * radius, 0);
    spacer.lookAt(0, 0, 0);
    spacer.castShadow = true;
    beads.add(spacer);
  }

  const cord = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.018, 12, 120),
    new THREE.MeshStandardMaterial({ color: 0x2a241c, roughness: 0.7 })
  );
  beads.add(cord);

  const charm = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.055, 48), gold);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  charm.add(disc);

  const inset = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 48),
    stoneBeadMaterial("#efe6d4", "#c4a574", "monogram", { roughness: 0.22, metalness: 0.15 })
  );
  inset.position.z = 0.03;
  charm.add(inset);

  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 10, 24), gold);
  bail.position.y = 0.32;
  charm.add(bail);
  charm.position.set(0, -radius - 0.08, 0.02);
  beads.add(charm);

  const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 10, 24), gold);
  clasp.position.set(0, radius + 0.02, 0);
  beads.add(clasp);

  bracelet.add(beads);
  bracelet.rotation.x = 1.05;
  bracelet.rotation.z = -0.18;
  return { bracelet, beads, charm };
}

export function mountHero(canvas) {
  disposeScene("hero");
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
  camera.position.set(0, 0.42, 6.35);

  applyEnvironment(renderer, scene);
  scene.add(new THREE.AmbientLight(0xf3eee6, 0.28));

  const key = new THREE.DirectionalLight(0xfff1d6, 2.1);
  key.position.set(3.4, 5.2, 4.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);

  const fill = new THREE.PointLight(0xc4a574, 18, 20);
  fill.position.set(-3.2, 1.2, 2.4);
  scene.add(fill);

  const rim = new THREE.PointLight(0x9ec4d8, 12, 18);
  rim.position.set(2.4, -0.6, -2.8);
  scene.add(rim);

  scene.add(makeStars(220));

  const { bracelet, beads, charm } = createEngravedBracelet();
  scene.add(bracelet);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 64),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.85;
  floor.receiveShadow = true;
  scene.add(floor);

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 48),
    new THREE.MeshBasicMaterial({ color: 0xc4a574, transparent: true, opacity: 0.08 })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -1.82;
  scene.add(glow);

  const pointer = { x: 0, y: 0 };
  const onMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  };
  canvas.addEventListener("pointermove", onMove);

  const entry = {
    canvas,
    renderer,
    scene,
    camera,
    update(t, reduce) {
      const compact = canvas.clientWidth < 980;
      bracelet.position.x = compact ? 0.15 : 1.62;
      bracelet.scale.setScalar(compact ? 0.7 : 0.98);
      glow.position.x = bracelet.position.x;
      floor.position.x = bracelet.position.x * 0.35;

      const spin = reduce ? 0.35 : t * 0.18;
      beads.rotation.z = spin + pointer.x * 0.32;
      bracelet.rotation.y = pointer.x * 0.18;
      bracelet.rotation.x = 0.78 + pointer.y * 0.1;
      bracelet.position.y = (compact ? 0.42 : 0.02) + Math.sin(t * 0.7) * 0.03;
      charm.rotation.z = Math.sin(t * 0.9) * 0.08;
      camera.position.x = pointer.x * 0.08;
      camera.position.y = compact ? 0.2 : 0.42;
      camera.lookAt(compact ? 0.1 : 0.95, compact ? 0.2 : 0, 0);
    }
  };

  scenes.set("hero", entry);
  resize(entry);
  startLoop("hero", entry);
  return () => canvas.removeEventListener("pointermove", onMove);
}

export function mountChart(canvas, id = "chart") {
  disposeScene(id);
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
  camera.position.set(0, 1.6, 4.2);
  camera.lookAt(0, 0, 0);
  addLights(scene, 0x8aa0c8);
  scene.add(makeStars(180));

  const wheel = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.03, 16, 160),
    new THREE.MeshStandardMaterial({ color: 0xc4a574, metalness: 0.6, roughness: 0.3 })
  );
  ring.rotation.x = Math.PI / 2;
  wheel.add(ring);

  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshStandardMaterial({
        color: i % 2 ? 0xe0c79a : 0xf3eee6,
        emissive: 0x3a2e1c,
        roughness: 0.35
      })
    );
    marker.position.set(Math.cos(angle) * 1.45, 0, Math.sin(angle) * 1.45);
    wheel.add(marker);
  }

  const core = new THREE.Mesh(hexCrystalGeometry(), crystalMaterial("#9bb7c9"));
  core.scale.setScalar(0.55);
  wheel.add(core);
  scene.add(wheel);

  const entry = {
    canvas,
    renderer,
    scene,
    camera,
    highlight: 0,
    update(t, reduce) {
      wheel.rotation.y = reduce ? 0.4 : t * 0.18;
      core.rotation.y = t * 0.4;
      core.position.y = Math.sin(t) * 0.05;
    }
  };

  scenes.set(id, entry);
  resize(entry);
  startLoop(id, entry);
}

export function mountProduct(canvas, color) {
  disposeScene("product");
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30);
  camera.position.set(0, 0.2, 3.6);
  addLights(scene, color);
  scene.add(makeStars(120));

  const crystal = new THREE.Mesh(hexCrystalGeometry(), crystalMaterial(color));
  scene.add(crystal);

  const pointer = { x: 0, y: 0 };
  const onMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  };
  canvas.addEventListener("pointermove", onMove);

  const entry = {
    canvas,
    renderer,
    scene,
    camera,
    update(t, reduce) {
      crystal.rotation.y = (reduce ? 0.3 : t * 0.35) + pointer.x * 0.4;
      crystal.rotation.x = 0.2 + pointer.y * 0.2;
    }
  };

  scenes.set("product", entry);
  resize(entry);
  startLoop("product", entry);
  return () => canvas.removeEventListener("pointermove", onMove);
}

export function resizeAll() {
  scenes.forEach((entry) => resize(entry));
}

window.addEventListener("resize", resizeAll);
