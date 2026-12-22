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
const averages = levels.map((level) => {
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
      for (const id of previous) sum += compare(d, all[id]).score
    }
  }
  return sum / (300 * all.length)
})
console.log(names.size, averages)
assert(averages[0] < averages[1] && averages[1] < averages[2])
