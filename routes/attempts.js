const router = require('express').Router()
const { db } = require('../database/db')
const auth = require('../middleware/auth')
router.post('/', auth('student'), (req, res) => {
  const { case_id, selected_option_id } = req.body
  const task =
    Number.isSafeInteger(case_id) &&
    db
      .prepare(
        'SELECT explanation FROM clinical_cases WHERE id=? AND is_published=1',
      )
      .get(case_id)
  if (!task) return res.status(404).json({ error: 'Задача недоступна' })
  const options = db
    .prepare('SELECT * FROM case_options WHERE case_id=?')
    .all(case_id)
  const selected = options.find((o) => o.id === selected_option_id)
  if (!selected)
    return res.status(400).json({ error: 'Выберите вариант этой задачи' })
  db.prepare(
    'INSERT INTO attempts(student_id,case_id,selected_option_id,is_correct) VALUES(?,?,?,?)',
  ).run(req.user.id, case_id, selected.id, selected.is_correct)
  res.json({
    correct: !!selected.is_correct,
    selected: selected.option_text,
    diagnosis: options.find((o) => o.is_correct).option_text,
    explanation: task.explanation,
  })
})
router.get('/', auth(), (req, res) => {
  const { role, id } = req.user
  const teacher = role === 'teacher'
  const rows = db
    .prepare(
      `SELECT c.title,u.full_name,a.is_correct,a.created_at,o.option_text
 FROM attempts a JOIN clinical_cases c ON c.id=a.case_id
 JOIN users u ON u.id=a.student_id JOIN case_options o ON o.id=a.selected_option_id
 WHERE ${teacher ? 'c.teacher_id' : 'a.student_id'}=? ORDER BY a.id DESC`,
    )
    .all(id)
  const published = teacher
    ? db
        .prepare(
          'SELECT count(*) AS total FROM clinical_cases WHERE teacher_id=? AND is_published=1',
        )
        .get(id).total
    : undefined
  res.json({ rows, published })
})
module.exports = router
