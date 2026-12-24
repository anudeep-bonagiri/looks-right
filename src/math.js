// Turns the checked text of a line into what the student sees. Display only.
const SUP = { 2: '\u00b2', 3: '\u00b3' }

export function pretty(text) {
  return text
    .replace(/\^([23])/g, (_, d) => SUP[d])
    .replace(/<=/g, '\u2264')
    .replace(/>=/g, '\u2265')
    .replace(/-/g, '\u2212')
}
