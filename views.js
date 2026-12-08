'use strict'

function header(page) {
  const sub = ['profile','review','week','calendar'].includes(page)
  const left = sub ? btn('back',icon('left'),'round','Назад') : btn('calendar',icon('calendar'),'round','Календарь')
  const title = page==='day' ? '<span class="brand">'+icon('mark')+'Вектор</span>' : esc(titles[page])
  const right = page==='calendar' ? btn('apply-day','Готово','chip') :
    page==='profile' ? '<span></span>' : btn('profile',icon('profile'),'round','Профиль')
  return left+'<h1>'+title+'</h1>'+right
}

function dock(page) {
  const active = ['calendar','week','review','profile'].includes(page) ? 'day' : page
  const links = tabItems.map(([id,label,symbol]) =>
    '<a href="#'+id+'" '+(active===id?'class="active" aria-current="page"':'')+'>'+icon(symbol)+'<span>'+label+'</span></a>').join('')
  return '<div class="quick-menu" id="quick" hidden>'+
    btn('add:task',badge('list')+'Добавить дело','menu-item')+
    btn('add:habit',badge('leaf','iris')+'Добавить привычку','menu-item')+
    btn('add:expense',badge('wallet','rose')+'Записать расход','menu-item')+
    '</div><nav aria-label="Основная навигация">'+links+'</nav><button id="plus" data-act="menu" class="fab" aria-label="Быстрые действия" aria-expanded="false" aria-controls="quick">'+icon('plus')+'</button>'
}

function sectionHead(label,title,action='') {
  return '<div class="section-head"><div>'+(label?'<p class="eyebrow">'+label+'</p>':'')+'<h2>'+title+'</h2></div>'+action+'</div>'
}

function dateStrip(start) {
  return '<div class="date-strip" aria-label="Выбор дня">'+Array.from({length:7},(_,i)=>{
    const d = shift(start,i)
    const hasPlan = state.tasks.some(t=>t.day===d)
    return '<button data-act="day:'+d+'" class="date-pill '+(d===day?'chosen':'')+'" aria-label="'+longDate(d)+'" aria-pressed="'+(d===day)+'"><span>'+fmt(d,{weekday:'short'})+'</span><strong>'+parseDay(d).getDate()+'</strong><i class="'+(hasPlan?'planned':'')+'"></i></button>'
  }).join('')+'</div>'
}

function progressCard() {
  const p = dayProgress(state.tasks,day)
  const result = dayResult(state.tasks,state.recovery,day,today())
  const status = {win:'Цель достигнута',loss:'День завершён',rest:'Восстановление'}[result] || (day>today()?'В планах':'В процессе')
  return '<section class="progress-card"><div class="contours" aria-hidden="true"></div>'+
    '<div class="status">'+badge(result==='win'?'check':result==='rest'?'leaf':'bolt')+status+'</div>'+
    '<h2>'+longDate(day)+'</h2><p class="summary">'+(p.total?'Завершено дел: '+p.done+' из '+p.total:'На этот день дел пока нет')+'</p>'+
    '<div class="gauge" role="meter" aria-label="Выполнение плана" aria-valuenow="'+p.percent+'" aria-valuemin="0" aria-valuemax="100"><span class="threshold"></span><i style="left:clamp(7px,'+p.percent+'%,calc(100% - 7px))"></i></div>'+
    '<div class="scale"><b>'+p.percent+'%</b><span>порог 60%</span><b>100%</b></div></section>'
}

function focusCard() {
  const pending = tasks().filter(t=>t.status==='pending')
  const t = pending.find(t=>t.focus) || pending[0]
  if (!t || state.hideFocus) return ''
  return '<section class="focus-card"><div>'+badge('focus','iris')+'<p class="eyebrow">Фокус дня</p></div>'+
    '<button data-act="task:'+esc(t.id)+'"><span><strong>'+esc(t.name)+'</strong><small>'+esc(t.time)+' · '+t.min+' мин</small></span>'+icon('right')+'</button></section>'
}

function taskRow(task) {
  const [symbol,tone] = types[task.cat] || types['Личное']
  const done = complete(task)
  const note = {full:'Выполнено',short:'Короткий вариант',skip:'Пропущено'}[task.status] || task.cat
  return '<button class="task-row" data-act="task:'+esc(task.id)+'"><time>'+esc(task.time)+'</time>'+badge(symbol,tone)+
    '<span class="row-copy"><strong>'+esc(task.name)+'</strong><small>'+esc(note)+' · '+(task.status==='short'?task.short:task.min)+' мин</small></span>'+
    '<span class="tick '+(done?'checked':'')+'">'+(done?icon('check'):'')+'</span></button>'
}

function schedule() {
  const rows=tasks()
  return '<section>'+sectionHead('Расписание','Идеальный день','<div class="section-tools"><span>'+rows.length+'</span>'+btn('add:task',icon('plus'),'round small','Добавить дело')+'</div>')+
    '<div class="card list">'+(rows.map(taskRow).join('')||'<div class="empty">'+icon('list')+'<p>Пока нет дел на этот день</p>'+btn('add:task','Добавить дело','chip')+'</div>')+'</div></section>'
}

function habits() {
  const rows=state.habits.map(h=>{
    const checked=h.days.includes(day)
    return '<button class="habit-row" aria-pressed="'+checked+'" data-act="habit:'+esc(h.id)+'">'+badge(h.icon,h.color)+'<span>'+esc(h.name)+'</span><span class="tick '+(checked?'checked':'')+'">'+(checked?icon('check'):'')+'</span></button>'
  }).join('')
  return '<section>'+sectionHead('Каждый день','Привычки',btn('add:habit',icon('plus'),'round small','Добавить привычку'))+'<div class="card list">'+rows+'</div></section>'
}

function meter(value,max) {
  return '<div class="meter"><i style="width:'+Math.min(100,max?100*value/max:0)+'%"></i></div>'
}
function budget() {
  const total = expenseSum(inWeek(state.expenses,day))
  return '<section class="card padded"><div class="card-title"><h3>Бюджет недели</h3>'+btn('add:expense',icon('plus'),'round small','Записать расход')+'</div>'+
    '<p class="amount">'+money(total)+' <small>из '+money(state.budget)+'</small></p>'+meter(total,state.budget)+
    '<p class="muted">'+(total>state.budget?'Сверх бюджета ':'Осталось ')+money(Math.abs(state.budget-total))+'</p></section>'
}
function metric(value,label,tone='') {
  return '<div class="metric '+tone+'"><strong>'+value+'</strong><small>'+label+'</small></div>'
}

function dayPage() {
  return dateStrip(shift(day,-3))+progressCard()+'<div class="columns"><div class="stack">'+focusCard()+schedule()+'</div><div class="stack">'+habits()+budget()+'</div></div>'
}

function calendarPage() {
  const days = monthDays(month)
  const now=today()
  const results=days.map(d=>dayResult(state.tasks,state.recovery,d,now))
  const count=kind=>results.filter(r=>r===kind).length
  const win=count('win'), loss=count('loss')
  let current=0, best=0
  for (const result of results) {
    if (result==='win') { current++; best=Math.max(best,current) }
    else if (result==='loss') current=0
  }
  const pad=(parseDay(month).getDay()+6)%7
  const cells=days.map((d,i)=>'<button data-act="pick:'+d+'" aria-label="'+longDate(d)+'" aria-pressed="'+(day===d)+'" class="cell '+(day===d?'chosen':'')+'">'+parseDay(d).getDate()+'<i class="'+results[i]+'"></i></button>').join('')
  return '<div class="month-nav">'+btn('month-prev',icon('left'),'round small','Предыдущий месяц')+'<h2>'+fmt(month,{month:'long',year:'numeric'})+'</h2>'+btn('month-next',icon('right'),'round small','Следующий месяц')+'</div>'+
    '<div class="month-grid">'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>'<span>'+d+'</span>').join('')+'<i class="pad"></i>'.repeat(pad)+cells+'</div>'+
    sectionHead('Этот месяц','Статистика','<span class="muted">Успех '+(win+loss?Math.round(100*win/(win+loss)):0)+'%</span>')+
    '<div class="metrics three">'+metric(win,'Успех','peach-text')+metric(loss,'Ниже цели','rose-text')+metric(count('rest'),'Отдых','iris-text')+'</div><div class="metrics two">'+metric(current,'Текущая серия')+metric(best,'Лучшая серия')+'</div>'+
    '<p class="hint">Серия учитывает дни с планом. День ниже цели прерывает серию.</p>'+
    (day.startsWith(month.slice(0,7))&&day<=now?btn('rest','<span>'+badge('leaf','iris')+smallDate(day)+' · День восстановления</span><b>'+(state.recovery.includes(day)?'Вкл':'Выкл')+'</b>','setting'):'')
}

function challengePage() {
  return sectionHead('Неделя · '+smallDate(monday(day))+' – '+smallDate(shift(monday(day),6)),'Челленджи недели')+
    '<div class="tile-grid">'+challenges.map(c=>{
      const active=state.challenges[c.id]===monday(day)
      const n=active?Math.min(challengeCount(c.id),c.target):0
      return '<article class="card padded feature">'+badge(c.icon,c.tone)+'<h3>'+c.title+'</h3><p class="muted">'+c.description+'</p>'+
        (active?meter(n,c.target)+'<div class="card-title"><b>'+n+' / '+c.target+' '+c.unit+'</b><span>'+(n===c.target?'Пройден':'В процессе')+'</span></div>':btn('challenge:'+c.id,'Присоединиться','primary'))+'</article>'
    }).join('')+'</div>'
}

function academyPage() {
  const n=lessons.filter(l=>state.lessons.includes(l.id)).length
  return '<section class="card padded"><div class="card-title"><h3>Прогресс Академии</h3><small>'+n+' из '+lessons.length+'</small></div>'+meter(n,lessons.length)+'</section>'+
    sectionHead('Обучение','Курсы и направления','<span class="count">'+lessons.length+'</span>')+
    '<div class="card list">'+lessons.map(l=>btn('lesson:'+l.id,badge(l.icon,l.tone)+'<span class="row-copy"><small>'+l.tag+'</small><strong>'+l.title+'</strong></span>'+icon(state.lessons.includes(l.id)?'check':'right'),'item-row')).join('')+'</div>'
}
function trainingPage() {
  const rows=inWeek(state.tasks,day).filter(t=>t.cat==='Спорт').sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time))
  return sectionHead('Эта неделя','Мои тренировки',btn('add:sport',icon('plus'),'round small','Добавить тренировку'))+
    '<div class="card list">'+(rows.map(t=>'<div class="training-date">'+smallDate(t.day)+'</div>'+taskRow(t)).join('')||'<div class="empty">'+icon('weight')+'<p>В плане пока нет тренировок</p></div>')+'</div>'+
    '<div class="section-head"><h2>Запланировать</h2></div><div class="card list">'+[['run','Бег в парке',45],['stretch','Растяжка',15],['weight','Силовая тренировка',30]].map(([k,name,min])=>btn('preset:'+k,badge(k)+'<span class="row-copy"><strong>'+name+'</strong><small>'+min+' мин</small></span>'+icon('plus'),'item-row')).join('')+'</div>'
}
function weekPage() {
  return '<div class="month-nav">'+btn('prev-week',icon('left'),'round small','Предыдущая неделя')+'<h2>'+smallDate(monday(day))+' – '+smallDate(shift(monday(day),6))+'</h2>'+btn('next-week',icon('right'),'round small','Следующая неделя')+'</div>'+dateStrip(monday(day))+schedule()
}
function reviewPage() {
  const ts=inWeek(state.tasks,day), ex=inWeek(state.expenses,day)
  const marks=state.habits.flatMap(h=>h.days).filter(d=>monday(d)===monday(day)).length
  return '<div class="month-nav">'+btn('prev-week',icon('left'),'round small','Предыдущая неделя')+'<h2>'+smallDate(monday(day))+' – '+smallDate(shift(monday(day),6))+'</h2>'+btn('next-week',icon('right'),'round small','Следующая неделя')+'</div>'+
    sectionHead('Итоги недели','Активность')+'<div class="metrics three">'+metric(ts.filter(complete).length+' / '+ts.length,'Выполнено дел')+metric(ts.filter(t=>t.status==='short').length,'Коротких дел')+metric(marks,'Привычки')+'</div>'+
    '<div class="week-chart">'+Array.from({length:7},(_,i)=>{const d=shift(monday(day),i),p=dayProgress(ts,d);return '<div><b>'+p.done+'</b><i style="height:'+Math.max(3,.5*p.percent)+'px"></i><small>'+fmt(d,{weekday:'short'})+'</small></div>'}).join('')+'</div>'+
    budget()+sectionHead('Финансы','Расходы',btn('budget','Изменить лимит','chip'))+
    '<div class="card list">'+(ex.map(e=>'<div class="spend"><span class="row-copy"><strong>'+esc(e.name)+'</strong><small>'+smallDate(e.day)+'</small></span><b>'+money(e.sum)+'</b>'+btn('delExpense:'+e.id,icon('close'),'round small','Удалить расход')+'</div>').join('')||'<p class="empty">Расходов пока нет</p>')+'</div>'
}

function profilePage() {
  return sectionHead('Мои данные','План и результаты')+'<div class="card list">'+
    [['week','calendar','План на неделю'],['review','list','Обзор и финансы']].map(([page,k,label])=>btn(page,badge(k)+label+icon('right'),'item-row')).join('')+'</div>'+
    sectionHead('Настройки','Мой день')+btn('toggle-focus','<span>'+badge('focus','iris')+'Фокус дня</span><b>'+(state.hideFocus?'Скрыт':'Показан')+'</b>','setting')+
    '<p class="hint">Записи сохраняются в этом браузере на устройстве.</p>'
}

function render() {
  const page=pageName()
  $('#top').innerHTML=header(page)
  $('#app').innerHTML=({day:dayPage,calendar:calendarPage,challenge:challengePage,academy:academyPage,training:trainingPage,profile:profilePage,week:weekPage,review:reviewPage})[page]()
  $('#dock').innerHTML=dock(page)
  document.title='Вектор — '+titles[page]
}
