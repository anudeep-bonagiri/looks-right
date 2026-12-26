import { describe, expect, it } from 'vitest'
import bank from './data/bank.json'
import sheet from './data/sheet.json'
import { problems, solutions } from './bank.js'
import { putBack, putFixBack, sentence, substitute, tryLabel, valueOf } from './check.js'
import { pretty } from './math.js'

const all = [...bank, ...sheet]
const every = [...solutions, ...sheet]
const plain = (t) => t.replace(/\u2212/g, '-')

// Worked by hand, one for each of the 22 solutions: what the student sees after putting the answer back.
const SEEN = {
  q01: 'x = 11 gives 27 on both sides.',
  q02: 'x = -5 gives 17, not 5.',
  q03: 'x = 13 gives 4 on both sides.',
  q04: 'x = -3 gives 9 on both sides.',
  q05: 'The answer allows x = 0, but 5 \u2265 11 is false.',
  q06: 'The answer allows x = -5, and 19 > 16 is true.',
  q07: 'x = 2 gives 0 on both sides, and so does x = 3.',
  q08: 'x = 3 gives -6, not 0. x = -4 gives 8, not 0.',
  q09: 'With x = 2, line 1 and line 4 are both 24.',
  q10: 'With x = 2, line 1 is 32 but line 3 is 16.',
  q11: 'With x = 2, line 1 and line 3 are both 4.',
  q12: 'x = 5 gives 32 on both sides.',
  q13: 'x = 7 passes: 56 on both sides. But a square can mean two answers, and x = 0 passes too.',
  q14: 'x = 3 gives 0 on both sides, and so does x = -3.',
  q15: 'x = -1 gives 1 on the left and 4 on the right.',
  q16: 'With x = 3, line 1 and line 3 are both 15.',
  s1: 'x = 7 gives 24 on both sides.',
  s2: 'x = -1 gives 11, not 3.',
  s3: 'The answer allows x = 0, and 1 < 10 is true.',
  s4: 'x = -5 gives 0 on both sides, and so does x = 3.',
  s5: 'With x = 2, line 1 is 1 but line 3 is 11.',
  s6: 'x = 7 passes: 25 on both sides. But a square can mean two answers, and x = -3 passes too.',
}
const LOST = ['q13', 's6']

describe('putting the answer back', () => {
  it('has a hand-worked line for all 22 solutions', () => {
    expect(all).toHaveLength(22)
    expect(Object.keys(SEEN).sort()).toEqual(all.map((i) => i.id).sort())
  })

  it.each(all.map((i) => [i.id, i]))('%s: says what the arithmetic says', (id, item) => {
    expect(plain(sentence(putBack(item)))).toBe(SEEN[id])
  })

  it.each(every.map((i) => [i.id, i]))('%s: a right solution passes, a wrong one fails or has lost an answer', (id, item) => {
    const t = putBack(item)
    if (!item.wrong) expect(t).toMatchObject({ passes: true, lost: [] })
    else if (LOST.includes(id)) {
      expect(t.passes).toBe(true)
      expect(t.lost).toHaveLength(1)
      // the tip says "a square", so line 1 must have one, and the solution must give one answer
      expect(item.lines[0].math).toContain('^2')
      expect(t.tries).toHaveLength(1)
    } else expect(t).toMatchObject({ passes: false, lost: [] })
  })

  it.each(every.filter((i) => i.wrong).map((i) => [i.id, i]))('%s: the corrected answer passes the same check', (_, item) => {
    expect(putFixBack(item)).toMatchObject({ passes: true, lost: [] })
  })

  it('writes the number that fails into line 1, when only one of two answers fails', () => {
    const c36 = problems.find((p) => p.id === 'c36').wrong
    expect(plain(tryLabel(putBack(c36)))).toBe('Put x = -14 back in')
    expect(plain(sentence(putBack(c36)))).toBe('x = -14 gives 484, not 36. x = 14 gives 36 on both sides.')
  })

  it('catches 63 of the 64 wrong solutions, and 5 of the first 6', () => {
    const caught = (items) => items.filter((i) => !putBack(i).passes).length
    expect(caught(problems.map((p) => p.wrong))).toBe(63)
    expect([caught(bank.filter((i) => i.wrong)), bank.filter((i) => i.wrong).length]).toEqual([5, 6])
  })

  it('an inequality: two numbers the answer allows, one right next to it and one far away, show every wrong one', () => {
    const holds = { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b }
    const number = (text) => text.split('/').map(Number).reduce((n, d) => n / d)
    const unequal = problems.filter((p) => /[<>]/.test(p.wrong.lines[0].math))
    expect(unequal).toHaveLength(13)
    for (const { right, wrong } of unequal) {
      const [, left, rel, side] = wrong.lines[0].math.match(/^(.*?) (<=|>=|<|>) (.*)$/)
      const works = (item) => {
        const [, way, edge] = item.lines.at(-1).math.match(/^x (\S+) (\S+)$/)
        const toward = way[0] === '<' ? -1 : 1
        return [1, 100].every((far) => {
          const x = String(Number(edge) + toward * far)
          return holds[rel](number(valueOf(left, x)), number(valueOf(side, x)))
        })
      }
      expect([wrong.id, works(wrong), works(right)]).toEqual([wrong.id, false, true])
    }
  })

  it('sets the number into line 1 the way it would be written by hand', () => {
    const put = (id, x) => plain(substitute(all.find((i) => i.id === id).lines[0].math, x).replace(/[\u0001\u0002]/g, ''))
    expect(put('q02', '-5')).toBe('2(-5 + 3) - 3(-5 - 2) = 5')
    expect(put('q13', '7')).toBe('2(7)^2 - 6(7) = 8(7)')
    expect(put('q08', '-4')).toBe('(-4)^2 - (-4) - 12 = 0')
    expect(put('q05', '0')).toBe('5 - 2(0) >= 11')
    expect(put('q15', '-1')).toBe('(4(-1) + 6)/2 = -1 + 5')
    expect(put('q10', '2')).toBe('(2 + 4)^2 - 2^2')
  })

  it.each(every.map((i) => [i.id, i]))('%s: line 1 with the number in it has the value the page prints', (_, item) => {
    for (const t of putBack(item).tries) {
      const set = substitute(item.lines[0].math, t.x).replace(/[\u0001\u0002]/g, '')
      expect(set).not.toContain('x')
      const [left, right] = set.split(/<=|>=|=|<|>/)
      expect(valueOf(left)).toBe(t.left)
      if (right) expect(valueOf(right)).toBe(t.right)
    }
  })

  it('names the button after the number that goes in', () => {
    const label = (id) => plain(tryLabel(putBack(all.find((i) => i.id === id))))
    expect(label('q02')).toBe('Put x = -5 back in')
    expect(label('q05')).toBe('Try x = 0 in line 1')
    expect(label('q10')).toBe('Try x = 2 in line 1')
  })

  it('reads fractions, powers and brackets', () => {
    expect(valueOf('(x + 1)/2 - 3', '4')).toBe('-1/2')
    expect(valueOf('-x^2', '3')).toBe('-9')
    expect(valueOf('3(x - 2)(x + 2)', '3')).toBe('15')
    expect(() => valueOf('2 + ', '1')).toThrow()
    expect(() => valueOf('2y', '1')).toThrow()
    expect(pretty('-9')).toBe('\u22129')
  })
})
