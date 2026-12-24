import { useEffect, useMemo, useRef, useState } from 'react'
import bank from './data/bank.json'
import report from './data/check-report.json'
import sheet from './data/sheet.json'
import { columns, pretty, slipDiff } from './math.js'
import { angleFor, angleOf, dropHeap, holdAt, isStill, sound, spawnPieces, swingTo, widthEm } from './scene.js'
import {
  PART_SIZE,
  answerPartOne,
  answerPartTwo,
  gapSentence,
  pickSession,
  revealHeadline,
  scorePart,
  scoreSession,
} from './session.js'

const byId = Object.fromEntries(bank.map((i) => [i.id, i]))

const SAID = {
  could: 'I could do this.',
  follow: 'Not yet.',
  off: 'Something\u2019s off.',
}
const saidOf = (a) => (a.saidCould ? SAID.could : a.saidOk ? SAID.follow : SAID.off)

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
// (the visitor's sentence in part one, the sentence and the fix at the reveal, the fix in part two).
const UNDER = { one: 50, reveal: 130, two: 88 }
function rowsRoom(mode, { W, H }, viewH) {
  return (viewH || H - 220) - 40 - UNDER[mode] - (W >= 760 && mode !== 'one' ? 14 : 0)
}

// Type size and row height so the widest line spans the column. Every line starts at one left edge
// and the relation signs sit in one column. For a "solve" item the left sides are set right against
// that column, unless that costs more than a quarter of the type size or pushes a line more than
// 3em from the edge. Then every line starts at the edge.
// An expression has its first line at the edge and "= ..." under it at the same edge.
const edgeOf = (W) => (W >= 760 ? 64 : 44)
function fitItem(item, mode, win, viewH) {
  const all = item.lines.map((l, i) => columns(l.math, item.kind, i))
  if (item.wrong) all.push(columns(item.fix, item.kind, item.bad_line))
  const REL = 1.2
  const widest = Math.max(...all.map((c) => widthEm(c.tokens.join(' ')) + (c.rel ? REL : 0))) + 0.7
  let L = 0
  let aligned = true
  let span = widest
  if (item.kind === 'solve') {
    const lefts = all.map((c) => widthEm(c.tokens.slice(0, c.lhs).join(' ')))
    L = Math.max(...lefts)
    const R = Math.max(...all.map((c) => widthEm(c.tokens.slice(c.at).join(' ')))) + 0.7
    // the column is only worth it when no line is pushed far from the edge and its note
    aligned = L + REL + R <= widest * 1.25 && L - Math.min(...lefts) <= 3
    if (aligned) span = L + REL + R
  }
  const n = item.lines.length
  const wide = win.W >= 760
  const col = Math.min(win.W, wide ? 820 : win.W)
  const sizeIn = (h) =>
    Math.max(15, Math.min((col - edgeOf(win.W) - (wide ? 40 : 24)) / span, (h / n) * 0.5, win.H * 0.09, 84))
  let room = Math.max(rowsRoom(mode, win, viewH), 170)
  // a clear floor under the fix, as high as the characters that fall onto it
  if (mode !== 'one') room = Math.max(room - sizeIn(room) * 1.4, 170)
  const fs = sizeIn(room)
  return { L, REL, fs, rowH: Math.min(room / n, fs * 4), room, aligned }
}

// The tokens of one line, set in three columns. `out` tokens are the ones that fall.
function Cells({ col, out, hole, caret }) {
  const cell = (from, to) => {
    const parts = []
    for (let j = from; j < to; j++) {
      if (hole && hole.at === j) parts.push(<span key="h" className="tok hole" data-out={hole.text} />)
      const gone = out.includes(j)
      parts.push(
        <span key={j} className={gone ? 'tok out' : 'tok'} data-out={gone ? col.tokens[j] : undefined}>
          {col.tokens[j]}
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
        <span className="rel">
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
function Block({ item, mode, win, viewH, fresh, delay = 0, said, sayRise, show, tapped, onTap, off }) {
  const host = useRef(null)
  const slabs = useRef([])
  const pieces = useRef(null)
  const lastPull = useRef(0)
  const pull = useRef(null)
  const [down, setDown] = useState(() => Boolean(show && item.wrong && isStill()))
  const [fixed, setFixed] = useState(false)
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

  const seat = () => {
    const slab = slabs.current[item.bad_line]
    pieces.current?.home()
    pieces.current = null
    setFixed(true)
    if (isStill()) holdAt(slab, 0)
    else swingTo(slab, 0, { k: 320, c: 20 })
    sound.tap()
  }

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
        const spec = { text, x, y: r.y, w, h: r.h || fs * 1.2 }
        x += w + fs * 0.3
        return spec
      })
    })
    setDown(true)
    pieces.current?.destroy()
    pieces.current = spawnPieces(host.current, specs, {
      fontSize: fitRef.current.fs,
      still,
      onSeat: seat,
      gap: () => local(marks[0]),
      label: `Put the fix into line ${item.bad_line + 1}`,
    })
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
    if (item.wrong) timers.push(setTimeout(drop, wait))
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
        {item.lines.map((line, i) => {
          const isBad = Boolean(show && item.wrong && item.bad_line === i)
          const hung = isBad && down && !fixed
          const mended = isBad && fixed
          const cls = ['line', isBad && !fixed && 'bad', hung && 'down', mended && 'fixed'].filter(Boolean).join(' ')
          const col = mended ? columns(item.fix, item.kind, i) : columns(line.math, item.kind, i)
          const body = (
            <>
              {mode !== 'one' && <span className="num">{i + 1}</span>}
              <span className="eq">
                <Cells
                  col={col}
                  out={isBad && !fixed ? slip.out : []}
                  hole={isBad && !fixed ? hole : null}
                  caret={i === last && mode === 'one' && fresh}
                />
              </span>
              {(mended || i > 0) && <span className="note">{pretty(mended ? item.why : line.note)}</span>}
            </>
          )
          const rowCls = ['row', fresh && 'drop', hung && 'let'].filter(Boolean).join(' ')
          const ref = (el) => {
            slabs.current[i] = el
          }
          return (
            <li key={i} className={rowCls} style={{ height: fit.rowH, '--i': i, '--d': `${delay}ms` }}>
              <i className="pin l" />
              <i className="pin r" />
              {mode === 'two' && i > 0 ? (
                <button
                  type="button"
                  ref={ref}
                  className={cls}
                  aria-label={
                    hung ? `Line ${i + 1}: put the fix in` : live ? `Line ${i + 1} is wrong` : `Line ${i + 1}`
                  }
                  aria-disabled={!live && !hung ? true : undefined}
                  onPointerDown={pullStart(i)}
                  onPointerMove={pullMove}
                  onPointerUp={pullEnd}
                  onPointerCancel={pullEnd}
                  onClick={() => {
                    if (hung) return seat()
                    if (!live || Date.now() - lastPull.current < 400) return
                    onTap(i)
                  }}
                >
                  {body}
                </button>
              ) : (
                <div
                  ref={ref}
                  className={cls}
                  role={hung ? 'button' : undefined}
                  tabIndex={hung ? 0 : undefined}
                  aria-label={hung ? `Line ${i + 1}: put the fix in` : undefined}
                  onClick={hung ? seat : undefined}
                  onKeyDown={
                    hung
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            seat()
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
      {show && item.wrong && (
        <div className={down ? 'cap on' : 'cap'}>
          <h3>
            Line {item.bad_line + 1}: {item.slip_label.toLowerCase()}
          </h3>
          <p className="fix">
            <small>{fixed ? 'Correct answer' : 'Fix'}</small>{' '}
            <span className="math">{pretty(fixed ? item.right_answer : item.fix)}</span>
          </p>
          {!fixed && <p>Tap the red line to fix it.</p>}
        </div>
      )}
    </section>
  )
}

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
      <p>A ten minute check for students who study with AI.</p>
      <p>
        Part one is a short study session. You read five worked algebra solutions, the kind an AI tutor
        writes. After each one, say how well you followed it.
      </p>
      <p>No login. No name. Nothing leaves this device.</p>
      <p>The solutions and the code were drafted with Claude Code. No model is called while the site runs.</p>
      {onReport ? (
        <>
          <p>Part one never said that some solutions had a mistake. That was the test.</p>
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
            said={answers[i] ? saidOf(answers[i]) : null}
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
export function Reveal({ answers, onNext, onReport }) {
  const win = useWindow()
  const [viewH, viewRef] = useViewHeight()
  const p = scorePart(answers)
  const planted = answers.map((a, i) => (a.wasWrong ? i : -1)).filter((i) => i >= 0)
  const lastIndex = answers.length - 1
  const [still] = useState(isStill)
  const [phase, setPhase] = useState(still ? 'shown' : 'hold')
  const [at, setAt] = useState(still ? (planted[0] ?? 0) : lastIndex)
  const [seen, setSeen] = useState(() => (still ? planted : []))
  const [motion, setMotion] = useState('rewind')
  const timers = useRef([])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => {
    if (still) return
    const stop = planted[0] ?? 0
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
  // the button walks through the planted ones, then on to part two
  const next = phase === 'shown' ? planted[planted.indexOf(at) + 1] : planted[1]
  const other = () => {
    setMotion('shove')
    setAt(next)
    if (!seen.includes(next)) later(() => setSeen((s) => [...s, next]), still ? 0 : 520)
  }
  const said = (a) => {
    if (a.wasWrong && !a.saidOk) return `${SAID.off} Good catch.`
    return saidOf(a)
  }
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
            show={a.wasWrong && (still || seen.includes(i))}
            off={i !== at}
          />
        ))}
      </Log>
      <div className="dock rise late" inert={phase !== 'shown' || undefined}>
        <p className={next === undefined ? 'fine' : 'fine off'}>
          The other {p.rightShown} were correct.
          {p.rightDoubted > 0 ? ` You doubted ${p.rightDoubted === p.rightShown ? 'them all' : p.rightDoubted}.` : ''}
        </p>
        <div className="bars">
          {next !== undefined ? (
            <button type="button" onClick={other}>
              {planted.length === 2 ? 'Show the other one' : 'Show the next one'}
            </button>
          ) : (
            <button type="button" onClick={() => seen.includes(at) && onNext()}>
              Start part two
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

function PartTwo({ items, index, onAnswer, onNext, onReport }) {
  const win = useWindow()
  const [viewH, viewRef] = useViewHeight()
  const [taps, setTaps] = useState([])
  const item = items[index]
  const tapped = taps[index]
  const done = tapped !== undefined
  const choose = (line) => {
    if (done) return
    setTaps((t) => {
      const next = [...t]
      next[index] = line
      return next
    })
    onAnswer(line)
  }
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
  return (
    <main className="scene two">
      <Top right={`Part two, ${index + 1} of ${items.length}`} onReport={onReport} />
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
            show={taps[i] !== undefined}
            tapped={taps[i]}
            onTap={choose}
            off={i !== index}
          />
        ))}
      </Log>
      <div className="dock">
        <h1 className="ask">{done ? verdict : 'Tap the wrong line, if any.'}</h1>
        <div className="bars">
          {!done ? (
            <button key="all" type="button" onClick={() => choose(null)}>
              All correct
            </button>
          ) : (
            <button key="next" type="button" onClick={onNext}>
              {index + 1 < items.length ? 'Next' : 'See my result'}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

export function Results({ answers, onAgain, onReport }) {
  const s = scoreSession(answers)
  const heap = useRef(null)
  const missed = s.acceptedIds.map((id) => byId[id])
  useEffect(() => {
    if (!heap.current || missed.length === 0) return
    const W = heap.current.clientWidth
    return dropHeap(
      heap.current,
      missed.map((it) => pretty(it.lines[it.bad_line].math)),
      {
        fontSize: Math.max(20, Math.min(W * 0.07, 44)),
        still: isStill(),
        minus: missed.some((it) => it.slip === 'dropped-minus'),
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <main className="results">
      <section className="scene end">
        <Top onReport={onReport} />
        <div className="numbers">
          <p className="number">
            <strong>
              {s.wrongAccepted} of {s.wrongShown}
            </strong>
            <span>wrong ones accepted</span>
          </p>
          <p className="number">
            <strong>
              {s.rightDoubted} of {s.rightShown}
            </strong>
            <span>right ones doubted</span>
          </p>
        </div>
        <p className="gapline">{gapSentence(s)}</p>
        <div className="heap" ref={heap} aria-hidden="true" />
        <div className="dock">
          <div className="bars">
            <button type="button" onClick={onAgain}>
              Try again
            </button>
          </div>
        </div>
      </section>
      <section className="more">
        {missed.length > 0 && (
          <>
            <h2>What got past you</h2>
            <ul className="slips">
              {missed.map((it) => (
                <li key={it.id}>
                  <strong>{it.slip_label}.</strong> {pretty(it.why)}
                </li>
              ))}
            </ul>
          </>
        )}
        <h2>Reading the two numbers</h2>
        <p>Both should be low. Doubting everything only moves the miss to the second one.</p>
        <p>
          In part two you pointed at the exact bad line in {s.part2.linesFound} of {s.part2.wrongShown}{' '}
          wrong solutions.
        </p>
        <button type="button" className="quiet" onClick={onReport}>
          How the solutions were checked
        </button>
      </section>
    </main>
  )
}

// The check report: every solution, line by line, with what the script found for each step.
// `over` means it was opened on top of a sitting, which stays as it was underneath.
export function Report({ onBack, backLabel = 'Back', over }) {
  const back = useRef(null)
  useEffect(() => {
    if (!over) return
    back.current?.focus()
    const key = (e) => e.key === 'Escape' && onBack()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [over, onBack])
  const page = (
    <main className="report">
      <h1>A script checked all {report.steps_checked} steps</h1>
      <p>
        {report.items_passed} of {report.items} solutions pass. {report.planted_items} have one wrong line, put there on purpose.
      </p>
      <ol className="checked">
        {report.results.map((r) => {
          const item = byId[r.id]
          if (!item) return null
          return (
            <li key={r.id}>
              {/* The first planted one starts open: it shows what the script catches. */}
              <details open={r.id === report.results.find((x) => x.wrong).id}>
                <summary aria-label={`Solution ${Number(r.id.slice(1))}, ${r.wrong ? 'planted' : 'correct'}, ${r.steps_checked} steps, ${r.pass ? 'pass' : 'FAIL'}`}>
                  <span className="n">{Number(r.id.slice(1))}</span>
                  <span className="dots" aria-hidden="true">
                    {item.lines.slice(1).map((_, i) => (
                      <i key={i} className={r.broken_lines.includes(i + 1) ? 'dot bad' : 'dot'} />
                    ))}
                  </span>
                  {!r.pass && <b className="broken">FAIL</b>}
                </summary>
                <ol data-sample>
                  {item.lines.map((line, i) => {
                    const broken = r.broken_lines.includes(i)
                    return (
                      <li key={i} className={broken ? 'broken' : undefined}>
                        <span className="n">{i + 1}</span>
                        <span className="math">{pretty(line.math)}</span>
                        <span className="v">{i === 0 ? '' : broken ? 'does not follow' : <span aria-label="follows">✓</span>}</span>
                      </li>
                    )
                  })}
                  {r.wrong && r.pass && (
                    <li className="mend">
                      Fix: <span className="math">{pretty(item.fix)}</span>
                    </li>
                  )}
                </ol>
              </details>
            </li>
          )
        })}
      </ol>
      <details className="how">
        <summary className="quiet">How the script checks</summary>
        <p>
          A Python script reads the same text you saw and uses SymPy {report.sympy_version} to test that
          each line follows from the line above it. A correct solution must have no broken line. A planted
          solution must have exactly one, on the line we say, and its fix must follow.
        </p>
        <p>
          The short notes beside each line in the check are written by hand and are not checked by the
          script.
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

// ?sheet in the address: six new solutions to print, for a test on paper a week after the check.
// It asks the same question with the same three answers as part one, and does not say that any are wrong.
export function Sheet() {
  return (
    <main className="sheet">
      <div className="bars no-print">
        <button type="button" onClick={() => window.print()}>
          Print this sheet
        </button>
      </div>
      <h1>Could you have done each of these yourself?</h1>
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
              <span>I could do this</span>
              <span>Not yet</span>
              <span>Something’s off</span>
            </p>
          </li>
        ))}
      </ol>
    </main>
  )
}

// ?seed=10 gives the same ten solutions every time. Used for screenshots and the video.
function seededRng() {
  if (typeof window === 'undefined') return Math.random
  const seed = Number(new URLSearchParams(window.location.search).get('seed'))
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

// ?report in the address opens the check report first.
const inAddress = (name) =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has(name)

export default function App() {
  const [session, setSession] = useState(() => pickSession(bank, seededRng()))
  const [screen, setScreen] = useState('part1')
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  // 'address': the visitor came for the report. 'over': opened on top of a sitting.
  const [reportOpen, setReportOpen] = useState(() => (inAddress('report') ? 'address' : null))
  const go = (next) => {
    setScreen(next)
    setIndex(0)
    window.scrollTo(0, 0)
  }
  const partOne = answers.filter((a) => a.part === 1)
  const openReport = () => setReportOpen('over')

  if (inAddress('sheet')) return <Sheet />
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
  if (screen === 'part1') {
    view = (
      <PartOne
        items={session.part1}
        index={index}
        answers={partOne}
        onAnswer={(choice) => {
          setAnswers((a) => [...a, answerPartOne(session.part1[index], choice)])
          if (index + 1 < session.part1.length) setIndex(index + 1)
          else go('reveal')
        }}
      />
    )
  } else if (screen === 'reveal') {
    view = <Reveal answers={partOne} onNext={() => go('part2')} onReport={openReport} />
  } else if (screen === 'part2') {
    view = (
      <PartTwo
        items={session.part2}
        index={index}
        onReport={openReport}
        onAnswer={(line) => setAnswers((a) => [...a, answerPartTwo(session.part2[index], line)])}
        onNext={() => {
          if (index + 1 < session.part2.length) setIndex(index + 1)
          else go('results')
        }}
      />
    )
  } else {
    view = (
      <Results
        answers={answers}
        onReport={openReport}
        onAgain={() => {
          setSession(pickSession(bank))
          setAnswers([])
          go('part1')
        }}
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
