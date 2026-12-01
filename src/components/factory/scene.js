import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const SPACING = 2.8;
const CRATE = 0.42;
const PITCH = CRATE + 0.06;
const COLS = 4;
const ROWS = 3;
const BED_COLS = 3;
const BELT_Y = 0.6;
const BELT_DEPTH = 1.7;
const TRUCK_GAP = 2.4;
const BED_FLOOR_Y = 0.55;
const CAMERA_DIR = new THREE.Vector3(2.5, 5, 10).normalize();
const STAGGER_S = 0.12;
const SIGN_Y = 2.55;
const LABEL_H_PX = 24;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
const easeIn = (p) => p * p * p;
const easeOut = (p) => 1 - (1 - p) ** 3;

function easeOutBounce(p) {
  const n = 7.5625;
  const d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
  return n * (p -= 2.625 / d) * p + 0.984375;
}

function cssVar(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function isDarkTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

function palette() {
  const dark = isDarkTheme();
  return {
    belt: dark ? "#1f2937" : "#3b4252",
    rail: dark ? "#475569" : "#9aa3b2",
    pole: dark ? "#64748b" : "#b4bcc8",
    chassis: dark ? "#334155" : "#4b5160",
    cab: cssVar("--color-blue"),
    shadow: dark ? 0.45 : 0.16,
  };
}

function slotOffset(k, cols) {
  const perLayer = cols * ROWS;
  const layer = Math.floor(k / perLayer);
  const r = k % perLayer;
  return new THREE.Vector3(
    ((r % cols) - (cols - 1) / 2) * PITCH,
    CRATE / 2 + layer * PITCH,
    (Math.floor(r / cols) - (ROWS - 1) / 2) * PITCH,
  );
}

function stripeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 16;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 64, 16);
  ctx.fillStyle = "#c8ccd4";
  for (let x = 0; x < 64; x += 16) ctx.fillRect(x, 0, 6, 16);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function ellipsize(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > max)
    s = s.slice(0, -1);
  return s.trimEnd() + "…";
}

// Drawn at 2× and shown at 1×, so labels stay crisp on retina screens.
function labelTexture(name, count, color, maxWidthPx) {
  const S = 2;
  const sans = cssVar("--font-sans") || "sans-serif";
  const mono = cssVar("--font-mono") || "monospace";
  const nameFont = `600 ${12 * S}px ${sans}`;
  const countFont = `600 ${12 * S}px ${mono}`;
  const padX = 9 * S;
  const dot = 7 * S;
  const gap = 6 * S;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const countText = String(count);
  ctx.font = countFont;
  const countW = ctx.measureText(countText).width;
  ctx.font = nameFont;
  const fixedW = padX * 2 + dot + gap * 2 + countW;
  const label = ellipsize(ctx, name, Math.max(20 * S, maxWidthPx * S - fixedW));
  const nameW = ctx.measureText(label).width;

  canvas.width = Math.ceil(fixedW + nameW);
  canvas.height = 24 * S;
  const h = canvas.height;
  ctx.fillStyle = cssVar("--color-panel");
  ctx.strokeStyle = cssVar("--color-line");
  ctx.lineWidth = S;
  ctx.beginPath();
  ctx.roundRect(S / 2, S / 2, canvas.width - S, h - S, h / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(padX + dot / 2, h / 2, dot / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.textBaseline = "middle";
  ctx.font = nameFont;
  ctx.fillStyle = cssVar("--color-ink");
  ctx.fillText(label, padX + dot + gap, h / 2 + S);
  ctx.font = countFont;
  ctx.fillStyle = cssVar("--color-faint");
  ctx.fillText(countText, padX + dot + gap * 2 + nameW, h / 2 + S);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, width: canvas.width / S, height: canvas.height / S };
}

function buildTruck(colors) {
  const group = new THREE.Group();
  const chassisMat = new THREE.MeshStandardMaterial({
    color: colors.chassis,
    roughness: 0.7,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: colors.cab,
    roughness: 0.45,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: "#1b1e24",
    roughness: 0.9,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#bfe1ff",
    roughness: 0.1,
    metalness: 0.2,
  });
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  add(new THREE.BoxGeometry(2.5, 0.22, 1.5), chassisMat, 0, 0.4, 0);
  add(new RoundedBoxGeometry(0.75, 0.85, 1.42, 2, 0.08), cabMat, 0.85, 0.92, 0);
  add(new THREE.BoxGeometry(0.06, 0.32, 1.2), glassMat, 1.23, 1.08, 0);
  const wall = (w, d, x, z) =>
    add(new THREE.BoxGeometry(w, 0.32, d), chassisMat, x, 0.66, z);
  wall(1.62, 0.06, -0.35, 0.72);
  wall(1.62, 0.06, -0.35, -0.72);
  wall(0.06, 1.5, -1.15, 0);
  const wheel = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 20);
  wheel.rotateX(Math.PI / 2);
  for (const x of [-0.75, 0.8])
    for (const z of [0.68, -0.68]) add(wheel, tireMat, x, 0.22, z);
  return {
    group,
    cabMat,
    chassisMat,
    bedCenter: new THREE.Vector3(-0.35, BED_FLOOR_Y, 0),
    dispose() {
      group.traverse((o) => o.geometry?.dispose());
      [chassisMat, cabMat, tireMat, glassMat].forEach((m) => m.dispose());
    },
  };
}

export function createFactory(host, { onHover, onSelect, onAspect }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.style.display = "block";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x556070, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 1024);
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  let colors = palette();
  const floorMat = new THREE.ShadowMaterial({ opacity: colors.shadow });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const stripes = stripeTexture();
  const beltMat = new THREE.MeshStandardMaterial({
    color: colors.belt,
    map: stripes,
    roughness: 0.85,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: colors.rail,
    roughness: 0.5,
    metalness: 0.3,
  });
  const poleMat = new THREE.MeshStandardMaterial({
    color: colors.pole,
    roughness: 0.6,
  });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const crateGeo = new RoundedBoxGeometry(CRATE, CRATE, CRATE, 2, 0.05);
  const roller = new THREE.CylinderGeometry(0.1, 0.1, BELT_DEPTH, 16);
  roller.rotateX(Math.PI / 2);

  const belt = new THREE.Group();
  const beltTop = new THREE.Mesh(unitBox, beltMat);
  beltTop.receiveShadow = true;
  belt.add(beltTop);
  const rails = [1, -1].map((side) => {
    const rail = new THREE.Mesh(unitBox, railMat);
    rail.castShadow = true;
    rail.userData.side = side;
    belt.add(rail);
    return rail;
  });
  const rollers = [0, 1].map(() => {
    const mesh = new THREE.Mesh(roller, railMat);
    belt.add(mesh);
    return mesh;
  });
  const legs = [];
  scene.add(belt);

  const truck = buildTruck(colors);
  truck.group.position.y = 0;
  scene.add(truck.group);
  const truckState = {
    mode: "parked",
    load: [],
    waiting: [],
    idle: 0,
    parkX: 0,
    t: 0,
  };

  const stations = new Map();
  const crates = new Map();
  const tweens = [];
  const view = { pxPerUnit: 1, width: 1, height: 1 };
  let beltStart = 0;
  let beltEnd = 0;
  let beltOffset = 0;

  function addStation(item) {
    const pole = new THREE.Mesh(unitBox, poleMat);
    pole.castShadow = true;
    const stripeMat = new THREE.MeshStandardMaterial({
      color: item.stateColor,
      roughness: 0.5,
    });
    const stripe = new THREE.Mesh(unitBox, stripeMat);
    const spriteMat = new THREE.SpriteMaterial({
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.renderOrder = 10;
    scene.add(pole, stripe, sprite);
    stations.set(item.state, {
      name: item.state,
      color: item.stateColor,
      position: item.statePosition,
      index: 0,
      count: 0,
      labelKey: "",
      pole,
      stripe,
      stripeMat,
      sprite,
      spriteMat,
    });
  }

  function stationX(index) {
    return index * SPACING;
  }

  function layout() {
    const ordered = [...stations.values()].sort(
      (a, b) => a.position - b.position || a.name.localeCompare(b.name),
    );
    ordered.forEach((s, i) => {
      s.index = i;
      const x = stationX(i);
      s.stripe.scale.set(SPACING * 0.82, 0.04, 0.1);
      s.stripe.position.set(x, BELT_Y + 0.11, BELT_DEPTH / 2 + 0.06);
    });

    const n = Math.max(1, ordered.length);
    const start = -SPACING / 2 - 0.3;
    beltStart = start;
    beltEnd = stationX(n - 1) + SPACING / 2 + 0.4;
    const len = beltEnd - start;
    const mid = (start + beltEnd) / 2;
    beltTop.scale.set(len, 0.12, BELT_DEPTH);
    beltTop.position.set(mid, BELT_Y - 0.06, 0);
    stripes.repeat.set(len / 1.2, 1);
    for (const rail of rails) {
      rail.scale.set(len, 0.18, 0.08);
      rail.position.set(
        mid,
        BELT_Y,
        rail.userData.side * (BELT_DEPTH / 2 + 0.04),
      );
    }
    rollers[0].position.set(start, BELT_Y - 0.06, 0);
    rollers[1].position.set(beltEnd, BELT_Y - 0.06, 0);

    legs.forEach((leg) => belt.remove(leg));
    legs.length = 0;
    for (let x = start + 0.3; x <= beltEnd; x += SPACING) {
      for (const z of [BELT_DEPTH / 2 - 0.1, -BELT_DEPTH / 2 + 0.1]) {
        const leg = new THREE.Mesh(unitBox, railMat);
        leg.scale.set(0.1, BELT_Y - 0.1, 0.1);
        leg.position.set(x, (BELT_Y - 0.1) / 2, z);
        leg.castShadow = true;
        belt.add(leg);
        legs.push(leg);
      }
    }

    truckState.parkX = beltEnd + TRUCK_GAP;
    if (truckState.mode === "parked") truck.group.position.x = truckState.parkX;

    sun.position.set(mid - 4, 9, 7);
    sun.target.position.set(mid, 0, 0);
    const cam = sun.shadow.camera;
    cam.left = -len / 2 - 6;
    cam.right = len / 2 + 6;
    cam.top = 6;
    cam.bottom = -6;
    cam.updateProjectionMatrix();

    fit();
  }

  // Neighbouring signs alternate height so each label can be two stations
  // wide; the gap is in screen pixels so labels never overlap when zoomed out.
  function signY(index, pxPerUnit = view.pxPerUnit) {
    return index % 2 ? SIGN_Y + (LABEL_H_PX + 6) / pxPerUnit : SIGN_Y;
  }

  function fit() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    const center = new THREE.Vector3(
      (beltStart + truckState.parkX) / 2,
      1.2,
      0,
    );
    camera.position.copy(center).addScaledVector(CAMERA_DIR, 30);
    camera.lookAt(center);
    camera.updateMatrixWorld();

    const aspect = w / h;
    let pxPerUnit = view.pxPerUnit > 1 ? view.pxPerUnit : 40;
    let bounds;
    // The label stagger depends on the scale the fit produces, so settle it.
    for (let pass = 0; pass < 3; pass++) {
      bounds = projectedBounds(pxPerUnit);
      const fw = Math.max(bounds.w, bounds.h * aspect) * 1.04;
      pxPerUnit = w / fw;
    }
    const { x0, x1, y0, y1 } = bounds;
    onAspect((y1 - y0) / (x1 - x0));
    const fw = w / pxPerUnit;
    const fh = fw / aspect;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    camera.left = cx - fw / 2;
    camera.right = cx + fw / 2;
    camera.top = cy + fh / 2;
    camera.bottom = cy - fh / 2;
    camera.updateProjectionMatrix();
    view.pxPerUnit = pxPerUnit;
    view.width = w;
    view.height = h;
    for (const s of stations.values()) s.labelKey = "";
    refreshLabels();
  }

  // Fitting to points on what is actually drawn, rather than the corners of
  // one bounding box, avoids empty margins from the oblique camera.
  function contentPoints(pxPerUnit) {
    const points = [];
    for (const x of [beltStart, beltEnd]) {
      for (const z of [-BELT_DEPTH / 2 - 0.1, BELT_DEPTH / 2 + 0.1]) {
        for (const y of [0, BELT_Y + 2 * PITCH]) points.push([x, y, z]);
      }
    }
    const tx = truckState.parkX;
    for (const x of [tx - 1.3, tx + 1.3]) {
      for (const z of [-0.8, 0.8]) {
        for (const y of [0, 1.4]) points.push([x, y, z]);
      }
    }
    const signZ = -BELT_DEPTH / 2 - 0.45;
    for (const s of stations.values()) {
      const half = s.spriteMat.map
        ? (s.sprite.scale.x * view.pxPerUnit) / 2 / pxPerUnit
        : SPACING * 0.92;
      const y = signY(s.index, pxPerUnit) + LABEL_H_PX / 2 / pxPerUnit;
      const x = stationX(s.index);
      points.push([x - half, y, signZ], [x + half, y, signZ]);
    }
    return points;
  }

  function projectedBounds(pxPerUnit) {
    const inv = camera.matrixWorldInverse;
    const p = new THREE.Vector3();
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const [x, y, z] of contentPoints(pxPerUnit)) {
      p.set(x, y, z).applyMatrix4(inv);
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      y0 = Math.min(y0, p.y);
      y1 = Math.max(y1, p.y);
    }
    return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
  }

  function refreshLabels() {
    for (const s of stations.values()) {
      const key = `${s.count}|${view.pxPerUnit.toFixed(2)}`;
      if (key === s.labelKey) continue;
      s.labelKey = key;
      s.spriteMat.map?.dispose();
      const label = labelTexture(
        s.name,
        s.count,
        s.color,
        2 * SPACING * view.pxPerUnit * 0.92,
      );
      s.spriteMat.map = label.texture;
      s.spriteMat.needsUpdate = true;
      s.sprite.scale.set(
        label.width / view.pxPerUnit,
        label.height / view.pxPerUnit,
        1,
      );
      const x = stationX(s.index);
      const y = signY(s.index);
      s.sprite.position.set(x, y, -BELT_DEPTH / 2 - 0.45);
      s.pole.scale.set(0.08, y - 0.25, 0.08);
      s.pole.position.set(x, (y - 0.25) / 2, -BELT_DEPTH / 2 - 0.45);
    }
  }

  function slotPosition(station, k) {
    return slotOffset(k, COLS).add(
      new THREE.Vector3(stationX(station.index), BELT_Y, 0),
    );
  }

  function bedPosition(k) {
    return slotOffset(k, BED_COLS)
      .add(truck.bedCenter)
      .add(truck.group.position);
  }

  function tween(target, dur, update, done, delay = 0) {
    if (target) target.tween = null;
    const t = { target, dur, update, done, time: -delay };
    if (target) target.tween = t;
    tweens.push(t);
    kick();
    return t;
  }

  function arc(crate, to, delay, done) {
    const from = crate.mesh.position.clone();
    const lift = Math.max(from.y, to.y) + 0.8;
    const curve = new THREE.CubicBezierCurve3(
      from,
      new THREE.Vector3(from.x, lift, from.z),
      new THREE.Vector3(to.x, lift, to.z),
      to.clone(),
    );
    const dur = 0.45 + Math.abs(to.x - from.x) * 0.07;
    tween(
      crate,
      dur,
      (p) => curve.getPoint(easeInOut(p), crate.mesh.position),
      done,
      delay,
    );
  }

  function slide(crate, to, delay) {
    const from = crate.mesh.position.clone();
    tween(
      crate,
      0.3,
      (p) => crate.mesh.position.lerpVectors(from, to, easeInOut(p)),
      null,
      delay,
    );
  }

  function drop(crate, to, delay, height = 3) {
    const from = to.clone().setY(to.y + height);
    crate.mesh.position.copy(from);
    crate.mesh.visible = delay === 0;
    tween(
      crate,
      0.7,
      (p) => {
        crate.mesh.visible = true;
        crate.mesh.position.set(
          to.x,
          from.y + (to.y - from.y) * easeOutBounce(p),
          to.z,
        );
      },
      null,
      delay,
    );
  }

  function createCrate(item) {
    const material = new THREE.MeshStandardMaterial({
      color: item.color,
      roughness: 0.55,
    });
    const mesh = new THREE.Mesh(crateGeo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const crate = { item, mesh, material, tween: null, target: null };
    mesh.userData.crate = crate;
    scene.add(mesh);
    return crate;
  }

  function disposeCrate(crate) {
    scene.remove(crate.mesh);
    crate.material.dispose();
  }

  function shrink(crate, delay) {
    tween(
      crate,
      0.35,
      (p) => crate.mesh.scale.setScalar(1 - easeIn(p)),
      () => disposeCrate(crate),
      delay,
    );
  }

  function ship(crate, delay) {
    const to = new THREE.Vector3(beltEnd - 0.2, BELT_Y + CRATE / 2, 0);
    arc(crate, to, delay, () => deliver(crate));
  }

  function deliver(crate) {
    if (truckState.mode !== "parked") {
      truckState.waiting.push(crate);
      return;
    }
    const k = truckState.load.length;
    truckState.load.push(crate);
    truckState.idle = 0;
    arc(crate, bedPosition(k), 0, () => {
      crate.mesh.position.sub(truck.group.position);
      truck.group.add(crate.mesh);
    });
  }

  function skyDrop(item, delay) {
    const crate = createCrate(item);
    const k = truckState.load.length;
    truckState.load.push(crate);
    truckState.idle = 0;
    const to = bedPosition(k).sub(truck.group.position);
    truck.group.add(crate.mesh);
    drop(crate, to, delay, 4);
  }

  // Parked → waits for the last crate to land → drives off → backs in empty.
  function stepTruck(dt) {
    const s = truckState;
    if (s.mode === "parked") {
      if (!s.load.length) return false;
      const settling = s.load.some((c) => c.tween);
      s.idle = settling ? 0 : s.idle + dt;
      if (s.idle < 1.6) return true;
      s.mode = "leaving";
      s.t = 0;
    }
    s.t += dt;
    if (s.mode === "leaving") {
      const p = Math.min(1, s.t / 1.6);
      truck.group.position.x = s.parkX + easeIn(p) * 14;
      if (p < 1) return true;
      s.load.forEach(disposeCrate);
      s.load = [];
      s.mode = "returning";
      s.t = 0;
    }
    const p = Math.min(1, s.t / 1.4);
    truck.group.position.x = s.parkX + (1 - easeOut(p)) * 8;
    if (p < 1) return true;
    s.mode = "parked";
    const waiting = s.waiting;
    s.waiting = [];
    waiting.forEach(deliver);
    return true;
  }

  function sync(items, shipped, { instant = false } = {}) {
    const calm = instant || reducedMotion.matches;
    let stationsChanged = false;
    for (const item of items) {
      if (!stations.has(item.state)) {
        addStation(item);
        stationsChanged = true;
      }
    }
    if (stationsChanged || !beltEnd) layout();

    const present = new Set(items.map((i) => i.id));
    const toShip = new Map(shipped.map((s) => [s.id, s]));
    let delay = 0;
    const next = () => {
      const d = delay;
      delay += STAGGER_S;
      return d;
    };

    for (const [id, crate] of crates) {
      if (present.has(id)) continue;
      crates.delete(id);
      if (calm) disposeCrate(crate);
      else if (toShip.has(id)) ship(crate, next());
      else shrink(crate, next());
      toShip.delete(id);
    }

    const byStation = new Map();
    for (const item of items) {
      if (!byStation.has(item.state)) byStation.set(item.state, []);
      byStation.get(item.state).push(item);
    }
    for (const station of stations.values()) {
      const list = (byStation.get(station.name) || []).sort(
        (a, b) => (a.startedAt ?? Infinity) - (b.startedAt ?? Infinity),
      );
      station.count = list.length;
      list.forEach((item, k) => {
        const to = slotPosition(station, k);
        let crate = crates.get(item.id);
        if (!crate) {
          crate = createCrate(item);
          crates.set(item.id, crate);
          crate.target = to;
          crate.station = station;
          if (calm) crate.mesh.position.copy(to);
          else drop(crate, to, next());
          return;
        }
        crate.item = item;
        crate.material.color.set(item.color);
        if (crate.target?.equals(to)) return;
        const moved = crate.station !== station;
        crate.target = to;
        crate.station = station;
        if (calm) {
          crate.tween = null;
          crate.mesh.position.copy(to);
        } else if (moved) arc(crate, to, next());
        else slide(crate, to, next());
      });
    }

    if (!calm) for (const item of toShip.values()) skyDrop(item, next());
    refreshLabels();
    kick();
  }

  function setTheme() {
    colors = palette();
    beltMat.color.set(colors.belt);
    railMat.color.set(colors.rail);
    poleMat.color.set(colors.pole);
    floorMat.opacity = colors.shadow;
    truck.cabMat.color.set(colors.cab);
    truck.chassisMat.color.set(colors.chassis);
    for (const s of stations.values()) s.labelKey = "";
    refreshLabels();
    kick();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;

  function crateAt(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const meshes = [...crates.values()].map((c) => c.mesh);
    const hit = raycaster.intersectObjects(meshes, false)[0];
    return hit ? { crate: hit.object.userData.crate, rect } : null;
  }

  function onPointerMove(event) {
    const hit = crateAt(event);
    const crate = hit?.crate || null;
    if (crate !== hovered) {
      hovered?.material.emissive.set(0x000000);
      crate?.material.emissive.set(0x333333);
      hovered = crate;
      renderer.domElement.style.cursor = crate ? "pointer" : "";
      kick();
    }
    onHover(
      crate
        ? {
            item: crate.item,
            x: event.clientX - hit.rect.left,
            y: event.clientY - hit.rect.top,
          }
        : null,
    );
  }

  function onPointerLeave() {
    hovered?.material.emissive.set(0x000000);
    hovered = null;
    renderer.domElement.style.cursor = "";
    onHover(null);
    kick();
  }

  function onClick(event) {
    const hit = crateAt(event);
    if (hit) onSelect(hit.crate.item);
  }

  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerleave", onPointerLeave);
  renderer.domElement.addEventListener("click", onClick);

  const resizeObserver = new ResizeObserver(() => {
    if (!beltEnd) return;
    fit();
    kick();
  });
  resizeObserver.observe(host);

  let raf = 0;
  let last = 0;

  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // Renders on demand: the belt only runs while crates are moving.
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i];
      if (t.target && t.target.tween !== t) {
        tweens.splice(i, 1);
        continue;
      }
      t.time += dt;
      if (t.time < 0) continue;
      const p = Math.min(1, t.time / t.dur);
      t.update(p);
      if (p < 1) continue;
      tweens.splice(i, 1);
      if (t.target) t.target.tween = null;
      t.done?.();
    }
    const truckBusy = stepTruck(dt);
    if (tweens.length) {
      beltOffset -= dt * 0.6;
      stripes.offset.x = beltOffset;
    }
    renderer.render(scene, camera);
    raf = tweens.length || truckBusy ? requestAnimationFrame(frame) : 0;
  }

  function dispose() {
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    renderer.domElement.removeEventListener("pointermove", onPointerMove);
    renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
    renderer.domElement.removeEventListener("click", onClick);
    crates.forEach(disposeCrate);
    truckState.load.forEach(disposeCrate);
    truckState.waiting.forEach(disposeCrate);
    for (const s of stations.values()) {
      s.stripeMat.dispose();
      s.spriteMat.map?.dispose();
      s.spriteMat.dispose();
    }
    truck.dispose();
    [beltMat, railMat, poleMat, floorMat].forEach((m) => m.dispose());
    [unitBox, crateGeo, roller, floor.geometry].forEach((g) => g.dispose());
    stripes.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }

  return { sync, setTheme, dispose };
}
