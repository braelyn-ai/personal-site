import * as T from 'three'
import { pipeline } from './render'
import { build } from './room'
import { club } from './sound'
import { trackPageview, trackEvent } from '../src/utils/trackEvent'
const $ = (id) => document.getElementById(id)
const canvas = $('room'),
  links = $('links'),
  hint = $('hint'),
  back = $('back'),
  tip = $('tooltip')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const audio = club($('sound'))
const blog = 'https://blog.braelyn.ai'
if (import.meta.env.PROD) trackPageview()
function menu(show) {
  links.hidden = !show
  $('index').setAttribute('aria-expanded', String(show))
  tip.hidden = true
}
$('index').onclick = () => menu(links.hidden)
function external(url) {
  window.open(url, '_blank', 'noopener')
}
function fallback() {
  hint.textContent = '3D unavailable · Browse links'
  menu(true)
  for (const btn of links.querySelectorAll('button')) btn.hidden = true
}
function article(title, url) {
  const a = document.createElement('a')
  a.textContent = title + '\u00a0↗'
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener'
  $('articles').append(a)
}
async function notes() {
  if ($('articles').childElementCount) return
  article(
    'The making of braelyn.ai',
    blog + '/posts/the-making-of-braelyn-ai.html',
  )
  try {
    const posts = await (
      await fetch(blog + '/posts.json', { signal: AbortSignal.timeout(4500) })
    ).json()
    for (const post of posts.slice(0, 3))
      article(
        post.title,
        blog + '/posts/' + encodeURIComponent(post.slug) + '.html',
      )
  } catch {}
  article('All writing', blog)
}
async function track(set) {
  const el = $('track')
  set('Last played', 'Tuning…', '')
  try {
    const r = await fetch(
      (import.meta.env.VITE_API_URL || 'https://api.braelyn.ai') +
        '/api/lastfm/now-playing',
      { signal: AbortSignal.timeout(4000) },
    )
    const data = await r.json()
    if (!data.track) throw Error()
    set(
      data.now_playing ? 'Now playing' : 'Last played',
      data.track,
      data.artist,
    )
    el.textContent =
      (data.now_playing ? '▶ ' : 'Last played · ') +
      data.track +
      ' — ' +
      data.artist
  } catch {
    set('Last.fm offline', 'Club mix', 'Press wheel')
    el.textContent = 'Last.fm offline · Use Sound for the club mix'
  }
}
async function start() {
  const p = await pipeline(canvas)
  let dirty = true
  const { targets, panels } = build(p, () => {
    dirty = true
  })
  const { camera, uniforms: u } = p
  panels.dust.visible = false
  p.cast()
  panels.dust.visible = true
  let focus = '',
    changed = performance.now(),
    show = 0,
    t = 0,
    last = 0,
    trace = 0,
    quality = 1,
    frames = 0,
    total = 0
  const mouse = new T.Vector2(),
    ray = new T.Raycaster(),
    look = new T.Vector3(0, 0.48, 0)
  const from = new T.Vector3(0, 1.37, 4.14),
    at = look.clone()
  camera.position.copy(from)
  // Start on the club horizon and settle at the keyboard.
  let entering = !reduce
  if (entering) {
    from.set(-0.42, 1.04, 5.08)
    at.set(0.05, 0.69, 0)
    camera.position.copy(from)
    look.copy(at)
  }
  let fromFov = 39,
    ready = false
  function resize() {
    dirty = true
    quality = Math.min(
      devicePixelRatio,
      1.65,
      Math.sqrt(1850000 / (innerWidth * innerHeight)),
    )
    if (!ready && entering) changed = performance.now()
    p.resize(quality)
    const mobile = camera.aspect < 0.94
    $('shell').style.width = mobile ? '94vw' : 'min(76vw, 106dvh)'
    $('shell').style.height = mobile ? 'min(70dvh, 68vw)' : 'min(52vw, 74dvh)'
  }
  resize()
  addEventListener('resize', resize)
  function go(name) {
    dirty = true
    menu(false)
    tip.hidden = true
    if (name === 'Rides')
      return external(blog + '/rides/japan-izu-fuji-venus-line.html')
    if (name === 'Urbex') return external(blog + '/urbex/fuerstenberg.html')
    if (name === 'Berlin')
      return external(blog + '/posts/the-making-of-braelyn-ai.html')
    if (name === 'Source')
      return external('https://github.com/braelyn-ai/personal-site')
    if (name === 'Bagel')
      return external('https://goldenboy.pizza/bagel-ratings')
    if (name === 'Lights') {
      if (focus) go('')
      show = (show + 1) % 3
      hint.textContent = ['Red room', 'Blue hour', 'Storm'][show]
      return
    }
    for (const id of ['articles', 'track', 'shell', 'press'])
      $(id).hidden = true
    entering = false
    from.copy(camera.position)
    at.copy(look)
    fromFov = camera.fov
    focus = name
    changed = performance.now()
    ready = false
    back.hidden = !name
    hint.hidden = !!name
    audio.approach(name === 'Music')
    if (name === 'Writing') notes()
    if (name === 'Music') track(panels.setTrack)
    if (name === 'Exit') audio.blackout(true)
    else audio.blackout(false)
    if (import.meta.env.PROD && name)
      trackEvent({ eventType: 'desk_focus', eventData: name })
  }
  function arrive() {
    ready = true
    if (focus === 'Writing') {
      $('articles').hidden = false
      $('articles').querySelector('a')?.focus({ preventScroll: true })
    }
    if (focus === 'Music') $('track').hidden = false
    if (focus === 'Stop') {
      $('press').hidden = false
      $('press').focus()
    }
    if (focus === 'Terminal') {
      $('shell').hidden = false
      import('./terminal')
        .then((m) => {
          if (focus === 'Terminal') m.connect($('shell'))
        })
        .catch(() => {
          $('shell').textContent = 'Terminal unavailable'
        })
    }
  }
  const views = {
    Terminal: [[-1.06, 0.62, 1.45], [-1.06, 0.62, 0.278], 0.9, 1.26],
    Writing: [[1.275, 0.95, 0.431], [1.275, 0.03, 0.296], 1.13, 0.91],
    Music: [[0.53, 0.81, 0.56], [0.53, 0.04, 0.5], 0.6, 0.39],
    Stop: [[1.11, 0.76, 0.35], [1.11, 0.18, -0.56], 0.86, 0.73],
    Exit: [[0, 1.37, 4.14], [0, 0.48, 0], 3, 4.84],
  }
  function pick(e) {
    mouse.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    )
    ray.setFromCamera(mouse, camera)
    const name = ray.intersectObjects(targets, false)[0]?.object.name
    if (!focus) return name
    if (ready && focus === 'Stop' && name === 'Stop') return 'Cut power'
    if (ready && focus === 'Music' && name === 'Music') return 'Toggle sound'
    return undefined
  }
  canvas.onpointermove = (e) => {
    const name = pick(e)
    tip.hidden = !name || !links.hidden || e.pointerType === 'touch'
    canvas.style.cursor = name ? 'pointer' : 'default'
    if (!tip.hidden) {
      tip.textContent =
        {
          Stop: 'Emergency stop',
          Lights: 'Change lights',
          Bagel: 'Bagel ratings',
          Music: 'Last played',
        }[name] || name
      tip.style.left = Math.min(e.clientX + 18, innerWidth - 176) + 'px'
      tip.style.top = Math.max(0, e.clientY - 39) + 'px'
    }
  }
  canvas.onpointerleave = () => {
    tip.hidden = true
  }
  canvas.onclick = (e) => {
    if (!links.hidden) return menu(false)
    const name = pick(e)
    if (name === 'Toggle sound') return $('sound').click()
    if (name === 'Cut power') return go('Exit')
    if (focus) return go('')
    if (name) go(name)
  }
  links.onclick = (e) => {
    if (e.target.dataset.go) go(e.target.dataset.go)
  }
  back.onclick = () => go('')
  $('press').onclick = () => go('Exit')
  addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        if (links.hidden) go('')
        else menu(false)
        $('index').focus({ preventScroll: true })
      }
    },
    true,
  )
  hint.textContent = 'Explore the desk'
  function tick(now) {
    const elapsed = now - last
    if (document.hidden || (reduce && !dirty) || elapsed < 15) {
      requestAnimationFrame(tick)
      return
    }
    dirty = false
    last = now
    if (!reduce) t += Math.min(0.35, elapsed / 1000)
    const a = reduce
        ? 1
        : Math.min(1, Math.max(0, (now - changed) / (entering ? 2300 : 1050))),
      ease = a * a * (3 - 2 * a)
    const aspect = camera.aspect
    const view = views[focus]
    const beat = reduce ? 0 : audio.beat
    const motion = reduce ? 0 : 1
    let pos, aim, fov
    if (view) {
      const [eye, target, h, w] = view
      pos = new T.Vector3(...eye)
      aim = new T.Vector3(...target)
      fov =
        (2 *
          Math.atan(Math.max(h, w / aspect) / (2 * pos.distanceTo(aim))) *
          180) /
        Math.PI
    } else {
      const offset = motion * Math.min(1, aspect) * mouse.x
      pos = new T.Vector3(
        offset * 0.135 + Math.sin(t * 0.3) * 0.035,
        1.37 +
          motion * (0.055 * mouse.y + 0.006 * beat) +
          Math.sin(t * 0.46) * 0.013,
        4.14,
      )
      aim = new T.Vector3(offset * 0.052, 0.48, 0)
      fov = Math.max(
        39,
        (2 * Math.atan(2.42 / (aspect * 4.22)) * 180) / Math.PI,
      )
    }
    camera.position.lerpVectors(from, pos, ease)
    // Sweep below the shade on the way to the paper.
    if (focus === 'Writing')
      camera.position.y -= 0.21 * Math.sin(Math.PI * ease)
    look.lerpVectors(at, aim, ease)
    camera.fov = T.MathUtils.lerp(entering ? fov : fromFov, fov, ease)
    camera.updateProjectionMatrix()
    camera.lookAt(look)
    audio.listen(camera.position)
    panels.notes.mesh.visible = focus !== 'Writing' || a < 0.83
    if (a === 1 && !ready) arrive()
    u.focalDistance.value = camera.position.distanceTo(look)
    u.time.value = t
    u.pulse.value = 0.88 + 0.16 * Math.sin(t * 1.6) + beat * 0.37
    u.show.value = show
    u.fade.value = reduce ? 1 : Math.min(1, t * 1.6)
    u.flash.value =
      show === 2
        ? reduce
          ? 0.15
          : Math.pow(Math.max(0, Math.cos(t * 1.35)), 16) * 0.66
        : 0
    u.seconds.value =
      focus === 'Exit'
        ? reduce
          ? 2
          : Math.max(0.001, (now - changed) / 1000)
        : 0
    if (u.seconds.value > 8.2) {
      go('')
      u.seconds.value = 0
    }
    if (t - trace > 0.055) {
      panels.trace.update()
      trace = t
    }
    panels.dust.position.set(
      0.13 * Math.sin(0.22 * t),
      0.1 * Math.sin(0.33 * t),
      0,
    )
    if (!reduce && ++frames > 5) {
      total += elapsed
      if (frames === 35) {
        if (total > 900 && quality > 0.7) {
          quality = Math.max(0.68, quality * 0.8)
          p.resize(quality)
        }
        frames = 0
        total = 0
      }
    }
    // A canvas resize clears its buffer. Always draw before yielding.
    p.draw()
    if (!document.body.dataset.ready) document.body.dataset.ready = 'true'
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
start().catch((e) => {
  console.error(e)
  fallback()
})
