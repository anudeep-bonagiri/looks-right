// Turns the checked text of a line into what the student sees. Display only.
const SUP = { 2: '\u00b2', 3: '\u00b3' }

export function pretty(text) {
  return text
    .replace(/\^([23])/g, (_, d) => SUP[d])
    .replace(/<=/g, '\u2264')
    .replace(/>=/g, '\u2265')
    .replace(/-/g, '\u2212')
}

// Maths inside a sentence stays on one line: "13 \u2265 11" is not broken after the sign.
export const glue = (text) => text.replace(/ ([\u2212+=\u2264\u2265<>]) /g, '\u00a0$1\u00a0')

// The same line in words, for a screen reader: "2(x + 3) = 5" on its own is read out with the brackets missing.
const WORDS = {
  '+': 'plus', '=': 'equals', '<': 'is less than', '>': 'is greater than',
  '<=': 'is less than or equal to', '>=': 'is greater than or equal to', '/': 'over', '^2': 'squared', '^3': 'cubed', or: 'or',
}
export function spoken(text) {
  const tokens = text.match(/\d+|x|\^\d|<=|>=|or|[-+=<>/()]/g) ?? []
  let out = ''
  tokens.forEach((t, i) => {
    const before = tokens[i - 1]
    const number = /^(\d+|x)$/.test(before ?? '')
    if (t === '(') out += number ? ' times, open bracket,' : before === ')' ? ', times, open bracket,' : ' open bracket,'
    else if (t === ')') out += ', close bracket'
    else {
      const word = t === '-' ? (number || before === ')' || /^\^/.test(before ?? '') ? 'minus' : 'negative') : (WORDS[t] ?? t)
      const pause = t === 'or' || (before === ')' && !out.endsWith(',')) || (/^\^/.test(before ?? '') && tokens[i - 2] === ')')
      out += `${pause ? ',' : ''} ${word}`
    }
  })
  return out.trim()
}

const RELS = new Set(['=', '\u2264', '\u2265', '<', '>'])

// One line as the three columns of a worked solution: left side, relation sign, right side.
// `at` is where the right side starts in the full token list, so a token keeps one index.
// An expression has no relation of its own, so every line after the first is set as "= ...".
export function columns(text, kind, lineIndex) {
  const tokens = pretty(text).split(' ')
  if (kind !== 'solve') return { tokens, lhs: 0, rel: lineIndex > 0 ? '=' : '', at: 0 }
  const k = tokens.findIndex((t) => RELS.has(t))
  return { tokens, lhs: k, rel: null, relAt: k, at: k + 1 }
}

// Which tokens of the bad line are not in the fix (out), and which tokens of the fix
// the bad line never had (missing, with the place in the bad line where they belong).
export function slipDiff(badText, fixText) {
  const a = pretty(badText).split(' ')
  const b = pretty(fixText).split(' ')
  if (a.length === b.length) {
    const out = a.map((t, i) => (t === b[i] ? -1 : i)).filter((i) => i >= 0)
    return { out, missing: out.map((i) => ({ at: i, text: b[i] })) }
  }
  const lcs = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    }
  }
  const out = []
  const missing = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++
      j++
    } else if (j < b.length && (i === a.length || lcs[i][j + 1] >= lcs[i + 1][j])) {
      missing.push({ at: i, text: b[j] })
      j++
    } else {
      out.push(i)
      i++
    }
  }
  return { out, missing }
}
