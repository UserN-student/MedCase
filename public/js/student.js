async function showList() {
  const tasks = await api('cases')
  page('Доступные задачи')
  if (!tasks.length) element(view, 'p', 'Пока нет опубликованных задач.')
  for (const task of tasks)
    button(taskRow(task), 'Решить задачу', () => solve(task.id), 'primary')
}
async function solve(id) {
  const task = await api('cases/' + id)
  button(page('Клиническая задача'), 'К списку', showList)
  const box = element(view, 'section')
  patient(box, task)
  const form = element(box, 'form')
  task.options.forEach((o) => choice(form, 'answer', o.id, o.option_text))
  const submit = element(form, 'button', 'Отправить ответ')
  form.onsubmit = async (event) => {
    event.preventDefault()
    submit.disabled = true
    try {
      const result = await api('attempts', {
        case_id: id,
        selected_option_id: Number(form.elements.answer.value),
      })
      page('Результат')
      const panel = card(task)
      element(
        panel,
        'h3',
        result.correct ? 'Верно' : 'Неверно',
        result.correct ? 'success' : 'wrong',
      )
      element(panel, 'p', 'Ваш ответ — ' + result.selected)
      element(panel, 'p', 'Правильный диагноз — ' + result.diagnosis)
      element(panel, 'b', 'Объяснение преподавателя')
      element(panel, 'p', result.explanation)
      button(panel, 'К списку задач', showList)
    } finally {
      submit.disabled = false
    }
  }
}
start('student', showList)
