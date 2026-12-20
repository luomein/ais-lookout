// Local Node server and build only. Parser modules are trusted repository code.
import fs from 'node:fs'
export const site=JSON.parse(fs.readFileSync(new URL('./site.json',import.meta.url),'utf8'))
const endpoint=new URL(site.endpoint)
if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password)throw Error('Expected an HTTPS feed URL without credentials')
if(!/^parsers\/[a-zA-Z0-9_-]+\.mjs$/.test(site.parser))throw Error('Choose a parser under parsers/')
export const parserURL=new URL(site.parser,import.meta.url)
export const {parse}=await import(parserURL)
if(typeof parse!=='function')throw Error('Parser must export function parse(data)')
