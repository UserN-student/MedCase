const bcrypt = require('bcryptjs')
module.exports = function seed(db) {
  if (db.prepare('SELECT 1 FROM users').get()) return
  const user = db.prepare(
    'INSERT INTO users(full_name,username,password_hash,role) VALUES(?,?,?,?)',
  )
  user.run(
    'Анна Орлова',
    'teacher',
    bcrypt.hashSync('Teacher123', 10),
    'teacher',
  )
  user.run(
    'Иван Соколов',
    'student',
    bcrypt.hashSync('Student123', 10),
    'student',
  )
}
