import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import bank from './data/bank.json'
import sheet from './data/sheet.json'
import App, { Report, Results, Reveal, Sheet } from './App.jsx'
import { answerPartOne, answerPartTwo } from './session.js'

const wrongs = bank.filter((i) => i.wrong)
const rights = bank.filter((i) => !i.wrong)
const text = (el) => renderToStaticMarkup(el).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('screens', () => {
  it('the first screen does not say that some solutions are wrong', () => {
    const intro = text(<App />).toLowerCase()
    for (const word of ['wrong', 'mistake', 'error', 'catch', 'trick']) expect(intro).not.toContain(word)
  })

  it('the reveal shows the demo sentence, the bad line and its fix', () => {
    const q02 = bank.find((i) => i.id === 'q02')
    const answers = [
      answerPartOne(q02, 'could'),
      answerPartOne(wrongs.find((i) => i.id !== 'q02'), 'could'),
      ...rights.slice(0, 3).map((i) => answerPartOne(i, 'could')),
    ]
    const html = renderToStaticMarkup(<Reveal answers={answers} onNext={() => {}} />)
    expect(html).toContain('Two of those were wrong, and you said you understood both.')
    expect(html).toContain('Line 3: dropped minus sign')
    // the bad line is set token by token so the wrong ones can fall out: compare its text, not its markup
    const bad = html.match(/class="line bad[^"]*"[^>]*>(.*?)<\/div><\/li>/)[1]
    expect(bad.replace(/<[^>]+>/g, '')).toContain('2x + 6 \u2212 3x \u2212 6 = 5')
    expect(html).toMatch(/class="fix".*2x \+ 6 \u2212 3x \+ 6 = 5/)
  })

  it('the result shows both numbers, compares the two parts and names no class feature', () => {
    const answers = [
      ...wrongs.slice(0, 2).map((i) => answerPartOne(i, 'could')),
      ...rights.slice(0, 3).map((i) => answerPartOne(i, 'could')),
      answerPartTwo(wrongs[2], wrongs[2].bad_line),
      answerPartTwo(wrongs[3], null),
      answerPartTwo(rights[3], 1),
      ...rights.slice(4, 6).map((i) => answerPartTwo(i, null)),
    ]
    const page = text(<Results answers={answers} />)
    expect(page).toContain('3 of 4 wrong ones accepted')
    expect(page).toContain('1 of 6 right ones doubted')
    expect(page).toContain('Before you knew, you accepted 2 of 2 wrong ones. After, 1 of 2.')
    expect(page).not.toMatch(/not connected|class/i)
  })

  it('the check report prints the counts from the report file', () => {
    const page = text(<Report />)
    expect(page).toContain('16 of 16 solutions pass')
    expect(page).not.toContain('FAIL')
  })

  it('the check report sets every line of every solution, with the broken line and its fix', () => {
    const page = text(<Report />)
    const steps = bank.reduce((n, i) => n + i.lines.length - 1, 0)
    expect(steps).toBe(43)
    const html = renderToStaticMarkup(<Report />)
    expect(html.match(/>does not follow</g)).toHaveLength(wrongs.length)
    expect(html.match(/aria-label="follows"/g)).toHaveLength(steps - wrongs.length)
    expect(html.match(/class="dot[ "]/g)).toHaveLength(steps)
    expect(html.match(/class="dot bad"/g)).toHaveLength(wrongs.length)
    expect(page).toContain('2x + 6 \u2212 3x \u2212 6 = 5 does not follow')
    expect(page).toContain('Fix: 2x + 6 \u2212 3x + 6 = 5')
  })

  it('the paper sheet shows six new solutions, asks the part one question and does not say any are wrong', () => {
    const page = text(<Sheet />)
    for (const word of ['wrong', 'mistake', 'error', 'planted', 'fix']) expect(page.toLowerCase()).not.toContain(word)
    expect(page.match(/Something\u2019s off/g)).toHaveLength(6)
    const inBank = new Set(bank.map((i) => i.lines[0].math))
    expect(sheet.filter((i) => inBank.has(i.lines[0].math))).toHaveLength(0)
    expect(sheet.filter((i) => i.wrong)).toHaveLength(3)
  })
})
