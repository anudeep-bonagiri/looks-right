import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import bank from './data/bank.json'
import report from './data/check-report.json'
import sheet from './data/sheet.json'
import { byId, problems, solutions } from './bank.js'
import { pretty, spoken } from './math.js'
import {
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

function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const wrongItem = bank.find((i) => i.id === 'q02')
const rightItem = bank.find((i) => i.id === 'q01')

const sha = (name) => createHash('sha256').update(readFileSync(new URL(`./data/${name}`, import.meta.url))).digest('hex')

describe('check report', () => {
  it('was made from the bank that ships, and every solution passed', () => {
    expect(report.bank_sha256).toBe(sha('bank.json'))
    expect(report.more_sha256).toBe(sha('more.json'))
    expect(report.all_pass).toBe(true)
    expect(report.items).toBe(bank.length)
    const checked = [...report.results, ...report.more_results].filter((r) => r.pass).map((r) => r.id)
    expect(checked.sort()).toEqual(solutions.map((s) => s.id).sort())
  })
})

describe('the bank', () => {
  it('is 64 problems, each with a right version and a wrong one that part at the slip', () => {
    expect(problems).toHaveLength(64)
    expect(solutions).toHaveLength(128)
    expect(new Set(problems.map((p) => p.right.lines[0].math)).size).toBe(64)
    for (const { right, wrong } of problems) {
      expect([right.wrong, wrong.wrong]).toEqual([false, true])
      expect(right.lines).toHaveLength(wrong.lines.length)
      const math = (s) => s.lines.map((l) => l.math)
      expect(math(right).slice(0, wrong.bad_line)).toEqual(math(wrong).slice(0, wrong.bad_line))
      expect(math(right)[wrong.bad_line]).not.toBe(math(wrong)[wrong.bad_line])
      expect(math(right).at(-1)).toBe(wrong.right_answer)
    }
  })
})

describe('the deal', () => {
  const count = (items) => items.filter((i) => i.wrong).length
  const share = (list) => Object.fromEntries([0, 1, 2, 3, 4, 5].map((n) => [n, list.filter((x) => x === n).length / list.length]))
  const rng = seeded(7)
  const deals = Array.from({ length: 20000 }, () => pickSession(problems, rng))

  it('gives two parts of five, and no problem twice', () => {
    for (const { part1, part2 } of deals.slice(0, 500)) {
      expect([part1.length, part2.length]).toEqual([5, 5])
      expect(new Set([...part1, ...part2].map((i) => byId[i.id].problem)).size).toBe(10)
    }
  })

  it('part two holds anything from no wrong one to five, as five coin flips do', () => {
    const seen = share(deals.map((d) => count(d.part2)))
    const coins = [1, 5, 10, 10, 5, 1].map((n) => n / 32)
    coins.forEach((p, n) => expect(Math.abs(seen[n] - p)).toBeLessThan(0.015))
  })

  it('part one always has a wrong one to show, and says nothing about part two', () => {
    expect(Math.min(...deals.map((d) => count(d.part1)))).toBe(1)
    expect(Math.max(...deals.map((d) => count(d.part1)))).toBe(5)
    for (const n of [1, 2, 3, 4]) {
      const after = deals.filter((d) => count(d.part1) === n).map((d) => count(d.part2))
      expect(Math.abs(after.reduce((a, b) => a + b, 0) / after.length - 2.5)).toBeLessThan(0.12)
    }
  })

  it('every problem comes up right about as often as wrong', () => {
    const times = {}
    for (const { part2 } of deals) for (const i of part2) (times[byId[i.id].problem] ??= [0, 0])[Number(i.wrong)]++
    expect(Object.keys(times)).toHaveLength(64)
    for (const [right, wrong] of Object.values(times)) expect(wrong / (right + wrong)).toBeGreaterThan(0.44)
    for (const [right, wrong] of Object.values(times)) expect(wrong / (right + wrong)).toBeLessThan(0.56)
  })

  it('the video address opens the ten solutions in the video: two wrong in each part', () => {
    const { part1, part2 } = VIDEO
    expect([...part1, ...part2].every((id) => bank.some((i) => i.id === id))).toBe(true)
    expect([part1, part2].map((ids) => ids.filter((id) => byId[id].wrong).length)).toEqual([2, 2])
  })

  it('refuses a bank that is too small', () => {
    expect(() => pickSession(problems.slice(0, 6))).toThrow()
  })
})

describe('pickMore', () => {
  it('gives ten rounds of new problems after a sitting, then says how many are repeats', () => {
    const rng = seeded(3)
    const { part1, part2 } = pickSession(problems, rng)
    const seen = [...part1, ...part2].map((i) => byId[i.id].problem)
    for (let round = 1; round <= 10; round++) {
      const { items, repeats } = pickMore(problems, seen, rng)
      const now = items.map((i) => byId[i.id].problem)
      expect(new Set(now).size).toBe(5)
      expect(now.filter((p) => seen.includes(p))).toHaveLength(0)
      expect(repeats).toBe(0)
      seen.push(...now)
    }
    expect(pickMore(problems, seen, rng).repeats).toBe(1) // 64 problems, 60 seen
    expect(pickMore(problems, problems.map((p) => p.id), rng).repeats).toBe(5)
  })
})

describe('answers', () => {
  it('part one: three answers, three different counts', () => {
    expect(answerPartOne(wrongItem, 'could')).toMatchObject({ said: 'accept', wasWrong: true })
    expect(answerPartOne(wrongItem, 'follow')).toMatchObject({ said: 'unsure' })
    expect(answerPartOne(wrongItem, 'off')).toMatchObject({ said: 'doubt' })
    expect(() => answerPartOne(wrongItem, 'maybe')).toThrow()
  })

  it('part two: all correct is an accept, a tap is a doubt, the right tap finds the line', () => {
    expect(answerPartTwo(wrongItem, null)).toMatchObject({ said: 'accept', foundLine: false })
    expect(answerPartTwo(wrongItem, wrongItem.bad_line)).toMatchObject({ said: 'doubt', foundLine: true })
    expect(answerPartTwo(wrongItem, 1)).toMatchObject({ said: 'doubt', foundLine: false })
    expect(answerPartTwo(rightItem, 2)).toMatchObject({ said: 'doubt', foundLine: false, wasWrong: false })
    expect(answerPartTwo(rightItem, null)).toMatchObject({ said: 'accept', wasWrong: false })
  })
})

describe('scoring', () => {
  const wrongs = bank.filter((i) => i.wrong)
  const rights = bank.filter((i) => !i.wrong)
  const sitting = (one, two) =>
    scoreSession([
      ...[...wrongs.slice(0, 2), ...rights.slice(0, 3)].map((i, k) => answerPartOne(i, Array.isArray(one) ? one[k] : one)),
      ...[...wrongs.slice(2, 4), ...rights.slice(3, 6)].map((i) => answerPartTwo(i, two(i))),
    ])

  it('counts wrong ones accepted and right ones doubted, and keeps "Not yet" apart', () => {
    const s = sitting(['could', 'follow', 'could', 'off', 'follow'], (i) => (i === wrongs[2] ? i.bad_line : i === rights[3] ? 1 : null))
    expect(s).toMatchObject({ wrongShown: 4, wrongAccepted: 2, rightShown: 6, rightDoubted: 2 })
    expect(s.part1).toMatchObject({ wrongAccepted: 1, wrongUnsure: 1, rightDoubted: 1, rightUnsure: 1 })
    expect(s.part2).toMatchObject({ wrongAccepted: 1, wrongUnsure: 0, linesFound: 1, rightDoubted: 1 })
    expect(s.acceptedIds).toEqual([wrongs[0].id, wrongs[3].id])
    expect(resultSentence(s)).toBe(
      'Before you knew, you accepted 1 of 2 wrong ones and said \u201cNot yet\u201d to 1. ' +
        'Once you knew, you found the wrong line in 1 of 2 and doubted 1 of 3 right ones.',
    )
  })

  it('"Not yet" to everything accepts nothing', () => {
    const s = sitting('follow', () => null)
    expect(s.part1).toMatchObject({ wrongAccepted: 0, wrongUnsure: 2, rightDoubted: 0, rightUnsure: 3 })
    expect(s.wrongAccepted).toBe(2)
  })

  it('a guesser who taps line 2 every time is not told it went well', () => {
    // two wrong ones whose slip is not on line 2
    const late = wrongs.filter((i) => i.bad_line !== 1).slice(0, 2)
    const s = scoreSession([
      ...[...wrongs.filter((i) => !late.includes(i)).slice(0, 2), ...rights.slice(0, 3)].map((i) => answerPartOne(i, 'could')),
      ...[...late, ...rights.slice(3, 6)].map((i) => answerPartTwo(i, 1)),
    ])
    expect(resultSentence(s)).toBe(
      'Before you knew, you accepted 2 of 2 wrong ones. ' +
        'Once you knew, you found the wrong line in 0 of 2 and doubted 3 of 3 right ones.',
    )
  })

  it('doubting everything does not look good', () => {
    const s = sitting('off', () => 1)
    expect(s.wrongAccepted).toBe(0)
    expect(s.rightDoubted).toBe(6)
  })

  it('five more: the sentence says found, let through and tapped elsewhere', () => {
    const p = scorePart([
      answerPartTwo(wrongs[0], wrongs[0].bad_line, 3),
      answerPartTwo(wrongs[1], null, 3),
      ...rights.slice(0, 3).map((i) => answerPartTwo(i, null, 3)),
    ])
    expect(moreSentence(p)).toBe('Of the 2 wrong ones, you found the line in 1 and let 1 through.')
    expect(moreSentence({ wrongShown: 2, wrongAccepted: 0, linesFound: 0 })).toBe(
      'Of the 2 wrong ones, you found the line in 0 and let 0 through. In 2 you tapped a different line.',
    )
    expect(moreSentence({ wrongShown: 1, wrongAccepted: 0, linesFound: 1 })).toBe('One was wrong, and you found the line.')
    expect(moreSentence({ wrongShown: 1, wrongAccepted: 1, linesFound: 0 })).toBe('One was wrong, and you let it through.')
    expect(moreSentence({ wrongShown: 1, wrongAccepted: 0, linesFound: 0 })).toBe('One was wrong. You tapped a different line.')
  })

  it('the reveal headline says only what the student said', () => {
    const line = (wrongAccepted, wrongUnsure) => revealHeadline({ wrongShown: 2, wrongAccepted, wrongUnsure })
    expect(line(2, 0)).toBe('Two of those were wrong, and you said you could do both.')
    expect(line(0, 0)).toBe('Two of those were wrong, and you flagged both.')
    expect(line(1, 0)).toBe('Two of those were wrong. You said you could do one and flagged the other.')
    expect(line(1, 1)).toBe('Two of those were wrong. You said you could do one, and \u201cNot yet\u201d to the other.')
    expect(line(0, 1)).toBe('Two of those were wrong. You flagged one and said \u201cNot yet\u201d to the other.')
    expect(line(0, 2)).toBe('Two of those were wrong. You said \u201cNot yet\u201d to both.')
  })

  it('the reveal headline works for one wrong solution and for five', () => {
    const line = (wrongShown, wrongAccepted, wrongUnsure) => revealHeadline({ wrongShown, wrongAccepted, wrongUnsure })
    expect(line(1, 1, 0)).toBe('One of those was wrong, and you said you could do it.')
    expect(line(1, 0, 1)).toBe('One of those was wrong. You said \u201cNot yet\u201d to it.')
    expect(line(1, 0, 0)).toBe('One of those was wrong, and you flagged it.')
    expect(line(3, 3, 0)).toBe('Three of those were wrong, and you said you could do all three.')
    expect(line(3, 2, 0)).toBe('Three of those were wrong. You said you could do two and flagged one.')
    expect(line(4, 2, 1)).toBe('Four of those were wrong. You said you could do two, flagged one and said \u201cNot yet\u201d to one.')
    expect(line(5, 5, 0)).toBe('All five of those were wrong, and you said you could do all five.')
    expect(line(5, 0, 0)).toBe('All five of those were wrong, and you flagged all five.')
  })

  it('a part with no wrong one, or no right one, is said in words and never scored out of 0', () => {
    const one = [answerPartOne(wrongs[0], 'could'), ...rights.slice(0, 4).map((i) => answerPartOne(i, 'off'))]
    const allRight = [...one, ...rights.slice(4, 9).map((i, k) => answerPartTwo(i, k === 0 ? 1 : null))]
    expect(resultSentence(scoreSession(allRight))).toBe(
      'Before you knew, you accepted 1 of 1 wrong one. Once you knew, none of the five were wrong, and you doubted 1 of them.',
    )
    expect(bigNumbers(allRight)).toEqual([['1 of 1', 'wrong one accepted'], ['5 of 9', 'right ones doubted']])

    const five = problems.slice(16, 21).map((p) => p.wrong)
    const allWrong = [...one, ...five.map((i, k) => answerPartTwo(i, k < 3 ? i.bad_line : null))]
    expect(resultSentence(scoreSession(allWrong))).toMatch(/Once you knew, all five were wrong, and you found the wrong line in 3\.$/)
    expect(bigNumbers(allWrong)).toEqual([['3 of 6', 'wrong ones accepted'], ['4 of 4', 'right ones doubted']])

    // ten wrong ones in a row: one sitting in about a thousand
    const ten = [...problems.slice(21, 26).map((p) => answerPartOne(p.wrong, 'off')), ...five.map((i) => answerPartTwo(i, i.bad_line))]
    expect(bigNumbers(ten)).toEqual([['0 of 10', 'wrong ones accepted'], ['None', 'of the ten were right, so none to doubt']])

    const more = (items, line) => items.map((i) => answerPartTwo(i, line, 3))
    expect(bigNumbers(more(rights.slice(0, 5), null))).toEqual([['None', 'of these five were wrong'], ['0 of 5', 'right ones doubted']])
    expect(moreSentence(scorePart(more(rights.slice(0, 5), null)))).toBe('None of these five were wrong. You doubted none of them.')
    expect(bigNumbers(more(five, null))).toEqual([['0 of 5', 'wrong lines found'], ['None', 'of these five were right, so none to doubt']])
  })

  it('no sentence ever says "of 0", whatever is dealt and whatever is tapped', () => {
    const rng = seeded(11)
    for (let k = 0; k < 3000; k++) {
      const { part1, part2 } = pickSession(problems, rng)
      const more = pickMore(problems, [], rng).items
      const tap = (i) => (rng() < 0.5 ? null : 1 + Math.floor(rng() * (i.lines.length - 1)))
      const sitting = [
        ...part1.map((i) => answerPartOne(i, ['could', 'follow', 'off'][Math.floor(rng() * 3)])),
        ...part2.map((i) => answerPartTwo(i, tap(i))),
      ]
      const five = more.map((i) => answerPartTwo(i, tap(i), 3))
      const s = scoreSession(sitting)
      const said = [revealHeadline(s.part1), resultSentence(s), moreSentence(scorePart(five)), ...bigNumbers(sitting).flat(), ...bigNumbers(five).flat()].join(' ')
      expect(said).not.toMatch(/of 0\b|undefined|NaN|\b1 (wrong|right) (ones|lines)/)
      // every solution lands in exactly one count
      for (const p of [s.part1, s.part2]) expect(p.wrongShown + p.rightShown).toBe(5)
    }
  })
})

describe('pretty', () => {
  it('changes how a line looks, not what it says', () => {
    expect(pretty('x^2 - 5x >= -6')).toBe('x\u00b2 \u2212 5x \u2265 \u22126')
  })
})

describe('spoken', () => {
  it('reads a line in words, for a screen reader', () => {
    expect(spoken('2x + 6 - 3(x - 2) = 5')).toBe('2 x plus 6 minus 3 times, open bracket, x minus 2, close bracket, equals 5')
    expect(spoken('-x = 5')).toBe('negative x equals 5')
    expect(spoken('x = 3 or x = -4')).toBe('x equals 3, or x equals negative 4')
    expect(spoken('x^2 - 5x >= -6')).toBe('x squared minus 5 x is greater than or equal to negative 6')
    expect(spoken('(x + 4)^2 - x^2')).toBe('open bracket, x plus 4, close bracket, squared, minus x squared')
    expect(spoken('(4x + 6)/2 = x + 5')).toBe('open bracket, 4 x plus 6, close bracket, over 2 equals x plus 5')
    expect(spoken('3(x - 2)(x + 2)')).toBe('3 times, open bracket, x minus 2, close bracket, times, open bracket, x plus 2, close bracket')
  })

  it('leaves no symbol for the reader to guess at, in any solution', () => {
    for (const item of [...solutions, ...sheet]) {
      for (const line of [...item.lines, ...(item.fixed_lines ?? [])]) expect(spoken(line.math)).toMatch(/^[a-z0-9 ,]+$/)
    }
  })
})
