const router = require('express').Router()
const { db, transaction } = require('../database/db')
const { saveDisease } = require('../database/catalog')
const { matches, generate, levels } = require('./generator')
router.use(require('../middleware/auth')('teacher'))
function catalog() {
  const diseases = db.prepare('SELECT * FROM diseases ORDER BY name').all()
  const symptoms = db.prepare('SELECT * FROM symptoms ORDER BY name').all()
  const links = db.prepare(
    'SELECT symptom_id FROM disease_symptoms WHERE disease_id=?',
  )
  for (const d of diseases)
    d.symptoms = links.all(d.id).map((row) => row.symptom_id)
  return { diseases, symptoms }
}
router.get('/', (req, res) => res.json(catalog()))
router.post('/', (req, res) => {
  const data = req.body
  const valid = (s, max) => typeof s === 'string' && s.trim() && s.length <= max
  if (
    !valid(data.name, 120) ||
    !valid(data.category, 100) ||
    !valid(data.description, 2000) ||
    !valid(data.explanation, 2000) ||
    !valid(data.source, 500) ||
    !Array.isArray(data.symptoms) ||
    !data.symptoms.length ||
    data.symptoms.length > 30 ||
    !data.symptoms.every((s) => valid(s, 60))
  )
    return res
      .status(400)
      .json({
        error:
          'Заполните все поля и укажите от 1 до 30 симптомов (до 60 символов каждый).',
      })
  if (
    data.id !== undefined &&
    (!Number.isSafeInteger(data.id) ||
      !db.prepare('SELECT id FROM diseases WHERE id=?').get(data.id))
  )
    return res.status(404).json({ error: 'Запись не найдена' })
  data.name = data.name.trim()
  if (
    db
      .prepare('SELECT id,name FROM diseases')
      .all()
      .some(
        (d) =>
          d.id !== data.id && d.name.toLowerCase() === data.name.toLowerCase(),
      )
  )
    return res.status(409).json({ error: 'Такое заболевание уже есть' })
  data.symptoms = [...new Set(data.symptoms.map((s) => s.trim().toLowerCase()))]
  res.json({ id: transaction(() => saveDisease(db, data, data.id)) })
})
router.post('/compare', (req, res) => {
  const { diseases, symptoms } = catalog()
  const { id, difficulty, previous } = req.body
  const target = diseases.find((d) => d.id === id)
  if (!target) return res.status(404).json({ error: 'Выберите заболевание' })
  if (!difficulty) return res.json(matches(target, diseases))
  if (!levels.includes(difficulty) || !Array.isArray(previous))
    return res.status(400).json({ error: 'Проверьте параметры генерации' })
  const result = generate(target, diseases, difficulty, previous)
  if (!result)
    return res
      .status(409)
      .json({ error: 'Недостаточно различимых диагнозов для генерации' })
  res.json({
    ...result,
    difficulty,
    title: 'Клиническая задача № ' + Date.now().toString().slice(-6),
    category: 'Клиническая практика',
    symptoms: target.symptoms
      .map((id) => symptoms.find((s) => s.id === id).name)
      .join('\n'),
    explanation: target.name + '. ' + target.explanation,
  })
})
module.exports = router
