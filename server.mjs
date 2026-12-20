import https from 'node:https'
import dns from 'node:dns'
import {Readable} from 'node:stream'
// Pin the checked IPv4 address to this TLS connection. Never follow redirects.
function publicFeed(url,{headers,signal}){
 return new Promise((resolve,reject)=>{
  const target=new URL(url)
  if(!/^(?:[a-z0-9-]+\.)+[a-z]{2,63}$/.test(target.hostname))return reject(Error('Public hostname required'))
  const lookup=(host,opts,done)=>dns.lookup(host,{family:4},(err,ip)=>{
   if(err)return done(err)
   const [a,b]=ip.split('.').map(Number)
   if([0,10,127].includes(a)||a>=224||a===100&&b>=64&&b<=127||a===169&&b===254||
      a===172&&b>=16&&b<=31||a===192&&[0,88,168].includes(b)||a===198&&[18,19,51].includes(b)||a===203&&b===0)
    return done(Error('Non-public address'))
   done(null,ip,4)
  })
  https.get(target,{headers,signal,lookup,agent:false,family:4},res=>{
   if(res.statusCode!==200){res.resume();reject(Error('Feed HTTP error'));return}
   resolve(new Response(Readable.toWeb(res)))
  }).on('error',reject)
 })
}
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
 const r=await worker.fetch(new Request(url+req.url,{method:req.method,headers:req.headers,body:req.method==='POST'?req:undefined,duplex:'half'}),{DB,publicFeed})
 res.writeHead(r.status,Object.fromEntries(r.headers))
 res.end(await r.text())
}).listen(8741,'127.0.0.1',()=>console.log('Open '+url))
