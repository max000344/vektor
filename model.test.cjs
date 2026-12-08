const {test}=require('node:test')
const assert=require('node:assert/strict')
const {shift,monday,inWeek,complete,changeTask,toggleHabit}=require('./dist/model.js')
test('Переход между неделями и годами',()=>{assert.equal(shift('2026-12-31',1),'2027-01-01');assert.equal(monday('2027-01-03'),'2026-12-28')})
test('Расходы включают воскресенье и исключают следующий понедельник',()=>assert.deepEqual(inWeek([{day:'2027-01-03'},{day:'2027-01-04'}],'2026-12-31'),[{day:'2027-01-03'}]))
test('Перенос сохраняет одну запись, короткий вариант засчитывается, пропуск исключается',()=>{const t={id:'a',min:40,short:15,status:'pending'};changeTask(t,'move','2027-01-01','09:00');assert.equal(t.day,'2027-01-01');assert.equal(t.id,'a');changeTask(t,'short');assert.ok(complete(t));assert.equal(t.min,40);changeTask(t,'skip');assert.ok(!complete(t))})
test('Отмена привычки не влияет на соседний день',()=>{const h={days:['2026-12-07']};toggleHabit(h,'2026-12-08');toggleHabit(h,'2026-12-08');assert.deepEqual(h.days,['2026-12-07'])})

const {dayProgress,monthDays,dayResult}=require('./dist/model.js')
test('Календарь учитывает високосный февраль',()=>{
  assert.equal(monthDays('2028-02-01').length,29)
  assert.equal(monthDays('2027-02-01').at(-1),'2027-02-28')
})
test('Цель дня учитывает короткие дела и точный порог 60 процентов',()=>{
  const d='2026-12-07'
  const tasks=['full','short','full','skip','pending'].map(status=>({day:d,status}))
  assert.deepEqual(dayProgress(tasks,d),{total:5,done:3,percent:60})
  assert.equal(dayResult(tasks,[],d,d),'win')
  tasks[0].status='pending'
  assert.equal(dayResult(tasks,[],d,d),'')
  assert.equal(dayResult(tasks,[],d,'2026-12-08'),'loss')
  assert.equal(dayResult(tasks,[d],d,d),'rest')
  assert.equal(dayResult(tasks,[],d,'2026-12-06'),'')
})
