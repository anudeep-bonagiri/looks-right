// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App.jsx'

window.scrollTo = vi.fn()
// Most tests run as a visitor who asked for reduced motion: the scene stands still and every state is there at once.
const reducedMotion = (reduce) => {
  window.matchMedia = () => ({ matches: reduce })
}
beforeEach(() => reducedMotion(true))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))

describe('a full sitting, clicked through', () => {
  it('trusting everything: caught at the reveal, then 4 of 4 accepted at the end', () => {
    render(<App />)
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByText(`${i} of 5`)).toBeTruthy()
      click('I could have done this')
    }
    expect(screen.getByText('Two of those were wrong, and you said you understood both.')).toBeTruthy()
    expect(document.querySelectorAll('.line.bad')).toHaveLength(2)
    expect(document.querySelectorAll('.fix')).toHaveLength(2)
    click('Start part two')
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByText(`Part two, ${i} of 5`)).toBeTruthy()
      click('All correct')
      click(i < 5 ? 'Next' : 'See my result')
    }
    expect(screen.getByText('4 of 4')).toBeTruthy()
    expect(screen.getByText('0 of 6')).toBeTruthy()
    expect(screen.getByText(/Not connected\./)).toBeTruthy()
    click('How the solutions were checked')
    expect(screen.getByText(/16 of 16 solutions pass/)).toBeTruthy()
  })

  it('doubting everything: 0 wrong accepted, 6 of 6 right ones doubted', () => {
    render(<App />)
    for (let i = 0; i < 5; i++) click('Something does not add up')
    expect(screen.getByText('Two of those were wrong, and you flagged both.')).toBeTruthy()
    click('Start part two')
    for (let i = 1; i <= 5; i++) {
      click('Line 2 is wrong')
      expect(screen.queryByRole('button', { name: 'All correct' })).toBeNull()
      click(i < 5 ? 'Next' : 'See my result')
    }
    expect(screen.getByText('0 of 4')).toBeTruthy()
    expect(screen.getByText('6 of 6')).toBeTruthy()
  })
})

describe('the scene', () => {
  it('opens straight into round one, and the safety line is one tap away', () => {
    render(<App />)
    expect(screen.getByText('Looks right. Could you have done it yourself?')).toBeTruthy()
    expect(screen.getByText('Looks Right')).toBeTruthy()
    expect(screen.getByText('A check for students who study with AI.')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /^(I could have done this|Not yet|Something does not add up)$/ })).toHaveLength(3)
    click('About')
    expect(screen.getByText('No login. No name. Nothing leaves this device.')).toBeTruthy()
  })

  it('part one has no way to the check report. After the reveal the About panel has one', () => {
    render(<App />)
    click('About')
    expect(screen.queryByRole('button', { name: 'How the solutions were checked' })).toBeNull()
    click('Close')
    for (let i = 0; i < 5; i++) click('I could have done this')
    click('About')
    click('How the solutions were checked')
    expect(screen.getByText(/16 of 16 solutions pass/)).toBeTruthy()
    click('Back')
    expect(screen.getByText('End of part one')).toBeTruthy()
    expect(document.querySelectorAll('.line.bad')).toHaveLength(2)
  })

  it('?report in the address opens the check report first', () => {
    window.history.replaceState(null, '', '/?report')
    render(<App />)
    expect(screen.getByText(/16 of 16 solutions pass/)).toBeTruthy()
    click('Take the check')
    window.history.replaceState(null, '', '/')
    expect(screen.getByText('1 of 5')).toBeTruthy()
  })

  it('keys 1, 2 and 3 press the three bars', () => {
    render(<App />)
    for (const key of ['1', '2', '3', '1', '2']) fireEvent.keyDown(window, { key })
    expect(screen.getByText('End of part one')).toBeTruthy()
  })

  it('tapping the hanging line seats the fix', () => {
    render(<App />)
    for (let i = 0; i < 5; i++) click('I could have done this')
    expect(document.querySelectorAll('.line.bad')).toHaveLength(2)
    fireEvent.click(document.querySelector('.line.bad'))
    expect(document.querySelectorAll('.line.bad')).toHaveLength(1)
    expect(document.querySelectorAll('.line.fixed')).toHaveLength(1)
  })

  it('part one never marks a line: no red, no button on any line', () => {
    render(<App />)
    expect(document.querySelectorAll('.line.bad, .line.down, button.line, .cap, .fix')).toHaveLength(0)
  })
})

describe('the reveal with motion on', () => {
  it('holds, runs back, then drops one bad line at a time', () => {
    reducedMotion(false)
    vi.useFakeTimers()
    render(<App />)
    for (let i = 0; i < 5; i++) click('I could have done this')
    expect(document.querySelectorAll('.line.bad')).toHaveLength(0)
    act(() => vi.advanceTimersByTime(2300))
    expect(document.querySelectorAll('.line.bad')).toHaveLength(1)
    act(() => vi.advanceTimersByTime(50))
    expect(document.querySelectorAll('.piece').length).toBeGreaterThan(0)
    click('Show the other one')
    act(() => vi.advanceTimersByTime(700))
    expect(document.querySelectorAll('.line.bad')).toHaveLength(2)
    expect(document.querySelectorAll('.fix')).toHaveLength(2)
  })
})
