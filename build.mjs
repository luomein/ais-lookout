import fs from 'node:fs'
import {site,parserURL} from './source.mjs'
const parser=parserURL?fs.readFileSync(parserURL,'utf8'):'export function parse(data){return parseMapped(data,site.mapping)}'
if(!/^export function parse\(/m.test(parser))throw Error('Expected a standalone parser exporting function parse(data)')
const source='const site='+JSON.stringify(site)+';\nconst parse=(()=>{\n'+parser.replace(/^export function parse\(/m,'function parse(')+'\nreturn parse\n})();'
const worker=fs.readFileSync('worker.mjs','utf8').replace("import {site,parse} from './source.mjs'\nexport {parse}",()=>source)
const page=fs.readFileSync('index.html','utf8')
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js','const page='+JSON.stringify(page)+';\n'+worker)
