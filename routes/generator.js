function compare(a, b) {
  const left = new Set(a.symptoms),
    right = new Set(b.symptoms)
  const common = a.symptoms.filter((id) => right.has(id))
  const onlyLeft = a.symptoms.filter((id) => !right.has(id))
  const onlyRight = b.symptoms.filter((id) => !left.has(id))
  return {
    id: b.id,
    name: b.name,
    common,
    onlyLeft,
    onlyRight,
    score: common.length / (left.size + onlyRight.length),
  }
}
function matches(target, all) {
  return all
    .filter((d) => d.id !== target.id)
    .map((d) => compare(target, d))
    .sort((a, b) => b.score - a.score)
}
const levels = ['Лёгкий', 'Средний', 'Сложный']
function generate(target, all, level, previous = []) {
  const index = levels.indexOf(level)
  const candidates = matches(target, all).filter(
    (x) =>
      x.onlyLeft.length &&
      x.onlyRight.length &&
      ![target.name, x.name].every((n) =>
        ['Пищевое отравление', 'Норовирусная инфекция'].includes(n),
      ),
  )
  const ideal = [0, 0.25, 1][index]
  const distance = (x) => Math.abs(x.score - ideal)
  const suitable = candidates.filter((x) =>
    index === 0
      ? x.score < 0.15
      : index === 1
        ? x.score >= 0.15 && x.score < 0.35
        : x.score >= 0.35,
  )
  const fallback = suitable.length < 3
  const pool = fallback
    ? candidates.sort((a, b) => distance(a) - distance(b)).slice(0, 5)
    : suitable.slice()
  if (pool.length < 3) return null
  const chosen = []
  while (chosen.length < 3) {
    const weights = pool.map((x) =>
      Math.exp(-[10, 12, 16][index] * distance(x)),
    )
    let draw = Math.random() * weights.reduce((a, b) => a + b)
    const position = weights.findIndex((w) => (draw -= w) <= 0)
    chosen.push(pool.splice(position, 1)[0])
  }
  if (chosen.every((x) => previous.includes(x.id))) {
    const replacement =
      pool.find((x) => !previous.includes(x.id)) ||
      candidates.find((x) => !previous.includes(x.id))
    if (replacement) chosen[2] = replacement
  }
  const options = [target, ...chosen]
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return {
    options: options.map((x) => ({
      option_text: x.name,
      is_correct: x.id === target.id,
    })),
    previous: chosen.map((x) => x.id),
    fallback: fallback || chosen.some((x) => !suitable.includes(x)),
  }
}
module.exports = { compare, matches, generate, levels }
