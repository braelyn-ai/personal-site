import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import plan from './room.txt?raw'
const pi = Math.PI,
  V = (...a) => new T.Vector3(...a)
export function build({ scene, surface }, invalidate) {
  const batch = [],
    targets = [],
    panels = {}
  const steel = 0x535256,
    black = 0x16161a,
    cream = 0xada490,
    chrome = 0x898781,
    red = 0xff2109,
    green = 0x66ffaf
  let seed = 5
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function place(
    g,
    pos,
    color,
    rough = 0.52,
    metal = 0.08,
    emission = 0,
    rotation = [0, 0, 0],
    material,
  ) {
    if (g.index) g = g.toNonIndexed()
    const count = g.attributes.position.count
    for (const [name, values] of [
      ['pigment', new T.Color(color).toArray()],
      ['finish', [rough, metal, emission]],
    ]) {
      const a = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) a.set(values, i * 3)
      g.setAttribute(name, new T.BufferAttribute(a, 3))
    }
    g.applyMatrix4(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)),
    ).translate(...pos)
    if (material) {
      const mesh = new T.Mesh(g, material)
      scene.add(mesh)
      return mesh
    }
    batch.push(g)
  }
  function box(pos, size, c = steel, r = 0.5, m = 0.14, b = 0, e = 0, rot) {
    place(
      b ? new RoundedBoxGeometry(...size, 2, b) : new T.BoxGeometry(...size),
      pos,
      c,
      r,
      m,
      e,
      rot,
    )
  }
  function rod(a, b, r, c = black, m = 0.46, e = 0, r2 = r, n = 16) {
    const d = V(...b).sub(V(...a))
    const g = new T.CylinderGeometry(r2, r, d.length(), n)
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
    )
    place(
      g,
      V(...a)
        .lerp(V(...b), 0.5)
        .toArray(),
      c,
      0.36,
      m,
      e,
    )
  }
  function wire(points, r = 0.012, c = black) {
    place(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((a) => V(...a))),
        32,
        r,
        7,
        false,
      ),
      [0, 0, 0],
      c,
      0.45,
      0.22,
    )
  }
  function hit(name, pos, size) {
    const mesh = new T.Mesh(
      new T.BoxGeometry(...size),
      new T.MeshBasicMaterial(),
    )
    mesh.position.set(...pos)
    mesh.updateMatrixWorld()
    mesh.name = name
    targets.push(mesh)
  }
  function print(name, pos, w, h, paint, tilt = 0, glow = 0, turn = 0) {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = Math.round((768 * h) / w)
    const ctx = canvas.getContext('2d')
    const ink = new T.CanvasTexture(canvas)
    ink.colorSpace = T.SRGBColorSpace
    ink.anisotropy = 4
    const update = () => {
      paint(ctx, canvas.width, canvas.height)
      ink.needsUpdate = true
    }
    update()
    const mesh = place(
      new T.PlaneGeometry(w, h),
      pos,
      0xffffff,
      0.68,
      0,
      glow,
      [tilt, 0, turn],
      surface(ink, glow > 0 ? 2 : 1),
    )
    panels[name] = { mesh, update, ctx, ink }
  }
  const label =
    (str, color = '#ddd') =>
    (ctx, w, h) => {
      ctx.fillStyle = color
      ctx.font = '900 ' + h * 0.88 + 'px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(str, w / 2, h * 0.54, w)
    }
  const flat = -pi / 2
  plan
    .trim()
    .split('\n')
    .forEach((line, i) => {
      const a = line.split(' ').map(Number)
      box(
        a.slice(0, 3),
        a.slice(3, 6),
        [0x514842, cream, 0x73766e, steel, 0x746e66, 0x746e66][i],
        i >= 4 ? 0.95 : 0.53,
        i === 0 ? 0.37 : 0.12,
        i < 3 ? 0.042 : 0,
      )
    })
  // mezzanine, beams and service galleries
  for (const s of [-1, 1]) {
    for (const z of [-0.68, 0.67])
      box([s * 2, -0.69, z], [0.12, 1.12, 0.12], steel, 0.36, 0.8)
    for (let j = 0; j < 5; j++) {
      const z = -2.6 - j * 3
      if (j) box([s * 2.85, 1, z], [0.86, 14, 0.95], 0x746e66, 0.96)
      for (const x of [2.55, 2.64, 3.15])
        rod([s * x, -3, z + 0.52], [s * x, 7, z + 0.52], 0.029, steel)
      for (let y = -2; y < 7; y += 1.38) {
        box([s * 2.85, y, z + 0.48], [0.87, 0.022, 0.014], 0x302929)
        for (const x of [2.6, 3.1])
          rod(
            [s * x, y + 0.22, z + 0.475],
            [s * x, y + 0.22, z + 0.486],
            0.023,
            black,
          )
      }
      box([s * 2.31, 1, z], [0.052, 5, 0.062], red, 0.4, 0, 8)
      box([s * 4, 2.95, z], [4, 0.3, 2.96], steel)
      for (let k = 0; k < 8; k++)
        box([s * 2, 3.5, z + k * 0.38 - 1.48], [0.033, 1, 0.033], black)
      box([s * 2, 4, z], [0.08, 0.08, 3], black)
      box([s * 2.6, 5, z], [0.45, 1.1, 3], black)
      for (let k = 0; k < 5; k++)
        box([s * (3.68 + k * 0.35), 0.2, z], [0.28, 5, 0.5], black)
    }
    for (let k = 0; k < 7; k++) {
      let x = s * (2.25 + k * 0.11)
      wire(
        [
          [x, 6, -1.7],
          [x, 2.1 + k * 0.11, -1.72],
          [x + s * 0.43, 1.5 + k * 0.12, -1.72],
          [s * 5, 1.9 + k * 0.15, -1.72],
        ],
        0.033,
      )
    }
    for (let j = 0; j < 4; j++)
      wire(
        [
          [s * 5, 5, -4 - j],
          [s * 2, 3.4 + j * 0.21, -4 - j],
          [s * 0.5, 3.27 + j * 0.21, -4 - j],
          [-s * 4, 6, -4 - j],
        ],
        0.026,
      )
  }
  print('sector', [-2.85, 1.45, -2.116], 0.69, 0.55, label('03', '#c3b9a2'))
  print('floor', [2.85, 1.45, -2.116], 0.64, 0.52, label('↓', '#e3c6a7'))
  box([0, 2, -16], [24, 18, 0.2], black)
  for (let j = -5; j <= 5; j++) {
    box([j * 0.88, 2, -15.7], [0.73, 15, 0.55], 0x3e3734, 0.93)
    box([j * 0.88 + 0.39, 0.25, -15.34], [0.085, 6, 0.12], red, 0.5, 0, 12)
  }
  for (let j = 0; j < 10; j++) {
    box([0, 5.6, -2 - j * 1.5], [10, 0.32, 0.28], steel)
    for (const s of [-1, 1])
      box(
        [s * 1.44, 5.4, -2 - j * 1.5],
        [0.09, 0.05, 1.35],
        0xffb699,
        0.4,
        0,
        9,
      )
  }
  for (let j = -6; j <= 6; j++) {
    const x = j * 1.18
    rod([x, -1.26, -1.39], [x, 0.64, -1.39], 0.044)
    for (let k = 1; k < 7; k++)
      rod([x + k * 0.17, -1.2, -1.39], [x + k * 0.17, 0.32, -1.39], 0.014)
  }
  for (const y of [0.64, 0.32, -0.95])
    rod([-8, y, -1.39], [8, y, -1.39], y === 0.64 ? 0.053 : 0.026)
  for (let i = 0; i < 5; i++)
    wire(
      [
        [-3, 0.66, -1.36],
        [-1.9, 0.26 - i * 0.09, -1.32],
        [0.22, 0.65, -1.31],
        [1.33, 0.12 - i * 0.06, -1.35],
        [3, 0.65, -1.34],
      ],
      0.017,
    )
  // diamond plate floor and cable trough
  box([0, -1.34, 2.97], [8, 0.21, 1], black)
  for (let j = -9; j < 10; j++) {
    box([j * 0.42, -1.215, 0.1], [0.012, 0.013, 4.8], black)
    box([0, -1.215, j * 0.42], [8, 0.012, 0.013], black)
  }
  for (let j = 0; j < 6; j++)
    wire(
      [
        [-1, -0.13, -0.31],
        [-1.28, -1.18, 0.32],
        [-0.28, -1.19, 0.67 + j * 0.063],
        [0.6, -1.17, 0.48 + j * 0.12],
        [1.2, -1.14, 1.34 + j * 0.084],
        [3, -1.16, 1.8],
      ],
      0.023,
    )
  // desk edge, drawers and fasteners
  box([0, -0.17, 0], [4.42, 0.09, 1.68], black)
  for (let j = 0; j < 3; j++) {
    box(
      [1.51, -0.39 - j * 0.29, 0.14],
      [0.83, 0.27, 1.24],
      steel,
      0.4,
      0.34,
      0.02,
    )
    box([1.51, -0.36 - j * 0.29, 0.78], [0.37, 0.045, 0.04], chrome)
  }
  for (const x of [-2.18, 2.18])
    for (const z of [-0.8, 0.8]) rod([x, 0, z], [x, 0.006, z], 0.024, chrome)
  for (let i = 0; i < 250; i++) {
    const x = rand() * 4.52
    box(
      [x - 2.26, 0.0002, rand() * 1.76 - 0.88],
      [rand() * 0.07, 0.0003, 0.001],
      rand() > 0.5 ? chrome : black,
      0.41,
      0.42,
      0,
      0,
      [0, rand() * 0.55, 0],
    )
  }
  // green phosphor CRT and separate key caps
  box([-0.99, 0.62, 0.19], [1.31, 0.86, 0.08], 0x777362, 0.49, 0.05, 0.035)
  box([-1.06, 0.62, 0.233], [1.083, 0.798, 0.086], black, 0.39, 0.2, 0.043)
  print(
    'crt',
    [-1.06, 0.62, 0.278],
    1,
    0.71,
    (c, w, h) => {
      c.fillStyle = '#061d17'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#76ffb5'
      c.font = '25px monospace'
      c.fillText('BBS  /  BERLIN                      tty1', 44, 63)
      c.fillRect(44, 85, 674, 2)
      c.font = 'bold 114px monospace'
      c.fillText('braelyn.ai', 38, 286, 684)
      c.font = '30px monospace'
      c.fillText('guest@braelyn:~$  ▋', 45, h - 69)
    },
    0,
    2.3,
  )
  for (let i = 0; i < 14; i++)
    box([-0.422, 0.96 - i * 0.019, 0.233], [0.115, 0.008, 0.01], black)
  for (let i = 0; i < 3; i++)
    rod(
      [-0.42, 0.57 - i * 0.121, 0.22],
      [-0.42, 0.57 - i * 0.121, 0.268],
      0.043,
      black,
    )
  for (let i = 16; i < 43; i++)
    box([-1.56 + i * 0.014, 0.112, 0.187], [0.006, 0.086, 0.01], black)
  box([-0.66, 0.119, 0.19], [0.48, 0.058, 0.02], black)
  box([-0.425, 0.078, 0.19], [0.058, 0.014, 0.018], green, 0.4, 0, 3)
  print(
    'badge',
    [-1.465, 0.116, 0.195],
    0.228,
    0.062,
    label('VEB  84', '#eee'),
    0,
    1,
  )
  hit('Terminal', [-0.99, 0.54, -0.055], [1.36, 1.08, 0.71])
  box([-1, 0.046, 0.576], [1.58, 0.087, 0.48], cream, 0.57, 0.08, 0.019)
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 18; k++) {
      if (j === 4 && k > 2 && k < 10) continue
      const space = j === 4 && k === 2
      box(
        [
          -1.717 + 0.083 * k + (k > 13 ? 0.04 : 0) + (space ? 0.29 : 0),
          0.109,
          0.415 + j * 0.08,
        ],
        [space ? 0.65 : 0.075, 0.05, 0.071],
        !k && !j ? 0xe96026 : k >= 14 || !j ? 0x686661 : 0xbdb4a0,
        0.44,
        0.03,
        0.008,
      )
    }
  hit('Terminal', [-1, 0.09, 0.58], [1.58, 0.11, 0.48])
  // Scope with graticule and patch cables
  box([0.21, 0.244, -0.073], [0.87, 0.39, 0.04], 0xaba58e, 0.43, 0.48, 0.015)
  box([0.03, 0.25, -0.047], [0.445, 0.332, 0.07], black, 0.53, 0.2, 0.032)
  let phase = 0
  print(
    'trace',
    [0.03, 0.25, -0.009],
    0.384,
    0.279,
    (c, w, h) => {
      c.fillStyle = '#092223'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#2c5751'
      for (let i = 0; i < 14; i++) {
        c.fillRect(i * 64, 0, 2, h)
        c.fillRect(0, i * 64, w, 2)
      }
      c.strokeStyle = '#7affa0'
      c.lineWidth = 7
      c.beginPath()
      for (let i = 0; i < w; i++)
        c.lineTo(
          i,
          h / 2 +
            142 *
              Math.sin(i * 0.022 + phase) *
              Math.cos(i * 0.006 - phase * 0.2),
        )
      c.stroke()
      phase += 0.28
    },
    0,
    3,
  )
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 4; k++) {
      const x = 0.329 + k * 0.084,
        y = 0.349 - j * 0.108
      rod([x, y, -0.066], [x, y, -0.003], 0.033, black)
      rod([x, y, -0.003], [x, y, 0.002], 0.024, j === 1 ? cream : chrome)
      box([x, y + 0.016, 0.004], [0.004, 0.02, 0.004], black)
    }
  wire(
    [
      [0.32, 0.128, 0.004],
      [0.32, 0.08, 0.14],
      [0.61, 0.016, 0.18],
      [0.78, 0.029, -0.24],
      [0.73, 0.27, -0.55],
    ],
    0.011,
    0xa52d12,
  )
  hit('Lights', [0.21, 0.24, -0.31], [0.92, 0.47, 0.68])
  // task lamp, articulated parallel arms
  const foot = [1.93, 0.115, -0.54],
    elbow = [2.09, 0.88, -0.54],
    head = [1.28, 1.49, 0.22]
  rod([1.93, 0.004, -0.54], foot, 0.236, black, 0.7, 0, 0.136)
  for (const p of [foot, elbow, head]) {
    rod([p[0], p[1], p[2] - 0.075], [p[0], p[1], p[2] + 0.075], 0.066, black)
    rod(p, [p[0], p[1], p[2] + 0.086], 0.026, chrome)
  }
  for (const dx of [-0.043, 0.043]) {
    const shift = ([x, y, z]) => [x + dx, y, z]
    rod(shift(foot), shift(elbow), 0.025)
    rod(shift(elbow), shift(head), 0.024)
  }
  wire([[2.26, -1, -0.8], [2.24, 0.17, -0.8], elbow, [1.78, 1.01, -0.06], head])
  rod([1.28, 1.16, 0.22], head, 0.31, 0x242425, 0.65, 0, 0.077, 48)
  rod(
    [1.28, 1.148, 0.22],
    [1.28, 1.16, 0.22],
    0.313,
    chrome,
    0.74,
    0,
    0.313,
    48,
  )
  rod(
    [1.28, 1.125, 0.22],
    [1.28, 1.148, 0.22],
    0.295,
    0xffd49a,
    0,
    5,
    0.295,
    48,
  )
  // spiral notebook
  const angle = -0.116
  for (let i = 0; i < 5; i++)
    box(
      [1.275, 0.012 + i * 0.004, 0.296],
      [0.667, 0.008, 0.856],
      i ? 0xe1cfab : black,
      0.72,
      0,
      0,
      0,
      [0, angle + i * 0.008, 0],
    )
  print(
    'notes',
    [1.275, 0.034, 0.296],
    0.65,
    0.84,
    (c, w, h) => {
      c.fillStyle = '#f0e2c6'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#9db9ca'
      for (let y = 190; y < h; y += 58) c.fillRect(0, y, w, 2)
      c.fillStyle = '#df9791'
      c.fillRect(86, 0, 2, h)
      c.fillStyle = '#202030'
      c.font = 'italic bold 102px serif'
      c.fillText('Field notes', 100, 161)
      c.font = 'italic 52px serif'
      ;[
        'Berlin, after dark',
        'The making of braelyn.ai',
        'Rides & ruins',
        'Writing ↗',
      ].forEach((t, i) => c.fillText(t, 113, 302 + i * 116, 624))
      c.strokeStyle = '#1b2233'
      c.lineWidth = 4
      c.beginPath()
      c.arc(570, 825, 71, 0, 2 * pi)
      c.moveTo(536, 836)
      c.quadraticCurveTo(568, 902, 609, 836)
      c.stroke()
      for (const x of [548, 589]) c.fillRect(x, 793, 8, 25)
    },
    flat,
    0,
    -0.084,
  )
  for (let i = 0; i < 16; i++)
    place(
      new T.TorusGeometry(0.04, 0.005, 6, 14),
      [0.946 + 0.038 * i, 0.036, -0.13 + 0.0032 * i],
      black,
      0.3,
      0.7,
      0,
      [0, pi / 2, 0],
    )
  rod([1.71, 0.025, 0.018], [1.8, 0.025, 0.65], 0.021, black)
  rod([1.8, 0.025, 0.65], [1.81, 0.025, 0.704], 0.021, chrome, 0.67, 0, 0.001)
  hit('Writing', [1.28, 0.04, 0.3], [0.75, 0.102, 0.88])
  // personal player
  box([0.53, 0.042, 0.493], [0.27, 0.075, 0.424], cream, 0.31, 0.32, 0.025)
  let track = ['Now Playing', '▶  ♫', '']
  panels.setTrack = (...lines) => {
    track = lines
    panels.player.update()
    invalidate()
  }
  print(
    'player',
    [0.53, 0.081, 0.397],
    0.229,
    0.158,
    (c, w, h) => {
      c.fillStyle = '#9eccde'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#171d22'
      c.font = 'bold 88px sans-serif'
      c.fillText(track[0], 60, 106, 660)
      c.fillRect(0, 134, w, 8)
      c.textAlign = 'center'
      c.fillText(track[1], 384, 294, 705)
      c.font = '72px sans-serif'
      c.fillText(track[2], 384, 421, 690)
      c.textAlign = 'start'
    },
    flat,
    1.23,
  )
  rod(
    [0.53, 0.079, 0.586],
    [0.53, 0.085, 0.586],
    0.092,
    0x55545a,
    0.46,
    0,
    0.092,
    48,
  )
  rod(
    [0.53, 0.085, 0.586],
    [0.53, 0.086, 0.586],
    0.035,
    cream,
    0.46,
    0,
    0.035,
    32,
  )
  print('play', [0.53, 0.087, 0.586], 0.04, 0.031, label('▶', '#252525'), flat)
  print(
    'menu',
    [0.53, 0.086, 0.525],
    0.052,
    0.018,
    label('MENU', '#d5d5d5'),
    flat,
  )
  wire(
    [
      [0.54, 0.04, 0.29],
      [0.52, 0.022, 0.232],
      [0.058, 0.015, 0.25],
      [0.032, 0.016, 0.65],
      [0.27, 0.016, 0.565],
    ],
    0.009,
    cream,
  )
  hit('Music', [0.53, 0.06, 0.5], [0.35, 0.17, 0.48])
  box([1.11, 0.104, -0.56], [0.4, 0.202, 0.355], 0xd79814, 0.56, 0.14, 0.026)
  rod([1.11, 0.2, -0.56], [1.11, 0.26, -0.56], 0.13, black)
  rod([1.11, 0.26, -0.56], [1.11, 0.34, -0.56], 0.146, red, 0.2, 0.12)
  rod([1.11, 0.34, -0.56], [1.11, 0.347, -0.56], 0.116, red, 0, 1.6)
  print('stop', [1.11, 0.11, -0.38], 0.32, 0.091, label('STOP', '#17110c'))
  hit('Stop', [1.11, 0.2, -0.56], [0.44, 0.4, 0.4])
  place(
    new T.TorusGeometry(0.13, 0.079, 14, 40),
    [2, 0.09, 0.44],
    0xbe6e32,
    0.91,
    0,
    0,
    [flat, 0, 0],
  )
  for (let i = 0; i < 150; i++) {
    const a = rand() * 6.28,
      b = rand() * 2.9,
      r = 0.13 + 0.08 * Math.cos(b)
    box(
      [2 + Math.cos(a) * r, 0.09 + 0.08 * Math.sin(b), 0.44 + Math.sin(a) * r],
      [0.013, 0.007, 0.008],
      rand() > 0.35 ? cream : black,
    )
  }
  hit('Bagel', [2, 0.1, 0.44], [0.45, 0.21, 0.46])
  // Photographs from the blog, pegged to a lead above the scope.
  wire(
    [
      [-0.84, 0.945, -0.96],
      [-0.04, 0.854, -0.96],
      [0.67, 0.837, -0.96],
      [1.84, 0.995, -0.96],
    ],
    0.009,
  )
  const photos = [
    ['Berlin', 'berghain1.JPG', 'BERLIN'],
    ['Rides', 'rides/japan-izu-fuji-venus-line/07.jpg', 'IZU'],
    ['Urbex', 'urbex/fuerstenberg/18.jpg', 'FÜRSTENBERG'],
  ]
  photos.forEach(([name, file, caption], i) => {
    const x = -0.09 + i * 0.361,
      y = [0.702, 0.681, 0.682][i],
      z = -0.914
    const photo = new Image()
    photo.crossOrigin = 'anonymous'
    print(
      name,
      [x, y, z],
      0.314,
      0.359,
      (c, w, h) => {
        c.fillStyle = '#eee6cf'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#191517'
        c.fillRect(38, 38, w - 76, w - 76)
        if (photo.naturalWidth) {
          const l = Math.min(photo.naturalWidth, photo.naturalHeight)
          c.drawImage(
            photo,
            (photo.naturalWidth - l) / 2,
            (photo.naturalHeight - l) / 2,
            l,
            l,
            38,
            38,
            w - 76,
            w - 76,
          )
        }
        c.font = 'bold 77px monospace'
        c.fillText(caption, 67, h - 51)
      },
      0,
      0.44,
      [-0.11, 0.052, -0.066][i],
    )
    photo.onload = () => {
      panels[name].update()
      invalidate()
    }
    photo.src = 'https://blog.braelyn.ai/assets/' + file
    box(
      [x, y + 0.158, z],
      [0.034, 0.109, 0.055],
      0xb09069,
      0.62,
      0.18,
      0,
      0,
      [0, 0, -0.085],
    )
    hit(name, [x, y, z], [0.334, 0.36, 0.065])
  })
  // drifting dust catches the high windows
  const dust = new T.BufferGeometry()
  const points = []
  for (let i = 0; i < 1650; i++)
    points.push(rand() * 9 - 4.5, rand() * 4, -rand() * 6 + 0.6)
  dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  panels.dust = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffe6c6,
      size: 0.005,
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(panels.dust)
  // server rack
  box([-1.983, 0.348, -0.318], [0.441, 0.69, 0.79], black, 0.51, 0.51, 0.018)
  for (let j = 0; j < 10; j++) {
    box([-1.983, 0.628 - 0.055 * j, 0.085], [0.392, 0.041, 0.031], steel)
    for (let k = 0; k < 5; k++)
      box(
        [-2.14 + k * 0.028, 0.628 - 0.055 * j, 0.102],
        [0.012, 0.013, 0.008],
        rand() < 0.25 ? red : green,
        0.3,
        0,
        rand() < 0.45 ? 2 : 0.12,
      )
  }
  print('code', [-1.99, 0.075, 0.086], 0.3, 0.082, label('GitHub ↗'), 0, 1)
  hit('Source', [-1.98, 0.35, -0.3], [0.44, 0.69, 0.8])
  scene.add(new T.Mesh(mergeGeometries(batch), surface()))
  return { targets, panels }
}
