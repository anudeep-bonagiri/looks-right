import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import bank from './data/bank.json'
import report from './data/check-report.json'
import sheet from './data/sheet.json'
import { pretty, spoken } from './math.js'
import {
  answerPartOne,
  answerPartTwo,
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

describe('check report', () => {
  it('was made from the bank that ships, and every item passed', () => {
    const sha = createHash('sha256').update(readFileSync(new URL('./data/bank.json', import.meta.url))).digest('hex')
    expect(report.bank_sha256).toBe(sha)
    expect(report.all_pass).toBe(true)
    expect(report.items).toBe(bank.length)
  })
})

describe('pickSession', () => {
  it('gives two parts of five with two planted items each and no repeats', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { part1, part2 } = pickSession(bank, seeded(seed))
      for (const part of [part1, part2]) {
        expect(part).toHaveLength(5)
        expect(part.filter((i) => i.wrong)).toHaveLength(2)
      }
      expect(new Set([...part1, ...part2].map((i) => i.id)).size).toBe(10)
    }
  })

  it('refuses a bank that is too small', () => {
    expect(() => pickSession(bank.slice(0, 6))).toThrow()
  })
})

describe('pickMore', () => {
  it('after one sitting, five more are all new, with the two wrong ones nobody has shown yet', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { part1, part2 } = pickSession(bank, seeded(seed))
      const seen = [...part1, ...part2].map((i) => i.id)
      const { items, repeats } = pickMore(bank, seen, seeded(seed + 1))
      expect(items).toHaveLength(5)
      expect(items.filter((i) => i.wrong)).toHaveLength(2)
      expect(items.filter((i) => seen.includes(i.id))).toHaveLength(0)
      expect(repeats).toBe(0)
    }
  })

  it('says how many are repeats once the bank has run out', () => {
    const { items, repeats } = pickMore(bank, bank.map((i) => i.id))
    expect(new Set(items.map((i) => i.id)).size).toBe(5)
    expect(repeats).toBe(5)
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
      'Of the 2 wrong ones, you found the line in 0 and let 0 through. In 2 you tapped a line that was fine.',
    )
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

  it('leaves no symbol for the reader to guess at, in any of the 22 solutions', () => {
    for (const item of [...bank, ...sheet]) {
      for (const line of [...item.lines, ...(item.fixed_lines ?? [])]) expect(spoken(line.math)).toMatch(/^[a-z0-9 ,]+$/)
    }
  })
})
