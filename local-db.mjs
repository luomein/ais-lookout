import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
export function localDB(path){
 const db=new DatabaseSync(path)
 if(!db.prepare('PRAGMA user_version').get().user_version){
  db.exec(fs.readFileSync(new URL('drizzle/0000_tracks.sql',import.meta.url),'utf8'))
  db.exec('PRAGMA user_version=1')
 }
 if(db.prepare('PRAGMA user_version').get().user_version<2){
  db.exec(fs.readFileSync(new URL('drizzle/0001_pins.sql',import.meta.url),'utf8'))
  db.exec('PRAGMA user_version=2')
 }
 if(db.prepare('PRAGMA user_version').get().user_version<3){
  db.exec(fs.readFileSync(new URL('drizzle/0002_session_names.sql',import.meta.url),'utf8'))
  db.exec('PRAGMA user_version=3')
 }
 if(db.prepare('PRAGMA user_version').get().user_version<4){
  db.exec(fs.readFileSync(new URL('drizzle/0003_archives.sql',import.meta.url),'utf8'))
  db.exec('PRAGMA user_version=4')
 }
 if(db.prepare('PRAGMA user_version').get().user_version<5){
  db.exec(fs.readFileSync(new URL('drizzle/0004_retention.sql',import.meta.url),'utf8'))
  db.exec('PRAGMA user_version=5')
 }
 if(db.prepare('PRAGMA user_version').get().user_version<6){
  db.exec(fs.readFileSync(new URL('drizzle/0005_repository_history.sql',import.meta.url),'utf8'))
  db.exec('PRAGMA user_version=6')
 }
 return {batch(statements){
  db.exec('BEGIN IMMEDIATE')
  try{
   const result=statements.map(stmt=>({meta:stmt.run()}))
   db.exec('COMMIT')
   return result
  }catch(error){db.exec('ROLLBACK');throw error}
 },storageBytes:()=>db.prepare('PRAGMA page_count').get().page_count*db.prepare('PRAGMA page_size').get().page_size,prepare(sql){const stmt=db.prepare(sql);return {all:()=>({results:stmt.all()}),bind(...args){return {run:()=>stmt.run(...args),all:()=>({results:stmt.all(...args)})}}}}}
}
