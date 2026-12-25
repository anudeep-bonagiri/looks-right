// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App.jsx'
import bank from './data/bank.json'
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
    partOne('Not yet')
    expect(screen.getByText('Two of those were wrong. You said \u201cNot yet\u201d to both.')).toBeTruthy()
    teach()
    click('Show the other one')
    teach()
    click('Start part two')
    for (let i = 1; i <= 5; i++) {
      click('All correct')
      if (said(PUT)) teach()
      click(i < 5 ? 'Next' : 'See my result')
    }
    expect(screen.getByText('2 of 4')).toBeTruthy()
    expect(page()).toContain('you accepted 0 of 2 wrong ones and said \u201cNot yet\u201d to 2.')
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
    for (let seed = 1; met.size < 6 && seed < 60; seed++) {
      window.sessionStorage.clear()
      open(`/?seed=${seed}`)
      partOne('I could do this')
      for (const go of ['Show the other one', 'Start part two']) {
        const item = bank.find((i) => pretty(i.lines[0].math) === linesHere()[0])
        const seen = teach()
        expect(seen).not.toBe('')
        const strip = (t) => t.replace(/^= /, '')
        expect(linesHere().map(strip)).toEqual(
          [...item.lines.slice(0, item.bad_line), ...item.fixed_lines].map((l) => pretty(l.math)),
        )
        met.add(item.id)
        click(go)
      }
      cleanup()
    }
    expect([...met].sort()).toEqual(['q02', 'q05', 'q08', 'q10', 'q13', 'q15'])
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
    teach()
    click('Show the other one')
    teach()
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
    const before = JSON.parse(window.sessionStorage.getItem('looks-right'))
    const seen = [...before.part1, ...before.part2].map((id) => pretty(bank.find((i) => i.id === id).lines[0].math))
    click('Try five new ones')
    expect(screen.getByText('Five more, 1 of 5')).toBeTruthy()
    fiveRounds()
    expect(met.filter((m) => seen.includes(m))).toHaveLength(0)
    expect(page()).not.toContain('Before you knew')
    expect(page()).toContain('Of the 2 wrong ones, you found the line in 0 and let 2 through.')
    expect(screen.getByText('0 of 2')).toBeTruthy()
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
    click('Show the other one')
    teach()
    reload()
    expect(page()).toContain('The other 3 were correct.')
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
    expect(screen.getByText(/^Two of those were wrong/)).toBeTruthy()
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
