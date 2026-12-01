import * as THREE from "three";

const DAY = 86_400_000;
const FOV = 22;
const ELEVATION = 0.4;
const FRAME_MS = 1000 / 30;
const MAX_AGE_DAYS = 21;
const SYSTEM_SPIN = (Math.PI * 2) / 360;
const STAR_COLOR = new THREE.Color("#ffd27a");
const AGE_COLORS = [
  new THREE.Color("#e2e8f0"),
  new THREE.Color("#fbbf24"),
  new THREE.Color("#ef4444"),
];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const easeOut = (p) => 1 - (1 - p) ** 3;
const easeIn = (p) => p * p * p;

function ageDays(item) {
  return item.startedAt == null ? 0 : (Date.now() - item.startedAt) / DAY;
}

// Fresh work is pale, a week in turns amber, three weeks in is red.
function ageColor(days) {
  const t = Math.min(1, days / MAX_AGE_DAYS) * 2;
  const i = Math.min(1, Math.floor(t));
  return AGE_COLORS[i].clone().lerp(AGE_COLORS[i + 1], t - i);
}

function ownerColor(key) {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return new THREE.Color().setHSL((h % 360) / 360, 0.55, 0.55);
}

// The member's in-progress count, on an equirectangular map whose centre-left
// (u = 0.25) faces local +z, where the planet keeps its face to the camera.
function paintPlanet(canvas, color, count) {
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  ctx.fillStyle = color.getStyle();
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    ctx.fillStyle = `rgba(${y % 32 ? "255,255,255" : "0,0,0"},0.06)`;
    ctx.fillRect(0, y, w, 8);
  }
  const text = String(count);
  const size = (h / 4) * (text.length > 1 ? 0.85 : 1.05);
  const x = w / 4;
  const y = h / 2 + size * 0.04;
  ctx.font = `700 ${size}px ${
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-sans")
      .trim() || "sans-serif"
  }`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // A dark edge keeps white digits readable on pale planets.
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.14;
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, x, y);
}

const sunVertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

// Boiling granulation, a few sunspots and darker edges (limb darkening).
const sunFragment = /* glsl */ `
  uniform float uTime;
  uniform float uFlash;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;

  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash(i), hash(i + vec3(1, 0, 0)), u.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), u.x),
        u.y
      ),
      mix(
        mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), u.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), u.x),
        u.y
      ),
      u.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.1;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = vPos * 3.0;
    float cells = fbm(p + vec3(uTime * 0.05, uTime * 0.03, 0.0));
    float granules = fbm(p * 4.0 - uTime * 0.15);
    float heat = cells * 0.65 + granules * 0.35;
    vec3 col = mix(vec3(0.93, 0.4, 0.08), vec3(1.0, 0.72, 0.26), smoothstep(0.25, 0.55, heat));
    col = mix(col, vec3(1.0, 0.95, 0.78), smoothstep(0.55, 0.8, heat));
    float spot = smoothstep(0.66, 0.72, fbm(vPos * 1.6 + 11.0));
    col *= 1.0 - spot * 0.55;
    float mu = clamp(dot(vNormal, vView), 0.0, 1.0);
    col *= 0.55 + 0.45 * pow(mu, 0.5);
    gl_FragColor = vec4(col + uFlash * 0.3, 1.0);
  }
`;

function glowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  g.addColorStop(0, "rgba(255,240,200,1)");
  g.addColorStop(0.25, "rgba(255,200,110,0.55)");
  g.addColorStop(1, "rgba(255,170,60,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Drawn at 2× and shown at 1×, so labels stay crisp on retina screens.
function textSprite(text, color, px) {
  const S = 2;
  const font = `600 ${px * S}px ${
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-sans")
      .trim() || "sans-serif"
  }`;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width + 8 * S);
  canvas.height = Math.ceil(px * 1.6 * S);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 4 * S;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    depthWrite: false,
    transparent: true,
  });
  const sprite = new THREE.Sprite(material);
  sprite.userData.size = { w: canvas.width / S, h: canvas.height / S };
  sprite.renderOrder = 5;
  return sprite;
}

function disposeSprite(sprite) {
  sprite.material.map.dispose();
  sprite.material.dispose();
}

export function createOrbit(host, { onHover, onSelect }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = "block";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const starLight = new THREE.PointLight(0xffe2b0, 120, 0, 1.4);
  scene.add(starLight);

  const backdrop = new THREE.BufferGeometry();
  const starPositions = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const v = new THREE.Vector3()
      .randomDirection()
      .multiplyScalar(120 + Math.random() * 60);
    starPositions.set([v.x, v.y, v.z], i * 3);
  }
  backdrop.setAttribute(
    "position",
    new THREE.BufferAttribute(starPositions, 3),
  );
  const backdropMat = new THREE.PointsMaterial({
    color: 0xcbd5e1,
    size: 1.4,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.7,
  });
  scene.add(new THREE.Points(backdrop, backdropMat));

  const sphere = new THREE.SphereGeometry(1, 32, 16);
  const glowMap = glowTexture();
  const starMat = new THREE.ShaderMaterial({
    vertexShader: sunVertex,
    fragmentShader: sunFragment,
    uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
  });
  const star = new THREE.Mesh(sphere, starMat);
  star.scale.setScalar(0.7);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowMap,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  scene.add(star, glow);
  let starLabel = null;

  const system = new THREE.Group();
  scene.add(system);
  const planets = new Map();
  const tweens = [];
  const flights = [];
  const view = { ring: 3 };
  let brightness = 1;
  let flash = 0;
  let shippedToday = 0;

  function tween(dur, update, done, delay = 0) {
    tweens.push({ dur, update, done, time: -delay });
  }

  function setStarLabel(count) {
    if (starLabel) {
      scene.remove(starLabel);
      disposeSprite(starLabel);
    }
    starLabel = textSprite(
      `${count} shipped today`,
      "rgba(255,226,170,0.95)",
      11,
    );
    scene.add(starLabel);
    sizeSprites();
  }

  function addPlanet(key, owner) {
    const color = ownerColor(key);
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    paintPlanet(canvas, color, 0);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    // The emissive copy keeps the face readable on the side away from the star.
    const material = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.7,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 0.3,
    });
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(sphere, material);
    group.add(mesh);
    const label = textSprite(owner, "#e2e8f0", 11);
    group.add(label);
    system.add(group);
    const planet = {
      key,
      owner,
      group,
      mesh,
      material,
      map,
      canvas,
      color,
      count: 0,
      label,
      moons: new Map(),
      size: 0.3,
      angle: 0,
      targetAngle: 0,
      scale: 0,
    };
    mesh.userData.planet = planet;
    planets.set(key, planet);
    return planet;
  }

  function removePlanet(planet, calm) {
    planets.delete(planet.key);
    const done = () => {
      system.remove(planet.group);
      planet.material.dispose();
      planet.map.dispose();
      disposeSprite(planet.label);
      for (const moon of planet.moons.values()) disposeMoon(moon);
    };
    if (calm) return done();
    const from = planet.group.scale.x;
    tween(
      0.5,
      (p) => planet.group.scale.setScalar(from * (1 - easeIn(p))),
      done,
    );
  }

  // Evenly spaced rings, oldest work closest to the planet.
  function moonOrbit(rank, planetSize) {
    return planetSize + 0.35 + rank * 0.2;
  }

  function addMoon(planet, item) {
    const material = new THREE.MeshStandardMaterial({
      roughness: 0.6,
      emissive: 0x000000,
    });
    const mesh = new THREE.Mesh(sphere, material);
    mesh.scale.setScalar(0.1);
    const pivot = new THREE.Group();
    pivot.rotation.set(
      (Math.random() - 0.5) * 0.9,
      Math.random() * Math.PI,
      (Math.random() - 0.5) * 0.9,
    );
    const ringGeo = new THREE.BufferGeometry().setFromPoints(
      new THREE.Path().absarc(0, 0, 1, 0, Math.PI * 2).getSpacedPoints(64),
    );
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.LineBasicMaterial({
      transparent: true,
      opacity: 0.16,
    });
    const ring = new THREE.LineLoop(ringGeo, ringMat);
    pivot.add(mesh, ring);
    planet.group.add(pivot);
    const moon = {
      item,
      planet,
      mesh,
      material,
      pivot,
      ring,
      ringMat,
      angle: Math.random() * Math.PI * 2,
      radius: 0,
      targetRadius: 0,
    };
    mesh.userData.moon = moon;
    planet.moons.set(item.id, moon);
    return moon;
  }

  function disposeMoon(moon) {
    moon.material.dispose();
    moon.ring.geometry.dispose();
    moon.ringMat.dispose();
  }

  function updateMoon(moon, rank, planetSize, calm) {
    const color = ageColor(ageDays(moon.item));
    moon.material.color.copy(color);
    moon.ringMat.color.copy(color);
    moon.targetRadius = moonOrbit(rank, planetSize);
    if (calm || moon.radius === 0) moon.radius = moon.targetRadius;
  }

  function placeMoon(moon) {
    moon.mesh.position.set(
      Math.cos(moon.angle) * moon.radius,
      0,
      Math.sin(moon.angle) * moon.radius,
    );
    moon.ring.scale.setScalar(moon.radius);
  }

  function shrinkMoon(moon) {
    moon.planet.moons.delete(moon.item.id);
    const from = moon.mesh.scale.x;
    tween(
      0.4,
      (p) => {
        moon.mesh.scale.setScalar(from * (1 - p));
        moon.ringMat.opacity = 0.16 * (1 - p);
      },
      () => {
        moon.pivot.parent?.remove(moon.pivot);
        disposeMoon(moon);
      },
    );
  }

  // Detach the moon and let it fall into the star along a curve, leaving a trail.
  function flyToStar(mesh, color, delay) {
    const from = mesh.getWorldPosition(new THREE.Vector3());
    scene.attach(mesh);
    const side = new THREE.Vector3(-from.z, 0, from.x)
      .normalize()
      .multiplyScalar(from.length() * 0.45);
    const curve = new THREE.QuadraticBezierCurve3(
      from,
      from
        .clone()
        .multiplyScalar(0.5)
        .add(side)
        .setY(from.y + 1.2),
      new THREE.Vector3(0, 0, 0),
    );
    const trailGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 24 }, () => from.clone()),
    );
    const trailMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
    });
    const trail = new THREE.Line(trailGeo, trailMat);
    scene.add(trail);
    const startScale = mesh.scale.x;
    flights.push({
      mesh,
      curve,
      trail,
      trailGeo,
      trailMat,
      startScale,
      time: -delay,
      dur: 1.5,
      history: [],
    });
  }

  function stepFlights(dt) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.time += dt;
      if (f.time < 0) continue;
      const p = Math.min(1, f.time / f.dur);
      const point = f.curve.getPoint(easeIn(p) * 0.6 + p * 0.4);
      f.mesh.position.copy(point);
      f.mesh.scale.setScalar(f.startScale * (1 - p * 0.7));
      f.history.unshift(point.clone());
      f.history.length = Math.min(f.history.length, 24);
      const pos = f.trailGeo.attributes.position;
      for (let k = 0; k < 24; k++) {
        const h = f.history[Math.min(k, f.history.length - 1)];
        pos.setXYZ(k, h.x, h.y, h.z);
      }
      pos.needsUpdate = true;
      if (p < 1) continue;
      flights.splice(i, 1);
      scene.remove(f.mesh, f.trail);
      f.mesh.material.dispose();
      f.trailGeo.dispose();
      f.trailMat.dispose();
      flash = 1;
      showShipped();
    }
  }

  function comet(delay) {
    const material = new THREE.MeshBasicMaterial({ color: STAR_COLOR });
    const mesh = new THREE.Mesh(sphere, material);
    mesh.scale.setScalar(0.08);
    const a = Math.random() * Math.PI * 2;
    const r = view.ring * 1.8;
    mesh.position.set(Math.cos(a) * r, 2.5, Math.sin(a) * r);
    scene.add(mesh);
    flyToStar(mesh, STAR_COLOR, delay);
  }

  // Ships still in flight only count once they reach the star.
  function showShipped() {
    const count = Math.max(0, shippedToday - flights.length);
    brightness = 1 + Math.log2(1 + count) * 0.35;
    setStarLabel(count);
  }

  function layout(calm) {
    const ordered = [...planets.values()].sort((a, b) =>
      a.owner.localeCompare(b.owner),
    );
    const n = Math.max(1, ordered.length);
    // Room for each planet and its widest moons along the ring.
    view.ring = Math.max(3.4, (n * 4.2) / (Math.PI * 2));
    ordered.forEach((planet, i) => {
      planet.targetAngle = (i / n) * Math.PI * 2;
      if (calm || planet.scale === 0) planet.angle = planet.targetAngle;
    });
    fit();
  }

  function sync(
    members,
    items,
    shippedIds,
    shippedCount,
    { instant = false } = {},
  ) {
    const calm = instant || reducedMotion.matches;
    const byOwner = new Map(
      members.map((m) => [m.id, { owner: m.name, items: [] }]),
    );
    for (const item of items) {
      const key = item.ownerId;
      if (!byOwner.has(key)) {
        byOwner.set(key, {
          owner: item.owner,
          items: [],
        });
      }
      byOwner.get(key).items.push(item);
    }
    const shipped = new Set(shippedIds);
    let delay = 0;

    for (const planet of [...planets.values()]) {
      for (const [id, moon] of [...planet.moons]) {
        if (byOwner.get(planet.key)?.items.some((i) => i.id === id)) continue;
        planet.moons.delete(id);
        if (!calm && shipped.has(id)) {
          shipped.delete(id);
          flyToStar(moon.mesh, moon.material.color.clone(), delay);
          delay += 0.25;
          moon.pivot.parent?.remove(moon.pivot);
          moon.ring.geometry.dispose();
          moon.ringMat.dispose();
        } else if (calm) {
          moon.pivot.parent?.remove(moon.pivot);
          disposeMoon(moon);
        } else {
          shrinkMoon(moon);
        }
      }
      if (!byOwner.has(planet.key)) removePlanet(planet, calm);
    }

    for (const [key, { owner, items: list }] of byOwner) {
      const planet = planets.get(key) ?? addPlanet(key, owner);
      if (planet.count !== list.length) {
        planet.count = list.length;
        paintPlanet(planet.canvas, planet.color, planet.count);
        planet.map.needsUpdate = true;
      }
      planet.size = 0.36 + Math.sqrt(list.length) * 0.12;
      list.sort(
        (a, b) => (a.startedAt ?? Infinity) - (b.startedAt ?? Infinity),
      );
      list.forEach((item, rank) => {
        let moon = planet.moons.get(item.id);
        const fresh = !moon;
        moon ??= addMoon(planet, item);
        moon.item = item;
        updateMoon(moon, rank, planet.size, calm);
        if (fresh && !calm) {
          moon.mesh.scale.setScalar(0.001);
          tween(0.5, (p) => moon.mesh.scale.setScalar(0.1 * easeOut(p)));
        }
      });
    }

    if (!calm) shipped.forEach(() => comet((delay += 0.25)));
    shippedToday = shippedCount;
    showShipped();
    layout(calm);
    render(performance.now());
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;

  function hitAt(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const targets = [];
    for (const planet of planets.values()) {
      targets.push(planet.mesh);
      for (const moon of planet.moons.values()) targets.push(moon.mesh);
    }
    const hit = raycaster.intersectObjects(targets, false)[0];
    return hit ? { object: hit.object, rect } : null;
  }

  function onPointerMove(event) {
    const hit = hitAt(event);
    const object = hit?.object ?? null;
    if (object !== hovered) {
      if (hovered?.userData.moon) hovered.material.emissive.set(0x000000);
      if (object?.userData.moon) object.material.emissive.set(0x555555);
      hovered = object;
      renderer.domElement.style.cursor = object?.userData.moon ? "pointer" : "";
      if (reducedMotion.matches) render(performance.now());
    }
    if (!hit) return onHover(null);
    const at = {
      x: event.clientX - hit.rect.left,
      y: event.clientY - hit.rect.top,
    };
    const { moon, planet } = object.userData;
    if (moon) return onHover({ ...at, item: moon.item });
    const ages = [...planet.moons.values()].map((m) => ageDays(m.item));
    onHover({
      ...at,
      planet: {
        owner: planet.owner,
        count: planet.moons.size,
        oldest: Math.floor(Math.max(0, ...ages)),
      },
    });
  }

  function onPointerLeave() {
    if (hovered?.userData.moon) hovered.material.emissive.set(0x000000);
    hovered = null;
    renderer.domElement.style.cursor = "";
    onHover(null);
  }

  function onClick(event) {
    const moon = hitAt(event)?.object.userData.moon;
    if (moon) onSelect(moon.item);
  }

  const el = renderer.domElement;
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerleave", onPointerLeave);
  el.addEventListener("click", onClick);

  function sizeSprites() {
    const h = host.clientHeight || 1;
    const dist = camera.position.length();
    const worldPerPx = (2 * dist * Math.tan((FOV * Math.PI) / 360)) / h;
    const size = (sprite) => {
      const { w, h: sh } = sprite.userData.size;
      sprite.scale.set(w * worldPerPx, sh * worldPerPx, 1);
    };
    if (starLabel) {
      size(starLabel);
      starLabel.position.set(0, -1.15, 0);
    }
    for (const planet of planets.values()) size(planet.label);
  }

  function fit() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.clearViewOffset();
    const dir = new THREE.Vector3(0, Math.sin(ELEVATION), Math.cos(ELEVATION));
    const reach = view.ring + 1.5;
    const points = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      points.push(
        new THREE.Vector3(Math.cos(a) * reach, 0.6, Math.sin(a) * reach),
        new THREE.Vector3(Math.cos(a) * reach, -0.6, Math.sin(a) * reach),
      );
    }
    // The tilted near side projects lower than the far side rises, so fit the
    // projected span rather than the distance from centre, then recentre it.
    let dist = reach * 6;
    let centerY = 0;
    const v = new THREE.Vector3();
    for (let pass = 0; pass < 6; pass++) {
      camera.position.copy(dir).multiplyScalar(dist);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      let x = 0;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const p of points) {
        v.copy(p).project(camera);
        x = Math.max(x, Math.abs(v.x));
        y0 = Math.min(y0, v.y);
        y1 = Math.max(y1, v.y);
      }
      centerY = (y0 + y1) / 2;
      dist *= Math.max(x, (y1 - y0) / 2) / 0.94;
    }
    camera.position.copy(dir).multiplyScalar(dist);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(w, h, 0, (-centerY * h) / 2, w, h);
    sizeSprites();
  }

  let raf = 0;
  let last = performance.now();
  let lastDraw = 0;
  let visible = true;

  function render(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const moving = !reducedMotion.matches;
    if (moving) system.rotation.y += SYSTEM_SPIN * dt;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i];
      t.time += dt;
      if (t.time < 0) continue;
      const p = Math.min(1, t.time / t.dur);
      t.update(p);
      if (p < 1) continue;
      tweens.splice(i, 1);
      t.done?.();
    }
    stepFlights(dt);
    for (const planet of planets.values()) {
      planet.scale += (1 - planet.scale) * Math.min(1, dt * 3);
      if (!moving) planet.scale = 1;
      planet.angle += (planet.targetAngle - planet.angle) * Math.min(1, dt * 2);
      planet.group.position.set(
        Math.cos(planet.angle) * view.ring,
        0,
        Math.sin(planet.angle) * view.ring,
      );
      planet.group.scale.setScalar(planet.scale);
      planet.mesh.scale.setScalar(planet.size);
      planet.mesh.lookAt(camera.position);
      planet.label.position.set(0, -planet.size - 0.32, 0);
      for (const moon of planet.moons.values()) {
        moon.radius += (moon.targetRadius - moon.radius) * Math.min(1, dt * 2);
        if (moving) moon.angle += (0.55 / moon.radius ** 1.5) * dt;
        placeMoon(moon);
      }
    }
    flash = Math.max(0, flash - dt * 1.4);
    const glowSize = 3.2 * brightness * (1 + flash * 0.8);
    glow.scale.set(glowSize, glowSize, 1);
    star.scale.setScalar(0.55 + brightness * 0.15 + flash * 0.2);
    if (moving) {
      star.rotation.y += dt * 0.05;
      starMat.uniforms.uTime.value += dt;
    }
    starMat.uniforms.uFlash.value = flash;
    starLight.intensity = 40 * brightness * (1 + flash);
    renderer.render(scene, camera);
  }

  // Keeps orbiting while on screen; stops entirely when scrolled away.
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!visible || now - lastDraw < FRAME_MS) return;
    lastDraw = now;
    render(now);
  }

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = performance.now();
  });
  intersection.observe(host);
  const resizeObserver = new ResizeObserver(() => {
    fit();
    render(performance.now());
  });
  resizeObserver.observe(host);
  if (!reducedMotion.matches) raf = requestAnimationFrame(frame);

  function dispose() {
    cancelAnimationFrame(raf);
    intersection.disconnect();
    resizeObserver.disconnect();
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerleave", onPointerLeave);
    el.removeEventListener("click", onClick);
    for (const planet of [...planets.values()]) removePlanet(planet, true);
    for (const f of flights) {
      f.mesh.material.dispose();
      f.trailGeo.dispose();
      f.trailMat.dispose();
    }
    if (starLabel) disposeSprite(starLabel);
    glow.material.dispose();
    [starMat, backdropMat].forEach((m) => m.dispose());
    [sphere, backdrop].forEach((g) => g.dispose());
    glowMap.dispose();
    renderer.dispose();
    el.remove();
  }

  return { sync, dispose };
}
