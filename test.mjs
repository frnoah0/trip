import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const child=spawn(process.execPath,['server.js','--share'],{env:{...process.env,TRIP_TEST:'1'},stdio:['ignore','pipe','inherit']})
try{
  const [data]=await once(child.stdout,'data')
  const url=new URL(String(data).split('\n')[0])
  assert.equal((await fetch(url)).status,200)
  const api=new URL('/plans',url)
  assert.equal((await fetch(api)).status,403)
  async function call(event,status=200){
    const result=await fetch(api,{headers:{'X-Trip':url.hash.slice(1)},method:event?'POST':'GET',body:JSON.stringify(event)})
    assert.equal(result.status,status)
    assert.match(result.headers.get('Cache-Control'),/no-store/)
    return result.json()
  }
  const draft={title:'Beach',notes:'Family',time:'23:59',day:7}
  await call({...draft,day:8},400)
  const [a]=await call(draft)
  assert.deepEqual(await call(),[a])
  const [b]=await call({...a,title:'Dinner'})
  await call(a,409)
  await call({...a,remove:true},409)
  assert.equal((await call())[0].title,'Dinner')
  assert.deepEqual(await call({...b,remove:true}),[])
  console.log('Passed: access, validation, add, refresh, update, stale edits, delete')
}finally{child.kill()}
