async function showList() {
  const tasks = await api('cases')
  const header = page('Клинические задачи')
  button(header, '+ Создать задачу', () => builder(), 'primary')
  if (!tasks.length) element(view, 'p', 'Создайте первую задачу.')
  for (const task of tasks) {
    const box = card(task)
    element(
      box,
      'p',
      (task.is_published ? 'Опубликована' : 'Черновик') +
        (task.locked ? ' · Есть попытки, содержание защищено' : ''),
    )
    const row = element(box, 'div', '', 'actions')
    button(row, task.locked ? 'Просмотр' : 'Изменить', async () =>
      edit(await api('cases/' + task.id)),
    )
    button(
      row,
      task.is_published ? 'Снять с публикации' : 'Опубликовать',
      async () => {
        await api(
          'cases/' + task.id,
          { is_published: !task.is_published },
          'PATCH',
        )
        showList()
      },
    )
    if (!task.locked)
      button(
        row,
        'Удалить',
        async () => {
          if (confirm('Удалить задачу «' + task.title + '»?')) {
            await api('cases/' + task.id, {}, 'DELETE')
            showList()
          }
        },
        'danger',
      )
  }
}
function edit(task = {}, back = showList) {
  button(
    page(
      task.locked ? 'Просмотр' : task.id ? 'Редактирование' : 'Новая задача',
    ),
    'Назад',
    back,
  )
  const form = element(element(view, 'section'), 'form')
  const level = element(element(form, 'label', 'Сложность'), 'select')
  level.name = 'difficulty'
  for (const v of ['Лёгкий', 'Средний', 'Сложный']) level.add(new Option(v, v))
  level.value = task.difficulty || 'Средний'
  level.disabled = !!task.locked
  function field(key, title, type = 'input', parent = form, value = task[key]) {
    const label = element(parent, 'label', title)
    const input = element(label, type)
    input.name = key
    input.required = ![
      'examination_results',
      'description',
      'complaints',
      'patient_age',
      'patient_gender',
    ].includes(key)
    if (type === 'select') {
      input.add(new Option('Не указан', ''))
      for (const v of ['Мужской', 'Женский']) input.add(new Option(v, v))
    } else input.maxLength = 2000
    input.value = value ?? ''
    input.disabled = !!task.locked
    return input
  }
  field('title', 'Название задачи')
  field('category', 'Медицинская категория')
  const extra = element(form, 'details')
  element(extra, 'summary', 'Добавить сведения о пациенте (необязательно)')
  extra.open = !!(
    task.patient_gender ||
    task.patient_age >= 0 ||
    task.description ||
    task.complaints ||
    task.examination_results
  )
  if (task.patient_age === -1) task.patient_age = ''
  const pair = element(extra, 'div', '', 'pair')
  Object.assign(field('patient_age', 'Возраст (лет)', 'input', pair), {
    type: 'number',
    min: 0,
    max: 120,
  })
  field('patient_gender', 'Пол', 'select', pair)
  field('description', 'Клиническая ситуация', 'textarea', extra)
  field('complaints', 'Жалобы', 'textarea', extra)
  field('symptoms', 'Симптомы', 'textarea')
  field('examination_results', 'Результаты обследований', 'textarea', extra)
  element(form, 'h3', 'Диагнозы · отметьте правильный')
  for (let i = 0; i < 4; i++) {
    const option = task.options?.[i]
    const row = element(form, 'div', '', 'option')
    choice(row, 'correct', i, String(i + 1), !!option?.is_correct).disabled =
      !!task.locked
    field('option', 'Вариант ' + (i + 1), 'input', row, option?.option_text)
  }
  field('explanation', 'Объяснение ответа', 'textarea')
  if (task.locked) return
  const status = element(form, 'label', '', 'choice')
  status.title = 'Студенты увидят задачу после сохранения'
  Object.assign(element(status, 'input'), {
    type: 'checkbox',
    name: 'published',
    checked: !!task.is_published,
  })
  element(status, 'span', 'Задача проверена, опубликовать')
  function read() {
    const data = new FormData(form)
    const { option, published, ...values } = Object.fromEntries(data)
    return {
      ...values,
      patient_age: values.patient_age === '' ? -1 : Number(values.patient_age),
      correct: Number(values.correct),
      options: data.getAll('option'),
      is_published: !!published,
    }
  }
  const actions = element(form, 'div', '', 'actions')
  button(actions, 'Предпросмотр', () => {
    if (!form.reportValidity()) return
    const task = read()
    const preview = element(view, 'section')
    form.parentNode.hidden = true
    patient(preview, task)
    task.options.forEach((v, i) => choice(preview, 'preview', i, v))
    button(preview, 'Вернуться к форме', () => {
      preview.remove()
      form.parentNode.hidden = false
    })
    window.scrollTo(0, 0)
  })
  element(actions, 'button', 'Сохранить')
  form.onsubmit = async (event) => {
    event.preventDefault()
    await api(
      task.id ? 'cases/' + task.id : 'cases',
      read(),
      task.id ? 'PUT' : 'POST',
    )
    showList()
  }
}
start('teacher', showList)
