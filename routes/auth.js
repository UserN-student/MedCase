const router = require('express').Router()
const { db } = require('../database/db')
const bcrypt = require('bcryptjs')
router.post('/login', async (req, res, next) => {
  const { username, password } = req.body
  const user =
    typeof username === 'string' &&
    db.prepare('SELECT * FROM users WHERE username=?').get(username.trim())
  if (
    !user ||
    typeof password !== 'string' ||
    !(await bcrypt.compare(password, user.password_hash))
  )
    return res.status(401).json({ error: 'Неверный логин или пароль' })
  req.session.regenerate((err) => {
    if (err) return next(err)
    const { id, full_name, role } = user
    req.session.user = { id, full_name, role }
    res.json(req.session.user)
  })
})
router.get('/me', require('../middleware/auth')(), (req, res) =>
  res.json(req.user),
)
router.post('/logout', (req, res, next) =>
  req.session.destroy((err) => (err ? next(err) : res.json({}))),
)
module.exports = router
