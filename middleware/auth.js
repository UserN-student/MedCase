module.exports = (role) => (req, res, next) => {
  const user = req.session.user
  if (!user) return res.status(401).json({ error: 'Войдите в систему' })
  if (role && role !== user.role)
    return res.status(403).json({ error: 'Нет доступа' })
  req.user = user
  next()
}
