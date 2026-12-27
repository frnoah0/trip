const $=id=>document.getElementById(id)
const modal=document.querySelector('dialog')
const dates=Array.from({length:8},(_,i)=>new Date(2026,11,29+i))
const format=(d,options)=>d.toLocaleDateString('en-US',options)
const full=d=>format(d,{weekday:'long',month:'long',day:'numeric'})
const pad=n=>String(n).padStart(2,'0')
const hour=h=>(h%12||12)+' '+(h<12?'AM':'PM')

const today=new Intl.DateTimeFormat('en-US',{timeZone:'America/Puerto_Rico',dateStyle:'full'}).format(new Date())
const current=dates.findIndex(d=>d.toLocaleDateString('en-US',{dateStyle:'full'})===today)
let day=Number(sessionStorage.getItem('tripDay')??Math.max(current,0))
if(!dates[day])day=0
let whole=false,plans=[],editing,generation=0,loaded=false,notice
function notify(message){
  clearTimeout(notice)
  $('toast').textContent=message
  notice=setTimeout(()=>$('toast').textContent='',2600)
}
function button(parent,text,action){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=action
  parent.append(b)
  return b
}
function addText(parent,tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
function selectDay(index){
  day=index
  whole=false
  $('picker').open=false
  render()
}
dates.forEach((d,i)=>{
  $('when').add(new Option(full(d),i))
  const b=button($('days'),i===current?'Today':format(d,{weekday:'short'}),()=>selectDay(i))
  addText(b,'b',format(d,{month:'short',day:'numeric'}))
  addText(b,'small','')
})
const count=n=>n===1?'1 event':n+' events'
const periods=['Morning','Afternoon','Evening']
const period=h=>h<12?0:h<17?1:2
function eventCard(p){
  const h=Number(p.time.slice(0,2))
  const b=button($('hours'),'',()=>edit(h,p))
  b.className='plan period'+period(h)
  addText(b,'time',(h%12||12)+p.time.slice(2)+(h<12?' AM':' PM'))
  const body=addText(b,'div','')
  addText(body,'b',p.title)
  if(p.notes)addText(body,'small',p.notes)
  addText(b,'i','Edit')
}
function render(){
  sessionStorage.setItem('tripDay',day)
  const byDay=dates.map((_,i)=>plans.filter(p=>p.day===i).sort((a,b)=>a.time.localeCompare(b.time)))
  $('date').textContent=whole?'Whole trip':full(dates[day])
  $('summary').textContent=(loaded?count(whole?plans.length:byDay[day].length)+' · ':'')+'Puerto Rico time (AST)'
  $('daily').setAttribute('aria-pressed',!whole)
  $('all').setAttribute('aria-pressed',whole)
  Array.from($('days').children).forEach((b,i)=>{
    b.setAttribute('aria-pressed',!whole&&i===day)
    b.lastChild.textContent=loaded?(byDay[i].length?count(byDay[i].length):'Open'):'…'
  })
  $('picker').hidden=whole||!loaded
  $('hours').replaceChildren()
  if(!loaded)return
  if(whole){
    byDay.forEach((events,i)=>{
      const row=addText($('hours'),'div','')
      row.className='group'
      button(row,full(dates[i]),()=>selectDay(i))
      button(row,'＋ Add',()=>edit(9,null,i))
      events.forEach(eventCard)
    })
    return
  }
  if(!byDay[day].length){
    const box=addText($('hours'),'div','')
    box.className='empty'
    addText(box,'h3','A day wide open')
    addText(box,'div','Pick a time to start planning.')
    const quick=addText(box,'div','')
    for(const h of [9,13,18])button(quick,'＋ '+hour(h),()=>edit(h))
  }
  let last=-1
  for(const p of byDay[day]){
    const part=period(Number(p.time.slice(0,2)))
    if(part!==last)addText($('hours'),'h3',periods[part])
    last=part
    eventCard(p)
  }
  Array.from($('slots').children).forEach((b,h)=>{
    const n=byDay[day].filter(p=>p.time.startsWith(pad(h))).length
    b.classList.toggle('booked',n>0)
    b.setAttribute('aria-label','Add at '+hour(h)+', '+count(n)+' this hour')
  })
}
for(let h=0;h<24;h++)button($('slots'),hour(h),()=>edit(h))
$('daily').onclick=()=>selectDay(day)
$('all').onclick=()=>{whole=true;render()}
$('refresh').onclick=()=>sync(null,true)
function edit(h,p,index=day){
  editing=p
  $('heading').textContent=p?'Edit event':'Add event'
  $('eventName').value=p?.title||''
  $('notes').value=p?.notes||''
  $('clock').value=p?.time||pad(h)+':00'
  $('when').value=p?.day??index
  $('remove').hidden=!p
  modal.showModal()
}
$('add').onclick=()=>edit(9)
$('cancel').onclick=()=>modal.close()
$('remove').onclick=()=>{if(confirm('Delete this event?'))sync({...editing,remove:true})}
document.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  sync({...editing,title:$('eventName').value.trim(),notes:$('notes').value,time:$('clock').value,day:Number($('when').value)})
}
let saving=false
async function sync(change,manual=false){
  if(saving)return
  saving=!!change
  const ticket=++generation
  try{
    const r=await fetch('/plans',{cache:'no-store',method:change?'POST':'GET',body:JSON.stringify(change)})
    if(r.status===409){modal.close();saving=false;await sync();alert('Someone changed this event. Reopen it to review their edits.');return}
    if(r.status===503 && ticket===generation){
      $('status').textContent='Itinerary unavailable. Check the Cloudflare D1 binding named DB.'
      if(change)alert('Database unavailable. Your changes were not saved.')
      return
    }
    if(!r.ok)throw Error()
    const next=await r.json()
    if(ticket!==generation)return
    $('status').textContent=''
    if(change){day=change.day;modal.close()}
    loaded=true
    plans=next
    render()
    if(change)notify(change.remove?'Event deleted':'Event saved')
    else if(manual)notify('Itinerary refreshed')
  }catch{
    if(ticket===generation)$('status').textContent='Could not load the itinerary. Refresh to try again.'
    if(change)alert('Could not save. Check the connection and event name.')
  }finally{if(ticket===generation)saving=false}
}
$('share').onclick=async()=>{
  const link=location.origin+'/'
  try{
    await navigator.clipboard.writeText(link)
    notify('Link copied · Anyone can edit')
  }catch{prompt('Anyone with this link can view and edit the trip.',link)}
}
window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
render()
sync()


// Draw the coastline details and palm silhouettes.
let waves=''
for(let i=0;i<90;i++){
  const x=i*173%1200
  waves+='<rect x="'+x+'" y="'+(238+i*29%89)+'" width="'+(12+i*7%55)+'" height="2" fill="'+(Math.abs(x-830)<82?'#ffdf98':'#a8e7d7')+'" opacity=".65"/>'
}
$('ripples').innerHTML=waves
function palm(x,y,s){
  let art='<path d="M98 400 Q145 145 0 0 Q121 140 61 400Z"/>'
  for(const angle of [-47,-8,23,58,105,150,184,218]){
    art+='<g transform="rotate('+angle+')"><path d="M0 0Q90 -60 185 20Q90 -47 0 5"/>'
    for(let i=1;i<24;i++){
      const t=i/24,a=184*t,b=-115*t+135*t*t,l=46*Math.sin(t*3.14)
      art+='<path transform="translate('+a+' '+b+')" d="M0 0q12 3 19 '+l+'L-4 2 22 '+(-l*.48)+'Q7 -2 0 0"/>'
    }
    art+='</g>'
  }
  $('palms').innerHTML+='<g transform="translate('+x+' '+y+') scale('+s+')">'+art+'</g>'
}
palm(1040,62,.95)
palm(1160,155,.64)

