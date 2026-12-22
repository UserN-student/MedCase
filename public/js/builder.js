async function builder(selected, level = 'Лёгкий') {
  const { diseases, symptoms } = await api('catalog')
  button(page('Новая задача'), 'Отмена', showList)
  const box = element(view, 'section', '', 'builder')
  element(box, 'small', 'Шаг 1 из 2')
  element(box, 'h2', 'Выберите тему')
  element(
    box,
    'p',
    'Мы подберём симптомы, четыре ответа и объяснение. Если вы не знаете, с чего начать, оставьте предложенную тему.',
  )
  const select = element(element(box, 'label', 'Правильный ответ'), 'select')
  for (const d of diseases) select.add(new Option(d.name, d.id))
  select.value =
    selected ||
    diseases.find((d) => d.name === 'Простуда')?.id ||
    diseases[0].id
  const hint = element(box, 'p', '', 'hint')
  const current = () => diseases.find((d) => d.id === Number(select.value))
  function describe() {
    const d = current()
    hint.textContent =
      d.description +
      '. Признаки — ' +
      d.symptoms
        .map((id) => symptoms.find((s) => s.id === id).name)
        .join(', ') +
      '.'
  }
  select.onchange = describe
  describe()
  button(box, 'Подобрать другую тему', () => {
    const others = diseases.filter((d) => d !== current())
    if (others.length)
      select.value = others[Math.floor(Math.random() * others.length)].id
    describe()
  })
  element(box, 'h3', 'Насколько похожими сделать ответы?')
  const levels = element(box, 'div', '', 'levels')
  for (const [name, help] of [
    ['Лёгкий', 'Ответы заметно отличаются'],
    ['Средний', 'Часть признаков совпадает'],
    ['Сложный', 'Нужно сравнить детали'],
  ]) {
    const radio = choice(levels, 'level', name, name, name === level)
    element(radio.nextSibling, 'small', help)
  }
  const actions = element(box, 'div', '', 'actions')
  const next = button(
    actions,
    'Собрать задачу →',
    async () => {
      next.disabled = true
      try {
        const id = current().id
        const difficulty = levels.querySelector(':checked').value
        const task = await api('catalog/compare', {
          id,
          difficulty,
          previous: [],
        })
        const first = task.symptoms.split('\n')[0]
        task.title = 'Случай из практики · ' + first
        review(task, id)
      } finally {
        next.disabled = false
      }
    },
    'primary',
  )
  button(actions, 'Заполнить всё вручную', () =>
    edit({}, () =>
      builder(current().id, levels.querySelector(':checked').value),
    ),
  )
}
function review(task, id) {
  button(page('Проверка задачи'), '← Сменить тему или сложность', () =>
    builder(id, task.difficulty),
  )
  const panel = element(view, 'section', '', 'builder')
  element(panel, 'small', 'Шаг 2 из 2 · ' + task.difficulty + ' уровень')
  element(panel, 'h2', 'Что увидит студент')
  const title = element(element(panel, 'label', 'Название задачи'), 'input')
  Object.assign(title, { value: task.title, required: true, maxLength: 200 })
  title.oninput = () => (task.title = title.value)
  element(panel, 'h3', 'Симптомы')
  const list = element(panel, 'ul')
  task.symptoms.split('\n').forEach((s) => element(list, 'li', s))
  element(panel, 'h3', 'Какой диагноз подходит?')
  const answers = element(panel, 'ol', '', 'answers')
  const note = element(panel, 'p', '', 'hint')
  function render() {
    answers.replaceChildren()
    for (const o of task.options) element(answers, 'li', o.option_text)
    note.hidden = !task.fallback
    note.textContent =
      'Для этого уровня не хватило похожих вариантов. Мы добавили ближайшие по набору симптомов.'
  }
  render()
  const change = button(panel, 'Заменить неверные варианты', async () => {
    change.disabled = true
    try {
      const data = await api('catalog/compare', {
        id,
        difficulty: task.difficulty,
        previous: task.previous,
      })
      task.options = data.options
      task.previous = data.previous
      task.fallback = data.fallback
      render()
    } finally {
      change.disabled = false
    }
  })
  const key = element(panel, 'div', '', 'key')
  element(
    key,
    'b',
    'Правильный ответ — ' + task.options.find((o) => o.is_correct).option_text,
  )
  element(key, 'p', task.explanation)
  element(key, 'small', 'Студент увидит это объяснение только после ответа.')
  button(panel, 'Изменить текст или ответы', () =>
    edit(task, () => review(task, id)),
  )
  const actions = element(panel, 'div', '', 'actions')
  async function save(publish) {
    if (!title.reportValidity()) return
    if (
      publish &&
      !confirm(
        'Вы проверили задание? После публикации его смогут решать студенты.',
      )
    )
      return
    actions.querySelectorAll('button').forEach((b) => (b.disabled = true))
    try {
      await api('cases', {
        title: title.value.trim(),
        category: task.category,
        difficulty: task.difficulty,
        symptoms: task.symptoms,
        description: '',
        complaints: '',
        patient_age: -1,
        patient_gender: '',
        examination_results: '',
        options: task.options.map((o) => o.option_text),
        correct: task.options.findIndex((o) => o.is_correct),
        explanation: task.explanation,
        is_published: publish,
      })
      await showList()
    } finally {
      actions.querySelectorAll('button').forEach((b) => (b.disabled = false))
    }
  }
  button(actions, 'Опубликовать', () => save(true), 'primary')
  button(actions, 'Сохранить черновик', () => save(false))
  element(
    panel,
    'small',
    'Черновик доступен только вам. После первой попытки изменить условия будет нельзя.',
  )
}
