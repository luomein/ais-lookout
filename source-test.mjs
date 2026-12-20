import {mkdtempSync,copyFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'lookout-parser-'))
const original=globalThis.fetch
try{
 for(const file of ['build.mjs','worker.mjs','source.mjs','index.html'])copyFileSync(file,join(dir,file))
 mkdirSync(join(dir,'parsers'))
 writeFileSync(join(dir,'site.json'),JSON.stringify({name:'Fixture',endpoint:'https://feed.invalid/boats',parser:'parsers/test.mjs'}))
 writeFileSync(join(dir,'parsers/test.mjs'),"export function parse(data){return data.boats.map(b=>({id:b.number,n:b.name,x:b.lon,y:b.lat}))}")
 execFileSync(process.execPath,['build.mjs'],{cwd:dir})
 globalThis.fetch=async url=>{
  assert.equal(url,'https://feed.invalid/boats')
  return Response.json({boats:[{number:'416000001',name:'TEST',lon:120,lat:23}]})
 }
 for(const file of ['worker.mjs','dist/server/index.js']){
  const {default:worker}=await import(join(dir,file))
  const result=await worker.fetch(new Request('https://localhost/ais'))
  assert.equal(result.status,200)
  assert.deepEqual((await result.json()).v,[{id:'416000001',n:'TEST',x:120,y:23}])
 }
 console.log('Alternate feed passed on local and bundled workers')
}finally{
 globalThis.fetch=original
 rmSync(dir,{recursive:true,force:true})
}
