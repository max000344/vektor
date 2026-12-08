'use strict'

function popup(title,body,submit) {
  form.innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+esc(title)+'</h2>'+btn('close',icon('close'),'round small','Закрыть')+'</div>'+body
  form.oninput=null
  form.onsubmit=event=>{
    event.preventDefault()
    if (submit) submit(new FormData(form))
  }
  if (!modal.open) modal.showModal()
}
function field(label,key,type,value='',attr='') {
  return '<label>'+label+'<input required name="'+key+'" type="'+type+'" value="'+esc(value)+'" '+attr+'></label>'
}
const saveButton='<div class="actions"><button type="submit" class="primary">Сохранить</button></div>'
function finish(message) {
  const ok=save()
  if (modal.open) modal.close()
  render()
  if (ok) notice(message)
}

function editor(kind,task=null,preset=null) {
  const isTask=kind==='task'||kind==='sport'
  const title=task?'Изменить дело':({task:'Новое дело',habit:'Новая привычка',expense:'Новый расход',sport:'Новая тренировка'})[kind]
  let fields=field('Название','name','text',task?.name||preset?.name||'','maxlength="80"')
  if (kind!=='habit') fields+=field('Дата','day','date',task?.day||day)
  if (isTask) {
    const category=task?.cat || (kind==='sport'?'Спорт':'Личное')
    fields+=field('Время','time','time',task?.time||'18:00')+'<label>Категория<select name="cat">'+
      Object.keys(types).map(c=>'<option '+(c===category?'selected':'')+'>'+c+'</option>').join('')+'</select></label>'+
      field('Длительность, мин','min','number',task?.min||preset?.min||30,'min="1" max="1440"')+
      '<label>Короткий вариант, мин<input name="short" type="number" min="1" max="1439" placeholder="По желанию" value="'+(task?.short||'')+'"></label>'
  } else if (kind==='expense') {
    fields+=field('Сумма, ₽','sum','number','','min="0.01" max="999999999" step=".01"')
  }
  popup(title,'<div class="fields">'+fields+'</div>'+saveButton,data=>{
    const name=data.get('name').trim()
    if (!name) {
      form.elements.namedItem('name').setCustomValidity('Введите название')
      form.reportValidity()
      return
    }
    const selected=data.get('day')
    if (isTask) {
      const min=Number(data.get('min')), short=Number(data.get('short'))
      if (short>=min) {
        form.elements.short.setCustomValidity('Короткий вариант должен быть короче основного')
        form.reportValidity()
        return
      }
      const values={name,time:data.get('time'),day:selected,cat:data.get('cat'),min,short}
      if (task) Object.assign(task,values)
      else state.tasks.push({...values,id:uid(),status:'pending'})
    } else if (kind==='expense') state.expenses.push({id:uid(),name,day:selected,sum:Number(data.get('sum'))})
    else state.habits.push({id:uid(),name,days:[],icon:'leaf',color:'iris'})
    if (selected) day=selected
    finish('Сохранено')
  })
  form.oninput=()=>{
    form.elements.namedItem('name').setCustomValidity('')
    form.elements.short?.setCustomValidity('')
  }
}

function detail(task) {
  const statuses={pending:'Запланировано',full:'Выполнено',short:'Короткий вариант выполнен',skip:'Пропущено'}
  let actions
  if (task.status==='pending') {
    actions=btn('full:'+task.id,'Выполнено','primary')
    if (task.short) actions+=btn('short:'+task.id,'Выполнено за '+task.short+' мин','chip')
    actions+=btn('move:'+task.id,'Перенести','chip')+btn('skip:'+task.id,'Пропустить','chip')
    if (!task.focus) actions+=btn('focus:'+task.id,'Сделать фокусом','chip')
  } else actions=btn('pending:'+task.id,'Вернуть в план','primary')
  actions+=btn('edit:'+task.id,'Изменить','chip')
  popup(task.name,'<p class="details">'+smallDate(task.day)+' · '+esc(task.time)+' · '+task.min+' мин<br>'+esc(task.cat)+' · '+statuses[task.status]+'</p><div class="actions">'+actions+'</div>')
}

function setMenu(open) {
  $('#quick').hidden=!open
  $('#plus').setAttribute('aria-expanded',String(open))
}

function handle(action) {
  const [act,id]=action.split(':')
  const task=state.tasks.find(t=>t.id===id)
  switch (act) {
    case 'menu': setMenu($('#quick').hidden); break
    case 'close': modal.close(); break
    case 'calendar': month=day.slice(0,7)+'-01'; navigate('calendar'); break
    case 'apply-day': navigate('day'); break
    case 'back': navigate(['week','review'].includes(pageName())?'profile':'day'); break
    case 'week': case 'review': case 'profile': navigate(act); break
    case 'day': case 'pick': day=id; render(); break
    case 'month-prev': month=shift(month,-1).slice(0,7)+'-01'; render(); break
    case 'month-next': month=shift(monthDays(month).at(-1),1); render(); break
    case 'prev-week': case 'next-week': day=shift(day,act==='next-week'?7:-7); render(); break
    case 'rest':
      state.recovery=state.recovery.includes(day)?state.recovery.filter(d=>d!==day):[...state.recovery,day]
      finish('Календарь обновлён'); break
    case 'add': editor(id); break
    case 'preset': {
      const preset={run:{name:'Бег в парке',min:45},stretch:{name:'Растяжка',min:15},weight:{name:'Силовая тренировка',min:30}}
      editor('sport',null,preset[id]); break
    }
    case 'task': detail(task); break
    case 'edit': editor('task',task); break
    case 'full': case 'short': case 'skip': case 'pending': changeTask(task,act); finish('План обновлён'); break
    case 'focus':
      state.tasks.filter(t=>t.day===task.day).forEach(t=>t.focus=t.id===task.id)
      state.hideFocus=false
      finish('Фокус дня обновлён'); break
    case 'move':
      popup('Перенести дело','<div class="fields">'+field('Новая дата','day','date',shift(task.day,1))+field('Время','time','time',task.time)+'</div>'+saveButton,data=>{
        changeTask(task,'move',data.get('day'),data.get('time'))
        finish('Перенесено на '+smallDate(task.day))
      }); break
    case 'habit': toggleHabit(state.habits.find(h=>h.id===id),day); save(); render(); break
    case 'challenge': state.challenges[id]=monday(day); finish('Челлендж начат'); break
    case 'lesson': {
      const lesson=lessons.find(l=>l.id===id)
      popup(lesson.title,lesson.paragraphs.map(p=>'<p class="lesson-copy">'+p+'</p>').join('')+
        '<div class="actions">'+btn('read:'+id,state.lessons.includes(id)?'Снять отметку':'Отметить пройденным','primary')+'</div>'); break
    }
    case 'read': state.lessons=state.lessons.includes(id)?state.lessons.filter(key=>key!==id):[...state.lessons,id]; finish('Прогресс сохранён'); break
    case 'toggle-focus': state.hideFocus=!state.hideFocus; finish('Настройка сохранена'); break
    case 'budget':
      popup('Лимит на неделю',field('Сумма, ₽','sum','number',state.budget,'min="1" max="999999999" step=".01"')+saveButton,data=>{
        state.budget=Number(data.get('sum')); finish('Лимит обновлён')
      }); break
    case 'delExpense': {
      const expense=state.expenses.find(e=>e.id===id)
      popup('Удалить расход?','<p>'+esc(expense.name)+' · '+money(expense.sum)+'</p><div class="actions">'+btn('close','Отмена','chip')+'<button class="primary">Удалить</button></div>',()=>{
        state.expenses=state.expenses.filter(e=>e.id!==id); finish('Расход удалён')
      }); break
    }
  }
}

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]')
  if (!$('#quick').hidden && button?.dataset.act!=='menu') setMenu(false)
  if (button) handle(button.dataset.act)
})
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && !$('#quick').hidden) { setMenu(false); $('#plus').focus() }
})
window.addEventListener('hashchange',()=>{ render(); window.scrollTo(0,0) })
render()
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{})
