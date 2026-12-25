// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { spawnPieces } from './scene.js'

// jsdom has no layout, so the two boxes are given by hand: a block 400px high, and a bar standing over its lower part
function page(barTop) {
  document.body.innerHTML = '<main class="scene"><section></section><div class="dock"></div></main>'
  const host = document.querySelector('section')
  Object.defineProperties(host, { clientWidth: { value: 300 }, clientHeight: { value: 400 } })
  host.getBoundingClientRect = () => ({ left: 0, top: 100 })
  const bar = document.querySelector('.dock')
  bar.getBoundingClientRect = () => ({ top: barTop })
  const specs = [{ text: '\u2212', x: 50, y: 90, w: 0, h: 30 }]
  return { bar, made: spawnPieces(host, specs, { fontSize: 20, still: true, onSeat() {}, gap: () => specs[0], label: 'Fix' }) }
}
const y = () => Number(document.querySelector('.piece').style.transform.match(/, ([-\d.]+)px\)/)[1])

it('what fell lies on the floor of the block when the bar is under it', () => {
  page(500)
  expect(y()).toBe(400 - 30 - 3)
})

it('in a short window it lies on the button bar, and stays on it when the page scrolls', () => {
  const { bar, made } = page(380)
  expect(y()).toBe(380 - 100 - 30 - 3)
  bar.getBoundingClientRect = () => ({ top: 450 })
  window.dispatchEvent(new Event('scroll'))
  expect(y()).toBe(450 - 100 - 30 - 3)
  made.destroy()
})
