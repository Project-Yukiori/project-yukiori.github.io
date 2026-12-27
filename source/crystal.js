// 03B in the supplied Upper-Left projection. Outer contour, star aperture,
// and the six creases are in original art coordinates. Depth points away.
const outer = [
  [495, 160],
  [535, 187],
  [523, 266],
  [591, 222],
  [637, 244],
  [629, 300],
  [556, 346],
  [615, 378],
  [607, 438],
  [550, 474],
  [495, 442],
  [484, 522],
  [430, 558],
  [391, 530],
  [404, 454],
  [336, 498],
  [297, 474],
  [308, 417],
  [374, 371],
  [324, 342],
  [333, 289],
  [389, 254],
  [433, 279],
  [445, 202],
]
const hole = [
  [470, 298],
  [480, 330],
  [511, 320],
  [488, 353],
  [504, 380],
  [472, 379],
  [455, 410],
  [443, 384],
  [407, 394],
  [435, 361],
  [417, 333],
  [452, 334],
]
const clamp = (x, min = -1, max = 1) => Math.max(min, Math.min(max, x))
function context(canvas, extent) {
  const ratio = extent ? Math.max(1.5, Math.min(devicePixelRatio, 2)) : Math.min(devicePixelRatio, 1.5)
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  const g = canvas.getContext('2d'),
    k = extent ? canvas.width / extent : ratio
  g.scale(k, k)
  return g
}
function gradient(g, a, b, colors) {
  const fill = g.createLinearGradient(...a, ...b)
  colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c))
  return fill
}
function glow(g, x, y, r, color) {
  const halo = g.createRadialGradient(x, y, 0, x, y, r)
  halo.addColorStop(0, color)
  halo.addColorStop(1, color.slice(0, 7) + '00')
  g.fillStyle = halo
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
function star(g, x, y, r) {
  glow(g, x, y, r * 2.3, '#8bdaff60')
  g.fillStyle = '#fff'
  g.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      l = i % 2 ? r * 0.116 : r
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
  }
  g.fill()
}
function sky(canvas, light) {
  const g = context(canvas),
    w = canvas.clientWidth,
    h = canvas.clientHeight
  let seed = 312
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // A long exposure made of individual strands with a shared horizon.
  for (let band = 0; band < 3; band++) {
    const col = light ? ['#7ad5ed', '#5f97f6', '#a796ff'] : ['#4fe9ff', '#4786ff', '#9d93ff']
    for (let j = 0; j < 92; j++) {
      const s = j / 92
      g.beginPath()
      for (let u = 0; u <= 1.01; u += 0.005) {
        const v =
          0.81 -
          0.52 * u * u +
          0.087 * Math.sin(u * 5.2 - 0.95 + band * 0.6 + s * 0.28) +
          0.08 * Math.sin(u * 10 - 1.45 + s * 1.8 + band * 0.65) +
          s * (0.06 + 0.18 * u) +
          band * 0.024
        g.lineTo(u * w, h * v)
      }
      g.strokeStyle = gradient(
        g,
        [0, 0],
        [w, 0],
        [col[band] + '35', col[band] + '0e', col[band] + '4e', col[band] + '63', col[band] + '4d'],
      )
      g.globalAlpha = (light ? 0.42 : 0.78) * (0.18 + random() ** 3)
      g.lineWidth = j % 17 === 0 ? 1 : random() * 0.7 + 0.25
      g.stroke()
    }
  }
  for (let n = 0; n < (w * h) / 3300; n++) {
    const x = w * random(),
      y = h * random(),
      r = random() ** 4
    g.globalAlpha = (0.16 + random() * 0.75) * (x < w * 0.48 ? 0.47 : 1)
    if (r > 0.89) glow(g, x, y, 6, '#72ccff83')
    if (r > 0.97) star(g, x, y, 2 + random() * 3)
    else {
      g.fillStyle = light ? '#5587be' : '#d5eeff'
      g.beginPath()
      g.arc(x, y, 0.35 + 1.13 * r, 0, 7)
      g.fill()
    }
  }
}
function crystal(g, x, y, light) {
  g.clearRect(0, 0, 560, 560)
  const dx = 32 - x * 9,
    dy = 23 - y * 9
  function project([a, b], z = 0) {
    const u = a - 482,
      v = b - 370,
      scale = 1 - (x * u + y * v) * 0.00012
    return [280 + u * scale + z * dx + x * 9, 280 + v * scale + z * dy + y * 9]
  }
  const rim = outer.map((p) => project(p)),
    cut = hole.map((p) => project(p))
  const path = (points) => {
    g.beginPath()
    for (const p of points) g.lineTo(...p)
    g.closePath()
  }
  function walls(loop, inside) {
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length],
        p = project(a),
        q = project(b)
      const slope = (q[0] - p[0]) * dy - (q[1] - p[1]) * dx
      if (slope > 0 !== inside) return
      const side = Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0])
      path([p, q, project(b, 1), project(a, 1)])
      const colors = inside
        ? ['#092052', '#153878', '#071634']
        : side
          ? ['#a0deff', '#498af1', '#1854be', '#416ccf']
          : ['#759eee', '#294b9f', '#123879', '#306ede']
      g.fillStyle = gradient(g, p, project(b, 1), colors)
      g.fill()
      g.strokeStyle = inside ? '#102152bd' : '#addfff58'
      g.lineWidth = 0.84
      g.stroke()
    })
  }
  g.lineJoin = 'round'
  walls(outer, false)
  path(cut)
  g.fillStyle = light ? '#4267a4' : '#0a1a40'
  g.fill()
  walls(hole, true)
  const tx = 279 + x * 204,
    ty = 255 + y * 206
  for (let i = 0; i < 6; i++) {
    const a = i * 4,
      b = i * 2
    const pts = Array.from({ length: 5 }, (_, j) => rim[(a + j) % 24]).concat([
      cut[(b + 2) % 12],
      cut[b + 1],
      cut[b],
    ])
    g.save()
    path(pts)
    g.clip()
    const white = i % 2
    const base = white
      ? ['#ffffff', '#e2eeff', '#fcffff', '#cfdefa', '#fff']
      : ['#c2e6ff', '#6396f3', '#9fb5ff', '#6796ed', '#aadfff']
    g.fillStyle = gradient(g, pts[0], pts[4], base)
    g.fillRect(0, 0, 560, 560)
    const shade = gradient(g, pts[2], pts[6], ['#08358800', '#093da30c', '#042e8a52'])
    g.fillStyle = shade
    g.fillRect(0, 0, 560, 560)
    // Reflections run in different directions on alternating normals.
    const nx = Math.cos((i * Math.PI) / 3 - 1),
      ny = Math.sin((i * Math.PI) / 3 - 1)
    const u = tx + nx * 38,
      v = ty + ny * 38
    glow(g, u, v, 134, white ? '#f8ffffda' : '#ecffff77')
    g.fillStyle = gradient(
      g,
      [u - 88, v - 55],
      [u + 88, v + 55],
      ['#ffffff00', '#ffffff0c', '#ffffff69', '#e1ffff18', '#ffffff00'],
    )
    g.fillRect(0, 0, 560, 560)
    path([pts[1], pts[6], pts[3], pts[2]])
    g.fillStyle = gradient(g, pts[2], pts[6], ['#ffffff05', '#d7efff27', '#ffffff00'])
    g.fill()
    path(pts)
    g.strokeStyle = '#ffffffaf'
    g.lineWidth = 2
    g.stroke()
    g.restore()
    path(pts)
    g.strokeStyle = light ? '#4473c75c' : '#ebffffa0'
    g.lineWidth = 0.68
    g.stroke()
    const vertex = rim[a],
      proximity = clamp(1 - Math.hypot(tx - vertex[0], ty - vertex[1]) / 170, 0, 1)
    if (proximity > 0) star(g, ...vertex, proximity * 16)
  }
  star(g, ...rim[4], 8 + x * 4)
  star(g, ...rim[16], 5 - x * 3)
}
function initScene() {
  const scene = $('.hero'),
    canvas = $('#ice')
  let g,
    ax = 0,
    ay = 0,
    x = 0,
    y = 0,
    id = 0,
    active = true
  function draw() {
    id = 0
    const d = Math.hypot(ax - x, ay - y)
    if (d < 0.002) {
      x = ax
      y = ay
    } else {
      x += (ax - x) * 0.13
      y += (ay - y) * 0.13
      id = requestAnimationFrame(draw)
    }
    crystal(g, x, y, theme() === 'light')
    scene.style.setProperty('--shift', `${x * 9}px`)
  }
  function point(a, b) {
    ax = a
    ay = b
    if (!id && active && (ax !== x || ay !== y)) id = requestAnimationFrame(draw)
  }
  function reset() {
    point(0, 0)
  }
  function resize() {
    g = context(canvas, 560)
    sky($('#sky'), theme() === 'light')
    cancelAnimationFrame(id)
    draw()
  }
  function motion() {
    if (reduce.matches) {
      cancelAnimationFrame(id)
      ax = ay = x = y = 0
      draw()
    }
  }
  scene.onpointerdown = scene.onpointermove = (e) => {
    if (reduce.matches) return
    const r = canvas.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      reset()
      return
    }
    point(clamp(((e.clientX - r.x) / r.width) * 2 - 1), clamp(((e.clientY - r.y) / r.height) * 2 - 1))
  }
  scene.onpointerleave = scene.onpointercancel = reset
  window.addEventListener('blur', reset)
  reduce.addEventListener('change', motion)
  const observer = new ResizeObserver(resize)
  observer.observe(scene)
  observer.observe(canvas)
  resize()
  return () => {
    window.removeEventListener('blur', reset)
    active = false
    cancelAnimationFrame(id)
    observer.disconnect()
    reduce.removeEventListener('change', motion)
  }
}
