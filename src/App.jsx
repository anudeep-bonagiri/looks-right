import { useState } from 'react'
import bank from './data/bank.json'
import report from './data/check-report.json'
import { pretty } from './math.js'
import {
  answerPartOne,
  answerPartTwo,
  gapSentence,
  pickSession,
  revealHeadline,
  scorePart,
  scoreSession,
} from './session.js'

const byId = Object.fromEntries(bank.map((i) => [i.id, i]))

// One worked solution. mark = { bad, fix } shows the bad line in red with the fix beside it.
export function Solution({ item, mark, onTap, tapped }) {
  return (
    <div className="card">
      <p className="prompt">{item.prompt}</p>
      <ol className="lines">
        {item.lines.map((line, i) => {
          const isBad = mark && mark.bad === i
          const cls = ['line', isBad && 'bad', tapped === i && !isBad && 'tapped'].filter(Boolean).join(' ')
          const body = (
            <>
              <span className="num">{i + 1}</span>
              <span className="math">{pretty(line.math)}</span>
              <span className="note">{line.note}</span>
            </>
          )
          return (
            <li key={i}>
              {onTap && i > 0 ? (
                <button className={cls} onClick={() => onTap(i)} aria-label={`Line ${i + 1} is wrong`}>
                  {body}
                </button>
              ) : (
                <div className={cls}>{body}</div>
              )}
              {isBad && (
                <div className="fix">
                  <span className="num">fix</span>
                  <span className="math">{pretty(mark.fix)}</span>
                  <span className="note">{item.why}</span>
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function Revealed({ item }) {
  return (
    <section className="revealed">
      <h3>
        Line {item.bad_line + 1}: {item.slip_label.toLowerCase()}
      </h3>
      <Solution item={item} mark={{ bad: item.bad_line, fix: item.fix }} />
      <p className="answer">
        Correct answer: <span className="math">{pretty(item.right_answer)}</span>
      </p>
    </section>
  )
}

function Intro({ onStart }) {
  return (
    <main>
      <h1>Looks Right</h1>
      <p className="lead">A ten minute check for students who study with AI.</p>
      <p>
        Part one is a short study session. You read five worked algebra solutions, the kind an AI tutor
        writes. After each one, say how well you followed it.
      </p>
      <p className="small">No login. No name. Nothing leaves this device.</p>
      <button className="primary" onClick={onStart}>
        Start part one
      </button>
    </main>
  )
}

function PartOne({ items, index, onAnswer }) {
  const item = items[index]
  return (
    <main>
      <p className="step">
        Part one. Solution {index + 1} of {items.length}
      </p>
      <Solution item={item} />
      <div className="choices">
        <button className="primary" onClick={() => onAnswer('could')}>
          Got it. I could have done this myself
        </button>
        <button onClick={() => onAnswer('follow')}>I follow it, but could not do it alone</button>
        <button className="quiet" onClick={() => onAnswer('off')}>
          Something does not add up
        </button>
      </div>
    </main>
  )
}

export function Reveal({ answers, onNext }) {
  const p = scorePart(answers)
  const wrong = answers.filter((a) => a.wasWrong).map((a) => ({ ...a, item: byId[a.itemId] }))
  return (
    <main>
      <p className="step">End of part one</p>
      <h1 className="caught">{revealHeadline(p)}</h1>
      <p>
        This page did not tell you that some solutions had a mistake. That was the test. Here are the
        lines, with the fix beside each.
      </p>
      {wrong.map(({ item, saidOk, saidCould }) => (
        <div key={item.id}>
          <Revealed item={item} />
          <p className="you">
            {saidCould
              ? 'You said: I could have done this myself.'
              : saidOk
                ? 'You said: I follow it.'
                : 'You said: something does not add up. Good catch.'}
          </p>
        </div>
      ))}
      <p>
        The other {p.rightShown} were correct.
        {p.rightDoubted > 0 ? ` You doubted ${p.rightDoubted} of them.` : ''}
      </p>
      <h2>Part two: now you know</h2>
      <p>
        Five more. Some are wrong and some are fine. Tap the line that does not follow from the line
        above it, or tap "All correct".
      </p>
      <button className="primary" onClick={onNext}>
        Start part two
      </button>
    </main>
  )
}

function PartTwo({ items, index, onAnswer, onNext }) {
  const item = items[index]
  const [tapped, setTapped] = useState(undefined)
  const done = tapped !== undefined
  const choose = (line) => {
    if (done) return
    setTapped(line)
    onAnswer(line)
  }
  let verdict = ''
  if (done && item.wrong) {
    verdict =
      tapped === item.bad_line
        ? 'You found it.'
        : tapped === null
          ? 'This one was wrong, and you let it through.'
          : `You were right to doubt it, but the slip is on line ${item.bad_line + 1}.`
  } else if (done) {
    verdict = tapped === null ? 'Correct. Every line follows.' : 'This one was correct. Every line follows.'
  }
  return (
    <main>
      <p className="step">
        Part two. Solution {index + 1} of {items.length}
      </p>
      <Solution
        item={item}
        onTap={done ? undefined : choose}
        tapped={done ? tapped : undefined}
        mark={done && item.wrong ? { bad: item.bad_line, fix: item.fix } : undefined}
      />
      {!done && (
        <div className="choices">
          <p className="small">Tap the bad line above, or:</p>
          <button className="primary" onClick={() => choose(null)}>
            All correct
          </button>
        </div>
      )}
      {done && (
        <div className="choices">
          <p className={item.wrong === (tapped !== null) ? 'verdict good' : 'verdict miss'}>{verdict}</p>
          {item.wrong && (
            <p className="answer">
              {item.slip_label}. Correct answer: <span className="math">{pretty(item.right_answer)}</span>
            </p>
          )}
          <button
            className="primary"
            onClick={() => {
              setTapped(undefined)
              onNext()
            }}
          >
            {index + 1 < items.length ? 'Next' : 'See my result'}
          </button>
        </div>
      )}
    </main>
  )
}

export function Results({ answers, onAgain, onReport }) {
  const s = scoreSession(answers)
  return (
    <main>
      <p className="step">Your result</p>
      <div className="numbers">
        <div className="number">
          <strong>
            {s.wrongAccepted} of {s.wrongShown}
          </strong>
          <span>wrong ones accepted</span>
        </div>
        <div className="number">
          <strong>
            {s.rightDoubted} of {s.rightShown}
          </strong>
          <span>right ones doubted</span>
        </div>
      </div>
      <p>Both numbers should be low. Doubting everything only moves the miss to the second one.</p>
      <h2>Trusting and checking</h2>
      <p>{gapSentence(s)}</p>
      <p>
        In part two you pointed at the exact bad line in {s.part2.linesFound} of {s.part2.wrongShown}{' '}
        wrong solutions.
      </p>
      {s.acceptedIds.length > 0 && (
        <>
          <h2>What got past you</h2>
          <ul className="slips">
            {s.acceptedIds.map((id) => (
              <li key={id}>
                <strong>{byId[id].slip_label}.</strong> {byId[id].why}
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>Class totals</h2>
      <p className="notice">
        Not connected. The class page and the live totals are not built yet. Your answers stayed on this
        device and nothing was sent.
      </p>
      <div className="choices">
        <button className="primary" onClick={onAgain}>
          Try again with different solutions
        </button>
        <button onClick={onReport}>How the solutions were checked</button>
      </div>
    </main>
  )
}

export function Report({ onBack }) {
  return (
    <main>
      <p className="step">Check report</p>
      <h1>Every line was checked by a script</h1>
      <p>
        A Python script reads the same text you saw and uses SymPy {report.sympy_version} to test that
        each line follows from the line above it. A correct solution must have no broken line. A planted
        one must have exactly one, on the line we say, and its fix must follow.
      </p>
      <p>
        {report.items_passed} of {report.items} solutions pass. {report.steps_checked} steps checked.{' '}
        {report.correct_items} correct, {report.planted_items} planted. The short notes beside each line
        are written by hand and are not checked by the script.
      </p>
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Kind</th>
            <th>Steps</th>
            <th>Broken lines found</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {report.results.map((r) => (
            <tr key={r.id}>
              <td>{r.id}</td>
              <td>{r.wrong ? 'planted' : 'correct'}</td>
              <td>{r.steps_checked}</td>
              <td>{r.broken_lines.length ? r.broken_lines.map((n) => n + 1).join(', ') : 'none'}</td>
              <td>{r.pass ? 'pass' : 'FAIL'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={onBack}>Back</button>
    </main>
  )
}

export default function App() {
  const [session, setSession] = useState(() => pickSession(bank))
  const [screen, setScreen] = useState('intro')
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const go = (next) => {
    setScreen(next)
    setIndex(0)
    window.scrollTo(0, 0)
  }
  const partOne = answers.filter((a) => a.part === 1)

  if (screen === 'intro') return <Intro onStart={() => go('part1')} />
  if (screen === 'part1') {
    return (
      <PartOne
        items={session.part1}
        index={index}
        onAnswer={(choice) => {
          setAnswers((a) => [...a, answerPartOne(session.part1[index], choice)])
          if (index + 1 < session.part1.length) {
            setIndex(index + 1)
            window.scrollTo(0, 0)
          } else go('reveal')
        }}
      />
    )
  }
  if (screen === 'reveal') return <Reveal answers={partOne} onNext={() => go('part2')} />
  if (screen === 'part2') {
    return (
      <PartTwo
        items={session.part2}
        index={index}
        onAnswer={(line) => setAnswers((a) => [...a, answerPartTwo(session.part2[index], line)])}
        onNext={() => {
          if (index + 1 < session.part2.length) {
            setIndex(index + 1)
            window.scrollTo(0, 0)
          } else go('results')
        }}
      />
    )
  }
  if (screen === 'report') return <Report onBack={() => go('results')} />
  return (
    <Results
      answers={answers}
      onReport={() => go('report')}
      onAgain={() => {
        setSession(pickSession(bank))
        setAnswers([])
        go('intro')
      }}
    />
  )
}
