const router = require('express').Router()
const { db, transaction, addOptions } = require('../database/db')
const auth = require('../middleware/auth')
const teacher = auth('teacher')
const locked = 'EXISTS(SELECT 1 FROM attempts WHERE case_id=c.id) AS locked'
router.get('/', auth(), (req, res) => {
  const { role, id } = req.user
  res.json(
    role === 'teacher'
      ? db
          .prepare(
            `SELECT c.*, ${locked} FROM clinical_cases c WHERE archived=0 AND teacher_id=? ORDER BY id DESC`,
          )
          .all(id)
      : db
          .prepare(
            'SELECT id,title,category,difficulty,published_at FROM clinical_cases WHERE archived=0 AND is_published=1 ORDER BY published_at DESC,id DESC',
          )
          .all(),
  )
})
router.param('id', (req, res, next, id) => {
  if (!req.session.user)
    return res.status(401).json({ error: 'Войдите в систему' })
  const { role, id: userId } = req.session.user
  const row = db
    .prepare(
      `SELECT c.*, ${locked} FROM clinical_cases c WHERE archived=0 AND id=?`,
    )
    .get(id)
  if (
    !row ||
    (role === 'teacher' ? row.teacher_id !== userId : !row.is_published)
  )
    return res.status(404).json({ error: 'Задача недоступна' })
  req.task = row
  next()
})
router.get('/:id', auth(), (req, res) => {
  const task = req.task
  const student = req.user.role === 'student'
  if (student) delete task.explanation
  task.options = db
    .prepare(
      'SELECT id,option_text' +
        (student ? '' : ',is_correct') +
        ' FROM case_options WHERE case_id=? ORDER BY id',
    )
    .all(task.id)
  res.json(task)
})
function editable(req, res, next) {
  if (req.task.locked)
    return res
      .status(409)
      .json({ error: 'Есть попытки. Можно изменить только публикацию.' })
  next()
}
const fields = [
  'difficulty',
  'title',
  'category',
  'patient_age',
  'patient_gender',
  'description',
  'complaints',
  'symptoms',
  'examination_results',
  'explanation',
  'is_published',
]
function save(req, res) {
  const data = req.body
  const { options, correct, patient_age, patient_gender, is_published } = data
  const validText = (v) => typeof v === 'string' && v.trim() && v.length <= 2000
  data.title ??= ''
  if (typeof data.title !== 'string' || data.title.length > 2000)
    return res.status(400).json({ error: 'Проверьте название' })
  data.title = data.title.trim() || req.task?.title || ''
  data.difficulty ??= 'Средний'
  data.examination_results ??= ''
  if (
    !require('./generator').levels.includes(data.difficulty) ||
    !['description', 'complaints'].every(
      (k) => typeof data[k] === 'string' && data[k].length <= 2000,
    ) ||
    !fields
      .filter(
        (k) =>
          ![
            'title',
            'description',
            'complaints',
            'patient_gender',
            'patient_age',
            'is_published',
            'examination_results',
          ].includes(k),
      )
      .every((k) => validText(data[k])) ||
    typeof data.examination_results !== 'string' ||
    data.examination_results.length > 2000 ||
    !Number.isInteger(patient_age) ||
    patient_age < -1 ||
    patient_age > 120 ||
    !['', 'Мужской', 'Женский'].includes(patient_gender) ||
    typeof is_published !== 'boolean' ||
    !Array.isArray(options) ||
    options.length !== 4 ||
    !options.every(validText) ||
    new Set(options.map((v) => v.trim().toLowerCase())).size !== 4 ||
    ![0, 1, 2, 3].includes(correct)
  )
    return res.status(400).json({
      error:
        'Проверьте поля и укажите четыре разных диагноза с одним верным ответом.',
    })
  data.is_published = Number(is_published)
  const values = fields.map((k) => data[k])
  const id = transaction(() => {
    let id = req.task?.id
    if (id) {
      db.prepare(
        `UPDATE clinical_cases SET ${fields.map((k) => k + '=?').join(',')},updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      ).run(...values, id)
      db.prepare('DELETE FROM case_options WHERE case_id=?').run(id)
    } else {
      id = db
        .prepare(
          `INSERT INTO clinical_cases(teacher_id,${fields.join(',')}) VALUES(?,${fields.map(() => '?').join(',')})`,
        )
        .run(req.user.id, ...values).lastInsertRowid
    }
    addOptions(id, options, correct)
    return id
  })
  res.json({ id })
}
router.post('/', teacher, save)
router.put('/:id', teacher, editable, save)
router.patch('/:id', teacher, (req, res) => {
  const value = req.body.is_published
  if (typeof value !== 'boolean')
    return res.status(400).json({ error: 'Некорректный статус' })
  db.prepare(
    'UPDATE clinical_cases SET is_published=?,updated_at=CURRENT_TIMESTAMP WHERE id=?',
  ).run(Number(value), req.task.id)
  res.json({})
})
router.delete('/:id', teacher, editable, (req, res) => {
  db.prepare('DELETE FROM clinical_cases WHERE id=?').run(req.task.id)
  res.json({})
})
module.exports = router
