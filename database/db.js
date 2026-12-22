const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(process.env.DB_FILE || __dirname + '/med.sqlite')
db.exec(require('fs').readFileSync(__dirname + '/schema.sql', 'utf8'))
function transaction(action) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = action()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
function addOptions(id, options, correct) {
  const insert = db.prepare(
    'INSERT INTO case_options(case_id,option_text,is_correct) VALUES(?,?,?)',
  )
  options.forEach((value, i) => insert.run(id, value, Number(i === correct)))
}
transaction(() => require('./seed')(db, addOptions))
module.exports = { db, transaction, addOptions }
transaction(() => require('./catalog').migrate(db))
