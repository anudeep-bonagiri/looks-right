// The bank as problems, not solutions. Every problem has a right version and a wrong one, and the two are
// the same down to the line with the slip. The right version is the lines above the slip, then the corrected
// lines. scripts/checker.py builds it the same way and checks both.
import first from './data/bank.json' with { type: 'json' }
import more from './data/more.json' with { type: 'json' }

const rightVersion = (item, id) => ({
  id,
  kind: item.kind,
  prompt: item.prompt,
  wrong: false,
  lines: [
    ...item.lines.slice(0, item.bad_line),
    { math: item.fix, note: item.fix_note ?? item.lines[item.bad_line].note },
    ...item.fixed_lines.slice(1),
  ],
})

const wrongTwin = Object.fromEntries(more.filter((i) => i.twin_of).map((i) => [i.twin_of, i]))
const pair = (item) =>
  item.wrong
    ? { id: item.id, wrong: item, right: rightVersion(item, `${item.id}r`) }
    : { id: item.id, wrong: wrongTwin[item.id], right: item }

// The first 16 are the solutions in the video. The other 48 problems came from the chatbot test,
// each with a wrong line a chatbot wrote for it.
export const firstSixteen = first
export const fromChatbots = more.filter((i) => i.from)
export const wrongTwins = Object.values(wrongTwin)
export const problems = [...first, ...fromChatbots].map(pair)
export const byId = Object.fromEntries(
  problems.flatMap((p) => [p.right, p.wrong].map((s) => [s.id, { ...s, problem: p.id }])),
)
export const solutions = Object.values(byId)
