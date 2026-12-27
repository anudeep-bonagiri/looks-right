import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { byId, firstSixteen, fromChatbots, problems, wrongTwins } from './bank.js'
import report from './data/check-report.json'
import sheet from './data/sheet.json'
import chatbots from '../docs/chatbot-test/table.json'
import { putBack, putFixBack, sentence, substitute, tryLabel } from './check.js'
import { columns, glue, pretty, slipDiff, spoken } from './math.js'
import { angleFor, angleOf, dropHeap, holdAt, isStill, sound, spawnPieces, swingTo, widthEm } from './scene.js'
import {
  PART_SIZE,
  VIDEO,
  answerPartOne,
  answerPartTwo,
  bigNumbers,
  moreSentence,
  pickMore,
  pickSession,
  resultSentence,
  revealHeadline,
  scorePart,
  scoreSession,
} from './session.js'
import { FIRST, copy, trialLine } from './trial.js'

const SAID = {
  accept: 'I could do this.',
  unsure: 'Not yet.',
  doubt: 'Something\u2019s off.',
}

// ---- window size, and a nudge when the math face has loaded so the lines are fitted again
function useWindow() {
  const read = () =>
    typeof window === 'undefined' ? { W: 390, H: 844, n: 0 } : { W: window.innerWidth, H: window.innerHeight, n: 0 }
  const [size, setSize] = useState(read)
  useEffect(() => {
    const again = () => setSize((s) => ({ ...read(), n: s.n + 1 }))
    window.addEventListener('resize', again)
    document.fonts?.load?.('600 40px "STIX Two Text Variable"').then(again, () => {})
    return () => window.removeEventListener('resize', again)
  }, [])
  return size
}

// The height of the window the log shows through, measured. 0 until the first layout.
function useViewHeight() {
  const ref = useRef(null)
  const [h, setH] = useState(0)
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(() => setH(ref.current.clientHeight))
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [])
  return [h, ref]
}

// Room for the lines of one solution: the window, less the prompt and what sets under the lines
// (the visitor's sentence in part one, the sentence and the check at the reveal, the check in part two).
const UNDER = { one: 50, reveal: 148, two: 108 }
// A phone on its side: the check sets beside the lines, not under them. The same test is in styles.css.
const isShort = ({ W, H }) => H <= 500 && W > H
const SIDE = 270
const NOTE = 116
function rowsRoom(mode, win, viewH) {
  const { H } = win
  if (isShort(win)) return (viewH || H - 114) - 26 - (mode === 'one' ? 30 : 0)
  return (viewH || H - 220) - 40 - UNDER[mode]
}

// Type size and row height so the widest line spans the column. Every line starts at one left edge
// and the relation signs sit in one column. For a "solve" item the left sides are set right against
// that column, unless that costs more than a quarter of the type size or pushes a line more than
// 3em from the edge. Then every line starts at the edge.
// An expression has its first line at the edge and "= ..." under it at the same edge.
// Once lines can change (the number put in, the corrected lines) the room for them is there from the start.
const edgeOf = (W) => (W >= 760 ? 64 : 44)
const ems = (tokens) => {
  const text = tokens.join(' ')
  const numbers = text.split('\u0001').length - 1 // each one put in has ink around it: see .put
  return widthEm(text.replace(/[\u0001\u0002]/g, '')) + numbers * 0.32
}
function fitItem(item, mode, win, viewH) {
  const all = item.lines.map((l, i) => columns(l.math, item.kind, i))
  // the number put in is counted for a right solution too, or its larger type would give it away
  if (mode !== 'one') all.push(columns(substitute(item.lines[0].math, putBack(item).tries[0].x), item.kind, 0))
  if (mode !== 'one' && item.wrong) {
    item.fixed_lines.forEach((l, i) => all.push(columns(l.math, item.kind, item.bad_line + i)))
  }
  const REL = 1.2
  const widest = Math.max(...all.map((c) => ems(c.tokens) + (c.rel ? REL : 0))) + 0.7
  let L = 0
  let aligned = true
  let span = widest
  if (item.kind === 'solve') {
    const lefts = all.map((c) => ems(c.tokens.slice(0, c.lhs)))
    L = Math.max(...lefts)
    const R = Math.max(...all.map((c) => ems(c.tokens.slice(c.at)))) + 0.7
    // the column is only worth it when no line is pushed far from the edge and its note
    aligned = L + REL + R <= widest * 1.25 && L - Math.min(...lefts) <= 3
    if (aligned) span = L + REL + R
  }
  const n = item.lines.length
  const wide = win.W >= 760
  const short = isShort(win)
  const least = short ? 110 : 170
  const col = short ? win.W - NOTE - (mode === 'one' ? 0 : SIDE) : Math.min(win.W, wide ? 820 : win.W)
  const sizeIn = (h) =>
    Math.max(15, Math.min((col - edgeOf(win.W) - (wide ? 40 : 24)) / span, (h / n) * (short ? 0.58 : 0.5), win.H * 0.09, 84))
  let room = Math.max(rowsRoom(mode, win, viewH), least)
  // a clear floor under the check, as high as the characters that fall onto it
  if (mode !== 'one') room = Math.max(room - sizeIn(room) * 1.4, least)
  const fs = sizeIn(room)
  return { L, REL, fs, rowH: Math.min(room / n, fs * 4), room, aligned }
}

// A number that was put in for x is marked in the text. It is set on ink, so the eye finds where it went.
const withNumber = (token) =>
  token.split(/[\u0001\u0002]/).map((part, i) => (i % 2 ? <b key={i} className="put">{part}</b> : part))

// The tokens of one line, set in three columns. `out` tokens are the ones that fall.
// `fails` strikes the relation sign: with the number in, the two sides do not agree.
function Cells({ col, out, hole, caret, fails }) {
  const cell = (from, to) => {
    const parts = []
    for (let j = from; j < to; j++) {
      if (hole && hole.at === j) parts.push(<span key="h" className="tok hole" data-out={hole.text} />)
      const gone = out.includes(j)
      parts.push(
        <span key={j} className={gone ? 'tok out' : 'tok'} data-out={gone ? col.tokens[j] : undefined}>
          {withNumber(col.tokens[j])}
        </span>,
      )
      if (j < to - 1) parts.push(' ')
    }
    return parts
  }
  const end = col.tokens.length
  return (
    <>
      <span className="lhs">{cell(0, col.lhs)}</span>
      {col.rel !== '' && (
        <span className={fails ? 'rel fails' : 'rel'}>
          {' '}
          {col.rel === null ? cell(col.relAt, col.relAt + 1) : col.rel}{' '}
        </span>
      )}
      <span className="rhs">
        {cell(col.at, end)}
        {hole && hole.at >= end && <span className="tok hole" data-out={hole.text} />}
        {caret && <span className="caret" />}
      </span>
    </>
  )
}

// One worked solution, each line a slab pinned at both ends.
// mode 'one': calm, nothing can be flagged. 'reveal' and 'two': when `show` turns true the
// line the bank marks as bad lets go of its right pin and the characters that differ fall out.
// tapped: part two only. A line index, or null for "all correct".
// step, for a wrong solution once it is shown: 0 the bad line hangs, 1 the answer has been put
// back into line 1, 2 the corrected lines are in (then `after` is set under the check). The button under the page and the red line both move it on.
function Block({ item, mode, win, viewH, fresh, delay = 0, said, sayRise, show, tapped, onTap, off, step = 0, onStep, after }) {
  const host = useRef(null)
  const slabs = useRef([])
  const pieces = useRef(null)
  const lastPull = useRef(0)
  const pull = useRef(null)
  const [down, setDown] = useState(() => Boolean(show && item.wrong && isStill()))
  const fixed = item.wrong && step === 2
  const tried = useMemo(() => putBack(item), [item])
  const fit = useMemo(() => fitItem(item, mode, win, viewH), [item, mode, win, viewH])
  const fitRef = useRef(fit)
  fitRef.current = fit
  const slip = useMemo(
    () => (item.wrong ? slipDiff(item.lines[item.bad_line].math, item.fix) : null),
    [item],
  )
  const hole =
    slip && slip.out.length === 0
      ? { at: slip.missing[0].at, text: slip.missing.map((m) => m.text).join(' ') }
      : null

  const stepRef = useRef(step)
  stepRef.current = step
  const forward = () => onStep?.(Math.min(stepRef.current + 1, 2))

  // the number is in: the fallen piece can be picked up. The fix is in: the line swings level.
  useEffect(() => {
    if (step === 1) pieces.current?.unlock()
    if (step !== 2 || !pieces.current) return
    const slab = slabs.current[item.bad_line]
    pieces.current.home()
    pieces.current = null
    if (isStill()) holdAt(slab, 0)
    else swingTo(slab, 0, { k: 320, c: 20 })
    sound.tap()
  }, [step, item])

  // on a window too short for the whole scene, the name of the slip and what the check found are brought
  // above the button, with room for what fell
  const found = useRef(null)
  const toView = () => found.current?.scrollIntoView?.({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' })
  useEffect(() => {
    if (step > 0 && !off) toView()
  }, [step, off])

  const drop = () => {
    const slab = slabs.current[item.bad_line]
    if (!slab || !host.current) return
    const still = isStill()
    const box = host.current.getBoundingClientRect()
    const local = (el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }
    }
    const marks = [...slab.querySelectorAll('[data-out]')]
    const specs = marks.flatMap((el) => {
      const r = local(el)
      const fs = fitRef.current.fs
      let x = r.x
      return el.dataset.out.split(' ').map((text) => {
        const w = Math.max(widthEm(text) * fs, 8)
        const spec = { text, x, y: r.y, w, h: Math.max(r.h, fs * 1.2) } // a gap is lower than the characters that left it
        x += w + fs * 0.3
        return spec
      })
    })
    setDown(true)
    pieces.current?.destroy()
    pieces.current = spawnPieces(host.current, specs, {
      fontSize: fitRef.current.fs,
      still,
      onSeat: forward,
      gap: () => local(marks[0]),
      label: `Put the fix into line ${item.bad_line + 1}`,
    })
    if (stepRef.current === 1) pieces.current.unlock()
    toView()
    const rest = Math.max(angleFor(slab, Math.min(fitRef.current.rowH * 0.7, 48)), 4.2)
    if (still) holdAt(slab, rest)
    else {
      swingTo(slab, rest, { k: 120, c: 4.6 })
      sound.knock()
    }
  }

  // What the lines do once the answer is in: a knock down every line for "all correct",
  // a stretch and snap for a sound line that was doubted, then the bad line drops.
  useEffect(() => {
    if (!show) return
    const still = isStill()
    const timers = []
    let wait = 0
    if (!still && tapped === null) {
      slabs.current.forEach((el, i) => {
        timers.push(
          setTimeout(() => {
            if (!el?.isConnected) return
            swingTo(el, 0, { k: 900, c: 30, kick: 46 })
            sound.knock()
          }, i * 90),
        )
      })
      wait = item.lines.length * 90 + 160
    } else if (!still && typeof tapped === 'number' && !(item.wrong && tapped === item.bad_line)) {
      const el = slabs.current[tapped]
      const kick = Math.abs(angleOf(el)) > 0.2 ? 0 : angleFor(el, 12) * 43
      swingTo(el, 0, { k: 800, c: 16, kick })
      sound.knock()
      wait = 460
    } else if (still && typeof tapped === 'number') {
      holdAt(slabs.current[tapped], 0)
    }
    if (item.wrong && !fixed) timers.push(setTimeout(drop, wait))
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  useEffect(() => () => pieces.current?.destroy(), [])
  // the window changed size: what lies on the floor moves with it
  useEffect(() => pieces.current?.settle(), [fit])

  const live = mode === 'two' && !show
  const pullStart = (i) => (e) => {
    if (!live) return
    pull.current = { i, y: e.clientY, el: e.currentTarget, on: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const pullMove = (e) => {
    const p = pull.current
    if (!p) return
    const dy = e.clientY - p.y
    if (dy > 5) p.on = true
    if (p.on) holdAt(p.el, angleFor(p.el, 26) * (1 - Math.exp(-Math.max(dy, 0) / 60)))
  }
  const pullEnd = () => {
    const p = pull.current
    pull.current = null
    if (!p?.on) return
    lastPull.current = Date.now()
    onTap(p.i)
  }

  const last = item.lines.length - 1
  const putIn = Boolean(show && item.wrong && step === 1)
  const lineAt = (i) => {
    if (show && fixed && i >= item.bad_line) {
      const line = item.fixed_lines[i - item.bad_line]
      return { math: line.math, note: line.note ?? item.why }
    }
    return item.lines[i]
  }
  return (
    <section className={`block m-${mode}`} ref={host} aria-hidden={off || undefined} inert={off || undefined}>
      <p className="prompt">{item.prompt}</p>
      <ol
        className={fit.aligned ? 'rows' : 'rows free'}
        data-sample
        style={{
          height: mode === 'one' ? fit.rowH * item.lines.length : fit.room,
          '--L': `${fit.L}em`,
          '--REL': `${fit.REL}em`,
          '--fs': `${fit.fs}px`,
        }}
      >
        {item.lines.map((_, i) => {
          const isBad = Boolean(show && item.wrong && item.bad_line === i)
          const hung = isBad && down && !fixed
          const mended = Boolean(show && fixed && i >= item.bad_line)
          const cls = ['line', isBad && !fixed && 'bad', hung && 'down', mended && 'fixed'].filter(Boolean).join(' ')
          const line = lineAt(i)
          const text = i === 0 && putIn ? substitute(line.math, tried.tries[0].x) : line.math
          const fails = i === 0 && putIn && !tried.passes
          const words = `Line ${i + 1}: ${spoken(text)}.${fails ? ' That is not true.' : ''}`
          const note = i > 0 ? glue(pretty(line.note)) : ''
          const body = (
            <>
              {mode !== 'one' && <span className="num" aria-hidden="true">{i + 1}</span>}
              <span className="sr">{words}</span>
              <span className="eq" aria-hidden="true">
                <Cells
                  col={columns(text, item.kind, i)}
                  out={isBad && !fixed ? slip.out : []}
                  hole={isBad && !fixed ? hole : null}
                  caret={i === last && mode === 'one' && fresh}
                  fails={fails}
                />
              </span>
              {note && <span className="note">{note}</span>}
            </>
          )
          const rowCls = ['row', fresh && 'drop', hung && 'let'].filter(Boolean).join(' ')
          const ref = (el) => {
            slabs.current[i] = el
          }
          const canFix = hung && step === 1
          const does = live ? ' Mark this line as wrong.' : isBad && !fixed ? ' This line is wrong.' : ''
          const label = `${words}${note ? ` ${note.replace(/\.$/, '')}.` : ''}${does}${canFix ? ' Fix it.' : ''}`
          return (
            <li key={i} className={rowCls} style={{ height: fit.rowH, '--i': i, '--d': `${delay}ms` }}>
              <i className="pin l" />
              <i className="pin r" />
              {mode === 'two' && i > 0 ? (
                <button
                  type="button"
                  ref={ref}
                  className={cls}
                  aria-label={label}
                  aria-disabled={!live && !canFix ? true : undefined}
                  onPointerDown={pullStart(i)}
                  onPointerMove={pullMove}
                  onPointerUp={pullEnd}
                  onPointerCancel={pullEnd}
                  onClick={() => {
                    if (Date.now() - lastPull.current < 400) return
                    if (hung) return forward()
                    if (live) onTap(i)
                  }}
                >
                  {body}
                </button>
              ) : (
                <div
                  ref={ref}
                  className={cls}
                  role={canFix ? 'button' : undefined}
                  tabIndex={canFix ? 0 : undefined}
                  aria-label={canFix ? label : undefined}
                  onClick={hung ? forward : undefined}
                  onKeyDown={
                    canFix
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            forward()
                          }
                        }
                      : undefined
                  }
                >
                  {body}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {!said && mode === 'one' && <p className="said" aria-hidden="true" />}
      {said && (
        <p className={sayRise ? 'said rise' : 'said'}>
          {mode !== 'one' && <small>You said: </small>}
          {said}
        </p>
      )}
      {show && (
        <div className={!item.wrong || down || fixed ? 'cap on' : 'cap'}>
          {item.wrong && (
            <h3>
              Line {item.bad_line + 1}: {item.slip_label.toLowerCase()}
            </h3>
          )}
          <p className="check" role="status" ref={found}>
            {glue(!item.wrong || step === 1 ? sentence(tried) : fixed ? sentence(putFixBack(item)) : '')}
          </p>
          {fixed && after && <p className="after">{after}</p>}
        </div>
      )}
    </section>
  )
}

// What the button under a wrong solution does next, or null once the corrected lines are in.
const nextStep = (item, step) => (step === 0 ? tryLabel(putBack(item)) : step === 1 ? 'Fix it' : null)

// The log: every solution of this part in one tall column. The window shows one at a time.
function Log({ at, motion, viewRef, children }) {
  return (
    <div className="view" ref={viewRef} onTouchStart={() => {}}>
      <div
        className={`log ${motion}`}
        style={{ height: `${PART_SIZE * 100}%`, transform: `translateY(${(-at * 100) / PART_SIZE}%)` }}
      >
        {children}
      </div>
    </div>
  )
}

// The chatbot test, smallest model first. The numbers come from the file the test writes.
const wrongOf = ['qwen3.5-2b', 'qwen3-4b', 'gpt-oss-20b', 'gemma-4-31b'].map((m) => chatbots[`${m}.shipped`].wrong)

function About({ onClose, onReport }) {
  const close = useRef(null)
  useEffect(() => {
    close.current?.focus()
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div className="about" role="dialog" aria-modal="true" aria-label="About Looks Right">
      <h2>Looks Right</h2>
      <p>A short check for students who study with AI.</p>
      <p>
        You read five worked algebra solutions, the kind an AI tutor writes. After each one, say if you
        could have done it yourself.
      </p>
      <p>No login. No name. Nothing leaves this device.</p>
      <p>An AI model drafted the solutions, and a script checks every step. No model is called while the site runs.</p>
      {onReport ? (
        <>
          <p>Part one never said that some solutions had a mistake. That was the test.</p>
          <p>
            A coin flip picks the right or the wrong version of each solution. So five can have none wrong, or all five.
          </p>
          <p>
            I gave four open chatbots 1,000 problems like these. The smallest got {wrongOf[0]} wrong. The others got{' '}
            {wrongOf[1]}, {wrongOf[2]} and {wrongOf[3]}. {fromChatbots.length} of the wrong lines here are ones they wrote.
          </p>
          <button type="button" className="quiet" onClick={onReport}>
            How the solutions were checked
          </button>
        </>
      ) : (
        <p>Keys 1, 2 and 3 press the three answers.</p>
      )}
      <button type="button" ref={close} className="chip" onClick={onClose}>
        Close
      </button>
    </div>
  )
}

function Top({ right, pitch, onReport }) {
  const [on, setOn] = useState(sound.on)
  const [about, setAbout] = useState(false)
  return (
    <header className="top">
      <p className="brand">Looks Right</p>
      {pitch && <p className={`pitch ${pitch}`}>For students who study with AI</p>}
      <nav className="tools">
        <button type="button" className="chip" onClick={() => setAbout(true)}>
          About
        </button>
        <button
          type="button"
          className="chip switch"
          aria-pressed={on}
          onClick={() => {
            sound.set(!on)
            setOn(!on)
          }}
        >
          Sound
          <i />
        </button>
      </nav>
      {right && <p className="count">{right}</p>}
      {about && (
        <About
          onClose={() => setAbout(false)}
          onReport={
            onReport &&
            (() => {
              setAbout(false)
              onReport()
            })
          }
        />
      )}
    </header>
  )
}

function PartOne({ items, index, answers, onAnswer }) {
  const win = useWindow()
  const [viewH, viewRef] = useViewHeight()
  const first = useRef(true)
  useEffect(() => {
    const key = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('.about')) return
      const choice = { 1: 'could', 2: 'follow', 3: 'off' }[e.key]
      if (choice) onAnswer(choice)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onAnswer])
  // a pencil tap as each line lands
  useEffect(() => {
    if (isStill()) return
    const base = first.current ? 0 : 300
    first.current = false
    const timers = items[index].lines.map((_, i) => setTimeout(sound.tap, base + i * 140 + 230))
    return () => timers.forEach(clearTimeout)
  }, [index, items])
  return (
    <main className="scene one">
      <Top pitch={index === 0 ? 'on' : 'off'} right={`${index + 1} of ${items.length}`} />
      <h1 className="lead" id="ask">
        Could you have done this yourself?
      </h1>
      <Log at={index} motion="shove" viewRef={viewRef}>
        {items.slice(0, index + 1).map((item, i) => (
          <Block
            key={item.id}
            item={item}
            mode="one"
            win={win}
            viewH={viewH}
            fresh
            delay={i === 0 ? 0 : 300}
            said={answers[i] ? SAID[answers[i].said] : null}
            sayRise
            off={i !== index}
          />
        ))}
      </Log>
      <div className="dock rise">
        <div className="bars three" role="group" aria-labelledby="ask">
          <button type="button" onClick={() => onAnswer('could')}>
            I could do this
          </button>
          <button type="button" onClick={() => onAnswer('follow')}>
            Not yet
          </button>
          <button type="button" onClick={() => onAnswer('off')}>
            Something’s off
          </button>
        </div>
      </div>
    </main>
  )
}

// The same five solutions, run back. Stops on the ones the bank marks as planted.
// steps[id] says how far this student has got with each one: see Block.
export function Reveal({ answers, steps = {}, onStep, onNext, onReport }) {
  const win = useWindow()
  const [viewH, viewRef] = useViewHeight()
  const p = scorePart(answers)
  const stepOf = (i) => steps[answers[i].itemId] ?? 0
  const planted = answers.map((a, i) => (a.wasWrong ? i : -1)).filter((i) => i >= 0)
  const lastIndex = answers.length - 1
  // the page was reloaded part way through: open where it was left, with no second rewind
  const [resumed] = useState(() => planted.some((i) => stepOf(i) > 0))
  const [stop] = useState(() => (resumed ? (planted.find((i) => stepOf(i) < 2) ?? planted.at(-1)) : (planted[0] ?? 0)))
  const [still] = useState(() => isStill() || resumed)
  const [phase, setPhase] = useState(still ? 'shown' : 'hold')
  const [at, setAt] = useState(still ? stop : lastIndex)
  const [seen, setSeen] = useState(() => (still ? planted.filter((i) => i <= stop) : []))
  const [motion, setMotion] = useState('rewind')
  const timers = useRef([])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => {
    if (still) return
    later(() => {
      setPhase('rewind')
      setAt(stop)
    }, 860)
    later(() => {
      setPhase('shown')
      setSeen([stop])
    }, 860 + 1100 + 120)
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // the button puts the answer back, puts the fix in, walks on to the other one, then on to part two
  const next = phase === 'shown' ? planted[planted.indexOf(at) + 1] : planted[1]
  const nextLabel = planted.length === 2 ? 'Show the other one' : next === planted.at(-1) ? 'Show the last one' : 'Show the next one'
  const other = () => {
    setMotion('shove')
    setAt(next)
    const show = () => setSeen((s) => [...s, next])
    if (isStill()) show()
    else later(show, 520)
  }
  const here = phase === 'shown' ? at : stop
  const doing = nextStep(byId[answers[here].itemId], stepOf(here))
  const forward = () => {
    if (!seen.includes(here)) return
    if (doing) onStep(answers[here].itemId, stepOf(here) + 1)
    else if (next !== undefined) other()
    else onNext()
  }
  const doubted = p.rightDoubted === p.rightShown ? (p.rightShown === 1 ? 'it' : 'them all') : p.rightDoubted
  const others =
    (p.rightShown === 0 ? '' : p.rightShown === 1 ? 'The other one was correct. ' : `The other ${p.rightShown} were correct. `) +
    (p.rightDoubted > 0 ? `You doubted ${doubted}. ` : '') +
    'In the next five, any number can be wrong, even none.'
  const said = (a) => (a.wasWrong && a.said === 'doubt' ? `${SAID.doubt} Good catch.` : SAID[a.said])
  return (
    <main className={`scene reveal p-${phase}`}>
      <Top onReport={onReport} right={phase === 'hold' ? `${answers.length} of ${answers.length}` : ''} />
      <h1 className="head">{revealHeadline(p)}</h1>
      <Log at={at} motion={motion} viewRef={viewRef}>
        {answers.map((a, i) => (
          <Block
            key={a.itemId}
            item={byId[a.itemId]}
            mode={phase === 'hold' ? 'one' : 'reveal'}
            win={win}
            viewH={viewH}
            said={said(a)}
            sayRise={i === lastIndex}
            show={a.wasWrong && seen.includes(i)}
            step={stepOf(i)}
            onStep={(step) => onStep(a.itemId, step)}
            off={i !== at}
            after={i === planted.at(-1) ? others : null}
          />
        ))}
      </Log>
      <div className="dock rise late" inert={phase !== 'shown' || undefined}>
        <div className="bars">
          <button type="button" onClick={forward}>
            {doing ?? (next !== undefined ? nextLabel : 'Start part two')}
          </button>
        </div>
      </div>
    </main>
  )
}

// Part two, and the five more after it: now the student knows, and points at the line.
function PartTwo({ items, index, label, answers, steps, onStep, onAnswer, onNext, lastLabel, onReport }) {
  const win = useWindow()
  const [viewH, viewRef] = useViewHeight()
  const item = items[index]
  const tapped = answers[index]?.tappedLine
  const done = tapped !== undefined
  const step = steps[item.id] ?? 0
  const doing = done && item.wrong ? nextStep(item, step) : null
  let verdict = ''
  if (done && item.wrong) {
    verdict =
      tapped === item.bad_line
        ? 'You found it.'
        : tapped === null
          ? 'You let this one through.'
          : `It is wrong, but on line ${item.bad_line + 1}.`
  } else if (done) {
    verdict = tapped === null ? 'Correct, every line follows.' : 'You doubted a right one.'
  }
  const ask = putBack(item).form === 'equation' ? 'Put the answer back in.' : 'Try a number in line 1.'
  return (
    <main className="scene two">
      <Top right={`${label}, ${index + 1} of ${items.length}`} onReport={onReport} />
      <Log at={index} motion="shove" viewRef={viewRef}>
        {items.slice(0, index + 1).map((it, i) => (
          <Block
            key={it.id}
            item={it}
            mode="two"
            win={win}
            viewH={viewH}
            fresh={i > 0}
            delay={300}
            show={answers[i] !== undefined}
            tapped={answers[i]?.tappedLine}
            onTap={(line) => !done && onAnswer(line)}
            step={steps[it.id] ?? 0}
            onStep={(to) => onStep(it.id, to)}
            off={i !== index}
          />
        ))}
      </Log>
      <div className="dock">
        <h1 className="ask" aria-live="polite">
          {done ? verdict : `${ask} Then tap the wrong line, if any.`}
        </h1>
        <div className="bars">
          {!done ? (
            <button key="all" type="button" onClick={() => onAnswer(null)}>
              All correct
            </button>
          ) : (
            <button key="next" type="button" autoFocus onClick={() => (doing ? onStep(item.id, step + 1) : onNext())}>
              {doing ?? (index + 1 < items.length ? 'Next' : lastLabel)}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

// The last screen, for the whole sitting or for the five more after it. `trial` is there when the page was
// opened as ?trial: one question, then one line to copy, then the next student.
export function Results({ answers, newLeft = true, onMore, onRestart, onReport, trial }) {
  const extra = answers.filter((a) => a.part === 3)
  const s = scoreSession(answers)
  const heap = useRef(null)
  const missed = extra.length
    ? extra.filter((a) => a.wasWrong && a.said === 'accept').map((a) => byId[a.itemId])
    : s.acceptedIds.map((id) => byId[id])
  useEffect(() => {
    if (!heap.current || missed.length === 0) return
    const W = heap.current.clientWidth
    return dropHeap(
      heap.current,
      missed.map((it) => pretty(it.lines[it.bad_line].math)),
      {
        fontSize: Math.max(20, Math.min(W * 0.07, 44)),
        still: isStill(),
        minus: missed.some((it) => it.slip === 'negative-times-negative'),
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <main className="results">
      <section className="scene end">
        <Top onReport={onReport} />
        <div className="numbers">
          {bigNumbers(answers).map(([count, what]) => (
            <p className="number" key={what}>
              <strong>{count}</strong>
              <span>{what}</span>
            </p>
          ))}
        </div>
        <p className="gapline">{extra.length ? moreSentence(scorePart(extra)) : resultSentence(s)}</p>
        <div className="heap" ref={heap} aria-hidden="true" />
        {trial ? (
          <TrialDock trial={trial} onNext={onRestart} />
        ) : (
          <div className="dock">
            <div className="bars">
              <button type="button" onClick={onMore}>
                {newLeft ? 'Try five new ones' : 'Five more, some you have seen'}
              </button>
            </div>
          </div>
        )}
      </section>
      <section className="more">
        {trial?.line && (
          <>
            <h2>What gets copied</h2>
            <p className="copyline">{trial.line}</p>
            <p>That is all of it. Nothing is sent, and it is gone when the next student starts.</p>
          </>
        )}
        <h2>The check to keep</h2>
        <ul className="slips">
          <li>Put the answer back into line 1. If line 1 is not true any more, a line is wrong.</li>
          <li>Is there a square in line 1, and only one answer? Look for a second.</li>
          <li>An inequality? Try two numbers the answer allows, one right next to it and one far away.</li>
          <li>No answer to put back? Try x = 2 in the first line and the last. They must match.</li>
        </ul>
        {missed.length > 0 && (
          <>
            <h2>What got past you</h2>
            <ul className="slips">
              {missed.map((it) => (
                <li key={it.id}>
                  <strong>{it.slip_label}.</strong> {glue(pretty(it.why))} {glue(sentence(putBack(it)))}
                </li>
              ))}
            </ul>
          </>
        )}
        <h2>Reading the two numbers</h2>
        {extra.length ? (
          <p>You want the first high and the second at 0.</p>
        ) : (
          <p>
            Both should be low. Doubting everything only moves the miss to the second one. “Not yet” is counted on
            its own, in the sentence under them.
          </p>
        )}
        <button type="button" className="quiet" onClick={onReport}>
          How the solutions were checked
        </button>
        <br />
        <button type="button" className="quiet" onClick={onRestart}>
          Start over for someone else
        </button>
      </section>
    </main>
  )
}

// ---- the trial: a card to agree to before the first solution, and the bar under the result
function TrialStart({ onStart }) {
  return (
    <main className="about">
      <h1>Looks Right</h1>
      <p>Thank you for helping. You will read ten worked algebra solutions and say what you think of each one.</p>
      <p>It takes about 15 minutes. You can stop at any time.</p>
      <p>No name and no login. Nothing is sent from this device. At the end you will see the one line of counts that gets copied.</p>
      <p>What this is about is explained after the first five.</p>
      <button type="button" className="chip" onClick={onStart}>
        I am 18 or older. Start
      </button>
    </main>
  )
}

function TrialDock({ trial, onNext }) {
  const [copied, setCopied] = useState(null) // null, true, or false when the browser would not
  if (!trial.first) {
    return (
      <div className="dock">
        <h2 className="ask" id="first">When did you first think some were wrong?</h2>
        <div className="bars three" role="group" aria-labelledby="first">
          {Object.entries(FIRST).map(([key, label]) => (
            <button key={key} type="button" onClick={() => trial.onFirst(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="dock">
      <h2 className="ask" aria-live="polite">
        {copied === null
          ? 'Thank you. That is everything.'
          : copied
            ? 'Copied. Paste it into your notes first.'
            : 'This browser would not copy. The line is just below: press and hold it.'}
      </h2>
      <div className={copied === null ? 'bars' : 'bars two'}>
        <button type="button" onClick={async () => setCopied(await copy(trial.line))}>
          {copied === null ? 'Copy the result' : 'Copy again'}
        </button>
        {copied !== null && (
          <button type="button" onClick={onNext}>
            Next student
          </button>
        )}
      </div>
    </div>
  )
}

const rightAnswer = (item) => item.right_answer ?? item.lines.at(-1).math

// What the report says beside a line. A tick is only for a line that is true: the lines after a slip
// follow from it, so the script passes the step, but a tick beside a wrong answer would mislead.
const markOf = (item, r, i) => {
  if (i === 0) return ''
  if (r.broken_lines.includes(i)) return 'does not follow'
  if (!r.wrong || i < item.bad_line) return 'follows'
  return i === item.lines.length - 1 ? 'wrong answer' : 'carries the slip'
}

function ReportLine({ n, math, mark }) {
  return (
    <li className={mark === 'does not follow' ? 'broken' : undefined}>
      <span className="n">{n}</span>
      <span className="sr">{spoken(math)}.</span>
      <span className="math" aria-hidden="true">{pretty(math)}</span>
      <span className="v">{mark === 'follows' ? <span role="img" aria-label="follows">✓</span> : mark}</span>
    </li>
  )
}

// One row: the solution as it is shown, and for a wrong one the corrected lines under it.
function ReportRow({ r, n, open }) {
  const item = byId[r.id]
  return (
    <li>
      <details open={open}>
        <summary>
          <span className="n">{n}</span>
          <span className="what">
            <span className="sr">
              {spoken(item.lines[0].math)}. {r.steps_checked} steps.
            </span>
            <span className="math" aria-hidden="true">{pretty(item.lines[0].math)}</span>
            <span className="mark">
              <span className="dots" aria-hidden="true">
                {item.lines.slice(1).map((_, i) => (
                  <i key={i} className={r.broken_lines.includes(i + 1) ? 'dot bad' : 'dot'} />
                ))}
              </span>
              <span className="slip">{r.wrong ? item.slip_label : 'No wrong line'}</span>
              {!r.pass && <b className="broken">FAIL</b>}
            </span>
          </span>
          <span className="final">
            <small>Answer</small>
            <span className="math">{pretty(rightAnswer(item))}</span>
          </span>
        </summary>
        <ol data-sample>
          {item.lines.map((line, i) => (
            <ReportLine key={i} n={i + 1} math={line.math} mark={markOf(item, r, i)} />
          ))}
        </ol>
        {r.wrong && r.pass && (
          <>
            <p className="mend">
              {item.from && `${item.from.model} wrote line ${item.bad_line + 1}. `}
              {glue(sentence(putBack(item)))} {glue(pretty(item.why))} Corrected:
            </p>
            <ol data-sample>
              {item.fixed_lines.map((line, i) => (
                <ReportLine key={i} n={item.bad_line + i + 1} math={line.math} mark="follows" />
              ))}
            </ol>
          </>
        )}
      </details>
    </li>
  )
}

const moreResults = Object.fromEntries(report.more_results.map((r) => [r.id, r]))

// The check report: every problem, line by line, with what the script found for each step. The first 16
// are the ones in the video. `over` means it was opened on top of a sitting, which stays as it was underneath.
export function Report({ onBack, backLabel = 'Back', over }) {
  const back = useRef(null)
  useEffect(() => {
    if (!over) return
    back.current?.focus()
    const key = (e) => e.key === 'Escape' && onBack()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [over, onBack])
  const whole = report.whole_bank
  const page = (
    <main className="report">
      <h1>
        A script checked all {report.steps_checked} steps, and {whole.steps_checked - report.steps_checked} more
      </h1>
      <p>
        The first {report.items} are the ones in the video. {report.items_passed} of {report.items} solutions pass.{' '}
        {report.planted_items} have one wrong line, put there on purpose. Their {report.fixed_steps_checked} corrected
        lines pass too.
      </p>
      <p>
        Now there are {whole.problems} problems. Each has a right version and a wrong one, and a coin flip picks which
        you see. {whole.solutions_passed} of those {whole.solutions} solutions pass.
      </p>
      <ol className="checked">
        {report.results.map((r) => (
          // The first planted one starts open: it shows what the script catches.
          <ReportRow key={r.id} r={r} n={Number(r.id.slice(1))} open={r.id === report.results.find((x) => x.wrong).id} />
        ))}
      </ol>
      <h2>{fromChatbots.length} wrong lines that chatbots wrote</h2>
      <p>
        These problems are from my test of four open chatbots. In each one, the line that does not follow is one a
        chatbot really wrote for that problem. I tidied the lines around it.
      </p>
      <ol className="checked">
        {fromChatbots.map((item, i) => (
          <ReportRow key={item.id} r={moreResults[item.id]} n={firstSixteen.length + i + 1} />
        ))}
      </ol>
      <h2>The wrong version of the first {wrongTwins.length} right ones</h2>
      <p>These slips are mine, of kinds the chatbots made.</p>
      <ol className="checked">
        {wrongTwins.map((item) => (
          <ReportRow key={item.id} r={moreResults[item.id]} n={Number(item.twin_of.slice(1))} />
        ))}
      </ol>
      <details className="how">
        <summary className="quiet">How the script checks</summary>
        <p>
          A Python script reads the same text you saw and uses SymPy {report.sympy_version} to test that
          each line follows from the line above it. A correct solution must have no broken line. A planted
          solution must have exactly one, on the line we say, and its fix must follow. The right version of a wrong
          solution is the lines above the slip, then the corrected ones. It is checked again as a whole.
        </p>
        <p>
          The short notes beside each line are checked too. The script does what the note says to the line above. That
          has to give the line, or on a wrong line it must not. It can do that for {whole.notes_checked} of{' '}
          {whole.steps_checked}. The other {whole.notes_not_checked.length} are on the solution that divides by x.
        </p>
        <p>
          How answers are counted: “I could do this” on a wrong solution counts as accepting it. “Not yet” is
          counted on its own. Only “Something’s off” on a right solution counts as doubting it.
        </p>
      </details>
      <div className="bars">
        <button type="button" ref={back} onClick={onBack}>
          {backLabel}
        </button>
      </div>
    </main>
  )
  if (!over) return page
  return (
    <div className="over" role="dialog" aria-modal="true" aria-label="Check report">
      {page}
    </div>
  )
}

// ?sheet in the address: a test on paper, a week after the check. Three pages: the sheet for group A,
// the same sheet for group B, and the key. Both groups get the question in full, so nobody has to know a trick.
const GROUPS = { A: 'went through Looks Right', B: 'read the lesson text from the study' }

function PaperSheet({ group }) {
  return (
    <section className="page" aria-label={`Sheet for group ${group}`}>
      <p className="group">{group}</p>
      <h1>Is this right? If not, circle the wrong line.</h1>
      <p>Tick one box for each. No name needed.</p>
      <ol data-sample>
        {sheet.map((item, k) => (
          <li key={item.id}>
            <h2>
              {k + 1}. {item.prompt}
            </h2>
            <ol>
              {item.lines.map((line, i) => (
                <li key={i}>
                  <span className="math">{pretty(line.math)}</span>
                  {i > 0 && <small>{pretty(line.note)}</small>}
                </li>
              ))}
            </ol>
            <p className="ticks">
              <span>Right</span>
              <span>Wrong</span>
              <span>Not sure</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function SheetKey() {
  return (
    <section className="page key" aria-label="Answer key">
      <h1>Answer key. Keep this page.</h1>
      <p>
        {Object.entries(GROUPS).map(([group, did]) => `Group ${group} ${did}. `)}
        The two sheets are the same but for the letter.
      </p>
      <ol data-sample>
        {sheet.map((item, k) => (
          <li key={item.id}>
            <h2>
              {k + 1}. {item.wrong ? `Wrong on line ${item.bad_line + 1}: ${item.slip_label.toLowerCase()}` : 'Right'}
            </h2>
            <p>
              Answer: <span className="math">{pretty(rightAnswer(item))}</span>
            </p>
            <p>
              {glue(`${item.wrong ? `${pretty(item.why)} ` : ''}${sentence(putBack(item))}`)}
            </p>
          </li>
        ))}
      </ol>
      <h2>How to count each sheet</h2>
      <ul className="slips">
        <li>Wrong solution, ticked Right: accepted. Out of {sheet.filter((i) => i.wrong).length}.</li>
        <li>Right solution, ticked Wrong: doubted. Out of {sheet.filter((i) => !i.wrong).length}.</li>
        <li>Not sure: count it on its own. It is neither.</li>
        <li>Wrong solution, with the line named here circled: found.</li>
      </ul>
    </section>
  )
}

export function Sheet() {
  return (
    <main className="sheet">
      <div className="bars no-print">
        <button type="button" onClick={() => window.print()}>
          Print A, B and the key
        </button>
      </div>
      <PaperSheet group="A" />
      <PaperSheet group="B" />
      <SheetKey />
    </main>
  )
}

// ?seed=10 opens the ten solutions in the video. Any other seed deals the same ten every time.
const inAddress = (name) =>
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(name)
function seededRng() {
  const seed = Number(inAddress('seed'))
  if (!seed) return Math.random
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// One sitting: which solutions, how far, and what was said. Kept in this browser tab only, so a reload
// opens on the same screen. It goes when the tab is closed, and it never leaves the device.
const KEY = 'looks-right'
const ids = (items) => items.map((i) => i.id)
const isTrial = () => inAddress('trial') !== null
function newSitting(rng, seed = inAddress('seed')) {
  const { part1, part2 } = seed === '10' ? VIDEO : Object.fromEntries(Object.entries(pickSession(problems, rng)).map(([k, v]) => [k, ids(v)]))
  const trial = isTrial()
  return { seed: inAddress('seed'), trial, screen: trial ? 'agree' : 'part1', index: 0, part1, part2, more: [], shown: [], answers: [], steps: {} }
}
function openSitting() {
  try {
    const kept = JSON.parse(window.sessionStorage.getItem(KEY))
    const known = [...kept.part1, ...kept.part2, ...kept.more].every((id) => byId[id])
    if (known && kept.seed === inAddress('seed') && kept.trial === isTrial()) return kept
  } catch {
    // nothing kept, storage switched off, or an older page wrote it
  }
  return newSitting(seededRng())
}

export default function App() {
  const [at, setAt] = useState(openSitting)
  // 'address': the visitor came for the report. 'over': opened on top of a sitting.
  const [reportOpen, setReportOpen] = useState(() => (inAddress('report') !== null ? 'address' : null))
  useEffect(() => {
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(at))
    } catch {
      // storage is switched off: the check still runs, a reload starts it again
    }
  }, [at])
  const go = (screen, change = {}) => {
    setAt((s) => ({ ...s, ...change, screen, index: 0 }))
    window.scrollTo(0, 0)
  }
  const { screen, index, answers, steps } = at
  const itemsOf = (name) => at[name].map((id) => byId[id])
  const answersOf = (part) => answers.filter((a) => a.part === part)
  const onStep = (id, step) => setAt((s) => ({ ...s, steps: { ...s.steps, [id]: step } }))
  // reads the state it is given, so two quick key presses answer two solutions
  const answerOne = useCallback((choice) => {
    setAt((s) => {
      if (s.screen !== 'part1') return s
      const answers = [...s.answers, answerPartOne(byId[s.part1[s.index]], choice)]
      return s.index + 1 < s.part1.length ? { ...s, answers, index: s.index + 1 } : { ...s, answers, screen: 'reveal', index: 0 }
    })
  }, [])
  const openReport = () => setReportOpen('over')

  if (inAddress('sheet') !== null) return <Sheet />
  if (reportOpen === 'address') {
    return (
      <Report
        backLabel="Take the check"
        onBack={() => {
          setReportOpen(null)
          window.scrollTo(0, 0)
        }}
      />
    )
  }

  // Part one has no way to the report: it says that some solutions are planted.
  let view
  if (screen === 'agree') {
    view = <TrialStart onStart={() => go('part1', { started: Date.now() })} />
  } else if (screen === 'part1') {
    const items = itemsOf('part1')
    view = (
      <PartOne
        items={items}
        index={index}
        answers={answersOf(1)}
        onAnswer={answerOne}
      />
    )
  } else if (screen === 'reveal') {
    view = (
      <Reveal answers={answersOf(1)} steps={steps} onStep={onStep} onNext={() => go('part2')} onReport={openReport} />
    )
  } else if (screen === 'part2' || screen === 'more') {
    const part = screen === 'part2' ? 2 : 3
    const items = itemsOf(screen)
    view = (
      <PartTwo
        key={at[screen].join()}
        items={items}
        index={index}
        label={part === 2 ? 'Part two' : 'Five more'}
        answers={answersOf(part)}
        steps={steps}
        onStep={onStep}
        onReport={openReport}
        onAnswer={(line) =>
          setAt((s) =>
            s.answers.some((a) => a.part === part && a.itemId === items[index].id)
              ? s
              : { ...s, answers: [...s.answers, answerPartTwo(items[index], line, part)] },
          )
        }
        lastLabel="See my result"
        onNext={() => {
          if (index + 1 < items.length) setAt((s) => ({ ...s, index: index + 1 }))
          else go('results', { ended: Date.now(), shown: [...new Set([...at.shown, ...[...at.part1, ...at.part2, ...at.more].map((id) => byId[id].problem)])] })
        }}
      />
    )
  } else {
    view = (
      <Results
        key={at.more.join()}
        answers={answers}
        newLeft={pickMore(problems, at.shown).repeats === 0}
        onReport={openReport}
        onMore={() => {
          const more = ids(pickMore(problems, at.shown).items)
          const left = Object.fromEntries(Object.entries(steps).filter(([id]) => !more.includes(id)))
          go('more', { more, steps: left, answers: answers.filter((a) => a.part !== 3) })
        }}
        onRestart={() => {
          setAt(newSitting(Math.random, null))
          window.scrollTo(0, 0)
        }}
        trial={
          at.trial && {
            first: at.first,
            onFirst: (first) => setAt((s) => ({ ...s, first })),
            line: at.first && trialLine({ answers, first: at.first, minutes: Math.max(1, Math.round((at.ended - at.started) / 60000)) }),
          }
        }
      />
    )
  }
  return (
    <>
      {view}
      {reportOpen === 'over' && <Report over onBack={() => setReportOpen(null)} />}
    </>
  )
}
