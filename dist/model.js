const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const parseDay=s=>new Date(s+'T12:00:00')
function shift(day,n){const d=parseDay(day);d.setDate(d.getDate()+n);return dateKey(d)}
function monday(day){return shift(day,-((parseDay(day).getDay()+6)%7))}
const today=()=>dateKey(new Date())
const uid=()=>crypto.randomUUID()
const types={'Спорт':['run','sage'],'Работа':['case','blue'],'Личное':['book','lilac'],'Отдых':['sun','peach']}
function seed(day){return {tasks:[['Утренняя разминка','07:30',15,'Спорт','full'],['Работа над проектом','10:00',90,'Работа','pending'],['Бег в парке','18:30',45,'Спорт','pending'],['Чтение перед сном','21:00',20,'Личное','pending']].map(([name,time,min,cat,status],i)=>({id:uid(),day,name,time,min,cat,status,short:i===2?15:0,focus:i===2})),habits:[['Стакан воды','drop','blue'],['Растяжка','stretch','peach'],['Чтение','book','lilac']].map(([name,icon,color],i)=>({id:uid(),name,icon,color,days:i===0?[day]:[]})),expenses:[{id:uid(),day,name:'Продукты',sum:850},{id:uid(),day,name:'Спортивное питание',sum:400}],budget:5000}}
function inWeek(rows,day){const start=monday(day);return rows.filter(r=>r.day>=start&&r.day<shift(start,7))}
const complete=t=>['full','short'].includes(t.status)
function changeTask(task,action,day,time){if(action==='move'){task.day=day;task.time=time;task.status='pending'}else task.status=action}
function toggleHabit(h,day){h.days=h.days.includes(day)?h.days.filter(x=>x!==day):[...h.days,day]}
if(typeof module!=='undefined')module.exports={dateKey,shift,monday,inWeek,complete,changeTask,toggleHabit}
