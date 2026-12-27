const $=id=>document.getElementById(id)
const modal=document.querySelector('dialog')
const dates=Array.from({length:8},(_,i)=>new Date(2026,11,29+i))
const format=(d,options)=>d.toLocaleDateString('en-US',options)
const full=d=>format(d,{weekday:'long',month:'long',day:'numeric'})
const pad=n=>String(n).padStart(2,'0')
const hour=h=>(h%12||12)+' '+(h<12?'AM':'PM')
let day=Number(sessionStorage.getItem('tripDay'))||0, plans=[], editing, generation=0
function button(parent,text,action){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=action
  parent.append(b)
  return b
}
dates.forEach((d,i)=>{
  $('when').add(new Option(full(d),i))
  const b=button($('days'),format(d,{weekday:'short'}),()=>{day=i;render()})
  b.append(document.createElement('b'))
  b.lastChild.textContent=format(d,{month:'short',day:'numeric'})
})
function render(){
  sessionStorage.setItem('tripDay',day)
  $('date').textContent=full(dates[day])
  Array.from($('days').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===day))
  $('hours').replaceChildren()
  for(let h=0;h<24;h++){
    const row=document.createElement('div')
    row.className='row'
    row.innerHTML='<time>'+hour(h)+'</time><div></div>'
    for(const p of plans.filter(p=>p.day===day&&p.time.startsWith(pad(h))).sort((a,b)=>a.time.localeCompare(b.time))){
      const b=button(row.lastChild,(h%12||12)+p.time.slice(2)+(h<12?' AM':' PM')+' · '+p.title,()=>edit(h,p))
      b.className='plan'
      if(p.notes)b.appendChild(document.createElement('small')).textContent=p.notes
    }
    button(row,'＋',()=>edit(h)).setAttribute('aria-label','Add event at '+hour(h))
    $('hours').append(row)
  }
}
function edit(h,p){
  editing=p
  $('heading').textContent=p?'Edit event':'Add event'
  $('eventName').value=p?.title||''
  $('notes').value=p?.notes||''
  $('clock').value=p?.time||pad(h)+':00'
  $('when').value=day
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
async function sync(change){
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
    if(change||JSON.stringify(next)!==JSON.stringify(plans)){plans=next;render()}
  }catch{
    if(ticket===generation)$('status').textContent='Could not load the itinerary. Refresh to try again.'
    if(change)alert('Could not save. Check the connection and event name.')
  }finally{if(ticket===generation)saving=false}
}
$('share').onclick=async()=>{
  const link=location.origin+'/'
  try{
    await navigator.clipboard.writeText(link)
    alert('Link copied. Anyone with this link can view and edit the trip.')
  }catch{prompt('Anyone with this link can view and edit the trip.',link)}
}
window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
render()
sync()


// Draw the coastline details and palm silhouettes.
for(let i=0;i<90;i++){
  const x=i*173%1200
  $('ripples').innerHTML+='<rect x="'+x+'" y="'+(238+i*29%89)+'" width="'+(12+i*7%55)+'" height="2" fill="'+(Math.abs(x-830)<82?'#ffdf98':'#a8e7d7')+'" opacity=".65"/>'
}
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

