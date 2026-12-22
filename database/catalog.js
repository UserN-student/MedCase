function saveDisease(db, data, id) {
  const values = [
    data.name,
    data.category,
    data.description,
    data.explanation,
    data.source,
  ]
  if (id) {
    db.prepare(
      'UPDATE diseases SET name=?,category=?,description=?,explanation=?,source=? WHERE id=?',
    ).run(...values, id)
    db.prepare('DELETE FROM disease_symptoms WHERE disease_id=?').run(id)
  } else
    id = db
      .prepare(
        'INSERT INTO diseases(name,category,description,explanation,source) VALUES(?,?,?,?,?)',
      )
      .run(...values).lastInsertRowid
  for (const name of data.symptoms) {
    db.prepare('INSERT OR IGNORE INTO symptoms(name) VALUES(?)').run(name)
    db.prepare(
      'INSERT INTO disease_symptoms SELECT ?,id FROM symptoms WHERE name=?',
    ).run(id, name)
  }
  return id
}
function migrate(db) {
  if (
    !db
      .prepare('PRAGMA table_info(clinical_cases)')
      .all()
      .some((c) => c.name === 'archived')
  )
    db.exec(
      'ALTER TABLE clinical_cases ADD COLUMN archived INTEGER NOT NULL DEFAULT 0',
    )
  if (
    !db
      .prepare('PRAGMA table_info(clinical_cases)')
      .all()
      .some((c) => c.name === 'difficulty')
  )
    db.exec(
      "ALTER TABLE clinical_cases ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'Средний'",
    )
  if (!db.prepare('SELECT 1 FROM diseases').get())
    for (const row of require('./catalog.json')) saveDisease(db, row)
}
module.exports = { saveDisease, migrate }
