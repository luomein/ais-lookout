import {parse} from './worker.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
let data=parse({features:[[120,22,416111111],[121,23,416111111],[90,22,456],[120,22,0]].map(([x,y,MMSI])=>({properties:{MMSI,Ship_and_Cargo_Type:'30',SOG:'9.5',COG:11,ShipName:'Test'},geometry:{coordinates:[x,y]}}))})
assert.equal(data[0].type,30);assert.equal(data.length,1);assert.equal(data[0].x,121);assert.equal(data[0].s,9.5)
const ctx=new Proxy({measureText:()=>({width:44})},{get:(o,k)=>o[k]||(()=>{})})
const elements={}
globalThis.document={querySelector:s=>elements[s]??={style:{},clientWidth:850,clientHeight:620,getContext:()=>ctx}}
Object.assign(globalThis,{fetch:async()=>({ok:true,json:async()=>({saved:true})}),devicePixelRatio:2,window:{},localStorage:{},setInterval:()=>0})
await new (Object.getPrototypeOf(async()=>{}).constructor)('assert',fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+`
const repoInput=$('#repoUrl'),recentRepos=$('#repoHistory')
recentRepos.parentElement={}
showRepositories(repoInput,{urls:[]})
assert.equal(recentRepos.parentElement.hidden,true)
assert.equal(repoInput.value,'')
showRepositories(repoInput,{urls:['latest','previous']})
assert.equal(recentRepos.parentElement.hidden,false)
assert.equal(recentRepos.value,'latest')
assert.equal(repoInput.value,'latest')
assert.equal(targets.length,13)
assert.match($('#liveControls').innerHTML,/<circle [^>]*fill="#ff4545"/)
assert.match($('#speedKey').innerHTML,/>15</)
assert.equal(speedScale([{s:2},{s:10},{s:102.3},{s:null},{s:-1}]),10)
assert.equal(speedScale([{s:0}]),0)
assert.match($('#speedKey').innerHTML,/Stationary/)
assert.equal(speedScale([]),0)
assert.match($('#speedKey').innerHTML,/No speed data/)
const brightness=(color,s)=>speedColor(color,s,10).slice(4,-1).split(',').reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0)
assert(brightness(mint,0)<brightness(gold,5)&&brightness(gold,5)<brightness(blue,10))
assert.match($('#ownLine').innerHTML,/Spectrum/)
assert.match($('#nearby').innerHTML,/Unpin 416100001/)
assert.match($('#nearby').innerHTML,/Pin 416100004/)
assert(!$('#nearby').innerHTML.includes('Spectrum'))
const distances=[...$('#nearby').innerHTML.matchAll(/>([0-9.]+) nm/g)].map(m=>+m[1])
assert.equal(distances.length,12)
assert.deepEqual(distances,[...distances].sort((a,b)=>a-b))
let coastFills=0
const coastCtx=new Proxy({fill:()=>coastFills++},{get:(o,k)=>o[k]||(()=>{})})
drawLand(coastCtx,own,200,v=>pos(v,own))
assert.ok(coastFills>0)
assert.deepEqual([1,20,21,100,101,200].map(coastLevel),[0,0,1,1,2,2])
// Test the actual projected rings, independent of the mock canvas.
function checkCoast(x,y,nm){
 const center={x,y},rings=[]
 let ring
 const g=new Proxy({moveTo(a,b){ring=[[a,b]];rings.push(ring)},lineTo(a,b){ring.push([a,b])},
  fill(){g.count=rings.length}}, {get:(o,k)=>o[k]||(()=>{})})
 const previous=cfg.range
 cfg.range=nm
 drawLand(g,center,200,p=>pos(p,center))
 cfg.range=previous
 assert.ok(Number.isInteger(g.count),'No tiles at '+[x,y,nm])
 let inside=false
 for(const points of rings.slice(0,g.count)){
  let [u,v]=points.at(-1)
  for(const [a,b] of points){
   assert.ok(Number.isFinite(a)&&Number.isFinite(b))
   if((b>0)!==(v>0)&&a-b*(u-a)/(v-b)>0)inside=!inside
   u=a;v=b
  }
 }
 return inside
}
for(const r of [10,50,150]){
 for(const [x,y] of [[120.98,23.71],[-122.25,38.45],[150.6,-33.8],[2.35,48.86],[-46.6,-23.5],[31.2,30.05],[25,-82]]){
  assert.equal(checkCoast(x,y,r),true,'Missing land '+[x,y,r])
 }
 assert.equal(checkCoast(-123.35,37.8,r),false)
}
for(const x of [179.99,-179.99])checkCoast(x,66.5,150)

cfg.coast=false;refresh();assert.equal(targets.length,13);cfg.coast=true
const northPoint=targets.find(t=>t.v.id==='416100001')
orient(true)
const bowPoint=targets.find(t=>t.v.id==='416100001')
assert.ok(Math.abs(bowPoint.a-northPoint.a)>10)
bowPoint.v.type=30;assert.equal(hit({offsetX:bowPoint.a,offsetY:bowPoint.b}).id,bowPoint.v.id)
assert.match($('#tip').innerHTML,/船舶種類 · 漁船/)
assert.equal(vesselType(null),'未提供')
assert.equal(bearing({heading:0,c:70}),0)
assert.equal(bearing({heading:511,c:360}),null)
orient(false)
assert.equal(targets.find(t=>t.v.id===bowPoint.v.id).a,northPoint.a)
range(2);control('Start');assert.deepEqual(frames.at(-1).vs.map(v=>v.id),[cfg.id,'416100001','416100003']);control('Pause');control('Stop');pin('416100001');assert(!pins['416100001']);go('Vessels');await openSession('');range(20);orient(true);assert.equal(targets.length,13);assert.equal(replay.data.length,34);go('Configuration')
assert.equal($('#intervalBrief').textContent,cfg.period+' s')
assert($('#simBrief').textContent.includes(cfg.id))
assert.equal($('#alarmBrief').textContent,'Off')
assert.equal(archiveBrief(0),'Auto-archive off')
assert.equal(archiveBrief(1),'Auto-archive after 1 day')
assert.equal(archiveBrief(30),'Auto-archive after 30 days')
assert.equal((main.innerHTML.match(/<details class=configGroup/g)||[]).length,4)
for(const label of ['Save data source','Save alarm','Save interval'])assert(main.innerHTML.includes(label))
go('Live');assert.equal(cfg.period,60)
let now=100000,tick,calls=0
Date.now=()=>now
globalThis.setInterval=fn=>{tick=fn;return 1}
const baseShip={...own,id:cfg.id,x:120,y:22}
const vessel=(id,y)=>({...baseShip,id,n:id,y})
const traffic=[[baseShip,vessel('111111111',22.01),vessel('222222222',22.02),vessel('333333333',22.03)],
 [baseShip,vessel('111111111',22.03),vessel('222222222',22.01),vessel('444444444',22.02)]]
globalThis.fetch=async url=>{if(url.startsWith('/tracks'))return {ok:true,json:async()=>({saved:true})};calls++;return {ok:true,json:async()=>({at:now,v:traffic[(calls-1)%2]})}}
cfg.mode='ais';control('Start');await Promise.resolve();await Promise.resolve()
assert.equal(calls,1);assert.equal($('#remaining').textContent,'Next AIS in 60 s')
const targetNames=()=>[...$('#nearby').innerHTML.matchAll(/<b>([0-9]+)<[/]b>/g)].map(m=>m[1])
assert.deepEqual(targetNames(),['111111111','222222222','333333333'])
const firstStamp=$('#targetOrder').textContent
$('#nearby').scrollTop=120;refresh();assert.equal($('#nearby').scrollTop,120)
now+=59000;tick();assert.equal(calls,1)
now+=1000;tick();assert.equal(calls,2);await Promise.resolve();await Promise.resolve()
assert.deepEqual(targetNames(),['222222222','444444444','111111111'])
assert.equal($('#nearby').scrollTop,0)
assert.notEqual($('#targetOrder').textContent,firstStamp)
period({value:45});now+=45000;tick();assert.equal(calls,3)
control('Pause');assert.equal($('#remaining').textContent,'AIS · paused')
const liveRange=cfg.range
play([{t:1,vs:[simulate(1)[2]]}],null,'One')
assert.ok(replay.center);assert.equal(plotId(),null);assert.equal(targets.length,1)
assert.ok(replay.data.every(f=>f.vs.every(v=>pos(v,replay.center)[2]<=plotRange())))
range(4);assert.equal(cfg.range,liveRange);go('Live')
const writes=[]
globalThis.fetch=async (url,opt)=>{if(url==='/ais')return {ok:true,json:async()=>({at:now,v:[]})};if(opt?.method==='POST')writes.push(JSON.parse(opt.body));return {ok:true,json:async()=>({saved:true})}}
cfg.pinsOnly=true;control('Stop');control('Start');assert.equal(recording.ownId,cfg.id);pins={'416100001':true,'416100002':false}

record(simulate(0).slice(1),Date.now())
assert.deepEqual(writes.at(-1).vs.map(v=>v.id),['416100001'])
record(simulate(0),Date.now());assert(writes.at(-1).vs.some(v=>v.id===cfg.id));assert.equal(writes.at(-1).ownId,cfg.id)
const archive=[{t:1,vs:simulate(1).slice(1,3)},{t:2,vs:simulate(2).slice(1,3)}]
play(archive,null,'Two');assert.equal(targets.length,2);assert.ok(replay.center)
reports=[{id:'1',n:'Slow',type:30,s:1},{id:'2',n:'Fast',type:30,s:9},{id:'3',n:'Unknown',type:30,s:null},{id:'4',n:'Cargo',type:70,s:12}]
$('#query').value='';$('#sortBy').value='speed';$('#typeFilter').value='漁船';matchesForQuery()
const results=$('#matches').innerHTML
assert(!results.includes('Cargo'))
assert(results.indexOf('Fast')<results.indexOf('Slow')&&results.indexOf('Slow')<results.indexOf('Unknown'))
alarm.on=true;alarm.radius=1;alarm.repeat=1;cfg.range=1
state='tracking';own={id:cfg.id,x:120,y:22}
fleet=[own,{id:'111111111',n:'Close',x:120,y:22.01},{id:'222222222',n:'Far',x:120,y:22.03}]
let pulses=0
audioCtx={state:'running',currentTime:0,createOscillator:()=>({frequency:{},connect(){},start(){pulses++},stop(){}}),createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}})}
alarmFix=now;scanAlarm();assert.equal(pulses,3)
now+=9000;displayAlarm();assert.equal(pulses,3)
now+=1000;displayAlarm();assert.equal(pulses,6)
assert.deepEqual(contacts.map(c=>c.v.id),['111111111'])
assert.match($('#alarmBanner').innerHTML,/Close/)
acknowledge('111111111');assert.equal(previousAlerts.size,0)
now+=59000;displayAlarm();assert.equal(previousAlerts.size,0);assert.equal(pulses,6)
now+=1000;displayAlarm();assert.equal(previousAlerts.size,1)
mute('111111111');assert.equal(contacts.length,0)
unmute('111111111');assert.equal(contacts.length,1)
alarm.radius=2;scanAlarm();assert.equal(contacts.length,2)
acknowledge();assert.equal(previousAlerts.size,0)
control('Pause');assert.equal($('#alarmBanner').innerHTML,'')
tab='Vessels';replay=null;logState='';vesselLog.clear()
addHistory({id:'416100001',source:'mpb',session:'abc',first:1000,last:2000,s:8})
addHistory({id:'416100001',source:'mpb',session:'abc',first:3000,last:3000,s:13})
const earlier={source:'mpb',session:'abc',start:0,frames:15,ownId:'416007868'}
sessionIndex.set('mpb:abc',earlier)
toggleHistory('416100001')
assert(historyPanel('416100001').includes(sessionLabel(earlier)))
assert(historyPanel('416100001').includes('First recorded '+recordedAt(1000)))
sessionIndex.delete('mpb:abc')
assert.match($('#rows').innerHTML,/Last recorded/)
assert.match($('#rows').innerHTML,/13.0 kn/)
assert.equal(vesselLog.get('416100001').length,1)
assert.equal(vesselLog.get('416100001')[0].first,1000)
toggleHistory('416100001')
assert(!expanded.has('416100001'))
assert(!$('#rows').innerHTML.includes('chosen'))
const full=Array.from({length:721},(_,i)=>({seq:i+1,t:i+1,ownId:cfg.id,vs:simulate(1).slice(0,3)}))
globalThis.fetch=async url=>({ok:true,json:async()=>url.endsWith('before=0')?full.slice(1):full.slice(0,1)})
$('#archiveInfo').isConnected=true
await openRecorded('416100001',0)
assert.equal(replay.data.length,721)
assert.equal(replay.data[0].seq,1)
assert.equal(targets.length,3)
go('Live');cfg.mode='gps';cfg.id='GPS';alarm.on=false
let callbacks=[],oneShot
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{geolocation:{
 watchPosition(ok,fail,options){callbacks.push({ok,fail,options});return callbacks.length},
 clearWatch(){},getCurrentPosition(ok){oneShot=ok}
}}})
globalThis.fetch=async url=>({ok:true,json:async()=>url==='/ais'?{at:now,v:simulate(1).slice(1)}:{saved:true}})
control('Start')
callbacks[0].fail({code:1})
await Promise.resolve();await Promise.resolve()
assert.match($('#gpsStatus').textContent,/Access denied/)
retryGPS()
callbacks[1].fail({code:3})
assert.match($('#gpsStatus').textContent,/Timed out/)
assert.equal($('#retryGPS').hidden,false)
retryGPS();callbacks[2].fail({code:2})
assert.equal(callbacks[3].options.enableHighAccuracy,false)
const fix=()=>({timestamp:now,coords:{longitude:120,latitude:22,accuracy:35}})
callbacks[3].ok(fix());assert.equal(own.id,'GPS')
assert.match($('#gpsStatus').textContent,/Connected.*±35 m/)
assert.equal($('#retryGPS').hidden,true)
now+=46000;checkGPS();assert.equal(typeof oneShot,'function')
now+=15000;checkGPS();assert(!own);assert.match($('#gpsStatus').textContent,/Stale/)
assert.equal($('#retryGPS').hidden,false)
oneShot(fix());assert.equal(own.id,'GPS')
assert.equal($('#retryGPS').hidden,true)
control('Stop');callbacks[3].fail({code:1});assert.match($('#gpsStatus').textContent,/Stopped/)
const wave=new DataView(alarmWave())
assert.equal(wave.getUint32(24,true),22050)
assert.equal(wave.getUint32(40,true),44100)
for(const offset of [0,.34,.68]){
 let peak=0
 for(let i=0;i<4400;i++)peak=Math.max(peak,Math.abs(wave.getInt16(44+2*(Math.round(offset*22050)+i),true)))
 assert(peak>11000)
}
let plays=0
globalThis.Audio=class{play(){plays++;return Promise.resolve()}}
navigator.audioSession={type:'auto'}
const testing=enableSound(true)
assert.equal(plays,1);await testing
assert.equal(navigator.audioSession.type,'playback')
assert.match($('#soundStatus').textContent,/Playback started/)
tone();assert.equal(plays,2)
alarmPlayer.play=async()=>{throw Object.assign(Error(),{name:'NotAllowedError'})}
const oldPulses=pulses
await enableSound(true);assert.equal(pulses,oldPulses+3)
audioCtx.state='suspended'
await enableSound(true);assert.match($('#soundStatus').textContent,/blocked audio/)
const box=combined([{west:120,east:121,north:24,south:23,distance:2,maxSpeed:null,first:1,last:2},{west:119,east:120,north:23,south:22,distance:3,maxSpeed:11,first:9,last:10}])
assert.deepEqual(box,{west:119,east:121,north:24,south:22,distance:5,maxSpeed:11,first:1,last:10})
archives.set('GPS',[box])
assert.match(summaryPanel('GPS'),/5.00 nm tracked/)
const midnight=Date.parse('2026-12-20T16:00:00Z')
const visits=[{first:midnight-1,last:midnight,distance:3},{first:midnight,last:midnight,distance:7}]
for(const weekly of [true,false]){
 const g=activityGrid(visits,weekly)
 assert.equal(g.cells[23*14+12],3)
 assert.equal(g.cells[13],7)
 assert.equal(g.cells.filter(v=>v!==null).length,2)
}
assert.equal(activityGrid([{first:midnight,last:midnight,distance:0}],false).cells[13],0)
cfg.mode='gps';cfg.id='GPS';cfg.gpsMmsi=''
state='tracking';recording=null;alarm.on=true;alarm.muted.mpb={};ackUntil.clear()
const selfFix={...simulate(1)[0],id:'GPS'}
pins={'416100001':true}
record([selfFix,{...selfFix,id:'416100001'},{...selfFix,id:'416100002'}],Date.now())
go('Configuration')
$('#source').value='repo';$('#positionSource').value='gps';settings();$('#gpsMmsi').value='416100001'
applySettings({preventDefault(){}})
assert.equal(JSON.parse(localStorage.lookout).gpsMmsi,'416100001')
assert.deepEqual(contacts.map(c=>c.v.id),['416100002'])
assert.deepEqual(fleet.map(v=>v.id),['GPS','416100002'])
record(recentGPSFleet,Date.now())
assert.deepEqual(frames.at(-1).vs.map(v=>v.id),['GPS','416100002'])
$('#gpsMmsi').value=''
applySettings({preventDefault(){}})
assert.equal(contacts.length,2)
assert(!main.innerHTML.includes('id=sim '))
go('Configuration')
assert(main.innerHTML.includes('Data Source'))
$('#source').value='demo';settings()
assert($('#gpsIdentity').hidden&&$('#mmsi').disabled)
$('#demoMmsi').value='416001234'
applySettings({preventDefault(){}})
assert.equal(cfg.mode,'demo');assert.equal(cfg.id,'416001234')
$('#source').value='repo';$('#positionSource').value='gps';settings()
assert(!$('#gpsIdentity').hidden&&$('#demoMmsi').disabled)
go('Configuration')
$('#source').value='repo';$('#positionSource').value='fixed';settings()
assert.equal($('#fixedOptions').hidden,false)
assert($('#gpsIdentity').hidden&&$('#mmsi').disabled)
zoomPicker(1)
pickPosition({currentTarget:{getBoundingClientRect:()=>({left:0,top:0,width:360,height:300})},clientX:180,clientY:150})
assert.deepEqual(readPoint(),{x:120.7,y:23.85})
$('#fixedLat').value='91'
assert.equal(readPoint(),null)
$('#fixedLat').value='0';$('#fixedLon').value='0'
assert.deepEqual(readPoint(),{x:0,y:0})
$('#fixedLat').value='-12';$('#fixedLon').value='-45'
applySettings({preventDefault(){}})
assert.deepEqual(JSON.parse(localStorage.lookout).point,{x:-45,y:-12})
assert.equal(own.manual,true)
go('Live')
record([{id:'416100002',x:-45,y:-12,n:'Near'}],Date.now())
refresh()
assert.equal(targets.length,1)
assert.match($('#ownLine').innerHTML,/Fixed position/)
assert.match($('#ownLine').innerHTML,/12.00000° S/)
go('Configuration')
$('#source').value='repo';$('#positionSource').value='gps';settings()
$('#gpsMmsi').value=''
applySettings({preventDefault(){}})
assert.equal(own,null)
console.log('passed')`)(assert)
