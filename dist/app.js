'use strict'

const $ = selector => document.querySelector(selector)
const modal = $('#modal')
const form = $('#form')
const storageKey = 'vektor-v1'
let day = today()
let month = day.slice(0, 7) + '-01'
let state
let noticeTimer
try { state = JSON.parse(localStorage.getItem(storageKey)) } catch {}
if (!state) state = seed(day)
state.lessons ??= []
state.challenges ??= {}
state.recovery ??= []

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
    return true
  } catch {
    notice('Не удалось сохранить данные в браузере')
    return false
  }
}
save()

function notice(message) {
  clearTimeout(noticeTimer)
  $('#notice').textContent = message
  noticeTimer = setTimeout(() => $('#notice').textContent = '', 3000)
}
const esc = s => String(s).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const fmt = (d, options) => parseDay(d).toLocaleDateString('ru-RU', options)
const longDate = d => fmt(d, { weekday:'long', day:'numeric', month:'long' })
const money = n => new Intl.NumberFormat('ru-RU', {maximumFractionDigits:2}).format(n) + ' ₽'
const tasks = () => state.tasks.filter(t => t.day === day).sort((a,b) => a.time.localeCompare(b.time))
const expenseSum = rows => rows.reduce((sum, e) => sum + Math.round(100 * e.sum), 0) / 100
const paths = {
  calendar:'<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h1m4 0h1m-6 3h1"/>',
  profile:'<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c0-7.5 15-7.5 15 0"/>',
  mark:'<path d="m3 14 18-11-6 18-4-8z" fill="currentColor" stroke="none"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/>',
  trophy:'<path d="M7 3h10v6a5 5 0 0 1-10 0zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v5m-4 2h8"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1zm0 0v14"/>',
  weight:'<path d="m6 11 7 7m-3-12 8 8M3 11l8-8M13 21l8-8M2 7l5-5m10 20 5-5"/>',
  run:'<circle cx="15" cy="4" r="2"/><path d="m5 12 4-5 5 1 3 5 4 1M13 9l-3 6 5 3-2 4M10 15l-4 5H2"/>',
  case:'<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5q0-2 2-2h4q2 0 2 2v2M3 12q9 5 18 0"/>',
  drop:'<path d="M12 2C10 6 4 11 4 15a8 8 0 0 0 16 0c0-4-6-9-8-13Z"/>',
  stretch:'<circle cx="13" cy="4" r="2"/><path d="m5 9 6 2 8-4M12 10l-2 6-7 4m7-4 8 4"/>',
  focus:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>', check:'<path d="m5 12 4 4 10-10"/>',
  left:'<path d="m15 5-7 7 7 7"/>', right:'<path d="m9 5 7 7-7 7"/>',
  plus:'<path d="M12 4v16M4 12h16"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  bolt:'<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>',
  wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M16 11h5v5h-5a2.5 2.5 0 0 1 0-5Z"/>',
  edit:'<path d="m4 16 12-12 4 4L8 20l-5 1zm9-9 4 4"/>',
  leaf:'<path d="M20 3C10 2 3 7 4 15c1 6 10 7 14 0 2-4 2-8 2-12ZM5 20l10-11"/>',
  list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>'
}
const icon = name => '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">' + (paths[name] || paths.focus) + '</svg>'
const btn = (act, text, cls = 'button', label = '') =>
  '<button type="button" class="'+cls+'" data-act="'+esc(act)+'"'+(label?' aria-label="'+esc(label)+'"':'')+'>'+text+'</button>'
const badge = (symbol, tone='apricot') => '<span class="badge '+tone+'">'+icon(symbol)+'</span>'
const smallDate = d => fmt(d, {day:'numeric', month:'long'})
const tabItems = [
  ['day','Мой день','sun'], ['challenge','Челлендж','trophy'],
  ['academy','Академия','book'], ['training','Тренировки','weight']
]
const titles = Object.fromEntries([...tabItems.map(([k,t]) => [k,t]), ['calendar','Календарь'],['review','Обзор'],['profile','Профиль'],['week','Неделя']])
function pageName() {
  const p = location.hash.slice(1)
  return Object.hasOwn(titles, p) ? p : 'day'
}
function navigate(name) {
  if (location.hash === '#'+name) render()
  else location.hash = name
}

const lessons = [
  {id:'plan', title:'Как собрать свой день', tag:'Планирование', icon:'list', tone:'apricot', paragraphs:[
    'Открой календарь и выбери день. Сначала добавь дела с фиксированным временем. Посмотри, какие промежутки остались между ними.',
    'Выбери одно дело, которое хочешь успеть даже в загруженный день. В карточке дела нажми «Сделать фокусом». Оно появится над расписанием.'
  ]},
  {id:'short', title:'Тренировка в коротком формате', tag:'Тренировки', icon:'weight', tone:'iris', paragraphs:[
    'При создании тренировки укажи обычную длительность и короткий вариант. Например, для прогулки на 40 минут можно заранее выбрать короткий маршрут на 15.',
    'Если планы изменятся, выполни короткий вариант и отметь его в карточке. В недельном обзоре короткие тренировки учитываются отдельно.'
  ]},
  {id:'habit', title:'Привычка с понятным началом', tag:'Привычки', icon:'leaf', tone:'rose', paragraphs:[
    'Выбери действие, выполнение которого легко заметить. Вместо «больше читать» запиши «прочитать две страницы после завтрака».',
    'Добавь привычку через кнопку «+». Отметь её в конце действия. Повторное нажатие снимает отметку только за выбранный день.'
  ]}
]
const challenges = [
  {id:'steady', title:'Три активных дня', target:3, unit:'дн.', icon:'trophy', tone:'apricot', description:'Заверши хотя бы одно дело в три разных дня этой недели.'},
  {id:'habit', title:'Ритм привычек', target:5, unit:'отм.', icon:'leaf', tone:'iris', description:'Собери пять отметок привычек за неделю.'}
]
function challengeCount(id) {
  const start = monday(day)
  if (id === 'steady') return new Set(inWeek(state.tasks,day).filter(complete).map(t=>t.day)).size
  return state.habits.flatMap(h=>h.days).filter(d=>monday(d)===start).length
}
