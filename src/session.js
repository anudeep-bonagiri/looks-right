// Pure logic for one sitting: which items are shown, and what the answers add up to.
// No network, no storage. Everything here is covered by src/session.test.js.

export const PART_SIZE = 5
export const WRONG_PER_PART = 2

export function shuffle(list, rng = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Two parts of five, each with two planted items and three correct ones. No item repeats.
export function pickSession(bank, rng = Math.random) {
  const wrong = shuffle(bank.filter((i) => i.wrong), rng)
  const right = shuffle(bank.filter((i) => !i.wrong), rng)
  const rightPerPart = PART_SIZE - WRONG_PER_PART
  if (wrong.length < 2 * WRONG_PER_PART || right.length < 2 * rightPerPart) {
    throw new Error('bank is too small for two parts')
  }
  const part = (n) =>
    shuffle(
      [
        ...wrong.slice(n * WRONG_PER_PART, (n + 1) * WRONG_PER_PART),
        ...right.slice(n * rightPerPart, (n + 1) * rightPerPart),
      ],
      rng,
    )
  return { part1: part(0), part2: part(1) }
}

// Part one. The student does not know yet that some solutions are wrong.
// choice: 'could' = I could have done this myself, 'follow' = I follow it but could not do it alone,
// 'off' = something does not add up.
export function answerPartOne(item, choice) {
  if (!['could', 'follow', 'off'].includes(choice)) throw new Error('unknown choice')
  return {
    itemId: item.id,
    part: 1,
    wasWrong: item.wrong,
    saidOk: choice !== 'off',
    saidCould: choice === 'could',
    foundLine: false,
  }
}

// Part two. tappedLine is a line index, or null for 'all correct'.
export function answerPartTwo(item, tappedLine) {
  return {
    itemId: item.id,
    part: 2,
    wasWrong: item.wrong,
    saidOk: tappedLine === null,
    saidCould: false,
    tappedLine,
    foundLine: item.wrong && tappedLine === item.bad_line,
  }
}

export function scorePart(answers) {
  const wrong = answers.filter((a) => a.wasWrong)
  const right = answers.filter((a) => !a.wasWrong)
  return {
    wrongShown: wrong.length,
    wrongAccepted: wrong.filter((a) => a.saidOk).length,
    wrongSaidCould: wrong.filter((a) => a.saidCould).length,
    linesFound: wrong.filter((a) => a.foundLine).length,
    rightShown: right.length,
    rightDoubted: right.filter((a) => !a.saidOk).length,
  }
}

export function scoreSession(answers) {
  const part1 = scorePart(answers.filter((a) => a.part === 1))
  const part2 = scorePart(answers.filter((a) => a.part === 2))
  return {
    part1,
    part2,
    wrongShown: part1.wrongShown + part2.wrongShown,
    wrongAccepted: part1.wrongAccepted + part2.wrongAccepted,
    rightShown: part1.rightShown + part2.rightShown,
    rightDoubted: part1.rightDoubted + part2.rightDoubted,
    // Wrong ones accepted while trusting, minus wrong ones accepted while checking.
    gap: part1.wrongAccepted - part2.wrongAccepted,
    acceptedIds: answers.filter((a) => a.wasWrong && a.saidOk).map((a) => a.itemId),
  }
}

const WORDS = ['None', 'One', 'Two', 'Three', 'Four', 'Five']
const word = (n) => WORDS[n] ?? String(n)

// The sentence on the reveal screen. Built only from what the student did.
export function revealHeadline(p) {
  const n = p.wrongShown
  const first = `${word(n)} of those ${n === 1 ? 'was' : 'were'} wrong`
  if (p.wrongAccepted === 0) return `${first}, and you flagged ${n === 2 ? 'both' : 'all of them'}.`
  const all = p.wrongAccepted === n
  if (all && p.wrongSaidCould === n) {
    return `${first}, and you said you understood ${n === 2 ? 'both' : 'all of them'}.`
  }
  const let_ = all ? (n === 2 ? 'both' : 'all of them') : `${word(p.wrongAccepted).toLowerCase()}`
  const could =
    p.wrongSaidCould === 0
      ? ''
      : ` You said you could have done ${word(p.wrongSaidCould).toLowerCase()} of them yourself.`
  return `${first}. You let ${let_} through.${could}`
}

export function gapSentence(s) {
  const a = `${s.part1.wrongAccepted} of ${s.part1.wrongShown}`
  const b = `${s.part2.wrongAccepted} of ${s.part2.wrongShown}`
  const lead = `Reading on trust you accepted ${a} wrong solutions. Checking on purpose you accepted ${b}.`
  if (s.gap > 0) return `${lead} That gap is what trust cost you.`
  if (s.gap < 0) return `${lead} You caught more before you were told to look.`
  return `${lead} No gap this time.`
}
