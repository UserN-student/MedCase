const express = require('express')
const app = express()
app.use(express.json())
app.use(
  require('express-session')({
    secret:
      process.env.SESSION_SECRET ||
      require('crypto').randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'strict', maxAge: 28800000 },
  }),
)
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (
    req.method !== 'GET' &&
    (!req.is('application/json') || !req.body || typeof req.body !== 'object')
  )
    return res.status(400).json({ error: 'Ожидаются данные JSON' })
  next()
})
app.use('/api', require('./routes/auth'))
app.use('/api/cases', require('./routes/cases'))
app.use('/api/attempts', require('./routes/attempts'))
app.use('/api/catalog', require('./routes/catalog'))
app.use(express.static(__dirname + '/public'))
app.use((err, req, res, next) => {
  console.error(err.message)
  res.status(err.status || 500).json({
    error: err.status ? 'Проверьте формат и размер данных' : 'Ошибка сервера',
  })
})
app.listen(process.env.PORT || 3000, 'localhost', () =>
  console.log('Сервер запущен'),
)
