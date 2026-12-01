const RESOLUTION = 0.5;
const FRAME_MS = 1000 / 30;

const vertexSource = `
  attribute vec2 aPos;
  void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uStorm;
  uniform float uDark;
  uniform vec3 uBg;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    float aspect = uRes.x / uRes.y;
    vec2 p = vec2(uv.x * aspect, uv.y);
    float storm = clamp(uStorm, 0.0, 1.0);

    vec3 dayTop = mix(vec3(0.42, 0.66, 0.97), vec3(0.52, 0.56, 0.63), storm);
    vec3 dayLow = mix(vec3(0.86, 0.92, 0.99), vec3(0.76, 0.78, 0.82), storm);
    vec3 nightTop = mix(vec3(0.03, 0.07, 0.19), vec3(0.07, 0.08, 0.1), storm);
    vec3 nightLow = mix(vec3(0.08, 0.13, 0.27), vec3(0.11, 0.12, 0.14), storm);
    vec3 sky = mix(mix(dayLow, dayTop, uv.y), mix(nightLow, nightTop, uv.y), uDark);

    float d = length(p - vec2(aspect * 0.84, 0.9));
    float glow = exp(-d * 3.2) * (1.0 - storm * 0.9);
    sky += glow * mix(vec3(1.0, 0.86, 0.55) * 0.6, vec3(0.65, 0.75, 1.0) * 0.3, uDark);

    vec2 cell = floor(gl_FragCoord.xy);
    float star = step(0.9975, hash(cell)) * (0.6 + 0.4 * sin(uTime * 2.0 + hash(cell + 7.0) * 30.0));
    sky += star * uDark * (1.0 - storm) * smoothstep(0.3, 0.9, uv.y) * 0.45;

    vec2 q = gl_FragCoord.xy / 240.0 * vec2(1.0, 1.7) + vec2(uTime * 0.03, 0.0);
    // fbm clusters around 0.5; stretch it so cover thresholds bite.
    float n = clamp((fbm(q + fbm(q * 0.6 + uTime * 0.006)) - 0.22) / 0.42, 0.0, 1.0);
    float cover = mix(0.72, 0.22, storm);
    float cloud = smoothstep(cover, cover + 0.3, n) * smoothstep(-0.2, 0.6, uv.y);
    vec3 cloudCol = mix(
      mix(vec3(1.0), vec3(0.5, 0.53, 0.58), storm),
      mix(vec3(0.32, 0.38, 0.5), vec3(0.17, 0.18, 0.21), storm),
      uDark
    );
    cloudCol *= mix(1.0, 0.72, smoothstep(cover + 0.1, cover + 0.45, n) * storm);
    sky = mix(sky, cloudCol, cloud * 0.92);

    float rain = smoothstep(0.62, 0.9, storm);
    float x = gl_FragCoord.x + gl_FragCoord.y * 0.18;
    float column = floor(x / 3.0);
    float speed = 1.6 + hash(vec2(column, 1.0));
    float y = gl_FragCoord.y / 22.0 + uTime * speed * 3.0 + hash(vec2(column, 2.0)) * 10.0;
    float streak = step(0.9, hash(vec2(column, floor(y))))
      * smoothstep(0.0, 0.5, fract(y)) * (1.0 - fract(y))
      * step(fract(x / 3.0), 0.34);
    sky = mix(sky, mix(vec3(0.62, 0.68, 0.78), vec3(0.55, 0.62, 0.75), uDark), streak * rain * 0.55);

    gl_FragColor = vec4(mix(uBg, sky, 0.72), 1.0);
  }
`;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

// Brief clearing when an issue ships: open quickly, hold, then close again.
function breakAmount(sinceMs) {
  const t = sinceMs / 1000;
  if (t < 0 || t > 5) return 0;
  if (t < 0.6) return t / 0.6;
  if (t < 3) return 1;
  return 1 - (t - 3) / 2;
}

export function createSky(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(
    ["uRes", "uTime", "uStorm", "uDark", "uBg"].map((n) => [
      n,
      gl.getUniformLocation(program, n),
    ]),
  );

  let target = null;
  let storm = 0.5;
  let breakAt = -Infinity;
  let dark = 0;
  let bg = [0, 0, 0];
  let raf = 0;
  let lastDraw = 0;
  let lastTick = performance.now();
  const start = performance.now();

  function resize() {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * RESOLUTION));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * RESOLUTION));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw(performance.now());
  }

  function draw(now) {
    const dt = Math.min((now - lastTick) / 1000, 0.25);
    lastTick = now;
    if (target !== null) storm += (target - storm) * Math.min(1, dt * 0.8);
    const calm = reducedMotion.matches;
    const effective = Math.max(
      0,
      storm - (calm ? 0 : breakAmount(now - breakAt)) * 0.85,
    );
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, calm ? 0 : (now - start) / 1000);
    gl.uniform1f(u.uStorm, effective);
    gl.uniform1f(u.uDark, dark);
    gl.uniform3f(u.uBg, ...bg);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - lastDraw < FRAME_MS) return;
    lastDraw = now;
    draw(now);
  }

  function setTheme(isDark, bgHex) {
    dark = isDark ? 1 : 0;
    bg = hexToRgb(bgHex);
    draw(performance.now());
  }

  function setStorm(value) {
    const first = target === null;
    target = value;
    if (first || reducedMotion.matches) {
      storm = value;
      draw(performance.now());
    }
  }

  function clearSkies() {
    breakAt = performance.now();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  if (!reducedMotion.matches) raf = requestAnimationFrame(frame);

  function dispose() {
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  }

  return { setStorm, setTheme, clearSkies, dispose };
}
