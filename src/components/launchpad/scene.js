import * as THREE from "three";

const FOV = 35;
const CAMERA_Z = 20;
const RISE_S = 0.45;
const IGNITE_S = 1.2;
const ASCENT_S = 1.7;
const POOL_SIZE = 9000;
const GRAVITY = 7;

const TWINKLE = 1;
const BOUNCE = 2;
const TRAIL = 4;

const NOZZLE_Y = -1.68;
const BODY_PROFILE = [
  [0, -1.35],
  [0.36, -1.35],
  [0.48, -1.15],
  [0.5, -1.0],
  [0.5, 0.3],
  [0.44, 0.75],
];
const NOSE_PROFILE = [
  [0.44, 0.75],
  [0.34, 1.1],
  [0.2, 1.38],
  [0.06, 1.55],
  [0, 1.6],
];

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  uniform float uScale;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
    vAlpha = aAlpha;
    vColor = aColor;
  }
`;

const fragmentShader = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, a * a * vAlpha);
    #include <colorspace_fragment>
  }
`;

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function cssVar(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function isDarkTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

function ownerColor(name) {
  if (!name) return new THREE.Color("#ffd166");
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return new THREE.Color().setHSL((h % 360) / 360, 0.8, 0.62);
}

function createParticles() {
  const pos = new Float32Array(POOL_SIZE * 3);
  const vel = new Float32Array(POOL_SIZE * 3);
  const color = new Float32Array(POOL_SIZE * 3);
  const color0 = new Float32Array(POOL_SIZE * 3);
  const color1 = new Float32Array(POOL_SIZE * 3);
  const size = new Float32Array(POOL_SIZE);
  const alpha = new Float32Array(POOL_SIZE);
  const age = new Float32Array(POOL_SIZE);
  const life = new Float32Array(POOL_SIZE);
  const size0 = new Float32Array(POOL_SIZE);
  const size1 = new Float32Array(POOL_SIZE);
  const gravity = new Float32Array(POOL_SIZE);
  const drag = new Float32Array(POOL_SIZE);
  const flags = new Uint8Array(POOL_SIZE);
  const seed = new Float32Array(POOL_SIZE);

  const geometry = new THREE.BufferGeometry();
  const attr = (array, n) =>
    new THREE.BufferAttribute(array, n).setUsage(THREE.DynamicDrawUsage);
  const posAttr = attr(pos, 3);
  const colorAttr = attr(color, 3);
  const sizeAttr = attr(size, 1);
  const alphaAttr = attr(alpha, 1);
  geometry.setAttribute("position", posAttr);
  geometry.setAttribute("aColor", colorAttr);
  geometry.setAttribute("aSize", sizeAttr);
  geometry.setAttribute("aAlpha", alphaAttr);

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { uScale: { value: 1 } },
    transparent: true,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  // The bounding sphere is computed from the initial all-zero buffer.
  points.frustumCulled = false;

  let cursor = 0;
  let alive = 0;
  const trails = [];

  function spawn(x, y, z, vx, vy, vz, lifeS, s0, s1, c0, c1, g, d, f = 0) {
    const i = cursor;
    cursor = (cursor + 1) % POOL_SIZE;
    const i3 = i * 3;
    pos[i3] = x;
    pos[i3 + 1] = y;
    pos[i3 + 2] = z;
    vel[i3] = vx;
    vel[i3 + 1] = vy;
    vel[i3 + 2] = vz;
    color0[i3] = c0.r;
    color0[i3 + 1] = c0.g;
    color0[i3 + 2] = c0.b;
    color1[i3] = c1.r;
    color1[i3 + 1] = c1.g;
    color1[i3 + 2] = c1.b;
    age[i] = 0;
    life[i] = lifeS;
    size0[i] = s0;
    size1[i] = s1;
    gravity[i] = g;
    drag[i] = d;
    flags[i] = f;
    seed[i] = Math.random() * Math.PI * 2;
  }

  function update(dt, floorY) {
    alive = 0;
    trails.length = 0;
    for (let i = 0; i < POOL_SIZE; i++) {
      if (life[i] === 0) continue;
      age[i] += dt;
      if (age[i] >= life[i]) {
        life[i] = 0;
        size[i] = 0;
        alpha[i] = 0;
        continue;
      }
      alive++;
      const i3 = i * 3;
      const k = Math.pow(drag[i], dt * 60);
      vel[i3] *= k;
      vel[i3 + 1] = vel[i3 + 1] * k - gravity[i] * dt;
      vel[i3 + 2] *= k;
      pos[i3] += vel[i3] * dt;
      pos[i3 + 1] += vel[i3 + 1] * dt;
      pos[i3 + 2] += vel[i3 + 2] * dt;
      if (flags[i] & BOUNCE && pos[i3 + 1] < floorY && vel[i3 + 1] < 0) {
        pos[i3 + 1] = floorY;
        vel[i3 + 1] *= -0.3;
        vel[i3] *= 0.5;
        vel[i3 + 2] *= 0.5;
      }
      const p = age[i] / life[i];
      size[i] = size0[i] + (size1[i] - size0[i]) * p;
      color[i3] = color0[i3] + (color1[i3] - color0[i3]) * p;
      color[i3 + 1] = color0[i3 + 1] + (color1[i3 + 1] - color0[i3 + 1]) * p;
      color[i3 + 2] = color0[i3 + 2] + (color1[i3 + 2] - color0[i3 + 2]) * p;
      let a = Math.min(1, age[i] * 20) * (1 - p) ** 1.5;
      if (flags[i] & TWINKLE)
        a *= 0.55 + 0.45 * Math.sin(age[i] * 40 + seed[i]);
      alpha[i] = a;
      if (flags[i] & TRAIL && p < 0.7 && Math.random() < 0.5) trails.push(i);
    }
    for (const i of trails) {
      const i3 = i * 3;
      const c = new THREE.Color(color[i3], color[i3 + 1], color[i3 + 2]);
      spawn(
        pos[i3],
        pos[i3 + 1],
        pos[i3 + 2],
        0,
        0,
        0,
        0.45,
        size[i] * 0.6,
        0.02,
        c,
        c,
        GRAVITY * 0.1,
        0.9,
      );
    }
    posAttr.needsUpdate = true;
    colorAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    return alive;
  }

  function setBlending(blending) {
    if (material.blending === blending) return;
    material.blending = blending;
    material.needsUpdate = true;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return { points, material, spawn, update, setBlending, dispose };
}

function createGeometries() {
  const lathe = (profile) =>
    new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      48,
    );

  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.42, -0.38);
  finShape.lineTo(0.46, -0.8);
  finShape.lineTo(0, -0.55);
  finShape.closePath();
  const fin = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  fin.translate(0, 0, -0.035);

  return {
    body: lathe(BODY_PROFILE),
    nose: lathe(NOSE_PROFILE),
    fin,
    band: new THREE.TorusGeometry(0.48, 0.035, 12, 48),
    nozzle: new THREE.CylinderGeometry(0.2, 0.3, 0.32, 24, 1, true),
    porthole: new THREE.TorusGeometry(0.12, 0.03, 12, 32),
    glass: new THREE.CircleGeometry(0.11, 24),
    // Centered on +z, where the camera looks from.
    strip: new THREE.CylinderGeometry(
      0.503,
      0.503,
      1.2,
      24,
      1,
      true,
      -0.42,
      0.84,
    ),
  };
}

function stripTexture(text, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 366;
  const ctx = canvas.getContext("2d");
  const font = (px) => `700 ${px}px ${cssVar("--font-mono") || "monospace"}`;
  ctx.font = font(78);
  const width = ctx.measureText(text).width;
  ctx.font = font(78 * Math.min(1, 330 / width));
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function buildRocket(geo, rocket, dark) {
  const group = new THREE.Group();
  group.rotation.order = "ZYX";
  const label = stripTexture(rocket.identifier, dark ? "#111318" : "#f4f5f7");
  const materials = [
    new THREE.MeshStandardMaterial({
      color: dark ? "#eef1f6" : "#272c38",
      metalness: 0.1,
      roughness: 0.45,
    }),
    new THREE.MeshStandardMaterial({ color: rocket.color, roughness: 0.5 }),
    new THREE.MeshStandardMaterial({
      color: "#8b93a3",
      metalness: 0.6,
      roughness: 0.3,
      side: THREE.DoubleSide,
    }),
    new THREE.MeshStandardMaterial({
      color: "#9ad1ff",
      emissive: "#3b82f6",
      emissiveIntensity: 0.6,
      roughness: 0.1,
    }),
    new THREE.MeshStandardMaterial({
      map: label,
      transparent: true,
      roughness: 0.45,
    }),
  ];
  const [bodyMat, accentMat, metalMat, glassMat, stripMat] = materials;

  const add = (geometry, material, setup) => {
    const mesh = new THREE.Mesh(geometry, material);
    setup?.(mesh);
    group.add(mesh);
  };
  add(geo.body, bodyMat);
  add(geo.nose, accentMat);
  add(geo.strip, stripMat, (m) => (m.position.y = -0.35));
  add(geo.band, accentMat, (m) => {
    m.position.y = -1.18;
    m.rotation.x = Math.PI / 2;
  });
  add(geo.nozzle, metalMat, (m) => (m.position.y = -1.5));
  add(geo.porthole, metalMat, (m) => {
    m.position.set(0, 0.55, 0.47);
    m.rotation.x = -0.13;
  });
  add(geo.glass, glassMat, (m) => {
    m.position.set(0, 0.55, 0.465);
    m.rotation.x = -0.13;
  });
  // Fins at 60°, 180° and 300° so none covers the identifier facing the camera.
  for (const theta of [Math.PI / 3, Math.PI, (5 * Math.PI) / 3]) {
    const pivot = new THREE.Group();
    pivot.rotation.y = theta - Math.PI / 2;
    const fin = new THREE.Mesh(geo.fin, accentMat);
    fin.position.set(0.46, -0.75, 0);
    pivot.add(fin);
    group.add(pivot);
  }

  return {
    group,
    dispose() {
      materials.forEach((m) => m.dispose());
      label.dispose();
    },
  };
}

export function createLaunchpad(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = "block";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.z = CAMERA_Z;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-4, 6, 8);
  scene.add(sun);
  const engineLight = new THREE.PointLight(0xff9a3c, 0, 6, 1.5);
  scene.add(engineLight);

  const glow = createParticles();
  const smoke = createParticles();
  smoke.points.renderOrder = 1;
  glow.points.renderOrder = 2;
  scene.add(smoke.points, glow.points);

  const geo = createGeometries();
  const flights = [];
  const view = { w: 1, h: 1 };

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const halfFov = Math.tan((FOV * Math.PI) / 360);
    view.h = 2 * CAMERA_Z * halfFov;
    view.w = (view.h * w) / h;
    const scale = (renderer.getPixelRatio() * h) / (2 * halfFov);
    glow.material.uniforms.uScale.value = scale;
    smoke.material.uniforms.uScale.value = scale;
  }
  resize();
  window.addEventListener("resize", resize);

  const nozzle = new THREE.Vector3();
  const down = new THREE.Vector3();
  const fireStart = new THREE.Color("#fff3b0");
  const fireEnd = new THREE.Color("#ff5a1f");
  const white = new THREE.Color("#fff8e7");

  const pending = [];
  let clock = 0;

  function after(seconds, run) {
    pending.push({ at: clock + seconds, run });
  }

  function launch(rocket) {
    const dark = isDarkTheme();
    // Additive glow vanishes on a light background.
    glow.setBlending(dark ? THREE.AdditiveBlending : THREE.NormalBlending);
    const model = buildRocket(geo, rocket, dark);
    const x0 = rand(-0.55, 0.55) * (view.w / 2);
    const flight = {
      rocket,
      model,
      t: 0,
      x0,
      drift: clamp(rand(-1.2, 1.2), -view.w / 2 + 2 - x0, view.w / 2 - 2 - x0),
      y0: -view.h / 2 - 2,
      yPad: -view.h / 2 + 2,
      yA: view.h * rand(0.08, 0.16),
      spin: rand(0, Math.PI * 2),
      emit: 0,
      liftedOff: false,
      smokeStart: new THREE.Color(dark ? "#9aa3b5" : "#a3a9b5"),
      smokeEnd: new THREE.Color(dark ? "#334155" : "#dde0e6"),
    };
    flight.prevX = x0;
    flight.prevY = flight.y0;
    scene.add(model.group);
    flights.push(flight);
    start();
  }

  // Rolls onto the pad, spools up the engine while held down, then climbs
  // ever faster until it bursts.
  function flightPath(f) {
    if (f.t < RISE_S) {
      const p = f.t / RISE_S;
      return {
        x: f.x0,
        y: f.y0 + (f.yPad - f.y0) * (1 - (1 - p) ** 3),
        throttle: 0,
        ascent: 0,
      };
    }
    if (f.t < RISE_S + IGNITE_S) {
      return {
        x: f.x0,
        y: f.yPad,
        throttle: (f.t - RISE_S) / IGNITE_S,
        ascent: 0,
      };
    }
    const a = Math.min(1, (f.t - RISE_S - IGNITE_S) / ASCENT_S);
    return {
      x: f.x0 + f.drift * a * a,
      y: f.yPad + (f.yA - f.yPad) * a ** 2.6,
      throttle: 1,
      ascent: a,
    };
  }

  function stepFlight(f, dt) {
    f.t += dt;
    const { x, y, throttle, ascent } = flightPath(f);
    const vx = (x - f.prevX) / dt;
    const vy = (y - f.prevY) / dt;
    f.prevX = x;
    f.prevY = y;

    const shake = throttle * (1 - ascent) * 0.05;
    const g = f.model.group;
    g.position.set(x + rand(-shake, shake), y + rand(-shake, shake) * 0.5, 0);
    g.rotation.set(
      0,
      Math.sin(f.t * 1.6 + f.spin) * 0.35,
      clamp(-Math.atan2(vx, Math.max(vy, 4)), -0.35, 0.35),
    );
    g.updateMatrixWorld();
    nozzle.set(0, NOZZLE_Y, 0).applyMatrix4(g.matrixWorld);
    down.set(0, -1, 0).transformDirection(g.matrixWorld);

    if (throttle > 0) {
      engineLight.position.copy(nozzle);
      engineLight.intensity = (20 + Math.random() * 15) * throttle;
    }
    if (ascent > 0 && !f.liftedOff) {
      f.liftedOff = true;
      liftoffCloud(f);
    }

    const onPad = ascent === 0;
    f.emit += (throttle > 0 ? 40 + 300 * throttle ** 1.5 : 0) * dt;
    while (f.emit >= 1) {
      f.emit--;
      const s = rand(3, 5) + throttle * rand(2, 4) + ascent * 3;
      glow.spawn(
        nozzle.x + rand(-0.06, 0.06),
        nozzle.y,
        nozzle.z + rand(-0.06, 0.06),
        down.x * s + rand(-0.9, 0.9) + vx * 0.2,
        down.y * s + vy * 0.2,
        down.z * s + rand(-0.9, 0.9),
        rand(0.25, 0.5) + ascent * 0.25,
        0.35 + throttle * 0.25,
        0.1,
        fireStart,
        fireEnd,
        0,
        0.9,
      );
      if (Math.random() < 0.55) {
        // On the pad the exhaust hits the ground and billows sideways.
        const side = onPad
          ? rand(-1, 1) * rand(1.5, 4.5) * throttle
          : rand(-0.6, 0.6);
        const s2 = onPad ? rand(0.2, 0.8) : rand(1.5, 3);
        smoke.spawn(
          nozzle.x,
          nozzle.y - 0.2,
          nozzle.z,
          down.x * s2 + side,
          down.y * s2 + (onPad ? rand(0.2, 1) : 0),
          down.z * s2 + rand(-0.6, 0.6),
          onPad ? rand(1.4, 2.4) : rand(1, 1.8),
          0.4,
          onPad ? 2.6 : 1.6,
          f.smokeStart,
          f.smokeEnd,
          -0.6,
          0.94,
        );
      }
    }

    if (ascent < 1) return true;
    burst(f, x, y);
    scene.remove(g);
    f.model.dispose();
    return false;
  }

  function liftoffCloud(f) {
    for (let i = 0; i < 70; i++) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      smoke.spawn(
        nozzle.x,
        nozzle.y,
        0,
        dir * rand(2, 7),
        rand(0, 1.2),
        rand(-1, 1),
        rand(1.8, 3),
        0.6,
        3,
        f.smokeStart,
        f.smokeEnd,
        -0.4,
        0.93,
      );
    }
  }

  function sphereBurst(
    x,
    y,
    count,
    speed,
    spread,
    lifeS,
    size,
    colorOf,
    flagsOf,
  ) {
    for (let i = 0; i < count; i++) {
      const u = rand(-1, 1);
      const th = rand(0, Math.PI * 2);
      const r = Math.sqrt(1 - u * u);
      const v = speed * (1 - spread * Math.random());
      const c = colorOf(i);
      glow.spawn(
        x,
        y,
        0,
        r * Math.cos(th) * v,
        u * v + 0.6,
        r * Math.sin(th) * v * 0.6,
        rand(lifeS * 0.8, lifeS * 1.2),
        size,
        size * 0.35,
        c,
        c.clone().multiplyScalar(0.6),
        GRAVITY * 0.5,
        0.95,
        flagsOf(i),
      );
    }
  }

  function burst(f, x, y) {
    const primary = new THREE.Color(f.rocket.color);
    const secondary = ownerColor(f.rocket.owner);
    const gold = new THREE.Color("#ffd27a");
    glow.spawn(x, y, 0.5, 0, 0, 0, 0.35, 10, 16, white, primary, 0, 1);
    glow.spawn(x, y, 0.6, 0, 0, 0, 0.5, 4, 7, white, secondary, 0, 1);

    sphereBurst(
      x,
      y,
      900,
      9,
      0.15,
      2.2,
      0.34,
      () => (Math.random() < 0.12 ? white : primary),
      (i) => (Math.random() < 0.4 ? TWINKLE : 0) | (i % 3 === 0 ? TRAIL : 0),
    );
    sphereBurst(
      x,
      y,
      260,
      4.2,
      0.3,
      1.7,
      0.3,
      () => secondary,
      () => 0,
    );

    const ringTurn = rand(0, Math.PI);
    for (let i = 0; i < 160; i++) {
      const th = (i / 160) * Math.PI * 2;
      const rx = Math.cos(th);
      const ry = Math.sin(th) * 0.45;
      const v = 7;
      glow.spawn(
        x,
        y,
        0,
        (rx * Math.cos(ringTurn) - ry * Math.sin(ringTurn)) * v,
        (rx * Math.sin(ringTurn) + ry * Math.cos(ringTurn)) * v,
        Math.sin(th) * v * 0.8,
        rand(1.6, 2),
        0.3,
        0.1,
        white,
        secondary,
        GRAVITY * 0.4,
        0.95,
        TWINKLE,
      );
    }

    for (let i = 0; i < 6; i++) {
      const th = (i / 6) * Math.PI * 2 + rand(-0.3, 0.3);
      const d = rand(2.4, 3.2);
      after(rand(0.55, 0.85), () => {
        const cx = x + Math.cos(th) * d;
        const cy = y + Math.sin(th) * d * 0.8 - 0.6;
        glow.spawn(cx, cy, 0.5, 0, 0, 0, 0.25, 2.5, 4, white, primary, 0, 1);
        sphereBurst(
          cx,
          cy,
          70,
          3.5,
          0.4,
          1.2,
          0.22,
          () => (Math.random() < 0.5 ? white : primary),
          () => TWINKLE,
        );
      });
    }

    after(0.9, () => {
      for (let i = 0; i < 140; i++) {
        glow.spawn(
          x + rand(-3, 3),
          y + rand(-2.4, 2.4),
          0,
          rand(-0.4, 0.4),
          rand(-0.4, 0.2),
          0,
          rand(2.6, 3.8),
          0.14,
          0.08,
          gold,
          gold,
          2.5,
          0.93,
          TWINKLE,
        );
      }
    });

    for (let i = 0; i < 60; i++) {
      const th = rand(0.2, Math.PI - 0.2);
      const speed = rand(1.5, 4);
      const c = Math.random() < 0.5 ? white : primary;
      glow.spawn(
        x,
        y,
        0,
        Math.cos(th) * speed,
        Math.sin(th) * speed,
        0,
        rand(3.2, 4.5),
        0.16,
        0.1,
        c,
        c,
        GRAVITY,
        0.985,
        BOUNCE | TWINKLE,
      );
    }
  }

  let raf = 0;
  let last = 0;

  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // Animation only runs while something is on screen; an idle dashboard costs nothing.
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    clock += dt;
    engineLight.intensity = 0;
    for (let i = pending.length - 1; i >= 0; i--) {
      if (pending[i].at <= clock) pending.splice(i, 1)[0].run();
    }
    for (let i = flights.length - 1; i >= 0; i--)
      if (!stepFlight(flights[i], dt)) flights.splice(i, 1);
    const floor = -view.h / 2 + 0.1;
    const alive = glow.update(dt, floor) + smoke.update(dt, floor);
    renderer.render(scene, camera);
    raf =
      flights.length || pending.length || alive
        ? requestAnimationFrame(frame)
        : 0;
  }

  function dispose() {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    flights.forEach((f) => f.model.dispose());
    glow.dispose();
    smoke.dispose();
    Object.values(geo).forEach((g) => g.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  }

  return { launch, dispose };
}
