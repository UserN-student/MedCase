const bcrypt = require('bcryptjs')
module.exports = function seed(db, addOptions) {
  if (db.prepare('SELECT 1 FROM users').get()) return
  const user = db.prepare(
    'INSERT INTO users(full_name,username,password_hash,role) VALUES(?,?,?,?)',
  )
  const teacher = user.run(
    'Анна Орлова',
    'teacher',
    bcrypt.hashSync('Teacher123', 10),
    'teacher',
  ).lastInsertRowid
  user.run(
    'Иван Соколов',
    'student',
    bcrypt.hashSync('Student123', 10),
    'student',
  )
  const diagnoses = ['Мигрень', 'Бронхиальная астма', 'Поллиноз', 'Отит']
  const examples = [
    [
      'Приступы головной боли',
      'Неврология',
      28,
      'Женский',
      'Эпизоды повторяются несколько месяцев и длятся по 8 часов.',
      'Боль с одной стороны головы, тошнота',
      'Пульсация, чувствительность к свету и звукам',
      'Мигрень лучше всего объясняет повторяющиеся приступы односторонней пульсирующей боли с тошнотой и светобоязнью.',
    ],
    [
      'Кашель после пробежки',
      'Пульмонология',
      21,
      'Мужской',
      'Эпизоды возникают после нагрузки и ночью.',
      'Одышка, стеснение в груди',
      'Свистящее дыхание, сухой кашель',
      'Для астмы характерна изменчивость симптомов с эпизодами свистящего дыхания и одышки после нагрузки.',
    ],
    [
      'Весенние жалобы',
      'Аллергология',
      35,
      'Женский',
      'Каждую весну после прогулок состояние ухудшается.',
      'Зуд в носу и глазах',
      'Чихание, слезотечение, прозрачные выделения из носа',
      'Сезонность в сочетании с зудом глаз и чиханием указывает на реакцию на пыльцу.',
    ],
  ]
  examples.forEach(([title, ...fields], i) => {
    const result = db
      .prepare(
        `INSERT INTO clinical_cases(teacher_id,title,category,patient_age,patient_gender,description,complaints,symptoms,explanation,is_published)
 VALUES(?,?,?,?,?,?,?,?,?,1)`,
      )
      .run(teacher, 'Учебный пример · ' + title, ...fields)
    addOptions(result.lastInsertRowid, diagnoses, i)
  })
}
