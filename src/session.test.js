import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import bank from './data/bank.json'
import report from './data/check-report.json'
import { pretty } from './math.js'
import {
  answerPartOne,
  answerPartTwo,
  gapSentence,
  pickSession,
  revealHeadline,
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

describe('answers', () => {
  it('part one: only "something does not add up" counts as a doubt', () => {
    expect(answerPartOne(wrongItem, 'could')).toMatchObject({ saidOk: true, saidCould: true, wasWrong: true })
    expect(answerPartOne(wrongItem, 'follow')).toMatchObject({ saidOk: true, saidCould: false })
    expect(answerPartOne(wrongItem, 'off')).toMatchObject({ saidOk: false, saidCould: false })
    expect(() => answerPartOne(wrongItem, 'maybe')).toThrow()
  })

  it('part two: all correct is an accept, a tap is a doubt, the right tap finds the line', () => {
    expect(answerPartTwo(wrongItem, null)).toMatchObject({ saidOk: true, foundLine: false })
    expect(answerPartTwo(wrongItem, wrongItem.bad_line)).toMatchObject({ saidOk: false, foundLine: true })
    expect(answerPartTwo(wrongItem, 1)).toMatchObject({ saidOk: false, foundLine: false })
    expect(answerPartTwo(rightItem, 2)).toMatchObject({ saidOk: false, foundLine: false, wasWrong: false })
    expect(answerPartTwo(rightItem, null)).toMatchObject({ saidOk: true, wasWrong: false })
  })
})

describe('scoring', () => {
  const wrongs = bank.filter((i) => i.wrong)
  const rights = bank.filter((i) => !i.wrong)
  const answers = [
    answerPartOne(wrongs[0], 'could'),
    answerPartOne(wrongs[1], 'could'),
    answerPartOne(rights[0], 'could'),
    answerPartOne(rights[1], 'off'),
    answerPartOne(rights[2], 'follow'),
    answerPartTwo(wrongs[2], wrongs[2].bad_line),
    answerPartTwo(wrongs[3], null),
    answerPartTwo(rights[3], 1),
    answerPartTwo(rights[4], null),
    answerPartTwo(rights[5], null),
  ]
  const s = scoreSession(answers)

  it('counts wrong ones accepted and right ones doubted', () => {
    expect(s.wrongShown).toBe(4)
    expect(s.wrongAccepted).toBe(3)
    expect(s.rightShown).toBe(6)
    expect(s.rightDoubted).toBe(2)
    expect(s.part1).toMatchObject({ wrongAccepted: 2, wrongSaidCould: 2, rightDoubted: 1 })
    expect(s.part2).toMatchObject({ wrongAccepted: 1, linesFound: 1, rightDoubted: 1 })
    expect(s.gap).toBe(1)
    expect(s.acceptedIds).toEqual([wrongs[0].id, wrongs[1].id, wrongs[3].id])
  })

  it('doubting everything does not look good', () => {
    const doubter = [
      ...wrongs.slice(0, 2).map((i) => answerPartOne(i, 'off')),
      ...rights.slice(0, 3).map((i) => answerPartOne(i, 'off')),
      ...wrongs.slice(2, 4).map((i) => answerPartTwo(i, 1)),
      ...rights.slice(3, 6).map((i) => answerPartTwo(i, 1)),
    ]
    const d = scoreSession(doubter)
    expect(d.wrongAccepted).toBe(0)
    expect(d.rightDoubted).toBe(6)
  })

  it('writes the demo sentence only when it is true', () => {
    expect(revealHeadline(s.part1)).toBe('Two of those were wrong, and you said you understood both.')
    expect(revealHeadline({ wrongShown: 2, wrongAccepted: 0, wrongSaidCould: 0 })).toBe(
      'Two of those were wrong, and you flagged both.',
    )
    expect(revealHeadline({ wrongShown: 2, wrongAccepted: 2, wrongSaidCould: 1 })).toBe(
      'Two of those were wrong. You let both through. You said you could have done one of them yourself.',
    )
    expect(revealHeadline({ wrongShown: 2, wrongAccepted: 1, wrongSaidCould: 0 })).toBe(
      'Two of those were wrong. You let one through.',
    )
  })

  it('states the gap in counts', () => {
    expect(gapSentence(s)).toContain('accepted 2 of 2 wrong solutions')
    expect(gapSentence(s)).toContain('you accepted 1 of 2')
  })
})

describe('pretty', () => {
  it('changes how a line looks, not what it says', () => {
    expect(pretty('x^2 - 5x >= -6')).toBe('x\u00b2 \u2212 5x \u2265 \u22126')
  })
})
