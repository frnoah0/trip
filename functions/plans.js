const reply = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})

export async function onRequest({request,env}) {
  const key = env.TRIP_KEY
  if(!key || !env.DB) return reply('Missing configuration',503)
  if(request.headers.get('X-Trip')!==key) return reply('Invalid trip link',403)
  const db=env.DB
  if(request.method==='POST'){
    const raw=await request.text()
    if(raw.length>5000)return reply('Too large',413)
    let event
    try { event=JSON.parse(raw) } catch { return reply('Invalid JSON',400) }
    const {id,version,day,time,title,notes,remove}=event||{}
    if(id!==undefined || remove){
      if(typeof id!=='string'||typeof version!=='string')return reply('Missing version',400)
    }
    let statement
    if(remove){
      statement=db.prepare('DELETE FROM events WHERE id=? AND version=?').bind(id,version)
    }else{
      if(!Number.isInteger(day)||day<0||day>7||typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||
        typeof title!=='string'||!title.trim()||title.length>100||typeof notes!=='string'||notes.length>600)
        return reply('Invalid event',400)
      const values=[crypto.randomUUID(),day,time,title.trim(),notes]
      statement=id===undefined
        ? db.prepare('INSERT INTO events(version,day,time,title,notes,id) VALUES(?,?,?,?,?,?)').bind(...values,crypto.randomUUID())
        : db.prepare('UPDATE events SET version=?,day=?,time=?,title=? ,notes=? WHERE id=? AND version=?').bind(...values,id,version)
    }
    const result=await statement.run()
    if(!result.meta.changes)return reply('Event changed',409)
  }else if(request.method!=='GET')return reply('Unsupported method',405)
  const {results}=await db.prepare('SELECT * FROM events ORDER BY day,time,id').all()
  return reply(results)
}
