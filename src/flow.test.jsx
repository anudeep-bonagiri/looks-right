// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App.jsx'
import bank from './data/bank.json'
import { byId, problems, solutions } from './bank.js'
import { pretty } from './math.js'

window.scrollTo = vi.fn()
// Most tests run as a visitor who asked for reduced motion: the scene stands still and every state is there at once.
const reducedMotion = (reduce) => {
  window.matchMedia = () => ({ matches: reduce })
}
const open = (address) => {
  window.history.replaceState(null, '', address)
  return render(<App />)
}
beforeEach(() => {
  reducedMotion(true)
  window.sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))
const said = (name) => screen.queryByRole('button', { name })
const words = (el) => el.textContent.replace(/\u00a0/g, ' ')
const page = () => words(document.body)
// the solution on screen, not the ones above or below it
const here = () => document.querySelector('.block:not([aria-hidden])')
const linesHere = () => [...here().querySelectorAll('.eq')].map((el) => el.textContent.replace(/\s+/g, ' ').trim())
const PUT = /^(Put x = .* back in|Try x = .* in line 1)$/
// the three taps on a wrong solution: put the answer back, see it fail, put the fix in
const teach = () => {
  click(PUT)
  const seen = words(here().querySelector('.check'))
  click('Fix it')
  return seen
}
const partOne = (name) => {
  for (let i = 0; i < 5; i++) click(name)
}
const NEXT_ONE = /^Show the (other|next|last) one$/
// through the reveal, however many were wrong
const allTaught = () => {
  let taught = 1
  teach()
  for (; said(NEXT_ONE); taught++) {
    click(NEXT_ONE)
    teach()
  }
  return taught
}
const kept = () => JSON.parse(window.sessionStorage.getItem('looks-right'))
const wrongIn = (part) => kept()[part].filter((id) => byId[id].wrong).length

describe('a full sitting, clicked through', () => {
  it('a guesser: accepts everything, then taps line 2 every time, and is not told it went well', () => {
    open('/?seed=10')
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByText(`${i} of 5`)).toBeTruthy()
      click('I could do this')
    }
    expect(screen.getByText('Two of those were wrong, and you said you could do both.')).toBeTruthy()
    teach()
    click('Show the other one')
    teach()
    click('Start part two')
    let found = 0
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByText(`Part two, ${i} of 5`)).toBeTruthy()
      click(/^Line 2:/)
      expect(said('All correct')).toBeNull()
      if (page().includes('You found it.')) found++
      if (said(PUT)) teach()
      click(i < 5 ? 'Next' : 'See my result')
    }
    expect(screen.getByText('2 of 4')).toBeTruthy()
    expect(screen.getByText('3 of 6')).toBeTruthy()
    expect(page()).toContain(
      `Before you knew, you accepted 2 of 2 wrong ones. Once you knew, you found the wrong line in ${found} of 2 and doubted 3 of 3 right ones.`,
    )
    expect(page()).not.toMatch(/not connected/i)
    click('How the solutions were checked')
    expect(page()).toMatch(/16 of 16 solutions pass/)
  })

  it('someone who knows: flags both, finds both lines, doubts nothing', () => {
    open('/?seed=10')
    const itemHere = () => bank.find((i) => pretty(i.lines[0].math) === linesHere()[0])
    for (let i = 0; i < 5; i++) click(itemHere().wrong ? 'Something\u2019s off' : 'I could do this')
    expect(screen.getByText('Two of those were wrong, and you flagged both.')).toBeTruthy()
    teach()
    click('Show the other one')
    teach()
    expect(page()).toContain('The other 3 were correct.')
    click('Start part two')
    for (let i = 1; i <= 5; i++) {
      const item = itemHere()
      click(item.wrong ? new RegExp(`^Line ${item.bad_line + 1}:`) : 'All correct')
      expect(page()).toContain(item.wrong ? 'You found it.' : 'Correct, every line follows.')
      if (item.wrong) teach()
      click(i < 5 ? 'Next' : 'See my result')
    }
    expect(screen.getByText('0 of 4')).toBeTruthy()
    expect(screen.getByText('0 of 6')).toBeTruthy()
    expect(page()).toContain('you found the wrong line in 2 of 2 and doubted 0 of 3 right ones.')
  })

  it('"Not yet" to everything is not counted as accepting', () => {
    open('/')
    const [one, two] = [wrongIn('part1'), wrongIn('part2')]
    partOne('Not yet')
    expect(page()).toContain('You said \u201cNot yet\u201d to')
    expect(allTaught()).toBe(one)
    click('Start part two')
    for (let i = 1; i <= 5; i++) {
      click('All correct')
      if (said(PUT)) teach()
      click(i < 5 ? 'Next' : 'See my result')
    }
    expect(screen.getByText(`${two} of ${one + two}`)).toBeTruthy()
    expect(page()).toMatch(new RegExp(`you accepted 0 of ${one} wrong ones? and said \u201cNot yet\u201d to ${one}\\.`))
  })

  it('any number wrong, from one to five in part one and none to five in part two: every sitting ends in a result', () => {
    const met = { part1: new Set(), part2: new Set() }
    const full = () => met.part1.size === 5 && met.part2.size === 6
    for (let seed = 100; !full() && seed < 400; seed++) {
      window.sessionStorage.clear()
      open(`/?seed=${seed}`)
      const [one, two] = [wrongIn('part1'), wrongIn('part2')]
      if (met.part1.has(one) && met.part2.has(two)) {
        cleanup()
        continue
      }
      met.part1.add(one)
      met.part2.add(two)
      partOne('I could do this')
      expect(allTaught()).toBe(one)
      expect(page()).toContain('In the next five, any number can be wrong, even none.')
      click('Start part two')
      for (let i = 1; i <= 5; i++) {
        click('All correct')
        if (said(PUT)) teach()
        click(i < 5 ? 'Next' : 'See my result')
      }
      expect(screen.getByText(`${one + two} of ${one + two}`)).toBeTruthy()
      if (two === 0) expect(page()).toContain('Once you knew, none of the five were wrong, and you doubted none of them.')
      if (two === 5) expect(page()).toContain('Once you knew, all five were wrong, and you found the wrong line in 0.')
      expect(page()).not.toMatch(/of 0\b/)
      cleanup()
    }
    expect(full()).toBe(true)
  })
})

describe('putting the answer back', () => {
  it('seed 10: the answer goes into line 1, fails, and then every line left on screen is true', () => {
    open('/?seed=10')
    partOne('I could do this')
    const wrong = ['2(x + 3) \u2212 3(x \u2212 2) = 5', '2x + 6 \u2212 3(x \u2212 2) = 5', '2x + 6 \u2212 3x \u2212 6 = 5', '\u2212x = 5', 'x = \u22125']
    expect(linesHere()).toEqual(wrong)
    expect(words(here().querySelector('.check'))).toBe('')
    click('Put x = \u22125 back in')
    expect(linesHere()[0]).toBe('2(\u22125 + 3) \u2212 3(\u22125 \u2212 2) = 5')
    expect(here().querySelector('.rel.fails')).toBeTruthy()
    expect(here().querySelector('.sr').textContent).toMatch(/equals 5\. That is not true\.$/)
    expect(words(here().querySelector('.check'))).toBe('x = \u22125 gives 17, not 5.')
    click('Fix it')
    expect(linesHere()).toEqual([...wrong.slice(0, 2), '2x + 6 \u2212 3x + 6 = 5', '\u2212x + 12 = 5', 'x = 7'])
    expect(words(here().querySelector('.check'))).toBe('x = 7 gives 5 on both sides.')
  })

  it('every wrong solution in the bank ends on its corrected lines, which the script has checked', () => {
    const met = new Set()
    const strip = (t) => t.replace(/^= /, '')
    for (let seed = 1; met.size < 64 && seed < 400; seed++) {
      window.sessionStorage.clear()
      open(`/?seed=${seed}`)
      const planted = kept().part1.map((id) => byId[id]).filter((i) => i.wrong)
      if (planted.every((i) => met.has(i.id))) {
        cleanup()
        continue
      }
      partOne('I could do this')
      planted.forEach((item, k) => {
        if (k) click(NEXT_ONE)
        expect(teach()).not.toBe('')
        expect(linesHere().map(strip)).toEqual([...item.lines.slice(0, item.bad_line), ...item.fixed_lines].map((l) => pretty(l.math)))
        met.add(item.id)
      })
      cleanup()
    }
    expect([...met].sort()).toEqual(problems.map((p) => p.wrong.id).sort())
  })

  it('tapping the red line does the same as the button', () => {
    open('/?seed=10')
    partOne('I could do this')
    const red = () => here().querySelector('.line.bad')
    fireEvent.click(red())
    expect(words(here().querySelector('.check'))).toContain('gives 17, not 5')
    fireEvent.click(red())
    expect(red()).toBeNull()
    expect(here().querySelectorAll('.line.fixed')).toHaveLength(3)
  })

  it('a right solution shows that its answer passes, with nothing more to tap', () => {
    open('/?seed=10')
    partOne('I could do this')
    teach()
    click('Show the other one')
    teach()
    click('Start part two')
    click(/^Line 2:/)
    expect(page()).toContain('You doubted a right one.')
    expect(words(here().querySelector('.check'))).toMatch(/on both sides|is true|are both/)
    expect(said('Next')).toBeTruthy()
  })
})

describe('five more', () => {
  const toResult = () => {
    partOne('I could do this')
    allTaught()
    click('Start part two')
    fiveRounds()
  }
  const met = []
  const fiveRounds = () => {
    for (let i = 1; i <= 5; i++) {
      met.push(linesHere()[0])
      click('All correct')
      if (said(PUT)) teach()
      click(i < 5 ? 'Next' : 'See my result')
    }
  }

  it('gives five new ones after the first sitting, never says "Before you knew" again, then owns up to repeats', () => {
    open('/')
    toResult()
    met.length = 0
    const seen = [...kept().part1, ...kept().part2].map((id) => pretty(byId[id].lines[0].math))
    for (let round = 1; round <= 10; round++) {
      click('Try five new ones')
      expect(screen.getByText('Five more, 1 of 5')).toBeTruthy()
      const wrong = wrongIn('more')
      fiveRounds()
      expect(page()).not.toContain('Before you knew')
      if (wrong > 1) expect(page()).toContain(`Of the ${wrong} wrong ones, you found the line in 0 and let ${wrong} through.`)
      if (wrong === 1) expect(page()).toContain('One was wrong, and you let it through.')
      if (wrong === 0) expect(page()).toContain('None of these five were wrong. You doubted none of them.')
    }
    expect(met).toHaveLength(50)
    expect(new Set([...met, ...seen]).size).toBe(60) // no problem came twice
    click('Five more, some you have seen')
    expect(screen.getByText('Five more, 1 of 5')).toBeTruthy()
    fiveRounds()
    click('Start over for someone else')
    expect(screen.getByText('1 of 5')).toBeTruthy()
  })
})

describe('a reload', () => {
  const reload = () => {
    cleanup()
    render(<App />)
  }
  it('opens on the same solution, step and count', () => {
    open('/')
    click('I could do this')
    click('Not yet')
    const third = linesHere()
    reload()
    expect(screen.getByText('3 of 5')).toBeTruthy()
    expect(linesHere()).toEqual(third)
    for (let i = 0; i < 3; i++) click('I could do this')
    click(PUT)
    const lines = linesHere()
    reload()
    expect(linesHere()).toEqual(lines)
    click('Fix it')
    for (; said(NEXT_ONE); teach()) click(NEXT_ONE)
    reload()
    expect(page()).toContain('In the next five, any number can be wrong')
    click('Start part two')
    click('All correct')
    const verdict = document.querySelector('.ask').textContent
    reload()
    expect(document.querySelector('.ask').textContent).toBe(verdict)
  })

  it('another seed in the address starts that seed', () => {
    open('/?seed=10')
    click('I could do this')
    cleanup()
    open('/?seed=11')
    expect(screen.getByText('1 of 5')).toBeTruthy()
  })
})

describe('the scene', () => {
  it('opens straight into round one, and the safety line is one tap away', () => {
    render(<App />)
    expect(screen.getByText('Could you have done this yourself?')).toBeTruthy()
    expect(screen.getByText('Looks Right')).toBeTruthy()
    expect(screen.getByText('For students who study with AI')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /^(I could do this|Not yet|Something\u2019s off)$/ })).toHaveLength(3)
    click('About')
    expect(screen.getByText('No login. No name. Nothing leaves this device.')).toBeTruthy()
    expect(page()).not.toMatch(/minute|how well you followed/)
  })

  it('part one has no way to the check report. After the reveal the About panel has one', () => {
    render(<App />)
    click('About')
    expect(said('How the solutions were checked')).toBeNull()
    expect(page()).not.toMatch(/wrong|chatbots/)
    click('Close')
    partOne('I could do this')
    click('About')
    expect(page()).toMatch(/four open chatbots 1,000 problems like these\. The smallest got \d+ wrong\. The others got \d+, \d+ and \d+\./)
    click('How the solutions were checked')
    expect(page()).toMatch(/16 of 16 solutions pass/)
    click('Back')
    expect(document.querySelectorAll('.line.bad')).toHaveLength(1)
  })

  it('?report in the address opens the check report first', () => {
    open('/?report')
    expect(page()).toMatch(/16 of 16 solutions pass/)
    click('Take the check')
    expect(screen.getByText('1 of 5')).toBeTruthy()
  })

  it('keys 1, 2 and 3 press the three bars', () => {
    render(<App />)
    for (const key of ['1', '2', '3', '1', '2']) fireEvent.keyDown(window, { key })
    expect(screen.getByText(/of those (was|were) wrong/)).toBeTruthy()
  })

  it('a line button says its equation in words, and what a press does', () => {
    open('/?seed=10')
    partOne('I could do this')
    teach()
    click('Show the other one')
    teach()
    click('Start part two')
    const names = screen.getAllByRole('button', { name: /^Line / }).map((b) => b.getAttribute('aria-label'))
    expect(names.length).toBeGreaterThan(1)
    for (const name of names) {
      expect(name).toMatch(/^Line \d: [a-z0-9 ,]+\. .*Mark this line as wrong\.$/)
    }
  })

  it('part one never marks a line: no red, no button on any line', () => {
    render(<App />)
    expect(document.querySelectorAll('.line.bad, .line.down, button.line, .cap, .check, .put')).toHaveLength(0)
  })
})

describe('the reveal with motion on', () => {
  it('holds, runs back, then drops one bad line at a time. The fallen piece waits for the check', () => {
    reducedMotion(false)
    vi.useFakeTimers()
    open('/?seed=10')
    partOne('I could do this')
    expect(document.querySelectorAll('.line.bad')).toHaveLength(0)
    act(() => vi.advanceTimersByTime(2300))
    expect(document.querySelectorAll('.line.bad')).toHaveLength(1)
    act(() => vi.advanceTimersByTime(50))
    expect(document.querySelectorAll('.piece').length).toBeGreaterThan(0)
    expect(document.querySelector('.piece').inert).toBe(true)
    click(PUT)
    expect(document.querySelector('.piece').inert).toBe(false)
    click('Fix it')
    click('Show the other one')
    act(() => vi.advanceTimersByTime(700))
    expect(document.querySelectorAll('.line.bad')).toHaveLength(1)
    teach()
    expect(document.querySelectorAll('.line.bad')).toHaveLength(0)
  })
})

describe('?trial, one student at a time', () => {
  const oneStudent = (first) => {
    click('I am 18 or older. Start')
    partOne('I could do this')
    allTaught()
    click('Start part two')
    for (let i = 1; i <= 5; i++) {
      if (i === 1) click(/^Line 2:/)
      else click('All correct')
      if (said(PUT)) teach()
      click(i < 5 ? 'Next' : 'See my result')
    }
    click(first)
  }

  it('starts on a card that asks for a yes and does not give the check away', () => {
    open('/?trial')
    expect(page()).toContain('No name and no login.')
    expect(page()).not.toMatch(/wrong|mistake|error|catch|trick|check/i)
    expect(said('I could do this')).toBeNull()
    click('I am 18 or older. Start')
    expect(screen.getByText('1 of 5')).toBeTruthy()
  })

  it('one tap copies one line with counts and nothing personal, then the next student gets a clean start', async () => {
    const copied = []
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => copied.push(t) } })
    open('/?trial')
    oneStudent('The third button')
    const was = kept()
    await act(async () => click('Copy the result'))
    expect(copied).toHaveLength(1)
    expect(copied[0]).toMatch(/^Looks Right trial \| \d+ min \| part one: accepted (\d) of \1 wrong, not yet 0, doubted 0 of \d right \| part two: /)
    expect(copied[0]).toContain('first thought some were wrong: the third button')
    expect(copied[0].split(' | ').at(-1)).toBe(
      `${was.part1.map((id) => `${id}:could`).join(' ')} / ${was.part2.map((id, i) => `${id}:${i ? 'ok' : 2}`).join(' ')}`,
    )
    expect(page()).toContain(copied[0]) // the student can read all of it
    click('Next student')
    expect(said('I am 18 or older. Start')).toBeTruthy()
    expect(kept()).toMatchObject({ answers: [], steps: {}, shown: [] })
    expect(kept().first).toBeUndefined()
  })

  it('says so when the browser will not copy, and leaves the line on the page', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    open('/?trial')
    oneStudent('While answering')
    await act(async () => click('Copy the result'))
    expect(page()).toContain('This browser would not copy.')
    expect(document.querySelector('.copyline').textContent).toMatch(/^Looks Right trial/)
    expect(said('Next student')).toBeTruthy()
  })

  it('the plain address has no card and no copy button', () => {
    open('/')
    expect(said('I am 18 or older. Start')).toBeNull()
    expect(solutions).toHaveLength(128)
  })
})
