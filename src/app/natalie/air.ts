// Staub im Abendlicht: rötlicher Dunst, in den schräg Licht fällt, davor
// schwebende Teilchen in verschiedener Entfernung. Nahe und ferne sind
// unscharf, die in der Mitte scharf, wie durch eine Kamera gesehen.

const LIGHT = `
  // Schräger Lichteinfall von oben rechts, p von 0 bis 1
  float light(vec2 p, float aspect) {
    vec2 d = (p - vec2(0.92, 1.12)) * vec2(aspect, 1.0);
    vec2 dir = normalize(vec2(-0.62, -1.0));
    float along = dot(d, dir);
    float across = abs(d.x * dir.y - d.y * dir.x);
    float beam = exp(-pow(across / (0.16 + along * 0.38), 2.0));
    return beam * exp(-max(along, 0.0) * 0.68);
  }
`

const HAZE_VERTEX = `
  attribute vec2 a;
  void main() { gl_Position = vec4(a, 0.0, 1.0); }
`
const HAZE_FRAGMENT = `
  precision highp float;
  uniform vec2 size;
  uniform float time, level;
  ${LIGHT}
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec2 p = gl_FragCoord.xy / size;
    float aspect = size.x / size.y;
    vec2 q = p * vec2(aspect, 1.0) * 1.7;
    float t = time * 0.035;
    vec2 warp = vec2(fbm(q + vec2(t, -t)), fbm(q + vec2(5.2 - t, 1.3)));
    float mist = fbm(q + warp * 1.6 + vec2(-t * 0.8, t * 0.5));
    float l = light(p + (warp - 0.5) * 0.10, aspect);
    float lit = l * (0.45 + 1.15 * mist) * (1.0 + level * 0.35);

    vec3 color = mix(vec3(0.23, 0.02, 0.075), vec3(0.52, 0.05, 0.16), mist * 1.1);
    // schwaches Gegenlicht unten links, damit die Schatten nicht zulaufen
    color += vec3(0.30, 0.02, 0.10) * mist * exp(-length((p - vec2(0.0, 0.1)) * vec2(aspect, 1.0)) * 1.8);
    color += vec3(0.88, 0.13, 0.24) * lit;
    color += vec3(0.55, 0.42, 0.42) * pow(lit, 2.2);
    gl_FragColor = vec4(color, 1.0);
  }
`

const DUST_VERTEX = `
  attribute vec4 seed; // x, y, Tiefe, Zufall
  uniform vec2 size;
  uniform float time, level, unit;
  varying float alpha, blur;
  ${LIGHT}
  void main() {
    float near = seed.z;
    float r = seed.w * 6.2832;
    float pace = 0.25 + near * 0.9;
    // Leichter Zug nach links oben, darüber mehrere langsame Schwingungen
    vec2 p = seed.xy + vec2(-0.0045, 0.0075) * time * pace;
    p += vec2(
      sin(time * 0.21 + r) * 0.018 + sin(time * 0.083 + r * 3.1 + seed.y * 5.0) * 0.035,
      cos(time * 0.17 + r * 2.3) * 0.014 + sin(time * 0.071 + r * 1.7 + seed.x * 4.0) * 0.028
    ) * (0.4 + near);
    p = fract(p) * 1.16 - 0.08;

    float focus = abs(near - 0.45) / 0.55;
    blur = smoothstep(0.12, 0.75, focus);
    float dot = mix(1.8, 4.4, fract(seed.w * 17.0)) * (0.6 + near * 0.8);
    float diameter = dot + blur * blur * (near > 0.45 ? 46.0 : 7.0) * (0.55 + fract(seed.w * 31.0) * 0.6);
    gl_PointSize = max(2.0, diameter * unit * 1.6);

    // Teilchen drehen sich und blitzen dabei im Licht kurz auf
    float turn = 0.62 + 0.38 * sin(time * (0.5 + fract(seed.w * 7.0)) + r * 5.0);
    float lit = light(p, size.x / size.y);
    float spread = mix(1.0, 0.13, smoothstep(0.0, 0.6, blur));
    alpha = (0.24 + 1.5 * lit) * turn * spread * (1.0 + level * 0.8);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }
`
const DUST_FRAGMENT = `
  precision mediump float;
  varying float alpha, blur;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float sharp = exp(-d * d * 7.0);
    float disc = (1.0 - smoothstep(0.5, 0.95, d)) * (0.8 + 0.2 * d);
    float a = mix(sharp, disc, blur) * alpha;
    vec3 color = mix(vec3(1.0, 0.86, 0.84), vec3(1.0, 0.45, 0.55), blur * 0.7);
    gl_FragColor = vec4(color * a, a);
  }
`

function program(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const p = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(p, shader)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null
  gl.useProgram(p)
  return p
}

function attribute(
  gl: WebGLRenderingContext,
  p: WebGLProgram,
  name: string,
  data: Float32Array,
  parts: number,
) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  const at = gl.getAttribLocation(p, name)
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, parts, gl.FLOAT, false, 0, 0)
}

export function createAir(
  hazeCanvas: HTMLCanvasElement,
  dustCanvas: HTMLCanvasElement,
  audio: HTMLAudioElement,
  envelope: number[],
) {
  // Ohne WebGL bleibt der Farbverlauf aus dem CSS stehen
  const haze = hazeCanvas.getContext("webgl", { alpha: false, antialias: false })
  const dust = dustCanvas.getContext("webgl", { antialias: false })
  if (!haze || !dust) return
  const hazeProgram = program(haze, HAZE_VERTEX, HAZE_FRAGMENT)
  const dustProgram = program(dust, DUST_VERTEX, DUST_FRAGMENT)
  if (!hazeProgram || !dustProgram) return

  attribute(haze, hazeProgram, "a", new Float32Array([-1, -1, 3, -1, -1, 3]), 2)
  const count = Math.round(Math.min(420, 170 + (innerWidth * innerHeight) / 4500))
  attribute(dust, dustProgram, "seed", Float32Array.from({ length: count * 4 }, Math.random), 4)
  dust.enable(dust.BLEND)
  dust.blendFunc(dust.ONE, dust.ONE)

  const at = (gl: WebGLRenderingContext, p: WebGLProgram) => ({
    size: gl.getUniformLocation(p, "size"),
    time: gl.getUniformLocation(p, "time"),
    level: gl.getUniformLocation(p, "level"),
    unit: gl.getUniformLocation(p, "unit"),
  })
  const hazeAt = at(haze, hazeProgram)
  const dustAt = at(dust, dustProgram)

  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let time = 40
  let level = 0
  let previous = 0
  let frame = 0

  const draw = () => {
    haze.uniform1f(hazeAt.time, time)
    haze.uniform1f(hazeAt.level, level)
    haze.drawArrays(haze.TRIANGLES, 0, 3)
    dust.uniform1f(dustAt.time, time)
    dust.uniform1f(dustAt.level, level)
    dust.clear(dust.COLOR_BUFFER_BIT)
    dust.drawArrays(dust.POINTS, 0, count)
  }

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = dustCanvas
    const dpr = Math.min(devicePixelRatio || 1, 2)
    // Der Dunst ist weich, ein Drittel der Auflösung reicht und schont den Akku
    hazeCanvas.width = Math.ceil(w / 3)
    hazeCanvas.height = Math.ceil(h / 3)
    dustCanvas.width = Math.ceil(w * dpr)
    dustCanvas.height = Math.ceil(h * dpr)
    haze.viewport(0, 0, hazeCanvas.width, hazeCanvas.height)
    dust.viewport(0, 0, dustCanvas.width, dustCanvas.height)
    haze.uniform2f(hazeAt.size, hazeCanvas.width, hazeCanvas.height)
    dust.uniform2f(dustAt.size, dustCanvas.width, dustCanvas.height)
    dust.uniform1f(dustAt.unit, dpr)
    draw()
  }

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - previous) / 1000)
    previous = now
    const loud = audio.paused ? 0 : (envelope[Math.floor(audio.currentTime * 10)] ?? 0) / 99
    level += (loud - level) * Math.min(1, dt * 2.5)
    time += dt * (1 + level * 0.8)
    draw()
    frame = requestAnimationFrame(tick)
  }
  const start = () => {
    cancelAnimationFrame(frame)
    if (reduced.matches) draw()
    else frame = requestAnimationFrame(tick)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(dustCanvas)
  reduced.addEventListener("change", start)
  resize()
  start()

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    reduced.removeEventListener("change", start)
  }
}
