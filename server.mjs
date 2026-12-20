import http from 'node:http'
import fs from 'node:fs'
import worker from './worker.mjs'
import {localDB} from './local-db.mjs'
const DB=localDB(process.env.LOOKOUT_DB_PATH || 'lookout.sqlite')
const url='http://127.0.0.1:8741'
http.createServer(async(req,res)=>{
 if(!['/ais','/tracks','/source-info'].includes(req.url.split('?')[0])){
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'})
 return res.end(fs.readFileSync(new URL('index.html',import.meta.url)))
 }
 const r=await worker.fetch(new Request(url+req.url,{method:req.method,headers:req.headers,body:req.method==='POST'?req:undefined,duplex:'half'}),{DB})
 res.writeHead(r.status,Object.fromEntries(r.headers))
 res.end(await r.text())
}).listen(8741,'127.0.0.1',()=>console.log('Open '+url))
