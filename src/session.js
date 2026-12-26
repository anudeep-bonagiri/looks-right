// Pure logic for one sitting: which items are shown, and what the answers add up to.
// No network, no storage. Everything here is covered by src/session.test.js.

export const PART_SIZE = 5

export function shuffle(list, rng = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// A coin flip for each solution: true is a wrong one. So five can hold no wrong one, or five, and what the
// others turned out to be says nothing about the next. `some` flips again when all five come up right:
// part one has to have something to show, and there the student has not been told that any are wrong.
export function flipCoins(rng, some = false) {
  let flips
  do flips = Array.from({ length: PART_SIZE }, () => rng() < 0.5)
  while (some && !flips.includes(true))
  return flips
}
const deal = (five, flips) => five.map((problem, i) => (flips[i] ? problem.wrong : problem.right))

// Two parts of five problems. No problem comes twice, in either version.
export function pickSession(problems, rng = Math.random) {
  if (problems.length < 2 * PART_SIZE) throw new Error('bank is too small for two parts')
  const mixed = shuffle(problems, rng)
  return {
    part1: deal(mixed.slice(0, PART_SIZE), flipCoins(rng, true)),
    part2: deal(mixed.slice(PART_SIZE, 2 * PART_SIZE), flipCoins(rng)),
  }
}

// ?seed=10: the ten solutions in the video, in the same order.
export const VIDEO = { part1: ['q14', 'q02', 'q05', 'q06', 'q04'], part2: ['q16', 'q11', 'q08', 'q15', 'q09'] }

// Five more once the sitting is over. Problems this student has not seen come first.
export function pickMore(problems, seenIds, rng = Math.random) {
  const seen = new Set(seenIds)
  const mixed = shuffle(problems, rng)
  const five = shuffle([...mixed.filter((p) => !seen.has(p.id)), ...mixed.filter((p) => seen.has(p.id))].slice(0, PART_SIZE), rng)
  return { items: deal(five, flipCoins(rng)), repeats: five.filter((p) => seen.has(p.id)).length }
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

const WORD = ['none', 'one', 'two', 'three', 'four', 'five']
const allOf = (n) => (n === 1 ? 'it' : n === 2 ? 'both' : `all ${WORD[n]}`)
const list = (parts) => (parts.length < 3 ? parts.join(' and ') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`)

// The sentence on the reveal screen. Built only from what the student said.
export function revealHeadline({ wrongShown: n, wrongAccepted: could, wrongUnsure: unsure }) {
  const first = n === 1 ? 'One of those was wrong' : n === PART_SIZE ? 'All five of those were wrong' : `${WORD[n][0].toUpperCase()}${WORD[n].slice(1)} of those were wrong`
  const flagged = n - could - unsure
  if (could === n) return `${first}, and you said you could do ${allOf(n)}.`
  if (unsure === n) return `${first}. You said ${NOT_YET} to ${allOf(n)}.`
  if (flagged === n) return `${first}, and you flagged ${allOf(n)}.`
  if (n === 2) {
    if (could && unsure) return `${first}. You said you could do one, and ${NOT_YET} to the other.`
    if (could) return `${first}. You said you could do one and flagged the other.`
    return `${first}. You flagged one and said ${NOT_YET} to the other.`
  }
  return `${first}. You ${list([
    could && `said you could do ${WORD[could]}`,
    flagged && `flagged ${WORD[flagged]}`,
    unsure && `said ${NOT_YET} to ${WORD[unsure]}`,
  ].filter(Boolean))}.`
}

const wrongOnes = (n) => (n === 1 ? 'wrong one' : 'wrong ones')
const rightOnes = (n) => (n === 1 ? 'right one' : 'right ones')

// The comparison on the result screen. Tapping any line stops a wrong one from counting as accepted,
// so the second half says how many exact lines were found and what it cost in right ones.
// A part can have no wrong one, or no right one. Then it says so, and never "0 of 0".
export function resultSentence({ part1, part2 }) {
  const before =
    `Before you knew, you accepted ${part1.wrongAccepted} of ${part1.wrongShown} ${wrongOnes(part1.wrongShown)}` +
    (part1.wrongUnsure ? ` and said ${NOT_YET} to ${part1.wrongUnsure}. ` : '. ')
  if (!part2.wrongShown) return `${before}Once you knew, none of the five were wrong, and you doubted ${part2.rightDoubted || 'none'} of them.`
  if (!part2.rightShown) return `${before}Once you knew, all five were wrong, and you found the wrong line in ${part2.linesFound}.`
  return (
    before +
    `Once you knew, you found the wrong line in ${part2.linesFound} of ${part2.wrongShown} ` +
    `and doubted ${part2.rightDoubted} of ${part2.rightShown} ${rightOnes(part2.rightShown)}.`
  )
}

export function moreSentence({ wrongShown, wrongAccepted, linesFound, rightDoubted }) {
  if (!wrongShown) return `None of these five were wrong. You doubted ${rightDoubted || 'none'} of them.`
  if (wrongShown === 1) {
    return linesFound ? 'One was wrong, and you found the line.' : wrongAccepted ? 'One was wrong, and you let it through.' : 'One was wrong. You tapped a different line.'
  }
  const elsewhere = wrongShown - wrongAccepted - linesFound
  return (
    `Of the ${wrongShown} wrong ones, you found the line in ${linesFound} and let ${wrongAccepted} through.` +
    (elsewhere ? ` In ${elsewhere} you tapped a different line.` : '')
  )
}

// The two big numbers. A count out of nothing is not a score, so it is said in words.
export function bigNumbers(answers) {
  const more = answers.filter((a) => a.part === 3)
  const s = more.length ? scorePart(more) : scoreSession(answers)
  const five = more.length ? 'of these five were' : 'of the ten were'
  return [
    !s.wrongShown
      ? ['None', `${five} wrong`]
      : more.length
        ? [`${s.linesFound} of ${s.wrongShown}`, `wrong ${s.wrongShown === 1 ? 'line' : 'lines'} found`]
        : [`${s.wrongAccepted} of ${s.wrongShown}`, `${wrongOnes(s.wrongShown)} accepted`],
    s.rightShown ? [`${s.rightDoubted} of ${s.rightShown}`, `${rightOnes(s.rightShown)} doubted`] : ['None', `${five} right, so none to doubt`],
  ]
}
