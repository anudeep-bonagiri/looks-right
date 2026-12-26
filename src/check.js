// The one habit this page teaches: put the answer back into line 1 and see if it still holds.
// Every number here is worked out from the text of the solution. Nothing is written by hand,
// and tests/test_putback.py checks the same numbers with SymPy.
import { pretty } from './math.js'

// ---- exact arithmetic on whole numbers and fractions
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const frac = (n, d = 1) => {
  if (d === 0) throw new Error('divided by zero')
  const g = gcd(n, d) * Math.sign(d)
  return { n: n / g, d: d / g }
}
const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d)
const mul = (a, b) => frac(a.n * b.n, a.d * b.d)
const show = (f) => (f.d === 1 ? `${f.n}` : `${f.n}/${f.d}`)
const read = (text) => frac(...String(text).split('/').map(Number))

// The value of an expression such as "2(x + 3) - 3(x - 2)" at one x, as text: "17" or "-1/2".
export function valueOf(text, x) {
  const tokens = text.match(/\d+|[-+*/^()x]|\S/g) ?? []
  let i = 0
  const sum = () => {
    let total = product()
    while (tokens[i] === '+' || tokens[i] === '-') {
      total = tokens[i++] === '+' ? add(total, product()) : add(total, mul(frac(-1), product()))
    }
    return total
  }
  const product = () => {
    if (tokens[i] === '-') return i++, mul(frac(-1), product())
    let total = power()
    for (;;) {
      if (tokens[i] === '*') i++, (total = mul(total, power()))
      else if (tokens[i] === '/') {
        i++
        const by = power()
        total = mul(total, frac(by.d, by.n))
      } else if (/^(\d+|x|\()$/.test(tokens[i] ?? '')) total = mul(total, power())
      else return total
    }
  }
  const power = () => {
    const base = atom()
    if (tokens[i] !== '^') return base
    let out = frac(1)
    for (let k = Number(tokens[(i += 2) - 1]); k > 0; k--) out = mul(out, base)
    return out
  }
  const atom = () => {
    const t = tokens[i++]
    if (/^\d+$/.test(t ?? '')) return frac(Number(t))
    if (t === 'x' && x !== undefined) return read(x)
    if (t === '(') {
      const inner = sum()
      if (tokens[i++] === ')') return inner
    }
    throw new Error(`cannot read "${text}"`)
  }
  const total = sum()
  if (i !== tokens.length) throw new Error(`cannot read "${text}"`)
  return show(total)
}

// Line 1 with the number written in, brackets where a person would put them. The number sits
// between two marks, \u0001 and \u0002, so the page can show where it went.
export function substitute(text, x) {
  return text.replace(/x/g, (_, at) => {
    const before = text.slice(0, at).trimEnd()
    const times = /[\dx)]$/.test(text.slice(0, at)) // 3x is 3 times x
    const signed = x.startsWith('-') && (/[-+]$/.test(before) || text[at + 1] === '^')
    return times || signed ? `(\u0001${x}\u0002)` : `\u0001${x}\u0002`
  })
}

const HOLDS = {
  '=': (d) => d === 0,
  '<': (d) => d < 0,
  '>': (d) => d > 0,
  '<=': (d) => d <= 0,
  '>=': (d) => d >= 0,
}
const compare = (left, rel, right) => {
  const [a, b] = [read(left), read(right)]
  return HOLDS[rel](a.n * b.d - b.n * a.d)
}
const split = (line) => {
  const [, left, rel, right] = line.match(/^(.*?)\s*(<=|>=|=|<|>)\s*(.*)$/)
  return { left, rel, right }
}
const answersIn = (line) => line.split(' or ').map((part) => split(part))

// An answer such as x >= -3 allows many numbers. Take an easy one that is not the edge, since the edge says nothing.
// When the answer is wrong, take the first of them that shows it.
function numberInside({ rel, right }, fails) {
  const edge = Number(right)
  const allowed = [0, edge - 1, edge + 1, edge - 10, edge + 10].map(String).filter((x) => x !== right && compare(x, rel, right))
  return allowed.find(fails) ?? allowed[0]
}

// Put `answer` back into line 1 of the solution.
//   tries   one entry for each number put in: both sides, and whether line 1 holds
//   lost    answers that also work in line 1 and that `answer` does not give
function check(item, answer) {
  const first = item.lines[0].math
  if (item.kind === 'simplify') {
    // no x to put back: any number must give line 1 and the answer the same value
    const x = ['2', '3', '4'].find((n) => valueOf(first, n) !== '0')
    const [left, right] = [valueOf(first, x), valueOf(answer, x)]
    return { form: 'expression', tries: [{ x, left, right, holds: left === right }], passes: left === right, lost: [], end: item.lines.length }
  }
  const { left, rel, right } = split(first)
  const at = (x) => {
    const sides = { left: valueOf(left, x), right: valueOf(right, x) }
    return { x, ...sides, holds: compare(sides.left, rel, sides.right) }
  }
  if (rel !== '=') {
    const tries = [at(numberInside(split(answer), (x) => !at(x).holds))]
    return { form: 'inequality', rel, tries, passes: tries[0].holds, lost: [] }
  }
  const given = answersIn(answer).map((a) => a.right)
  // the one that fails comes first: it is the one the page writes into line 1
  const tries = given.map(at).sort((a, b) => a.holds - b.holds)
  const passes = tries.every((t) => t.holds)
  const known = item.wrong ? answersIn(item.right_answer).map((a) => a.right) : given
  const lost = passes ? known.filter((x) => !given.includes(x) && at(x).holds) : []
  return { form: 'equation', tries, passes, lost, moves: right.includes('x') }
}

export const putBack = (item) => check(item, item.lines.at(-1).math)
export const putFixBack = (item) => check(item, item.right_answer)

export function tryLabel(t) {
  const { x } = t.tries[0]
  return pretty(t.form === 'equation' ? `Put x = ${x} back in` : `Try x = ${x} in line 1`)
}

// What came out, in one or two short sentences.
export function sentence(t) {
  const [a, b] = t.tries
  let out
  if (t.form === 'expression') {
    out = a.holds
      ? `With x = ${a.x}, line 1 and line ${t.end} are both ${a.left}.`
      : `With x = ${a.x}, line 1 is ${a.left} but line ${t.end} is ${a.right}.`
  } else if (t.form === 'inequality') {
    out = `The answer allows x = ${a.x}, ${a.holds ? 'and' : 'but'} ${a.left} ${t.rel} ${a.right} is ${a.holds}.`
  } else if (t.lost.length) {
    out = `x = ${a.x} passes: ${a.left} on both sides. But a square can mean two answers, and x = ${t.lost[0]} passes too.`
  } else if (t.passes && b && a.left === b.left) {
    out = `x = ${a.x} gives ${a.left} on both sides, and so does x = ${b.x}.`
  } else {
    out = t.tries
      .map((s) => {
        if (s.holds) return `x = ${s.x} gives ${s.left} on both sides.`
        if (t.moves) return `x = ${s.x} gives ${s.left} on the left and ${s.right} on the right.`
        return `x = ${s.x} gives ${s.left}, not ${s.right}.`
      })
      .join(' ')
  }
  return pretty(out)
}
