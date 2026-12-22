const $ = (s) => document.querySelector(s)
function report(error) {
  $('#error').hidden = false
  $('#error').textContent = error.message
}
window.addEventListener('unhandledrejection', (event) => {
  event.preventDefault()
  report(event.reason)
})
async function api(path, body, method = body ? 'POST' : 'GET') {
  $('#error').hidden = true
  const response = await fetch('/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (response.status === 401 && path !== 'login') location.replace('/')
  const data = await response.json()
  if (!response.ok) throw Error(data.error)
  return data
}
if ($('#login'))
  $('#login').onsubmit = async (event) => {
    event.preventDefault()
    const user = await api(
      'login',
      Object.fromEntries(new FormData(event.target)),
    )
    location.replace('/' + user.role + '.html')
  }
async function start(role, show) {
  const user = await api('me')
  if (user.role !== role) return location.replace('/' + user.role + '.html')
  $('#name').textContent = user.full_name
  $('#logout').onclick = async () => {
    await api('logout', {})
    location.replace('/')
  }
  show()
}
$('#error').onclick = () => ($('#error').hidden = true)
