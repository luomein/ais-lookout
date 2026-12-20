import assert from 'node:assert/strict'
import worker from './worker.mjs'
import {localDB} from './local-db.mjs'
const DB=localDB(':memory:')
const base='https://localhost/tracks?source=demo416001234'
const url=base+'&session='+crypto.randomUUID()
const request=(url,body)=>worker.fetch(new Request(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),{DB})
const vs=[{id:'416001234',x:120,y:22,n:'My vessel'},{id:'416100001',x:121,y:23,n:'Pinned',type:30}]
for(const seq of [2,1,2])assert.equal((await request(url,{seq,t:Date.now(),vs})).status,200)
assert.equal((await (await request(base)).json())[0].frames,2)
assert.deepEqual((await (await request(url)).json()).map(f=>f.seq),[1,2])
assert.equal((await (await request(url+'&before=2')).json())[0].vs[1].id,vs[1].id)
assert.deepEqual(await (await request(url.replace('demo','ais'))).json(),[])
assert.equal((await request(url,{seq:3,t:Date.now(),vs:vs.slice(1)})).status,400)
assert.equal((await (await request(url)).json())[0].vs[1].type,30)
console.log('database checks passed')
const shared='https://localhost/tracks?source=mpb'
const prefs=shared+'&pins'
assert.equal(await (await request(prefs)).json(),null)
for(const value of [false,true]){
 assert.equal((await request(prefs,{'416100001':value})).status,200)
 assert.deepEqual(await (await request(prefs)).json(),{'416100001':value})
}
assert.equal(await (await request(prefs.replace('mpb','sample'))).json(),null)
const independent=shared+'&session='+crypto.randomUUID()
assert.equal((await request(independent,{seq:1,t:Date.now(),ownId:null,vs:vs.slice(1)})).status,200)
assert.equal((await (await request(shared)).json())[0].ownId,null)
assert.deepEqual((await (await request(independent)).json())[0].vs.map(v=>v.id),['416100001'])
assert.equal((await (await request(shared.replace('mpb','sample'))).json())[0].source,'demo416001234')
console.log('shared pins, independent sessions and legacy history passed')
const t=Date.now()
for(const [seq,points] of [[2,[{...vs[1],s:9.2}]],[3,[{...vs[0],s:0}]]]){
 assert.equal((await request(independent,{seq,t:t+seq,vs:points})).status,200)
}
const history=await (await request(shared+'&history')).json()
assert.equal(history.length,2)
const pinned=history.find(x=>x.id===vs[1].id)
assert.equal(pinned.last,t+2)
assert.equal(pinned.s,9.2)
assert.equal(pinned.seq,2)
assert.equal(history.find(x=>x.id===vs[0].id).s,0)
const legacy=await (await request(shared.replace('mpb','sample')+'&history')).json()
assert.equal(legacy.length,2)
assert.equal(legacy[0].source,'demo416001234')
console.log('per-vessel history passed')
const usage=await (await request('https://localhost/tracks?usage')).json()
assert.equal(usage.engine,'SQLite')
assert(usage.bytes>0)
assert.deepEqual(usage.groups.map(g=>[g.sessions,g.frames,g.pins]),[[1,3,1],[1,2,0]])
console.log('storage usage passed')
assert.equal((await request(independent+'&rename',{name:'  '})).status,400)
for(const name of ['Kaohsiung','高雄 · Morning']){
 assert.equal((await request(independent+'&rename',{name})).status,200)
 assert.equal((await (await request(shared)).json())[0].name,name)
}
assert.equal((await (await request(independent)).json()).length,3)
assert.equal((await (await request(shared.replace('mpb','sample'))).json())[0].name,null)
console.log('session naming passed')
const other=shared+'&session='+crypto.randomUUID()
await request(other,{seq:1,t:Date.now(),vs})
const remove=independent+'&delete'
const confirmation={frames:3,name:'高雄 · Morning'}
assert.equal((await request(remove,{...confirmation,frames:2})).status,409)
assert.equal((await request(remove,{...confirmation,name:null})).status,409)
assert.equal((await (await request(independent)).json()).length,3)
assert.deepEqual(await (await request(remove,confirmation)).json(),{deleted:3})
assert.equal((await (await request(independent)).json()).length,0)
assert.equal(DB.prepare('SELECT * FROM session_names').all().results.length,0)
assert.equal((await (await request(other)).json()).length,1)
assert.deepEqual(await (await request(prefs)).json(),{'416100001':true})
assert.equal((await (await request(url)).json()).length,2)
assert.deepEqual(await (await request(other+'&delete',{frames:1,name:null})).json(),{deleted:1})
console.log('confirmed session deletion passed')
{
 const target=shared+'&session='+crypto.randomUUID(), t=Date.now()
 const snapshot=async endpoint=>(await request(endpoint)).json()
 const before=await snapshot(shared),settings=await snapshot(prefs)
 for(let seq=1;seq<=3;seq++){
  const points=[{...vs[0],s:[0,4,11,5][seq],y:21+seq}]
  if(seq!==2)points.push({...vs[1],x:121+seq})
  assert.equal((await request(target,{seq,t:t+seq,vs:points})).status,200)
 }
 await request(target+'&rename',{name:'Trip'})
 const archive=(frames,name)=>request(target+'&archive',{frames,name})
 assert.equal((await archive(2,'Trip')).status,409)
 assert.equal((await archive(3,null)).status,409)
 assert.equal((await snapshot(target)).length,3)
 assert.deepEqual(await (await archive(3,'Trip')).json(),{archived:3})
 assert.deepEqual(await snapshot(target),[])
 assert.deepEqual(await snapshot(shared),before)
 assert.deepEqual(await snapshot(prefs),settings)
 const [a,b]=await snapshot(shared+'&summaries')
 assert.deepEqual([a.name,a.first,a.last,a.south,a.north,a.maxSpeed],['Trip',t+1,t+3,22,24,11])
 assert.ok(Math.abs(a.distance-120.08)<0.01)
 assert.deepEqual([b.distance,b.maxSpeed,b.west,b.east],[0,null,122,124])
 assert.equal((await request(target,{seq:4,t,vs})).status,409)
 assert.deepEqual(await snapshot(shared.replace('mpb','sample')+'&summaries'),[])
 assert.equal((await request(url+'&archive',{frames:2,name:null})).status,200)
 console.log('archive checks passed')
}
{
 const id=crypto.randomUUID(),target=shared+'&session='+id
 const post=body=>request('https://localhost/tracks?retention',body)
 const status=async()=> (await request('https://localhost/tracks?usage')).json()
 const stats=(await status()).groups[0]
 assert.equal(stats.archived,1);assert.equal(stats.summaries,2);assert.ok(stats.summaryBytes>0)
 DB.prepare('INSERT INTO track_frames VALUES (?,?,?,?,?)').bind('mpb',id,1,Date.now()-3*86400000,JSON.stringify({vs})).run()
 assert.equal((await status()).days,0)
 assert.deepEqual(await (await post({action:'check'})).json(),{done:true})
 for(const days of [-1,0.5,36501])assert.equal((await post({action:'save',days})).status,400)
 await post({action:'save',days:2})
 assert.equal((await status()).days,2)
 assert.deepEqual(await (await post({action:'check',active:id})).json(),{done:true})
 assert.deepEqual(await (await post({action:'check'})).json(),{archived:1})
 assert.deepEqual(await (await post({action:'check'})).json(),{done:true})
 assert.equal((await status()).groups[0].summaries,4)
 await post({action:'save',days:0})
 assert.equal((await status()).days,0)
 console.log('retention checks passed')
}

const sourceURL='https://localhost/source-info'
const oldFetch=globalThis.fetch
try{
 globalThis.fetch=async url=>{
  assert.match(url,/^https:\/\/raw\.githubusercontent\.com\/luomein\/(ais-lookout|other)\/HEAD\/site\.json$/)
  return Response.json({name:'Test',parser:'parsers/mpb.mjs',endpoint:'https://mpbais.motcmpb.gov.tw/aismpb/tools/geojsonais.ashx'})
 }
 const first='https://github.com/luomein/ais-lookout.git',second='https://github.com/luomein/other.git'
 for(const url of [first,second,first.slice(0,-4)])assert.equal((await request(sourceURL,{url})).status,200)
 assert.equal((await request(sourceURL,{url:'https://secret@github.com/user/repo'})).status,400)
 globalThis.fetch=async()=>Response.json({parser:'unknown'})
 assert.equal((await request(sourceURL,{url:second})).status,422)
 assert.deepEqual((await (await request(sourceURL)).json()).urls,[first,second])
 console.log('Repository history passed')
}finally{globalThis.fetch=oldFetch}
