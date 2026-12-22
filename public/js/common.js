function element(parent, tag, text = '', className = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = className
  parent.append(node)
  return node
}
const view = $('#view')
function button(parent, text, action, style = 'secondary') {
  const node = element(parent, 'button', text, style)
  node.type = 'button'
  node.onclick = action
  return node
}
function page(title) {
  view.replaceChildren()
  document
    .querySelectorAll('nav button')
    .forEach((b) => b.classList.toggle('active', title === b.textContent))
  $('#error').hidden = true
  const header = element(view, 'header')
  element(header, 'h1', title)
  window.scrollTo(0, 0)
  return header
}
function publication(task) {
  if (!task.published_at) return task.is_published === 0 ? 'Черновик' : ''
  const date = new Date(
    task.published_at.replace(' ', 'T') + 'Z',
  ).toLocaleDateString('ru-RU')
  return task.is_published === 0
    ? 'Снято с публикации · ранее опубликовано ' + date
    : 'Опубликовано ' + date
}
function taskRow(task) {
  const row = element(view, 'section', '', 'taskRow')
  const info = element(row, 'div')
  element(info, 'h2', task.title)
  element(
    info,
    'small',
    [
      task.difficulty + ' уровень',
      publication(task),
      task.locked ? 'Есть попытки' : '',
    ]
      .filter(Boolean)
      .join(' · '),
  )
  return row
}
function card(task) {
  const box = element(view, 'section')
  element(box, 'small', task.category + ' · ' + task.difficulty)
  element(box, 'h2', task.title)
  return box
}
function symptomList(parent, text) {
  const items = text
    .split(/\r?\n|;\s+/)
    .map((item) => item.trim().replace(/^[•*–-]\s+/, ''))
    .filter(Boolean)
  const panel = element(parent, 'div', '', 'symptoms')
  element(panel, 'h3', 'Симптомы')
  const list = element(panel, 'ul')
  for (const item of items) element(list, 'li', item)
}
function patient(parent, t) {
  element(parent, 'small', t.category + ' · ' + t.difficulty)
  element(parent, 'h2', t.title)
  if (t.published_at) element(parent, 'p', publication(t))
  const details = []
  if (t.patient_gender) details.push('Пол · ' + t.patient_gender)
  if (t.patient_age >= 0) details.push('Возраст (лет) · ' + t.patient_age)
  if (details.length) element(parent, 'p', details.join(' / '))
  for (const [key, label] of Object.entries({
    description: 'Клиническая ситуация',
    complaints: 'Жалобы',
    symptoms: 'Симптомы',
    examination_results: 'Обследования',
  })) {
    if (key === 'symptoms' && t[key]) symptomList(parent, t[key])
    else if (t[key]) {
      element(parent, 'b', label)
      element(parent, 'p', t[key])
    }
  }
  element(parent, 'h3', 'Выберите диагноз')
}
function choice(parent, group, value, text, checked = false) {
  const label = element(parent, 'label', '', 'choice')
  const input = element(label, 'input')
  Object.assign(input, {
    type: 'radio',
    name: group,
    required: true,
    value,
    checked,
  })
  element(label, 'span', text)
  return input
}
$('#list').onclick = () => showList()
const isTeacher = location.pathname === '/teacher.html'
const historyTitle = isTeacher ? 'Статистика' : 'Мои попытки'
button($('nav'), historyTitle, async () => {
  const { rows, published } = await api('attempts')
  page(historyTitle)
  if (isTeacher) {
    const stats = element(view, 'div', '', 'stats')
    const percent = rows.length
      ? Math.round(
          (rows.filter((r) => r.is_correct).length * 100) / rows.length,
        ) + '%'
      : '—'
    for (const [label, value] of [
      ['Опубликовано задач', published],
      ['Всего попыток', rows.length],
      ['Верных ответов', percent],
    ]) {
      const item = element(stats, 'section')
      element(item, 'small', label)
      element(item, 'h2', value)
    }
  }
  const panel = element(view, 'section')
  if (!rows.length) return element(panel, 'p', 'Попыток пока нет.')
  const table = element(panel, 'table')
  const header = element(table, 'tr')
  for (const label of [
    'Задача',
    isTeacher ? 'Студент' : 'Ваш ответ',
    'Результат',
    'Дата и время',
  ])
    element(header, 'th', label)
  for (const row of rows) {
    const tr = element(table, 'tr')
    element(tr, 'td', row.title)
    element(tr, 'td', isTeacher ? row.full_name : row.option_text)
    element(
      tr,
      'td',
      row.is_correct ? 'Верно' : 'Неверно',
      row.is_correct ? 'success' : 'wrong',
    )
    element(
      tr,
      'td',
      new Date(row.created_at.replace(' ', 'T') + 'Z').toLocaleString('ru-RU'),
    )
  }
})
