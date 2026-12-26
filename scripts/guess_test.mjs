// Can a student guess instead of checking? The two tests in docs/GUESS_TEST.md. Run: npm run guess
import { pathToFileURL } from 'node:url'
import { problems } from '../src/bank.js'
import { PART_SIZE, pickSession, shuffle } from '../src/session.js'

export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---- test 1, counting. The counter does no algebra. They remember which solutions so far were wrong and call the next.
export const newDeal = (rng) => {
  const { part1, part2 } = pickSession(problems, rng)
  return [part1, part2].map((part) => part.map((i) => i.wrong))
}
// how the first version dealt: two wrong ones in every five
export const oldDeal = (rng) => [0, 1].map(() => shuffle([true, true, false, false, false], rng))

// The best possible counter: for everything they can have seen, they know from the first half of the sittings
// how often the next one was wrong, and they are scored on the second half. One share for each place in part two.
export function counter(deal, sittings, rng) {
  const memory = new Map()
  const right = new Array(PART_SIZE).fill(0)
  for (let k = 0; k < sittings; k++) {
    const [one, two] = deal(rng)
    let seen = one.map(Number).join('') + '|'
    two.forEach((wrong, place) => {
      const m = memory.get(seen) ?? [0, 0]
      if (k < sittings / 2) memory.set(seen, wrong ? [m[0], m[1] + 1] : [m[0] + 1, m[1]])
      else right[place] += m[0] === m[1] ? 0.5 : m[1] > m[0] === wrong
      seen += Number(wrong)
    })
  }
  return right.map((n) => (100 * n) / (sittings / 2))
}

// ---- test 2, tells. What can be seen on a solution without doing any algebra.
export function surface(s) {
  const first = s.lines[0].math
  const last = s.lines.at(-1).math
  const answers = s.kind === 'solve' ? last.split(' or ').map((a) => a.split(/<=|>=|=|<|>/)[1].trim()) : []
  const values = answers.map((a) => a.split('/').map(Number)).map(([n, d = 1]) => n / d)
  return {
    form: s.kind === 'simplify' ? 'expression' : /[<>]/.test(first) ? 'inequality' : 'equation',
    square: first.includes('^2'),
    bar: first.includes('/'),
    lines: s.lines.length,
    longest: Math.max(...s.lines.map((l) => l.math.length)),
    answers: answers.length,
    size: values.length ? Math.max(...values.map(Math.abs)) : null,
    sign: values.length ? [...new Set(values.map(Math.sign))].sort().join() : null,
    fraction: answers.some((a) => a.includes('/')),
  }
}

// a number becomes low, middle or high, cut at the thirds of what the guesser has learned from
const third = (known) => {
  const v = known.filter((x) => x !== null).sort((a, b) => a - b)
  const cuts = [v[Math.floor(v.length / 3)], v[Math.floor((2 * v.length) / 3)]]
  return (x) => (x === null ? 'none' : x < cuts[0] ? 'low' : x < cuts[1] ? 'middle' : 'high')
}

// Naive Bayes, learning from every other problem, then guessing both versions of the one left out. A tie is half a point.
export function tells(bank = problems) {
  const rows = bank.flatMap((p) => [p.right, p.wrong].map((s) => ({ problem: p.id, wrong: s.wrong, see: surface(s) })))
  let right = 0
  const missed = []
  for (const row of rows) {
    const known = rows.filter((r) => r.problem !== row.problem)
    const cut = { longest: third(known.map((r) => r.see.longest)), size: third(known.map((r) => r.see.size)) }
    const value = (see, f) => (cut[f] ? cut[f](see[f]) : see[f])
    let odds = 0
    for (const f of Object.keys(row.see)) {
      const mine = value(row.see, f)
      const kinds = new Set(known.map((r) => value(r.see, f))).size
      const share = (wrong) => {
        const side = known.filter((r) => r.wrong === wrong)
        return (side.filter((r) => value(r.see, f) === mine).length + 1) / (side.length + kinds)
      }
      odds += Math.log(share(true) / share(false))
    }
    if (Math.abs(odds) < 1e-9) right += 0.5
    else if (odds > 0 === row.wrong) right++
    else missed.push(row)
  }
  return { right, of: rows.length, percent: (100 * right) / rows.length }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const N = 200000
  const line = (name, shares) => console.log(name.padEnd(44) + shares.map((s) => `${s.toFixed(1)}%`.padStart(8)).join(''))
  console.log(`Test 1, counting. ${N} sittings each way. How often the best counter calls the next solution in part two`)
  console.log(' '.repeat(44) + ['1st', '2nd', '3rd', '4th', '5th'].map((s) => s.padStart(8)).join(''))
  line('the first version, two wrong in every five', counter(oldDeal, N, seeded(1)))
  const now = counter(newDeal, N, seeded(2))
  line('now, a coin flip for each solution', now)
  const one = now.every((s) => s <= 55)
  console.log(`${one ? 'PASS' : 'FAIL'}: the mark is 55% or less at every place`)
  const t = tells()
  console.log(`\nTest 2, tells. A guesser who sees only the surface calls ${t.right} of ${t.of} solutions, ${t.percent.toFixed(1)}%`)
  const two = t.percent <= 60
  console.log(`${two ? 'PASS' : 'FAIL'}: the mark is 60% or less`)
  process.exit(one && two ? 0 : 1)
}
