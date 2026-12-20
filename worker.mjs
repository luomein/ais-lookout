import {site,parse} from './source.mjs'
export {parse}
function typeCode(value){
 const raw=String(value??'').trim()
 return /^\d{1,2}$/.test(raw)?Number(raw):null
}
function distanceNm(a,b){
 const r=Math.PI/180
 const h=Math.sin((b.y-a.y)*r/2)**2+Math.cos(a.y*r)*Math.cos(b.y*r)*Math.sin((b.x-a.x)*r/2)**2
 return 6880.13*Math.asin(Math.sqrt(Math.min(1,h)))
}
async function archiveSession(db,source,session,frames,name,reply,days=0){
 const summaries=new Map(),previous=new Map()
 let seq=0,count=0
 while(count<frames){
  const {results}=await db.prepare('SELECT seq,captured,vessels FROM track_frames WHERE source=? AND session=? AND seq>? ORDER BY seq LIMIT 100').bind(source,session,seq).all()
  if(!results.length)break
  for(const row of results){
   count++;seq=row.seq
   const data=JSON.parse(row.vessels),t=row.captured
   for(const v of Array.isArray(data)?data:data.vs){
    const {id,x,y,s}=v,prev=previous.get(id)
    if(!Number.isFinite(x)||!Number.isFinite(y)||!id)throw Error()
    const a=summaries.get(id)||{id,west:x,east:x,south:y,north:y,first:t,last:t,distance:0,maxSpeed:null}
    a.west=Math.min(a.west,x);a.east=Math.max(a.east,x)
    a.south=Math.min(a.south,y);a.north=Math.max(a.north,y)
    a.first=Math.min(a.first,t)
    if(t>=a.last)Object.assign(a,{last:t,n:v.n,type:v.type,s})
    if(Number.isFinite(s)&&s>=0&&s<102.3)a.maxSpeed=Math.max(a.maxSpeed??0,s)
    if(prev?.seq===seq-1)a.distance+=distanceNm(prev,v)
    previous.set(id,{seq,x,y});summaries.set(id,a)
   }
  }
 }
 if(count!==frames||!summaries.size)return reply({error:'Session changed'},409)
 // Frames are immutable. Check the snapshot again inside the atomic batch.
 const [insert]=await db.batch([
  db.prepare(`INSERT INTO session_archives SELECT ?,?,?,?
   WHERE (SELECT count(*) FROM track_frames WHERE source=? AND session=?)=?
   AND (SELECT name FROM session_names WHERE source=? AND session=?) IS ? AND (?=0 OR (SELECT days FROM archive_policy WHERE id=1)=?)`)
   .bind(source,session,name,JSON.stringify([...summaries.values()]),source,session,frames,source,session,name,days,days),
  ...['track_frames','session_names'].map(table=>db.prepare('DELETE FROM '+table+' WHERE source=? AND session=? AND EXISTS(SELECT 1 FROM session_archives WHERE source=? AND session=?)').bind(source,session,source,session))
 ])
 return insert.meta.changes===1?reply({archived:frames}):reply({error:'Session changed'},409)
}
const feeds=new Map()
async function tracks(req,db){
 const url=new URL(req.url),q=url.searchParams
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
 const policy=async()=> (await db.prepare('SELECT days FROM archive_policy WHERE id=1').all()).results[0]?.days??0
 if(q.has('retention')){
  if(req.method!=='POST'||req.headers.get('Content-Type')!=='application/json'||(req.headers.has('Origin')&&req.headers.get('Origin')!==url.origin))return reply({},403)
  try{
   const body=await req.json()
   if(body.action==='save'){
    const {days}=body
    if(!Number.isInteger(days)||days<0||days>36500)return reply({},400)
    await db.prepare('INSERT OR REPLACE INTO archive_policy VALUES (1,?)').bind(days).run()
    return reply({days})
   }
   if(body.action!=='check')return reply({},400)
   const days=await policy()
   if(!days)return reply({done:true})
   const {results}=await db.prepare(`SELECT source,session,name,count(*) AS frames FROM track_frames
    LEFT JOIN session_names USING(source,session) WHERE session<>?
    GROUP BY source,session HAVING max(captured)<=? ORDER BY max(captured) LIMIT 1`)
    .bind(body.active||'',Date.now()-days*86400000).all()
   if(!results.length)return reply({done:true})
   const a=results[0]
   return await archiveSession(db,a.source,a.session,a.frames,a.name,reply,days)
  }catch{return reply({error:'Auto-archive unavailable'},503)}
 }
 if(q.has('usage')&&req.method==='GET'){
  try{
   const {results,meta}=await db.prepare(`SELECT
    CASE WHEN source='sample' OR source LIKE 'demo%' THEN 'sample' ELSE 'mpb' END AS category,
    count(DISTINCT session) AS sessions,count(*) AS frames,max(captured) AS latest
    FROM track_frames GROUP BY category`).all()
   const stats=await db.prepare(`SELECT CASE WHEN source='sample' OR source LIKE 'demo%' THEN 'sample' ELSE 'mpb' END AS category,
    count(*) AS archived,sum(json_array_length(summaries)) AS summaries,sum(length(CAST(summaries AS BLOB))) AS summaryBytes
    FROM session_archives GROUP BY category`).all()
   const pins=await db.prepare('SELECT scope,settings FROM pin_settings').all()
   const groups=['mpb','sample'].map(category=>{
    const row=results.find(x=>x.category===category)
    const a=stats.results.find(x=>x.category===category)
    return {category,archived:a?.archived||0,summaries:a?.summaries||0,summaryBytes:a?.summaryBytes||0,sessions:row?.sessions||0,frames:row?.frames||0,latest:row?.latest||null,
     pins:Object.keys(JSON.parse(pins.results.find(x=>x.scope===category)?.settings||'{}')).length}
   })
   return reply({days:await policy(),engine:db.storageBytes?'SQLite':'Cloudflare D1',bytes:db.storageBytes?db.storageBytes():meta?.size_after??null,groups})
  }catch{return reply({error:'Database statistics unavailable'},503)}
 }
 const source=q.get('source'),session=q.get('session')
 if(!/^(mpb|sample|gpsGPS|(?:demo|ais)\d{9})$/.test(source)||session!==null&&!/^[0-9a-f-]{36}$/.test(session))return reply({},400)
 const shared=source==='mpb'||source==='sample'
 try{
  if(shared&&q.has('pins')){
   if(req.method==='GET'){
    const {results}=await db.prepare('SELECT settings FROM pin_settings WHERE scope=?').bind(source).all()
    return reply(results.length?JSON.parse(results[0].settings):null)
   }
   if(req.method!=='POST'||req.headers.get('Content-Type')!=='application/json'||(req.headers.has('Origin')&&req.headers.get('Origin')!==url.origin))return reply({},403)
   const pins=await req.json()
   if(!pins||typeof pins!=='object'||Array.isArray(pins)||Object.entries(pins).some(([id,b])=>!/^\d{1,9}$/.test(id)||typeof b!=='boolean'))return reply({},400)
   await db.prepare('INSERT INTO pin_settings VALUES (?,?) ON CONFLICT(scope) DO UPDATE SET settings=excluded.settings').bind(source,JSON.stringify(pins)).run()
   return reply({saved:true})
  }
  if(req.method==='POST'){
   if(!session||req.headers.get('Content-Type')!=='application/json'||(req.headers.has('Origin')&&req.headers.get('Origin')!==url.origin))return reply({},403)
   if(q.has('delete')||q.has('archive')){
    const {frames,name}=await req.json()
    if(!Number.isSafeInteger(frames)||frames<1||!(name===null||typeof name==='string'))return reply({},400)
    if(q.has('archive'))return await archiveSession(db,source,session,frames,name,reply)
    const result=await db.batch([
     db.prepare(`DELETE FROM track_frames WHERE source=? AND session=?
       AND (SELECT count(*) FROM track_frames WHERE source=? AND session=?)=?
       AND (SELECT name FROM session_names WHERE source=? AND session=?) IS ?`)
       .bind(source,session,source,session,frames,source,session,name),
     db.prepare(`DELETE FROM session_names WHERE source=? AND session=?
       AND NOT EXISTS(SELECT 1 FROM track_frames WHERE source=? AND session=?)`).bind(source,session,source,session)
    ])
    return result[0].meta.changes===frames?reply({deleted:frames}):reply({error:'Session changed'},409)
   }
   if(q.has('rename')){
    const {name}=await req.json()
    if(typeof name!=='string'||!name.trim()||name.length>80)return reply({},400)
    const update=await db.prepare('INSERT INTO session_names SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM track_frames WHERE source=? AND session=?) ON CONFLICT(source,session) DO UPDATE SET name=excluded.name').bind(source,session,name.trim(),source,session).run()
    if(!(update.meta??update).changes)return reply({},404)
    return reply({name:name.trim()})
   }
   const {seq,t,vs,ownId=null}=await req.json()
   if(!Number.isSafeInteger(seq)||seq<1||!Number.isSafeInteger(t)||Math.abs(t-Date.now())>86400000||!Array.isArray(vs)||!vs.length||(!shared&&vs[0].id!==source.slice(source.startsWith('demo')?4:3))||(shared&&ownId!==null&&(typeof ownId!=='string'||! /^(GPS|\d{9})$/.test(ownId))))return reply({},400)
   const rows=vs.map(v=>{
    if(typeof v.id!=='string'||!/^([0-9]{1,9}|GPS)$/.test(v.id)||!Number.isFinite(v.x)||Math.abs(v.x)>180||!Number.isFinite(v.y)||Math.abs(v.y)>90)throw Error()
    const num=x=>Number.isFinite(x)?x:null
    return {id:v.id,n:String(v.n).slice(0,100),x:v.x,y:v.y,s:num(v.s),c:num(v.c),heading:num(v.heading),type:typeCode(v.type),time:String(v.time||'').slice(0,32),d:String(v.d||'').slice(0,100)}
   })
   const write=await db.prepare('INSERT OR IGNORE INTO track_frames SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM session_archives WHERE source=? AND session=?)').bind(source,session,seq,t,JSON.stringify(shared?{ownId,vs:rows}:rows),source,session).run()
   if(!(write.meta??write).changes&&(await db.prepare('SELECT 1 FROM session_archives WHERE source=? AND session=?').bind(source,session).all()).results.length)return reply({error:'Archived session'},409)
   return reply({saved:true})
  }
  if(req.method!=='GET')return reply({},405)
  if(!session&&shared){
   const filter=source==='sample'?"(source='sample' OR source LIKE 'demo%')":"(source='mpb' OR source='gpsGPS' OR source LIKE 'ais%')"
   if(q.has('summaries')){
    const {results}=await db.prepare(`SELECT name,summaries FROM session_archives WHERE ${filter}`).all()
    return reply(results.flatMap(row=>JSON.parse(row.summaries).map(v=>({...v,name:row.name}))))
   }
   if(q.has('history')){
    const {results}=await db.prepare(`WITH points AS (
      SELECT source,session,seq,captured,j.value AS point,json_extract(j.value,'$.id') AS vessel
      FROM track_frames,json_each(CASE WHEN json_type(vessels)='array' THEN vessels ELSE json_extract(vessels,'$.vs') END) j
      WHERE ${filter}
     ), ranked AS (
      SELECT *,min(captured) OVER (PARTITION BY source,session,vessel) AS first,
       row_number() OVER (PARTITION BY source,session,vessel ORDER BY captured DESC,seq DESC) AS rn FROM points
     )
     SELECT source,session,vessel,first,captured AS last,seq,json_extract(point,'$.s') AS s,
      json_extract(point,'$.n') AS n,json_extract(point,'$.type') AS type
     FROM ranked WHERE rn=? ORDER BY last DESC`).bind(1).all()
    return reply(results.map(({vessel,...row})=>({...row,id:vessel})))
   }
   const {results}=await db.prepare(`SELECT source,session,min(captured) AS start,count(*) AS frames,json_extract(vessels,'$.ownId') AS ownId,name FROM track_frames LEFT JOIN session_names USING(source,session) WHERE ${filter} GROUP BY source,session ORDER BY start DESC`).all()
   return reply(results)
  }
  if(!session){
   const {results}=await db.prepare('SELECT session,min(captured) AS start,count(*) AS frames FROM track_frames WHERE source=? GROUP BY session ORDER BY start DESC LIMIT 100').bind(source).all()
   return reply(results)
  }
  const {results}=await db.prepare('SELECT seq,captured AS t,vessels FROM track_frames WHERE source=? AND session=? AND seq<? ORDER BY seq DESC LIMIT 720').bind(source,session,Number(q.get('before'))||Number.MAX_SAFE_INTEGER).all()
  return reply(results.reverse().map(({seq,t,vessels})=>({seq,t,...(shared?JSON.parse(vessels):{vs:JSON.parse(vessels)})})))
 }catch{return reply({error:'Track database unavailable'},503)}
}
function compatible(config){
 return config.parser===site.parser && (config.endpoint===site.endpoint || site.allowedEndpoints?.includes(config.endpoint))
}
async function sourceInfo(req,db){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
 try{
  if(req.method==='POST'){
   const origin=req.headers.get('Origin')
   if((origin&&origin!==new URL(req.url).origin)||!req.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Invalid request'},403)
   const url=(await req.json().catch(()=>null))?.url
   const match=typeof url==='string'&&/^https:\/\/github\.com\/([a-z0-9-]{1,39})\/([a-z0-9_-][a-z0-9_.-]{0,99}?)(?:\.git)?\/?$/i.exec(url.trim())
   if(!match)return reply({error:'Enter a public GitHub repository URL without credentials.'},400)
   const path=(match[1]+'/'+match[2]).toLowerCase()
   let config
   try{
    const result=await fetch('https://raw.githubusercontent.com/'+path+'/HEAD/site.json',{redirect:'manual',signal:AbortSignal.timeout(10000)})
    if(!result.ok)return reply({error:'GitHub returned HTTP '+result.status+' for site.json. Check that the repository is public and the file is on its default branch.'},422)
    config=await result.json()
   }catch(error){console.warn('GitHub source request failed',error.name,error.message);return reply({error:'Cannot read site.json from the public repository’s default branch.'},422)}
   if(!config||!compatible(config))return reply({error:'This repository needs a parser or endpoint that this deployment has not enabled.'},422)
   const {endpoint,parser}=config
   const name=typeof config.name==='string'?config.name.slice(0,100):path
   await db.prepare('INSERT OR REPLACE INTO repository_history(url,config) VALUES (?,?)').bind('https://github.com/'+path+'.git',JSON.stringify({name,endpoint,parser})).run()
  }else if(req.method!=='GET')return reply({error:'Invalid method'},405)
  const rows=db?(await db.prepare('SELECT url,config FROM repository_history ORDER BY id DESC').all()).results:[]
  const active=rows.length?JSON.parse(rows[0].config):site
  return reply({urls:rows.map(row=>row.url),name:active.name,parser:active.parser,host:new URL(active.endpoint).hostname})
 }catch{return reply({error:'Repository history unavailable.'},503)}
}
export default {async fetch(req,env){
 if(new URL(req.url).pathname==='/tracks')return tracks(req,env?.DB)
 if(new URL(req.url).pathname==='/source-info')return sourceInfo(req,env?.DB)
 if(new URL(req.url).pathname!='/ais')return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8'}})
 try{
 const row=env?.DB&&(await env.DB.prepare('SELECT config FROM repository_history ORDER BY id DESC LIMIT 1').all()).results[0]
 const active=row?JSON.parse(row.config):site
 if(!compatible(active))throw Error()
 const started=Date.now()
 const cache=feeds.get(active.endpoint)
 if(!cache||started-cache.started>=30000){
 const r=await fetch(active.endpoint,{redirect:'manual',headers:active.endpoint===site.endpoint?site.headers||{}:{},signal:AbortSignal.timeout(25000)})
 if(!r.ok)throw Error()
 const v=parse(await r.json()).filter(row=>typeof row?.id==='string'&&/^[0-9]{1,9}$/.test(row.id)&&typeof row.n==='string'&&Number.isFinite(row.x)&&Math.abs(row.x)<=180&&Number.isFinite(row.y)&&Math.abs(row.y)<=90)
 if(!v.length)throw Error()
 if(started>=(feeds.get(active.endpoint)?.started||0))feeds.set(active.endpoint,{v,at:Date.now(),started})
 }
 const {at,v}=feeds.get(active.endpoint)
 return Response.json({at,v,provider:active.name},{headers:{'Cache-Control':'no-store'}})
 }catch(error){console.warn('AIS request failed',error.name,error.message);return Response.json({error:'AIS feed unavailable'},{status:502})}
}}
