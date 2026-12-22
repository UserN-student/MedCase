// Однократный импорт по явной команде. Сервер этот файл не подключает.
const { db, transaction, addOptions } = require('./db')
const examples = [
  [
    'Почему пропал голос?',
    'Лёгкий',
    'Ларингит',
    ['Мигрень', 'Ларингит', 'Аппендицит', 'Поллиноз'],
  ],
  [
    'Недомогание началось внезапно',
    'Средний',
    'Грипп',
    ['Грипп', 'Бронхит', 'Простуда', 'Синусит'],
  ],
  [
    'Боль при глотании',
    'Сложный',
    'Тонзиллит',
    ['Скарлатина', 'Ларингит', 'Инфекционный мононуклеоз', 'Тонзиллит'],
  ],
]
transaction(() => {
  const teacher = db
    .prepare("SELECT id FROM users WHERE username='teacher' AND role='teacher'")
    .get()
  if (!teacher) throw Error('Нет демонстрационного преподавателя')
  const archive = db.prepare(
    'UPDATE clinical_cases SET archived=1,is_published=0 WHERE teacher_id=? AND id=? AND title=? AND created_at=updated_at',
  )
  ;[
    'Приступы головной боли',
    'Кашель после пробежки',
    'Весенние жалобы',
  ].forEach((title, i) =>
    archive.run(teacher.id, i + 1, 'Учебный пример · ' + title),
  )
  for (const [title, level, name, options] of examples) {
    if (
      db
        .prepare('SELECT id FROM clinical_cases WHERE teacher_id=? AND title=?')
        .get(teacher.id, title)
    )
      continue
    const d = require('./catalog.json').find((row) => row.name === name)
    const result = db
      .prepare(
        `INSERT INTO clinical_cases(teacher_id,title,difficulty,category,patient_age,patient_gender,description,complaints,symptoms,explanation,is_published)
 VALUES(?,?,?,'Клиническая практика',-1,'','','',?,?,1)`,
      )
      .run(teacher.id, title, level, d.symptoms.join('\n'), d.explanation)
    addOptions(result.lastInsertRowid, options, options.indexOf(name))
  }
})
db.close()
