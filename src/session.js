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

// Five more once the sitting is over. Solutions this student has not seen come first.
export function pickMore(bank, seenIds, rng = Math.random) {
  const seen = new Set(seenIds)
  const take = (list, n) => {
    const mixed = shuffle(list, rng)
    return [...mixed.filter((i) => !seen.has(i.id)), ...mixed.filter((i) => seen.has(i.id))].slice(0, n)
  }
  const items = shuffle(
    [
      ...take(bank.filter((i) => i.wrong), WRONG_PER_PART),
      ...take(bank.filter((i) => !i.wrong), PART_SIZE - WRONG_PER_PART),
    ],
    rng,
  )
  return { items, repeats: items.filter((i) => seen.has(i.id)).length }
}

// Part one. The student does not know yet that some solutions are wrong.
// 'could' = I could do this, 'follow' = not yet, 'off' = something's off.
// "Not yet" is neither trust nor doubt, so it is counted on its own.
const PART_ONE = { could: 'accept', follow: 'unsure', off: 'doubt' }
export function answerPartOne(item, choice) {
  if (!PART_ONE[choice]) throw new Error('unknown choice')
  return { itemId: item.id, part: 1, wasWrong: item.wrong, said: PART_ONE[choice], foundLine: false }
}

// Part two, and the five more after it. tappedLine is a line index, or null for 'all correct'.
export function answerPartTwo(item, tappedLine, part = 2) {
  return {
    itemId: item.id,
    part,
    wasWrong: item.wrong,
    said: tappedLine === null ? 'accept' : 'doubt',
    tappedLine,
    foundLine: item.wrong && tappedLine === item.bad_line,
  }
}

export function scorePart(answers) {
  const count = (wasWrong, said) => answers.filter((a) => a.wasWrong === wasWrong && (!said || a.said === said)).length
  return {
    wrongShown: count(true),
    wrongAccepted: count(true, 'accept'),
    wrongUnsure: count(true, 'unsure'),
    linesFound: answers.filter((a) => a.foundLine).length,
    rightShown: count(false),
    rightDoubted: count(false, 'doubt'),
    rightUnsure: count(false, 'unsure'),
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
    acceptedIds: answers.filter((a) => a.wasWrong && a.said === 'accept').map((a) => a.itemId),
  }
}

const NOT_YET = '\u201cNot yet\u201d'

// The sentence on the reveal screen. Built only from what the student said. A part has two wrong ones.
export function revealHeadline({ wrongAccepted: could, wrongUnsure: unsure }) {
  const first = 'Two of those were wrong'
  if (could === 2) return `${first}, and you said you could do both.`
  if (unsure === 2) return `${first}. You said ${NOT_YET} to both.`
  if (could + unsure === 0) return `${first}, and you flagged both.`
  if (could && unsure) return `${first}. You said you could do one, and ${NOT_YET} to the other.`
  if (could) return `${first}. You said you could do one and flagged the other.`
  return `${first}. You flagged one and said ${NOT_YET} to the other.`
}

// The comparison on the result screen. Tapping any line stops a wrong one from counting as accepted,
// so the second half says how many exact lines were found and what it cost in right ones.
export function resultSentence({ part1, part2 }) {
  return (
    `Before you knew, you accepted ${part1.wrongAccepted} of ${part1.wrongShown} wrong ones` +
    (part1.wrongUnsure ? ` and said ${NOT_YET} to ${part1.wrongUnsure}. ` : '. ') +
    `Once you knew, you found the wrong line in ${part2.linesFound} of ${part2.wrongShown} ` +
    `and doubted ${part2.rightDoubted} of ${part2.rightShown} right ones.`
  )
}

export function moreSentence({ wrongShown, wrongAccepted, linesFound }) {
  const elsewhere = wrongShown - wrongAccepted - linesFound
  return (
    `Of the ${wrongShown} wrong ones, you found the line in ${linesFound} and let ${wrongAccepted} through.` +
    (elsewhere ? ` In ${elsewhere} you tapped a line that was fine.` : '')
  )
}
