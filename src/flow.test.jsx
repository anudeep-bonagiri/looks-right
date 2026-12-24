// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App.jsx'

window.scrollTo = vi.fn()
afterEach(cleanup)
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))

describe('a full sitting, clicked through', () => {
  it('trusting everything: caught at the reveal, then 4 of 4 accepted at the end', () => {
    render(<App />)
    click('Start part one')
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByText(`Part one. Solution ${i} of 5`)).toBeTruthy()
      click('Got it. I could have done this myself')
    }
    expect(screen.getByText('Two of those were wrong, and you said you understood both.')).toBeTruthy()
    expect(document.querySelectorAll('.line.bad')).toHaveLength(2)
    expect(document.querySelectorAll('.fix')).toHaveLength(2)
    click('Start part two')
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByText(`Part two. Solution ${i} of 5`)).toBeTruthy()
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
    click('Start part one')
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
