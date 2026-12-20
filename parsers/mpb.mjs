function typeCode(value){
 const raw=String(value??'').trim()
 return /^\d{1,2}$/.test(raw)?Number(raw):null
}
export function parse(data){
 const fleet=new Map
 for(const f of data.features){
  const [x,y]=f.geometry?.coordinates||[],p=f.properties||{},id=String(p.MMSI??'').trim()
  if(!/^\d{1,9}$/.test(id)||!+id||!(x>=116&&x<=130&&y>=19&&y<=30))continue
  const raw=p.True_Heading??p.TrueHeading
  const heading=raw!=null&&String(raw).trim()!==''&&+raw>=0&&+raw<360?+raw:null
  fleet.set(id,{id,heading,x:+x,y:+y,n:String(p.ShipName||'').trim()||id,s:p.SOG==null||String(p.SOG).trim()===''?null:+p.SOG,c:p.COG==null?null:+p.COG,type:typeCode(p.Ship_and_Cargo_Type),d:p.Destination,time:p.Record_Time})
 }
 return [...fleet.values()]
}
