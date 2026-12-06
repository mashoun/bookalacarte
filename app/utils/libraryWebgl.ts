import type { GenreFilter } from '#shared/types/book'

export interface LibraryWebGLOptions {
  canvas: HTMLCanvasElement
  initialGenre: GenreFilter
}

export interface LibraryWebGLController {
  setGenre: (genre: GenreFilter) => void
  destroy: () => void
}

type RgbTuple = readonly [number, number, number]

/**
 * Subtle warm accent colors harmonized with the walnut-and-gold reading room
 * so selecting a genre shelf gently shifts the magic shimmer without clashing.
 */
const GENRE_ACCENTS: Record<GenreFilter, RgbTuple> = {
  all: [1.0, 0.82, 0.42],
  classic: [1.0, 0.84, 0.48],
  fantasy: [0.98, 0.72, 1.0],
  'adventure-survival': [0.58, 0.94, 0.78],
  'science-fiction': [0.58, 0.84, 1.0],
  play: [1.0, 0.7, 0.62],
  'mystery-thriller': [0.56, 0.9, 0.82],
  'gothic-horror': [1.0, 0.56, 0.52],
  nonfiction: [0.98, 0.86, 0.52],
  humor: [1.0, 0.9, 0.4],
  'realistic-fiction': [0.7, 0.8, 1.0],
  'short-stories': [0.9, 0.78, 0.95],
}

interface DustMote {
  x: number
  y: number
  vx: number
  vy: number
  baseVx: number
  baseVy: number
  size: number
  alpha: number
  phase: number
  phaseSpeed: number
  tint: number
}

interface SparkParticle {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  size: number
  age: number
  life: number
  kind: number // 1 = 4-point star sparkle, 2 = tumbling golden page fleck
  phase: number
  phaseSpeed: number
  tint: number
}

interface RippleWave {
  x: number
  y: number
  age: number
  active: boolean
}

const MAX_SPARKS = 180
const MAX_RIPPLES = 3
const FLOATS_PER_PARTICLE = 7

// --- GLSL Shaders ---

const ATMOSPHERE_VERT = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const ATMOSPHERE_FRAG = `
precision mediump float;

varying vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_dpr;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_mouseStrength;
uniform float u_mouseSpeed;
uniform vec3 u_accent;
uniform vec4 u_ripples[3];

void main() {
  vec2 fragPx = v_uv * u_resolution;
  vec2 uv = v_uv;
  float minDim = min(u_resolution.x, u_resolution.y);

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // 1. Subtle sunlit window shafts drifting gently from the center-top alcove
  vec2 windowOrigin = vec2(u_resolution.x * 0.5, u_resolution.y * 0.72);
  vec2 fromWin = fragPx - windowOrigin;
  float winDist = length(fromWin) / max(minDim, 1.0);
  float winAngle = atan(fromWin.y, fromWin.x);

  float rayA = sin(winAngle * 5.0 + u_time * 0.16) * 0.5 + 0.5;
  float rayB = sin(winAngle * 9.0 - u_time * 0.11 + 1.4) * 0.5 + 0.5;
  float rays = pow(rayA * 0.65 + rayB * 0.35, 2.4);
  float winFade = exp(-winDist * 1.45) * smoothstep(0.02, 0.45, uv.y);
  float sunbeamAlpha = rays * winFade * 0.055;

  vec3 warmSun = mix(vec3(1.0, 0.85, 0.48), u_accent, 0.15);
  col += warmSun * sunbeamAlpha;
  alpha += sunbeamAlpha;

  // 2. Interactive candlelit reading-lantern glow following the cursor
  if (u_mouseStrength > 0.001) {
    vec2 diff = fragPx - u_mouse;
    float dist = length(diff);
    float flicker = 0.94 + 0.04 * sin(u_time * 4.7) + 0.02 * cos(u_time * 8.3);
    float radius = (180.0 + min(u_mouseSpeed * 2.2, 65.0)) * u_dpr * flicker;

    float innerHalo = exp(-pow(dist / (radius * 0.34), 2.0));
    float outerHalo = exp(-pow(dist / radius, 2.0));

    // Gentle rotational shimmer around the lantern core
    float angle = atan(diff.y, diff.x);
    float corona = 0.9 + 0.1 * sin(angle * 4.0 - u_time * 1.5);

    float lanternStrength = (innerHalo * 0.14 + outerHalo * 0.11 * corona) * u_mouseStrength;
    vec3 lanternColor = mix(
      mix(vec3(1.0, 0.75, 0.32), u_accent, 0.25),
      vec3(1.0, 0.96, 0.84),
      innerHalo * 0.72
    );

    col += lanternColor * lanternStrength;
    alpha += lanternStrength;
  }

  // 3. Expanding golden storybook ripples on pointer click / tap
  for (int i = 0; i < 3; i++) {
    vec4 rip = u_ripples[i];
    if (rip.w > 0.5) {
      float age = rip.z;
      float targetRadius = (18.0 + age * 195.0) * u_dpr;
      float d = length(fragPx - rip.xy);
      float ringWidth = mix(8.0, 22.0, age) * u_dpr;
      float ring = exp(-pow((d - targetRadius) / ringWidth, 2.0));

      float ang = atan(fragPx.y - rip.y, fragPx.x - rip.x);
      float shimmer = 0.78 + 0.22 * sin(ang * 10.0 + u_time * 5.0);
      float fade = (1.0 - age) * (1.0 - age);
      float ripAlpha = ring * shimmer * fade * 0.34;

      vec3 ripColor = mix(vec3(1.0, 0.86, 0.45), u_accent, 0.35);
      col += ripColor * ripAlpha;
      alpha += ripAlpha;
    }
  }

  if (alpha <= 0.0005) {
    discard;
  }

  // Preserve hue before clamping opacity for premultiplied additive blend (SRC_ALPHA, ONE)
  vec3 finalRgb = col / max(alpha, 0.001);
  float finalAlpha = clamp(alpha, 0.0, 0.85);
  gl_FragColor = vec4(finalRgb, finalAlpha);
}
`

const PARTICLES_VERT = `
attribute vec2 a_pos;
attribute float a_size;
attribute float a_alpha;
attribute float a_kind;
attribute float a_phase;
attribute float a_tint;

uniform vec2 u_resolution;
uniform float u_dpr;

varying float v_alpha;
varying float v_kind;
varying float v_phase;
varying float v_tint;

void main() {
  vec2 clip = (a_pos / u_resolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = a_size * u_dpr;
  v_alpha = a_alpha;
  v_kind = a_kind;
  v_phase = a_phase;
  v_tint = a_tint;
}
`

const PARTICLES_FRAG = `
precision mediump float;

uniform vec3 u_accent;

varying float v_alpha;
varying float v_kind;
varying float v_phase;
varying float v_tint;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0 || v_alpha <= 0.002) {
    discard;
  }

  float shape = 0.0;
  vec3 warmGold = vec3(1.0, 0.86, 0.48);
  vec3 warmCream = vec3(1.0, 0.96, 0.84);
  vec3 baseColor = mix(warmGold, u_accent, v_tint);

  if (v_kind < 0.5) {
    // Kind 0: Soft sunlit library dust mote with delicate bokeh core
    float softGlow = exp(-r * r * 4.4);
    float brightCore = exp(-r * r * 17.0);
    shape = (softGlow * 0.72 + brightCore * 0.45) * smoothstep(1.0, 0.25, r);
    baseColor = mix(baseColor, warmCream, brightCore * 0.75);
  } else if (v_kind < 1.5) {
    // Kind 1: Twinkling 4-point storybook starlight spark
    float c = cos(v_phase * 0.35);
    float s = sin(v_phase * 0.35);
    vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);

    float rayH = exp(-abs(rp.y) * 11.5 - abs(rp.x) * 2.1);
    float rayV = exp(-abs(rp.x) * 11.5 - abs(rp.y) * 2.1);
    float core = exp(-r * r * 14.0);
    float halo = exp(-r * r * 3.6) * 0.3;

    shape = clamp((rayH + rayV) * 0.65 + core * 0.9 + halo, 0.0, 1.0);
    shape *= smoothstep(1.0, 0.15, r);
    baseColor = mix(baseColor, warmCream, core * 0.85);
  } else {
    // Kind 2: Tumbling golden parchment fleck / tiny leaf catching light
    float c = cos(v_phase);
    float s = sin(v_phase);
    vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    float tumble = max(0.3, abs(cos(v_phase * 1.65)));
    rp.x /= tumble;

    float leaf = abs(rp.x) * 1.45 + abs(rp.y) * 0.92;
    float shimmer = 0.65 + 0.35 * tumble;
    shape = smoothstep(0.95, 0.28, leaf) * smoothstep(1.0, 0.45, r) * shimmer;
    baseColor = mix(vec3(0.98, 0.89, 0.64), u_accent, v_tint * 0.45);
  }

  float finalAlpha = shape * v_alpha;
  if (finalAlpha <= 0.002) {
    discard;
  }

  gl_FragColor = vec4(baseColor, finalAlpha);
}
`

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(
  gl: WebGLRenderingContext,
  vertSrc: string,
  fragSrc: string,
): WebGLProgram | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSrc)
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert)
    if (frag) gl.deleteShader(frag)
    return null
  }
  const program = gl.createProgram()
  if (!program) {
    gl.deleteShader(vert)
    gl.deleteShader(frag)
    return null
  }
  gl.attachShader(program, vert)
  gl.attachShader(program, frag)
  gl.linkProgram(program)
  gl.deleteShader(vert)
  gl.deleteShader(frag)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  return program
}

/**
 * Initializes and runs the pure-WebGL interactive reading-room atmosphere:
 * sunlit dust motes stirred by pointer currents, a warm reading-lantern glow,
 * storybook sparkle trails, and click ripples.
 *
 * Returns null if WebGL is unavailable on the device.
 */
export function createLibraryWebGL(options: LibraryWebGLOptions): LibraryWebGLController | null {
  const { canvas } = options
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  })

  if (!gl) {
    return null
  }

  const atmoProgram = createProgram(gl, ATMOSPHERE_VERT, ATMOSPHERE_FRAG)
  const particleProgram = createProgram(gl, PARTICLES_VERT, PARTICLES_FRAG)
  if (!atmoProgram || !particleProgram) {
    if (atmoProgram) gl.deleteProgram(atmoProgram)
    if (particleProgram) gl.deleteProgram(particleProgram)
    return null
  }

  // Full-screen quad for Pass 1
  const quadBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  )

  const particleBuffer = gl.createBuffer()

  // Cache attribute & uniform locations
  const atmoLocs = {
    position: gl.getAttribLocation(atmoProgram, 'a_position'),
    resolution: gl.getUniformLocation(atmoProgram, 'u_resolution'),
    dpr: gl.getUniformLocation(atmoProgram, 'u_dpr'),
    time: gl.getUniformLocation(atmoProgram, 'u_time'),
    mouse: gl.getUniformLocation(atmoProgram, 'u_mouse'),
    mouseStrength: gl.getUniformLocation(atmoProgram, 'u_mouseStrength'),
    mouseSpeed: gl.getUniformLocation(atmoProgram, 'u_mouseSpeed'),
    accent: gl.getUniformLocation(atmoProgram, 'u_accent'),
    ripples:
      gl.getUniformLocation(atmoProgram, 'u_ripples[0]') ??
      gl.getUniformLocation(atmoProgram, 'u_ripples'),
  }

  const partLocs = {
    pos: gl.getAttribLocation(particleProgram, 'a_pos'),
    size: gl.getAttribLocation(particleProgram, 'a_size'),
    alpha: gl.getAttribLocation(particleProgram, 'a_alpha'),
    kind: gl.getAttribLocation(particleProgram, 'a_kind'),
    phase: gl.getAttribLocation(particleProgram, 'a_phase'),
    tint: gl.getAttribLocation(particleProgram, 'a_tint'),
    resolution: gl.getUniformLocation(particleProgram, 'u_resolution'),
    dpr: gl.getUniformLocation(particleProgram, 'u_dpr'),
    accent: gl.getUniformLocation(particleProgram, 'u_accent'),
  }

  // Viewport & DPR state
  let width = window.innerWidth
  let height = window.innerHeight
  let dpr = Math.min(window.devicePixelRatio || 1, 2)

  // Accent color smoothly interpolates when switching genre shelves
  let targetAccent: RgbTuple = GENRE_ACCENTS[options.initialGenre]
  const currentAccent: [number, number, number] = [
    targetAccent[0],
    targetAccent[1],
    targetAccent[2],
  ]

  // Pointer & physics state
  const pointer = {
    x: width * 0.5,
    y: height * 0.45,
    smoothX: width * 0.5,
    smoothY: height * 0.45,
    vx: 0,
    vy: 0,
    speed: 0,
    active: false,
    strength: 0,
    overInteractive: false,
    trailCarry: 0,
  }

  // Pre-allocated particle pools
  const dustCount = width < 768 ? 55 : 105
  const dustMotes: DustMote[] = []

  function createDustMote(initial: boolean): DustMote {
    // Slightly favor the sunlit center alcove horizontally while covering the full room
    const centerBias = Math.random() < 0.45 ? (Math.random() + Math.random()) * 0.5 : Math.random()
    const baseVx = (Math.random() - 0.5) * 9
    const baseVy = -(4 + Math.random() * 11)
    return {
      x: centerBias * width,
      y: initial ? Math.random() * height : height + 10,
      vx: baseVx,
      vy: baseVy,
      baseVx,
      baseVy,
      size: 3.5 + Math.random() * 6.5,
      alpha: 0.16 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.8 + Math.random() * 1.4,
      tint: Math.random() * 0.45,
    }
  }

  for (let i = 0; i < dustCount; i++) {
    dustMotes.push(createDustMote(true))
  }

  const sparks: SparkParticle[] = []
  for (let i = 0; i < MAX_SPARKS; i++) {
    sparks.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 10,
      age: 0,
      life: 1,
      kind: 1,
      phase: 0,
      phaseSpeed: 2,
      tint: 0.2,
    })
  }
  let sparkCursor = 0

  const ripples: RippleWave[] = []
  for (let i = 0; i < MAX_RIPPLES; i++) {
    ripples.push({ x: 0, y: 0, age: 0, active: false })
  }
  let rippleCursor = 0
  const rippleUniformData = new Float32Array(MAX_RIPPLES * 4)

  const particleVertexData = new Float32Array((dustCount + MAX_SPARKS) * FLOATS_PER_PARTICLE)

  function spawnSpark(
    x: number,
    y: number,
    vx: number,
    vy: number,
    kind: number,
    size: number,
    life: number,
    tint: number,
  ) {
    const slot = sparks[sparkCursor]
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS
    if (!slot) return
    slot.active = true
    slot.x = x
    slot.y = y
    slot.vx = vx
    slot.vy = vy
    slot.size = size
    slot.age = 0
    slot.life = life
    slot.kind = kind
    slot.phase = Math.random() * Math.PI * 2
    slot.phaseSpeed = (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 3.0)
    slot.tint = tint
  }

  function triggerBurst(x: number, y: number, count: number) {
    const rip = ripples[rippleCursor]
    rippleCursor = (rippleCursor + 1) % MAX_RIPPLES
    if (rip) {
      rip.x = x
      rip.y = y
      rip.age = 0
      rip.active = true
    }

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45
      const speed = 38 + Math.random() * 115
      const isFleck = i % 3 === 0
      spawnSpark(
        x + (Math.random() - 0.5) * 8,
        y + (Math.random() - 0.5) * 8,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 18,
        isFleck ? 2 : 1,
        isFleck ? 7 + Math.random() * 6 : 9 + Math.random() * 11,
        0.7 + Math.random() * 0.65,
        0.15 + Math.random() * 0.65,
      )
    }
  }

  function resize() {
    width = window.innerWidth
    height = window.innerHeight
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.floor(width * dpr))
    canvas.height = Math.max(1, Math.floor(height * dpr))
    gl?.viewport(0, 0, canvas.width, canvas.height)
  }

  function onPointerMove(event: PointerEvent) {
    const nx = event.clientX
    const ny = event.clientY

    if (!pointer.active) {
      pointer.x = nx
      pointer.y = ny
      pointer.smoothX = nx
      pointer.smoothY = ny
      pointer.active = true
      return
    }

    const dx = nx - pointer.x
    const dy = ny - pointer.y
    const dist = Math.min(Math.hypot(dx, dy), 120)

    pointer.vx = dx
    pointer.vy = dy
    pointer.x = nx
    pointer.y = ny

    const target = event.target as HTMLElement | null
    pointer.overInteractive = Boolean(target?.closest('.book-spine, button, a'))

    // Emit gentle golden trail sparkles proportional to cursor travel
    pointer.trailCarry += dist
    const spawnStep = pointer.overInteractive ? 15 : 22
    let emitted = 0
    while (pointer.trailCarry >= spawnStep && emitted < 4) {
      pointer.trailCarry -= spawnStep
      emitted += 1
      const t = emitted / 4
      const jitterX = (Math.random() - 0.5) * 14
      const jitterY = (Math.random() - 0.5) * 14
      const isFleck = Math.random() < 0.32
      spawnSpark(
        nx - dx * t * 0.4 + jitterX,
        ny - dy * t * 0.4 + jitterY,
        dx * 0.75 + (Math.random() - 0.5) * 28,
        dy * 0.75 - (14 + Math.random() * 24),
        isFleck ? 2 : 1,
        isFleck ? 6 + Math.random() * 5 : 8 + Math.random() * 10,
        0.55 + Math.random() * 0.65,
        pointer.overInteractive ? 0.55 + Math.random() * 0.4 : Math.random() * 0.45,
      )
    }
  }

  function onPointerDown(event: PointerEvent) {
    pointer.x = event.clientX
    pointer.y = event.clientY
    if (!pointer.active) {
      pointer.smoothX = event.clientX
      pointer.smoothY = event.clientY
      pointer.active = true
    }
    const target = event.target as HTMLElement | null
    const isBook = Boolean(target?.closest('.book-spine'))
    triggerBurst(event.clientX, event.clientY, isBook ? 22 : 14)
  }

  function onPointerLeave() {
    pointer.active = false
    pointer.overInteractive = false
  }

  let paused = document.hidden
  let destroyed = false
  let contextLost = false
  let rafId = 0
  let lastTs = performance.now()
  let elapsed = 0

  function onVisibilityChange() {
    paused = document.hidden
    if (!paused && !destroyed && !contextLost && rafId === 0) {
      lastTs = performance.now()
      rafId = window.requestAnimationFrame(frame)
    }
  }

  function onContextLost(event: Event) {
    event.preventDefault()
    contextLost = true
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  function frame(now: number) {
    rafId = 0
    if (destroyed || paused || contextLost || !gl) return

    const dt = Math.min((now - lastTs) / 1000, 0.05)
    lastTs = now
    elapsed += dt

    // Smoothly blend active genre accent
    const colorLerp = Math.min(1, dt * 3.5)
    currentAccent[0] += (targetAccent[0] - currentAccent[0]) * colorLerp
    currentAccent[1] += (targetAccent[1] - currentAccent[1]) * colorLerp
    currentAccent[2] += (targetAccent[2] - currentAccent[2]) * colorLerp

    // Smooth lantern tracking & hover emphasis
    const followLerp = Math.min(1, dt * 11)
    pointer.smoothX += (pointer.x - pointer.smoothX) * followLerp
    pointer.smoothY += (pointer.y - pointer.smoothY) * followLerp

    const instantSpeed = Math.hypot(pointer.vx, pointer.vy)
    pointer.speed += (instantSpeed - pointer.speed) * Math.min(1, dt * 8)
    pointer.vx *= Math.pow(0.08, dt)
    pointer.vy *= Math.pow(0.08, dt)

    const targetStrength = pointer.active ? (pointer.overInteractive ? 1.32 : 1.0) : 0.0
    pointer.strength += (targetStrength - pointer.strength) * Math.min(1, dt * 4.5)

    // Subtle idle sparkles rising when resting over an interactive book spine
    if (pointer.active && pointer.overInteractive && Math.random() < dt * 7.5) {
      spawnSpark(
        pointer.smoothX + (Math.random() - 0.5) * 34,
        pointer.smoothY + (Math.random() - 0.5) * 34,
        (Math.random() - 0.5) * 16,
        -(18 + Math.random() * 24),
        Math.random() < 0.35 ? 2 : 1,
        7 + Math.random() * 8,
        0.8 + Math.random() * 0.5,
        0.35 + Math.random() * 0.5,
      )
    }

    // Update click ripples
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const rip = ripples[i]
      if (!rip) continue
      if (rip.active) {
        rip.age += dt * 1.15
        if (rip.age >= 1.0) {
          rip.active = false
          rip.age = 0
        }
      }
      const offset = i * 4
      rippleUniformData[offset] = rip.x * dpr
      rippleUniformData[offset + 1] = (height - rip.y) * dpr
      rippleUniformData[offset + 2] = rip.age
      rippleUniformData[offset + 3] = rip.active ? 1.0 : 0.0
    }

    // Update ambient dust motes & pack into GPU vertex array
    let writeIdx = 0
    const swayRadius = 175
    const swayRadiusSq = swayRadius * swayRadius

    for (let i = 0; i < dustMotes.length; i++) {
      const m = dustMotes[i]
      if (!m) continue
      m.phase += m.phaseSpeed * dt

      // Organic library air-current drift
      const driftX = m.baseVx + Math.sin(elapsed * 0.55 + m.phase) * 7.5
      const driftY = m.baseVy + Math.cos(elapsed * 0.42 + m.phase * 1.3) * 4.5
      m.vx += (driftX - m.vx) * Math.min(1, dt * 1.8)
      m.vy += (driftY - m.vy) * Math.min(1, dt * 1.8)

      let lanternBoost = 0
      if (pointer.strength > 0.02) {
        const dx = m.x - pointer.smoothX
        const dy = m.y - pointer.smoothY
        const distSq = dx * dx + dy * dy
        if (distSq < swayRadiusSq && distSq > 1) {
          const dist = Math.sqrt(distSq)
          const falloff = 1 - dist / swayRadius
          const force = falloff * falloff
          lanternBoost = force * pointer.strength

          // Gentle tangential vortex + wake push from cursor motion
          const swirl = (16 + Math.min(pointer.speed * 4.5, 90)) * force * dt
          m.vx += ((-dy / dist) * swirl + pointer.vx * force * 2.4 * dt * 12)
          m.vy += ((dx / dist) * swirl + pointer.vy * force * 2.4 * dt * 12)
        }
      }

      m.x += m.vx * dt
      m.y += m.vy * dt

      // Wrap around viewport softly
      if (m.y < -16) {
        m.y = height + 14
        m.x = Math.random() * width
      } else if (m.y > height + 20) {
        m.y = -12
      }
      if (m.x < -16) m.x = width + 14
      if (m.x > width + 16) m.x = -14

      const twinkle = 0.65 + 0.35 * Math.sin(m.phase)
      const alpha = Math.min(0.88, (m.alpha + lanternBoost * 0.42) * twinkle)

      particleVertexData[writeIdx++] = m.x
      particleVertexData[writeIdx++] = m.y
      particleVertexData[writeIdx++] = m.size + lanternBoost * 2.8
      particleVertexData[writeIdx++] = alpha
      particleVertexData[writeIdx++] = 0 // Kind 0: dust mote
      particleVertexData[writeIdx++] = m.phase
      particleVertexData[writeIdx++] = m.tint
    }

    // Update interactive trail & burst sparkles
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = sparks[i]
      if (!s || !s.active) continue

      s.age += dt
      if (s.age >= s.life) {
        s.active = false
        continue
      }

      const progress = s.age / s.life
      const drag = Math.pow(0.18, dt)
      s.vx *= drag
      s.vy = s.vy * drag - 14 * dt // Gentle warm buoyancy upward
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.phase += s.phaseSpeed * dt

      const fadeIn = Math.min(1, progress * 7)
      const fadeOut = (1 - progress) * (1 - progress)
      const twinkle = 0.72 + 0.28 * Math.sin(s.phase * 2.2)
      const alpha = fadeIn * fadeOut * twinkle * 0.92
      const size = s.size * (0.6 + 0.55 * Math.sin(Math.min(1, progress * 3.5) * Math.PI * 0.5)) * (1 - progress * 0.35)

      particleVertexData[writeIdx++] = s.x
      particleVertexData[writeIdx++] = s.y
      particleVertexData[writeIdx++] = size
      particleVertexData[writeIdx++] = alpha
      particleVertexData[writeIdx++] = s.kind
      particleVertexData[writeIdx++] = s.phase
      particleVertexData[writeIdx++] = s.tint
    }

    const activeParticleCount = writeIdx / FLOATS_PER_PARTICLE

    // --- Render ---
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    // Pass 1: Sunbeams, reading-lantern glow & click ripples
    gl.useProgram(atmoProgram)
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer)
    gl.enableVertexAttribArray(atmoLocs.position)
    gl.vertexAttribPointer(atmoLocs.position, 2, gl.FLOAT, false, 0, 0)

    gl.uniform2f(atmoLocs.resolution, canvas.width, canvas.height)
    gl.uniform1f(atmoLocs.dpr, dpr)
    gl.uniform1f(atmoLocs.time, elapsed)
    gl.uniform2f(atmoLocs.mouse, pointer.smoothX * dpr, (height - pointer.smoothY) * dpr)
    gl.uniform1f(atmoLocs.mouseStrength, pointer.strength)
    gl.uniform1f(atmoLocs.mouseSpeed, pointer.speed)
    gl.uniform3f(atmoLocs.accent, currentAccent[0], currentAccent[1], currentAccent[2])
    gl.uniform4fv(atmoLocs.ripples, rippleUniformData)

    gl.drawArrays(gl.TRIANGLES, 0, 6)
    gl.disableVertexAttribArray(atmoLocs.position)

    // Pass 2: Dust motes, starlight sparks & tumbling golden flecks
    if (activeParticleCount > 0) {
      gl.useProgram(particleProgram)
      gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer)
      gl.bufferData(
        gl.ARRAY_BUFFER,
        particleVertexData.subarray(0, writeIdx),
        gl.DYNAMIC_DRAW,
      )

      const stride = FLOATS_PER_PARTICLE * 4
      gl.enableVertexAttribArray(partLocs.pos)
      gl.vertexAttribPointer(partLocs.pos, 2, gl.FLOAT, false, stride, 0)
      gl.enableVertexAttribArray(partLocs.size)
      gl.vertexAttribPointer(partLocs.size, 1, gl.FLOAT, false, stride, 8)
      gl.enableVertexAttribArray(partLocs.alpha)
      gl.vertexAttribPointer(partLocs.alpha, 1, gl.FLOAT, false, stride, 12)
      gl.enableVertexAttribArray(partLocs.kind)
      gl.vertexAttribPointer(partLocs.kind, 1, gl.FLOAT, false, stride, 16)
      gl.enableVertexAttribArray(partLocs.phase)
      gl.vertexAttribPointer(partLocs.phase, 1, gl.FLOAT, false, stride, 20)
      gl.enableVertexAttribArray(partLocs.tint)
      gl.vertexAttribPointer(partLocs.tint, 1, gl.FLOAT, false, stride, 24)

      gl.uniform2f(partLocs.resolution, width, height)
      gl.uniform1f(partLocs.dpr, dpr)
      gl.uniform3f(partLocs.accent, currentAccent[0], currentAccent[1], currentAccent[2])

      gl.drawArrays(gl.POINTS, 0, activeParticleCount)

      gl.disableVertexAttribArray(partLocs.pos)
      gl.disableVertexAttribArray(partLocs.size)
      gl.disableVertexAttribArray(partLocs.alpha)
      gl.disableVertexAttribArray(partLocs.kind)
      gl.disableVertexAttribArray(partLocs.phase)
      gl.disableVertexAttribArray(partLocs.tint)
    }

    rafId = window.requestAnimationFrame(frame)
  }

  resize()
  window.addEventListener('resize', resize, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  document.addEventListener('pointerleave', onPointerLeave, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)
  canvas.addEventListener('webglcontextlost', onContextLost)

  if (!paused) {
    rafId = window.requestAnimationFrame(frame)
  }

  return {
    setGenre(genre: GenreFilter) {
      targetAccent = GENRE_ACCENTS[genre]
    },
    destroy() {
      destroyed = true
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      canvas.removeEventListener('webglcontextlost', onContextLost)

      if (!contextLost) {
        gl.deleteBuffer(quadBuffer)
        gl.deleteBuffer(particleBuffer)
        gl.deleteProgram(atmoProgram)
        gl.deleteProgram(particleProgram)
      }
    },
  }
}
