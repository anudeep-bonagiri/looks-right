// ?trial in the address: the 15 minute trial with one student at a time. The sitting is the same as on the
// page. At the end there is one line to copy: counts, and what was said to each solution. No name, no date,
// nothing about the device. scripts/trial.py reads the lines back and works out the counts again.
import { scoreSession } from './session.js'

export const FIRST = {
  answering: 'While answering',
  told: 'When it told me',
  button: 'The third button',
}

const SAID = { accept: 'could', unsure: 'notyet', doubt: 'off' }
const code = (a) => `${a.itemId}:${a.part === 1 ? SAID[a.said] : a.tappedLine === null ? 'ok' : a.tappedLine + 1}`

export function trialLine({ answers, first, minutes }) {
  const { part1: one, part2: two } = scoreSession(answers)
  const part = (n) => answers.filter((a) => a.part === n).map(code).join(' ')
  return [
    'Looks Right trial',
    `${minutes} min`,
    `part one: accepted ${one.wrongAccepted} of ${one.wrongShown} wrong, not yet ${one.wrongUnsure}, doubted ${one.rightDoubted} of ${one.rightShown} right`,
    `part two: found ${two.linesFound} of ${two.wrongShown} wrong lines, accepted ${two.wrongAccepted}, doubted ${two.rightDoubted} of ${two.rightShown} right`,
    `first thought some were wrong: ${FIRST[first].toLowerCase()}`,
    `${part(1)} / ${part(2)}`,
  ].join(' | ')
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // an old browser, or one that says no: the line stays on the page to be copied by hand
    const box = document.createElement('textarea')
    box.value = text
    box.style.position = 'fixed'
    document.body.append(box)
    box.select()
    let done = false
    try {
      done = document.execCommand('copy')
    } catch {
      done = false
    }
    box.remove()
    return done
  }
}
