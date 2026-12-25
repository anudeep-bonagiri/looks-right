// The moving parts: a line that hangs on one pin, the characters that fall out of it,
// and the two sounds. No library. Everything is a transform on a real DOM node.

export const isStill = () =>
  typeof window === 'undefined' ||
  typeof window.matchMedia !== 'function' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ---- one shared frame loop, running only while something moves
const jobs = new Set()
let frame = 0
let last = 0
function tick(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30)
  last = now
  for (const job of [...jobs]) if (job(dt) === false) jobs.delete(job)
  frame = jobs.size ? requestAnimationFrame(tick) : 0
}
function run(job) {
  jobs.add(job)
  if (!frame) {
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  return () => jobs.delete(job)
}

// ---- sound: a pencil tap and a desk knock, made here, off until the switch is tapped
let audio = null
let soundOn = false
export const sound = {
  get on() {
    return soundOn
  },
  set(on) {
    soundOn = on
    if (on && !audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (Ctx) audio = new Ctx()
    }
    if (on && audio?.state === 'suspended') audio.resume()
    if (on) sound.knock()
  },
  tap() {
    if (!soundOn || !audio) return
    const t = audio.currentTime
    const len = Math.floor(audio.sampleRate * 0.018)
    const buf = audio.createBuffer(1, len, audio.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2
    const src = audio.createBufferSource()
    src.buffer = buf
    const band = audio.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 2600
    band.Q.value = 0.9
    const gain = audio.createGain()
    gain.gain.value = 0.5
    src.connect(band).connect(gain).connect(audio.destination)
    src.start(t)
  },
  knock() {
    if (!soundOn || !audio) return
    const t = audio.currentTime
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.setValueAtTime(170, t)
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.09)
    gain.gain.setValueAtTime(0.7, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.16)
  },
}

// ---- a line pinned at its left end. Angle in degrees, kept on the node between calls.
function setAngle(el, deg) {
  el._deg = deg
  el.style.transform = deg ? `rotate(${deg.toFixed(3)}deg)` : ''
}
export const angleOf = (el) => el._deg || 0
export const holdAt = (el, deg) => {
  el._stop?.()
  el._vel = 0
  setAngle(el, deg)
}

// Damped spring on the angle. k sets how fast it swings, c how soon it hangs still.
export function swingTo(el, to, { k = 120, c = 4.6, kick = 0, done } = {}) {
  el._stop?.()
  let deg = angleOf(el)
  let vel = (el._vel || 0) + kick
  el._stop = run((dt) => {
    for (let s = 0; s < 4; s++) {
      vel += (-k * (deg - to) - c * vel) * (dt / 4)
      deg += vel * (dt / 4)
    }
    el._vel = vel
    if (Math.abs(deg - to) < 0.02 && Math.abs(vel) < 0.5) {
      el._vel = 0
      setAngle(el, to)
      done?.()
      return false
    }
    setAngle(el, deg)
  })
}

// How far a line of this width has to turn for its free end to move by `px`.
export const angleFor = (el, px) => (Math.atan(px / Math.max(el.offsetWidth, 1)) * 180) / Math.PI

// ---- the characters that fell out. host is the block they belong to. The floor is its bottom edge, or the
// top of the button bar when a short window has the bar standing over the block.
// specs: [{ text, x, y, w, h }] in host coordinates. gap() gives the hole they came from.
export function spawnPieces(host, specs, { fontSize, still, onSeat, gap, label }) {
  const W = () => host.clientWidth
  // a piece lies at a small angle, so its low end needs room or the bottom edge cuts it off
  const bar = host.closest('.scene')?.querySelector('.dock')
  const ground = () => {
    const box = host.getBoundingClientRect()
    return Math.min(host.clientHeight, bar ? bar.getBoundingClientRect().top - box.top : Infinity)
  }
  const floor = (p) => ground() - p.h - 3 - Math.abs(Math.sin((p.lie * Math.PI) / 180)) * (p.w / 2)
  let gone = false
  let stop = null
  const pieces = specs.map((s, i) => {
    const el = document.createElement('button')
    el.type = 'button'
    el.className = 'piece'
    el.textContent = s.text
    el.style.fontSize = `${fontSize}px`
    el.setAttribute('aria-label', label)
    el.inert = true // until unlock(): the answer goes back into line 1 before the fix goes in
    host.appendChild(el)
    const p = {
      el,
      x: s.x,
      y: s.y,
      w: s.w,
      h: s.h,
      vx: (i % 2 ? 1 : -1) * (40 + Math.random() * 90),
      vy: -120 - Math.random() * 80,
      rot: 0,
      spin: (Math.random() - 0.5) * 520,
      lie: (Math.random() - 0.5) * 22,
      hits: 0,
      rest: false,
      held: false,
    }
    if (still) {
      p.y = floor(p)
      p.rot = p.lie
      p.rest = true
    }
    draw(p)
    drag(p)
    return p
  })

  function draw(p) {
    p.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.rot.toFixed(1)}deg)`
  }

  function step(dt) {
    if (gone) return false
    let moving = false
    for (const p of pieces) {
      if (p.rest || p.held) continue
      moving = true
      p.vy += 2600 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += p.spin * dt
      const max = W() - p.w - 6
      if (p.x < 6) (p.x = 6), (p.vx = Math.abs(p.vx) * 0.5)
      if (p.x > max) (p.x = max), (p.vx = -Math.abs(p.vx) * 0.5)
      const f = floor(p)
      if (p.y >= f) {
        p.y = f
        if (p.hits < 2 && p.vy > 160) {
          p.vy *= -0.42
          p.vx *= 0.55
          p.spin *= 0.4
          p.hits++
          sound.tap()
        } else {
          p.rest = true
          p.rot = p.lie
        }
      }
      draw(p)
    }
    return moving ? undefined : false
  }
  const go = () => {
    stop?.()
    stop = run(step)
  }
  if (!still) go()

  function drag(p) {
    let start = null
    let dragged = false
    p.el.addEventListener('pointerdown', (e) => {
      p.el.setPointerCapture(e.pointerId)
      const box = host.getBoundingClientRect()
      start = { dx: e.clientX - box.left - p.x, dy: e.clientY - box.top - p.y, x: e.clientX, y: e.clientY, moved: false }
      p.held = true
      p.el.classList.add('held')
    })
    p.el.addEventListener('pointermove', (e) => {
      if (!start) return
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) start.moved = true
      const box = host.getBoundingClientRect()
      p.x = e.clientX - box.left - start.dx
      p.y = e.clientY - box.top - start.dy
      p.rot *= 0.8
      draw(p)
    })
    const drop = () => {
      if (!start) return
      const moved = start.moved
      dragged = moved
      start = null
      p.held = false
      p.el.classList.remove('held')
      if (!moved) return // a plain tap or key press: the click handler seats it
      const g = gap()
      const near = Math.hypot(p.x + p.w / 2 - (g.x + g.w / 2), p.y + p.h / 2 - (g.y + g.h / 2))
      if (near < Math.max(64, fontSize * 1.8)) return onSeat()
      p.rest = false
      p.hits = 0
      p.vy = 0
      p.vx = 0
      p.spin = (Math.random() - 0.5) * 200
      if (still) {
        p.y = floor(p)
        p.rest = true
        draw(p)
      } else go()
    }
    p.el.addEventListener('pointerup', drop)
    p.el.addEventListener('pointercancel', drop)
    p.el.addEventListener('click', (e) => {
      e.stopPropagation()
      if (dragged) dragged = false
      else onSeat()
    })
  }

  const settle = () => {
    for (const p of pieces) {
      if (!p.rest || p.held) continue
      p.x = Math.max(6, Math.min(p.x, W() - p.w - 6))
      p.y = floor(p)
      draw(p)
    }
  }
  // the bar stays put while the page moves under it, and what lies on the bar stays with it
  window.addEventListener('scroll', settle, { passive: true })

  return {
    unlock() {
      for (const p of pieces) p.el.inert = false
    },
    settle,
    // fly back into the hole, then go
    home() {
      const g = gap()
      gone = true
      stop?.()
      window.removeEventListener('scroll', settle)
      for (const p of pieces) {
        p.el.style.transition = still ? 'none' : 'transform 180ms cubic-bezier(.3,.9,.4,1), opacity 180ms 60ms'
        p.el.style.transform = `translate(${g.x}px, ${g.y}px)`
        p.el.style.opacity = '0'
        setTimeout(() => p.el.remove(), 260)
      }
    },
    destroy() {
      gone = true
      stop?.()
      window.removeEventListener('scroll', settle)
      for (const p of pieces) p.el.remove()
    },
  }
}

// ---- the heap on the result screen: every line that got past, dropped along the bottom edge.
export function dropHeap(host, texts, { fontSize, still, minus }) {
  const items = texts.map((text) => ({ text, cls: 'heapline' }))
  if (minus) items.push({ text: '\u2212', cls: 'heapline mascot' })
  const made = items.map(({ text, cls }) => {
    const el = document.createElement('span')
    el.className = cls
    el.textContent = text
    host.appendChild(el)
    return el
  })
  // where everything comes to lie: on whatever is already under it, or on the floor
  const stack = (size) => {
    const lying = []
    made.forEach((el, i) => {
      el.style.fontSize = `${size}px`
      const w = el.offsetWidth
      const h = el.offsetHeight
      const spare = Math.max(host.clientWidth - w - 16, 0)
      const x = i === texts.length ? lying[0].x + lying[0].w * 0.3 : 8 + spare * [0.3, 0.75, 0.12, 0.6][i % 4]
      const lie = [-5, 4, -2.5, 6, -9][i % 5]
      const dip = Math.abs(Math.sin((lie * Math.PI) / 180)) * (w / 2)
      const under = lying.filter((o) => o.x < x + w && x < o.x + o.w).map((o) => o.top)
      const restY = Math.min(host.clientHeight - 2, ...under) - h - dip
      lying.push({ x, w, h, lie, restY, top: restY - dip })
    })
    return lying
  }
  // smaller type when the heap would grow into the text above it
  let size = fontSize
  let lying = stack(size)
  while (size > 13 && lying.some((o) => o.top < 0)) lying = stack((size *= 0.9))
  const parts = lying.map(({ x, h, lie, restY }, i) => {
    const p = { el: made[i], x, y: still ? restY : -h - 40 - i * 160, vy: 0, rot: still ? lie : lie * 3, lie, restY, hits: 0, rest: still }
    p.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg)`
    return p
  })
  const stop = still
    ? () => {}
    : run((dt) => {
        let moving = false
        for (const p of parts) {
          if (p.rest) continue
          moving = true
          p.vy += 2600 * dt
          p.y += p.vy * dt
          if (p.y >= p.restY) {
            p.y = p.restY
            if (p.hits < 1 && p.vy > 200) {
              p.vy *= -0.28
              p.hits++
              p.rot = p.lie * 1.6
              sound.knock()
            } else {
              p.rest = true
              p.rot = p.lie
            }
          }
          p.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.rot.toFixed(1)}deg)`
        }
        return moving ? undefined : false
      })
  return () => {
    stop()
    for (const el of made) el.remove()
  }
}

// ---- type fitting: how wide a string sets in the solution face, in em
let pen = null
export function widthEm(text) {
  if (!text) return 0
  if (pen === null) {
    pen = false
    if (typeof document !== 'undefined' && !/jsdom/i.test(navigator.userAgent)) {
      pen = document.createElement('canvas').getContext('2d') || false
    }
  }
  if (!pen) return text.length * 0.5
  pen.font = '600 100px "STIX Two Text Variable", "STIX Two Text", "Times New Roman", serif'
  return pen.measureText(text).width / 100
}
