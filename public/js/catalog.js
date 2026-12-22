function searchText(text) {
  return text.trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ')
}
function symptomMatches(s, query) {
  return [s.name, ...s.aliases].some((value) =>
    searchText(value).includes(query),
  )
}
function searchField(parent, title) {
  const field = element(element(parent, 'label', title), 'input')
  field.type = 'search'
  field.placeholder = 'Введите часть названия'
  return field
}
const catalogTitle = 'Справочник заболеваний'
$('#catalog').onclick = () => openCatalog()
async function openCatalog(selected) {
  const { diseases, symptoms } = await api('catalog')
  const header = page(catalogTitle)
  const names = (ids) =>
    ids.map((id) => symptoms.find((s) => s.id === id).name).join(', ') || '—'
  const panel = element(view, 'section')
  const search = searchField(panel, 'Поиск по заболеванию или симптому')
  const count = element(panel, 'p')
  count.setAttribute('aria-live', 'polite')
  const label = element(panel, 'label', 'Заболевание')
  const select = element(label, 'select')
  for (const d of diseases) select.add(new Option(d.name, d.id))
  if (selected) select.value = selected
  const current = () => diseases.find((d) => d.id === Number(select.value))
  const actions = element(panel, 'div', '', 'actions')
  actions.style.marginTop = '16px'
  {
    button(
      header,
      'Добавить заболевание',
      () => editDisease({}, [], symptoms),
      'primary',
    )
    button(actions, 'Редактировать', () =>
      editDisease(current(), current().symptoms, symptoms),
    )
    button(actions, 'Создать задачу', () => builder(current().id), 'primary')
    const dictionary = element(panel, 'details')
    element(dictionary, 'summary', 'Справочник симптомов · ' + symptoms.length)
    const entries = element(dictionary, 'p')
    search.oninput = () => {
      const query = searchText(search.value)
      const found = symptoms.filter((s) => symptomMatches(s, query))
      const ids = new Set(found.map((s) => s.id))
      const results = diseases.filter(
        (d) =>
          searchText(d.name).includes(query) ||
          d.symptoms.some((id) => ids.has(id)),
      )
      const previous = select.value
      select.replaceChildren(...results.map((d) => new Option(d.name, d.id)))
      if (results.some((d) => String(d.id) === previous))
        select.value = previous
      count.textContent = results.length
        ? 'Найдено заболеваний — ' + results.length
        : 'Ничего не найдено. Измените запрос.'
      select.disabled = !results.length
      actions
        .querySelectorAll('button')
        .forEach((b) => (b.disabled = !results.length))
      dictionary.querySelector('summary').textContent =
        'Справочник симптомов · ' + found.length
      entries.textContent =
        found.map((s) => s.name).join(' · ') || 'Нет совпадений'
      info.hidden = !results.length
      if (results.length) display()
    }
    entries.textContent = symptoms.map((s) => s.name).join(' · ')
  }
  const info = element(view, 'section')
  let request = 0
  async function display() {
    const token = ++request
    const d = current()
    info.replaceChildren()
    element(info, 'small', d.category)
    element(info, 'h2', d.name)
    element(info, 'p', d.description)
    element(info, 'b', 'Симптомы')
    element(info, 'p', names(d.symptoms))
    element(info, 'b', 'Объяснение')
    element(info, 'p', d.explanation)
    if (/^https?:\/\//i.test(d.source)) {
      const link = element(info, 'a', d.source)
      Object.assign(link, {
        href: d.source,
        target: '_blank',
        rel: 'noopener noreferrer',
      })
    } else element(info, 'p', d.source)
    element(info, 'h3', 'Похожие заболевания')
    element(
      info,
      'p',
      'Процент показывает сходство наборов симптомов по Жаккару. Он не оценивает вероятность заболевания.',
    )
    const list = await api('catalog/compare', { id: d.id })
    if (token !== request || current() !== d) return
    for (const item of list) {
      const details = element(info, 'details')
      details.open = item === list[0]
      element(
        details,
        'summary',
        item.name + ' · ' + Math.round(item.score * 100) + '%',
      )
      element(details, 'p', 'Общие симптомы — ' + names(item.common))
      element(
        details,
        'p',
        'Только у «' + d.name + '» — ' + names(item.onlyLeft),
      )
      element(
        details,
        'p',
        'Только у «' + item.name + '» — ' + names(item.onlyRight),
      )
    }
  }
  select.onchange = display
  display()
}
function editDisease(d, selected, symptoms) {
  button(
    page(d.id ? 'Редактирование заболевания' : 'Новое заболевание'),
    'Отмена',
    () => openCatalog(d.id),
  )
  const form = element(element(view, 'section'), 'form')
  for (const [key, title, max] of [
    ['name', 'Название', 120],
    ['category', 'Категория', 100],
    ['description', 'Краткое описание', 2000],
    ['explanation', 'Объяснение', 2000],
    ['source', 'Источник медицинской информации', 500],
  ]) {
    const input = element(
      element(form, 'label', title),
      max === 2000 ? 'textarea' : 'input',
    )
    Object.assign(input, {
      name: key,
      value: d[key] || '',
      required: true,
      maxLength: max,
    })
  }
  const filter = searchField(form, 'Поиск симптомов')
  const grid = element(form, 'div', '', 'symptomGrid')
  for (const s of symptoms) {
    const label = element(grid, 'label', '', 'choice')
    Object.assign(element(label, 'input'), {
      type: 'checkbox',
      name: 'symptom',
      value: s.name,
      checked: selected.includes(s.id),
    })
    element(label, 'span', s.name)
  }
  filter.oninput = () => {
    const query = searchText(filter.value)
    symptoms.forEach(
      (s, i) =>
        (grid.children[i].style.display = symptomMatches(s, query)
          ? ''
          : 'none'),
    )
  }
  const extra = element(
    element(form, 'label', 'Новые симптомы через запятую'),
    'textarea',
  )
  element(form, 'button', 'Сохранить заболевание')
  form.onsubmit = async (e) => {
    e.preventDefault()
    const data = new FormData(form)
    const values = data
      .getAll('symptom')
      .concat(extra.value.split(',').filter((s) => s.trim()))
    const result = await api('catalog', {
      ...Object.fromEntries(data),
      id: d.id,
      symptoms: values,
    })
    openCatalog(result.id)
  }
}
