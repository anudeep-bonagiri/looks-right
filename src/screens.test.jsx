import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import bank from './data/bank.json'
import more from './data/more.json'
import { problems } from './bank.js'
import sheet from './data/sheet.json'
import App, { Report, Results, Reveal, Sheet } from './App.jsx'
import { pretty } from './math.js'
import { answerPartOne, answerPartTwo } from './session.js'

const wrongs = bank.filter((i) => i.wrong)
const rights = bank.filter((i) => !i.wrong)
const bare = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\u00a0/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/\s+/g, ' ')
const text = (el) => bare(renderToStaticMarkup(el))

describe('screens', () => {
  it('the first screen does not say that some solutions are wrong', () => {
    const intro = text(<App />).toLowerCase()
    for (const word of ['wrong', 'mistake', 'error', 'catch', 'trick']) expect(intro).not.toContain(word)
  })

  it('the reveal says what the student said, names the slip and shows the bad line', () => {
    const q02 = bank.find((i) => i.id === 'q02')
    const answers = [
      answerPartOne(q02, 'could'),
      answerPartOne(wrongs.find((i) => i.id !== 'q02'), 'could'),
      ...rights.slice(0, 3).map((i) => answerPartOne(i, 'could')),
    ]
    const html = renderToStaticMarkup(<Reveal answers={answers} onNext={() => {}} />)
    expect(html).toContain('Two of those were wrong, and you said you could do both.')
    expect(html).toContain('Line 3: negative times negative')
    expect(html).not.toMatch(/understood|dropped/i)
    // the bad line is set token by token so the wrong ones can fall out: compare its text, not its markup
    const bad = html.match(/class="line bad[^"]*"[^>]*>(.*?)<\/div><\/li>/)[1]
    expect(bad.replace(/<[^>]+>/g, '')).toContain('2x + 6 \u2212 3x \u2212 6 = 5')
  })

  it('the result shows both numbers, how many exact lines were found and what it cost, and names no class feature', () => {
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
    expect(page).toContain('Once you knew, you found the wrong line in 1 of 2 and doubted 1 of 3 right ones.')
    expect(page).toContain('Put the answer back into line 1.')
    expect(page).not.toMatch(/not connected|class/i)
  })

  it('the check report prints the counts from the report file', () => {
    const page = text(<Report />)
    expect(page).toContain('A script checked all 43 steps, and 371 more')
    expect(page).toContain('16 of 16 solutions pass')
    expect(page).toContain('Now there are 64 problems.')
    expect(page).toContain('128 of those 128 solutions pass')
    expect(page).toContain('Their 12 corrected lines pass too')
    expect(page).not.toContain('FAIL')
  })

  // the report has three lists: the first 16, the chatbots' 48, and the wrong version of the first ten right ones
  const lists = renderToStaticMarkup(<Report />).split('<ol class="checked">').slice(1)
  const shown = [...bank, ...more]

  it('the check report sets every line, names every slip and gives every final answer', () => {
    const page = text(<Report />)
    const html = lists.join('')
    const count = (what, where) => (where.match(what) ?? []).length
    const steps = (items) => items.reduce((n, i) => n + i.lines.length - 1, 0)
    expect(lists).toHaveLength(3)
    expect(steps(bank)).toBe(43)
    expect(count(/class="dot[ "]/g, lists[0])).toBe(43)
    expect(count(/class="dot[ "]/g, html)).toBe(steps(shown))
    const planted = shown.filter((i) => i.wrong)
    expect(count(/>does not follow</g, html)).toBe(planted.length)
    expect(count(/class="dot bad"/g, html)).toBe(planted.length)
    expect(count(/<small>Answer<\/small>/g, html)).toBe(shown.length)
    for (const item of planted) expect(page).toContain(item.slip_label)
    expect(page).toContain('Answer x = 7')
    expect(page).toContain('x = \u22125 gives 17, not 5.')
    expect(page).toContain('\u201cNot yet\u201d is counted on its own')
  })

  it('the check report says which chatbot wrote each of the 48 lines, and that the other ten are mine', () => {
    const page = bare(lists[1])
    expect(page.match(/(Gemma 4 31B|Qwen3-4B|Qwen3\.5-2B) wrote line \d\./g)).toHaveLength(48)
    expect(bare(lists[2])).not.toContain('wrote line')
    expect(text(<Report />)).toContain('These slips are mine')
  })

  it('the check report puts no tick beside a line that comes after a slip', () => {
    const first = lists[0]
    const rows = first.match(/<li><span class="n">.*?<\/li>/g)
    const ticked = rows.filter((r) => r.includes('aria-label="follows"')).map((r) => r.match(/aria-hidden="true">(.*?)<\/span>/)[1])
    const after = wrongs.reduce((n, i) => n + i.lines.length - 1 - i.bad_line, 0)
    expect(ticked).toHaveLength(43 - wrongs.length - after + 12)
    // in each wrong solution, as the page first prints it, the last line has words beside it and no tick
    const open = lists.join('').split('<details').slice(1).filter((d) => d.includes('>does not follow<'))
    expect(open).toHaveLength(problems.length)
    for (const d of open) {
      const lastLine = d.split('</ol>')[0].split('<li').at(-1)
      expect(lastLine).toMatch(/wrong answer|does not follow/)
      expect(lastLine).not.toContain('follows')
    }
  })

  it('both paper sheets ask the full question with the group letter on them, and use six new solutions', () => {
    const html = renderToStaticMarkup(<Sheet />)
    const pages = html.split('<section').slice(1).map((p) => bare(`<section${p}`))
    expect(pages).toHaveLength(3)
    for (const [k, group] of ['A', 'B'].entries()) {
      expect(pages[k]).toMatch(new RegExp(`^ ${group} `))
      expect(pages[k]).toContain('Is this right? If not, circle the wrong line.')
      expect(pages[k].match(/Right Wrong Not sure/g)).toHaveLength(6)
      expect(pages[k]).not.toMatch(/Looks Right|could you|yourself|Something/i)
    }
    // nothing but the letter tells the two apart
    expect(pages[0].replace(/^ A/, '')).toBe(pages[1].replace(/^ B/, ''))
    const inBank = new Set(shown.map((i) => i.lines[0].math))
    expect(sheet.filter((i) => inBank.has(i.lines[0].math))).toHaveLength(0)
  })

  it('the key names the wrong line, the slip and the answer for each one, and counts "Not sure" on its own', () => {
    const key = bare(`<section${renderToStaticMarkup(<Sheet />).split('<section')[3]}`)
    expect(key.match(/Wrong on line \d/g)).toHaveLength(3)
    for (const item of sheet) {
      expect(key).toContain(pretty(item.right_answer ?? item.lines.at(-1).math))
      if (item.wrong) expect(key).toContain(`Wrong on line ${item.bad_line + 1}: ${item.slip_label.toLowerCase()}`)
    }
    expect(key).toContain('Not sure: count it on its own')
  })
})
