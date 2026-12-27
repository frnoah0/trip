import http from 'node:http'
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {onRequest} from './functions/plans.js'
import {fileURLToPath} from 'node:url'
import os from 'node:os'
import crypto from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const port=Number(process.env.TRIP_PORT||3030)
const shared=process.argv.includes('--share')
const key=shared?crypto.randomUUID():'local'
const db=new DatabaseSync(process.env.TRIP_TEST==='1'?':memory:':'local.sqlite')
db.exec(fs.readFileSync('schema.sql','utf8'))
// Run the Pages handler locally using the same SQL as D1.
const DB={prepare(sql){
  const stmt=db.prepare(sql)
  return {bind:(...args)=>({run:()=>({meta:stmt.run(...args)})}),all:()=>({results:stmt.all()})}
}}
const files=new Map([['/',['index.html','text/html']],['/app.js',['app.js','text/javascript']],['/style.css',['style.css','text/css']]])
http.createServer(async(req,res)=>{
  try{
    const path=req.url.split('?')[0]
    res.setHeader('Cache-Control','no-store')
    if(files.has(path)){
      const [name,type]=files.get(path)
      res.setHeader('Content-Type',type+'; charset=utf-8')
      return res.end(fs.readFileSync('public/'+name))
    }
    if(path!=='/plans'){res.writeHead(404);return res.end()}
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){body+=chunk;if(body.length>5000){res.writeHead(413);return res.end()}}
    const request=new Request('http://localhost/plans',{method:req.method,headers:{'X-Trip':req.headers['x-trip']||''},body:body||undefined})
    const response=await onRequest({request,env:{DB,TRIP_KEY:key}})
    res.writeHead(response.status,Object.fromEntries(response.headers))
    res.end(await response.text())
  }catch(error){console.error(error);res.writeHead(500);res.end()}
}).listen(port,shared?'0.0.0.0':'127.0.0.1',()=>{
  for(const ip of ['127.0.0.1',...Object.values(os.networkInterfaces()).flat().filter(i=>shared&&!i.internal&&i.family==='IPv4').map(i=>i.address)])
    console.log('http://'+ip+':'+port+'/'+(shared?'#'+key:''))
})

