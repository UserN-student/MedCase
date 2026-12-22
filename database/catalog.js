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
      .some((c) => c.name === 'published_at')
  )
    db.exec('ALTER TABLE clinical_cases ADD COLUMN published_at TEXT')
  db.exec(`
 CREATE TABLE IF NOT EXISTS task_numbers(number INTEGER PRIMARY KEY AUTOINCREMENT);
 CREATE TRIGGER IF NOT EXISTS number_new_task AFTER INSERT ON clinical_cases
 BEGIN
   INSERT INTO task_numbers(number) VALUES(NULL);
   UPDATE clinical_cases SET
     title=CASE WHEN trim(NEW.title)='' THEN 'Задание №' || last_insert_rowid() ELSE NEW.title END,
     published_at=CASE WHEN NEW.is_published=1 THEN CURRENT_TIMESTAMP END
   WHERE id=NEW.id;
 END;
 CREATE TRIGGER IF NOT EXISTS publish_task AFTER UPDATE OF is_published ON clinical_cases
 WHEN OLD.is_published=0 AND NEW.is_published=1
 BEGIN
   UPDATE clinical_cases SET published_at=CURRENT_TIMESTAMP WHERE id=NEW.id;
 END;
 `)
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
  if (db.prepare('PRAGMA user_version').get().user_version < 1) {
    const rows = require('./catalog.json')
    const existing = db.prepare('SELECT name,source FROM diseases').all()
    const names = new Set(existing.map((d) => d.name.trim().toLowerCase()))
    const sources = new Set(existing.map((d) => d.source))
    for (const row of rows) {
      if (!names.has(row.name.toLowerCase()) && !sources.has(row.source))
        saveDisease(db, row)
    }
    db.exec('PRAGMA user_version=1')
  }
}
module.exports = { saveDisease, migrate }
