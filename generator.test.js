const assert = require('node:assert/strict')
const { compare, generate, levels } = require('./routes/generator')
const names = new Map()
const all = require('./database/catalog.json').map((d, id) => ({
  ...d,
  id,
  symptoms: d.symptoms.map((s) => {
    if (!names.has(s)) names.set(s, names.size)
    return names.get(s)
  }),
}))
assert.equal(
  compare({ symptoms: [1, 2, 3, 4, 5] }, { symptoms: [1, 2, 3, 6, 7] }).score,
  3 / 7,
)
// Для цели [1,2,3] первые три альтернативы имеют сходство 0, четвёртая — 1/2.
const fixtures = [[1, 2, 3], [4], [5], [6], [1, 2, 7]].map((symptoms, id) => ({
  symptoms,
  id,
  name: String(id),
}))
const easy = (count, previous = []) =>
  generate(fixtures[0], fixtures.slice(0, count), levels[0], previous)
assert.equal(easy(3), null)
assert.equal(easy(4).fallback, false)
assert.equal(easy(4, [1, 2, 3]).fallback, false)
const swapped = easy(5, [1, 2, 3])
assert(swapped.previous.includes(4))
assert.equal(swapped.fallback, true)
assert.equal(generate(fixtures[0], fixtures, levels[2]).fallback, true)
for (const level of levels) {
  const counts = [0, 0]
  for (const d of all) {
    const first = generate(d, all, level)
    counts[Number(first.fallback)]++
  }
  console.log(level, { regular: counts[0], fallback: counts[1] })
}
const ranges = [
  (score) => score < 0.15,
  (score) => score >= 0.15 && score < 0.35,
  (score) => score >= 0.35,
]
const averages = levels.map((level, index) => {
  let sum = 0
  for (const d of all) {
    let previous = []
    for (let i = 0; i < 100; i++) {
      const result = generate(d, all, level, previous)
      assert.equal(new Set(result.options.map((x) => x.option_text)).size, 4)
      assert.equal(result.options.filter((x) => x.is_correct).length, 1)
      assert.equal(result.options.find((x) => x.is_correct).option_text, d.name)
      assert(result.previous.some((id) => !previous.includes(id)))
      previous = result.previous
      const scores = previous.map((id) => compare(d, all[id]).score)
      assert.equal(
        result.fallback,
        scores.some((score) => !ranges[index](score)),
      )
      for (const score of scores) sum += score
    }
  }
  return sum / (300 * all.length)
})
console.log(
  'Симптомов',
  names.size,
  'Генераций',
  all.length * 300,
  'Среднее сходство',
  averages,
)
assert(averages[0] < averages[1] && averages[1] < averages[2])
