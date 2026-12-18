import * as THREE from 'three'

/*
  The RePlay loop, rebuilt from light.
  Thousands of points stream clockwise around the ring (tail -> arrowhead) and
  respawn at the tail: a recording on repeat. The play triangle in the middle
  shimmers. All motion runs in the vertex shader, so the CPU just ticks a clock.
*/

const R = 2.15 // ring radius
const TUBE = 0.24 // half-thickness of the ring stroke
const TAIL = THREE.MathUtils.degToRad(-38) // where the stroke starts (bottom right)
const SWEEP = THREE.MathUtils.degToRad(292) // clockwise sweep to the arrowhead

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  uniform vec2  uPointer;   // pointer on the z=0 plane, in scene units
  uniform float uPush;      // 0..1, how hard points dodge the pointer
  uniform float uScatter;   // 0..1, scroll-driven explode
  attribute float aU;       // start position along the arc 0..1 (or -1 for static points)
  attribute float aSpeed;
  attribute vec3  aOffset;  // radial, z, unused  (or static xyz when aU < 0)
  attribute float aSize;
  attribute float aSeed;
  varying vec3  vColor;
  varying float vAlpha;

  vec3 loopColor(vec2 p) {
    // diagonal gradient like the icon: top-left ember -> right rose -> bottom-right orchid
    float t = clamp(dot(normalize(vec2(1.0, -1.0)), p) / (${R.toFixed(2)} * 1.25) * 0.5 + 0.5, 0.0, 1.0);
    vec3 ember  = vec3(1.0, 0.584, 0.314);
    vec3 coral  = vec3(1.0, 0.51, 0.341);
    vec3 rose   = vec3(0.922, 0.325, 0.576);
    vec3 orchid = vec3(0.847, 0.286, 0.769);
    vec3 c = mix(ember, coral, smoothstep(0.0, 0.35, t));
    c = mix(c, rose, smoothstep(0.35, 0.7, t));
    c = mix(c, orchid, smoothstep(0.7, 1.0, t));
    return c;
  }

  void main() {
    vec3 pos;
    float twinkle = 0.75 + 0.25 * sin(uTime * (1.5 + aSeed * 2.0) + aSeed * 40.0);
    if (aU >= 0.0) {
      float u = fract(aU + uTime * aSpeed);
      float a = ${TAIL.toFixed(4)} - u * ${SWEEP.toFixed(4)};
      float r = ${R.toFixed(2)} + aOffset.x;
      pos = vec3(cos(a) * r, sin(a) * r, aOffset.y);
      vColor = loopColor(pos.xy);
      // fade in at the tail, stay bright into the arrowhead
      vAlpha = smoothstep(0.0, 0.08, u) * twinkle;
    } else {
      pos = aOffset;
      bool isPlay = aU < -1.5;
      vColor = isPlay ? vec3(1.0, 0.97, 0.95) : loopColor(pos.xy);
      vAlpha = twinkle * (isPlay ? 0.9 : 1.0);
    }
    // Dodge the pointer: points within ~1.3 units slide away and lift toward the viewer.
    vec2 away = pos.xy - uPointer;
    float dist = length(away);
    float push = (1.0 - smoothstep(0.0, 0.95, dist)) * uPush;
    pos.xy += normalize(away + 1e-4) * push * 0.32;
    pos.z  += push * 0.6;
    vAlpha *= 1.0 + push * 0.5;

    // Scroll scatter: every point flies out along its own random direction.
    vec3 dir = normalize(vec3(sin(aSeed * 91.7), cos(aSeed * 47.3), sin(aSeed * 13.1 + 1.0)));
    pos += dir * uScatter * (1.5 + aSeed * 3.5);
    vAlpha *= 1.0 - uScatter * 0.7;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (uScale / -mv.z);
  }
`

const fragment = /* glsl */ `
  varying vec3  vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float core = smoothstep(0.5, 0.0, d);
    float a = pow(core, 1.6) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * (0.85 + core * 0.6), a);
  }
`

function gaussian() {
  // Box-Muller, clamped so the stroke keeps a clean edge
  const u = 1 - Math.random()
  const v = Math.random()
  return Math.max(-2.2, Math.min(2.2, Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)))
}

function sampleTriangle(a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2) {
  let r1 = Math.random()
  let r2 = Math.random()
  if (r1 + r2 > 1) {
    r1 = 1 - r1
    r2 = 1 - r2
  }
  return new THREE.Vector2(
    a.x + r1 * (b.x - a.x) + r2 * (c.x - a.x),
    a.y + r1 * (b.y - a.y) + r2 * (c.y - a.y),
  )
}

export type LoopScene = {
  start: () => void
  stop: () => void
  setPointer: (x: number, y: number) => void
  setScroll: (p: number) => void
  /** Pointer in canvas NDC (-1..1); active=false lets the points flow back. */
  setDodge: (x: number, y: number, active: boolean) => void
  dispose: () => void
}

export function createLoopScene(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean; small: boolean }): LoopScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(dpr)
  renderer.setClearColor(0x000000, 0)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
  camera.position.set(0, 0, 10.5)

  const arcCount = opts.small ? 2200 : 4200
  const headCount = opts.small ? 420 : 700
  const playCount = opts.small ? 650 : 1100
  const total = arcCount + headCount + playCount

  const aU = new Float32Array(total)
  const aSpeed = new Float32Array(total)
  const aOffset = new Float32Array(total * 3)
  const aSize = new Float32Array(total)
  const aSeed = new Float32Array(total)

  let i = 0
  for (; i < arcCount; i++) {
    aU[i] = Math.random()
    aSpeed[i] = 0.045 + Math.random() * 0.03
    aOffset[i * 3] = gaussian() * TUBE * 0.42
    aOffset[i * 3 + 1] = gaussian() * TUBE * 0.35
    aSize[i] = 3.2 + Math.random() * 4.2
    aSeed[i] = Math.random()
  }

  // Arrowhead: a triangle whose base sits on the ring's end, pointing along the clockwise tangent.
  const headAngle = TAIL - SWEEP
  const hp = new THREE.Vector2(Math.cos(headAngle) * R, Math.sin(headAngle) * R)
  const radial = hp.clone().normalize()
  const tangent = new THREE.Vector2(Math.sin(headAngle), -Math.cos(headAngle)) // clockwise
  const hA = hp.clone().addScaledVector(radial, 0.62)
  const hB = hp.clone().addScaledVector(radial, -0.62)
  const hC = hp.clone().addScaledVector(tangent, 0.82)
  for (let k = 0; k < headCount; k++, i++) {
    const p = sampleTriangle(hA, hB, hC)
    aU[i] = -1
    aOffset[i * 3] = p.x
    aOffset[i * 3 + 1] = p.y
    aOffset[i * 3 + 2] = (Math.random() - 0.5) * 0.18
    aSize[i] = 3.4 + Math.random() * 3.6
    aSeed[i] = Math.random()
  }

  // Play triangle in the middle, centred on its centroid.
  const pA = new THREE.Vector2(-0.5, 0.78)
  const pB = new THREE.Vector2(-0.5, -0.78)
  const pC = new THREE.Vector2(0.86, 0)
  for (let k = 0; k < playCount; k++, i++) {
    const p = sampleTriangle(pA, pB, pC)
    aU[i] = -2
    aOffset[i * 3] = p.x - 0.12
    aOffset[i * 3 + 1] = p.y
    aOffset[i * 3 + 2] = (Math.random() - 0.5) * 0.14
    aSize[i] = 2.8 + Math.random() * 3
    aSeed[i] = Math.random()
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3))
  geometry.setAttribute('aU', new THREE.BufferAttribute(aU, 1))
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(aSpeed, 1))
  geometry.setAttribute('aOffset', new THREE.BufferAttribute(aOffset, 3))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1))
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R + 2)

  const uniforms = {
    uTime: { value: opts.reducedMotion ? 6 : 0 },
    uPixelRatio: { value: dpr },
    uScale: { value: 30 },
    uPointer: { value: new THREE.Vector2(99, 99) },
    uPush: { value: 0 },
    uScatter: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const group = new THREE.Group()
  const points = new THREE.Points(geometry, material)
  points.renderOrder = 2
  group.add(points)
  scene.add(group)

  // Liquid glass: a fresnel shell. Only grazing angles light up (the bright rim you see on real
  // glass), with a thin-film iridescent tint and a specular band that slides with the tilt.
  const glassUniforms = { uOpacity: { value: 1 }, uTime: uniforms.uTime }
  const glassMat = new THREE.ShaderMaterial({
    uniforms: glassUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vW;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vW = position;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uTime;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vW;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float rim = pow(f, 3.0);
        // thin-film rainbow, shifted by view angle and position
        float h = f * 2.2 + vW.x * 0.15 + vW.y * 0.1 + uTime * 0.05;
        vec3 film = 0.6 + 0.4 * cos(6.2831 * (h + vec3(0.0, 0.33, 0.67)));
        // a soft specular streak from the top-left light
        float spec = pow(max(dot(reflect(-normalize(vV), normalize(vN)), normalize(vec3(-0.5, 0.8, 0.6))), 0.0), 24.0);
        vec3 col = mix(vec3(1.0), film, 0.55) * rim + vec3(spec) * 0.9;
        float a = (rim * 0.75 + spec * 0.8 + 0.025) * uOpacity;
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const tube = new THREE.Mesh(
    new THREE.TorusGeometry(R, TUBE * 1.55, opts.small ? 24 : 40, opts.small ? 120 : 220, SWEEP),
    glassMat,
  )
  tube.rotation.z = TAIL - SWEEP
  tube.renderOrder = 1
  group.add(tube)

  const beadGeo = new THREE.SphereGeometry(1, opts.small ? 24 : 40, opts.small ? 16 : 28)
  const beadMat = glassMat
  const beads = [0.32, 0.2, 0.26, 0.14].map((size, k) => {
    const m = new THREE.Mesh(beadGeo, beadMat)
    m.scale.setScalar(size)
    m.renderOrder = 1
    m.userData = { orbit: R + 0.9 + k * 0.25, speed: 0.12 + k * 0.05, phase: k * 1.7, tiltZ: (k - 1.5) * 0.35 }
    group.add(m)
    return m
  })

  // Pointer parallax: critically damped springs toward the target tilt.
  const target = { x: 0, y: 0 }
  const tilt = { x: 0, y: 0, vx: 0, vy: 0 }
  let scroll = 0
  const pointer = { x: 99, y: 99 }
  const push = { x: 0, v: 0 }
  let pushTarget = 0

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    uniforms.uScale.value = h / 22
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()

  let raf = 0
  let running = false
  let last = performance.now()

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!opts.reducedMotion) uniforms.uTime.value += dt

    // Critically damped spring (damping ratio 1.0, response 0.6s), semi-implicit Euler.
    const k = (2 * Math.PI / 0.6) ** 2
    const c = 2 * Math.sqrt(k)
    tilt.vx += (-k * (tilt.x - target.x) - c * tilt.vx) * dt
    tilt.x += tilt.vx * dt
    tilt.vy += (-k * (tilt.y - target.y) - c * tilt.vy) * dt
    tilt.y += tilt.vy * dt
    const idle = opts.reducedMotion ? 0 : Math.sin(uniforms.uTime.value * 0.35) * 0.06
    group.rotation.x = tilt.y * 0.32 + 0.12 + scroll * 0.5
    group.rotation.y = tilt.x * 0.42 + idle - 0.18
    group.rotation.z = scroll * -0.35

    // Pointer → z=0 plane (approximate: ignores the small group tilt, which reads fine).
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z
    uniforms.uPointer.value.set(pointer.x * halfH * camera.aspect, -pointer.y * halfH)
    // dodge strength eases in/out with its own critically damped spring
    const kp = (2 * Math.PI / 0.35) ** 2
    push.v += (-kp * (push.x - pushTarget) - 2 * Math.sqrt(kp) * push.v) * dt
    push.x += push.v * dt
    uniforms.uPush.value = push.x
    const scatter = Math.max(0, (scroll - 0.15) / 0.85) ** 1.4
    uniforms.uScatter.value = scatter

    const tt = uniforms.uTime.value
    for (const b of beads) {
      const u = b.userData as { orbit: number; speed: number; phase: number; tiltZ: number }
      const a = tt * u.speed + u.phase
      b.position.set(Math.cos(a) * u.orbit, Math.sin(a) * u.orbit * 0.55, Math.sin(a + u.tiltZ) * 1.2)
    }
    glassUniforms.uOpacity.value = 1 - scatter
    renderer.render(scene, camera)
    if (running) raf = requestAnimationFrame(frame)
  }

  return {
    start() {
      if (running) return
      running = true
      last = performance.now()
      if (opts.reducedMotion) {
        running = false
        frame(last)
        return
      }
      raf = requestAnimationFrame(frame)
    },
    stop() {
      running = false
      cancelAnimationFrame(raf)
    },
    setPointer(x, y) {
      if (opts.reducedMotion) return
      target.x = x
      target.y = y
    },
    setDodge(x, y, active) {
      if (opts.reducedMotion) return
      pointer.x = x
      pointer.y = y
      pushTarget = active ? 1 : 0
    },
    setScroll(p) {
      scroll = opts.reducedMotion ? 0 : p
      if (opts.reducedMotion) frame(performance.now())
    },
    dispose() {
      running = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      geometry.dispose()
      material.dispose()
      tube.geometry.dispose()
      beadGeo.dispose()
      glassMat.dispose()
      renderer.dispose()
    },
  }
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
