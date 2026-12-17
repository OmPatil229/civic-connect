import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
const data=[],places=[]
for(let x=11502;x<=11507;x++) for(let y=7203;y<=7206;y++){
 const name=x+'-'+y+'.pbf'
 if (!fs.existsSync(name)) execFileSync('curl.exe',['-sfSL','--retry','2','--compressed','https://tiles.openfreemap.org/planet/20261214_190122_pt/14/'+x+'/'+y+'.pbf','-o',name])
 const layers=new VectorTile(new PbfReader(fs.readFileSync(name))).layers
 const sx=(x-11505)*4096,sy=(y-7205)*4096
 const groups={},points=[]
 for(const layer of ['landcover','landuse','park','water','waterway','building','transportation','transportation_name','place','poi']){
  const src=layers[layer]
  for(let i=0;i<(src?.length||0);i++){
   const f=src.feature(i),p=f.properties,c=p.class,n=p['name:en']||p['name:latin']||p.name
   const geo=f.loadGeometry()
   let key=layer+'-'+c
   if(layer==='landcover'||layer==='landuse'||layer==='park'){
    if(['grass','wood','park','garden','forest','stadium','cemetery','village_green','recreation_ground','pitch','meadow','golf_course','scrub','grassland','orchard'].includes(c)||layer==='park')key='green'
    else if(['school','university','college','kindergarten'].includes(c))key='edu'
    else if(c==='hospital')key='med'
    else if(['commercial','retail','industrial','railway'].includes(c))key='shop'
    else continue
   }else if(layer==='water'||layer==='waterway'||layer==='building')key=layer
   else if(layer==='transportation'){
    if(f.type!==2||p.brunnel==='tunnel')continue
    key=({motorway:'major',trunk:'major',primary:'major',secondary:'sec',tertiary:'tert',minor:'rd',service:'lane',path:'lane',rail:'rail',transit:'rail'})[c]
    if(!key)continue
   }else{
    if(!n||!/[a-z]/i.test(n)||n.length>70)continue
    const g=geo.reduce((a,b)=>a.length>b.length?a:b)
    let pos=g[0],ang=0,len=0
    if(layer==='transportation_name'){
      let ls=[],d=0
      for(let j=1;j<g.length;j++){len+=Math.hypot(g[j].x-g[j-1].x,g[j].y-g[j-1].y);ls.push(len)}
      if(len<100)continue
      let j=ls.findIndex(l=>l>=len/2),a=g[j],b=g[j+1],k=(len/2-(ls[j-1]||0))/(ls[j]-(ls[j-1]||0))
      pos={x:Math.round(a.x+(b.x-a.x)*k),y:Math.round(a.y+(b.y-a.y)*k)}
      ang=Math.round(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI)
      if(ang<-90)ang+=180
      if(ang>90)ang-=180
    }
    if(pos.x<0||pos.x>=4096||pos.y<0||pos.y>=4096)continue
    const a=[pos.x+sx,pos.y+sy,n,layer==='transportation_name'?'road':layer==='place'?'place':c,ang,Math.round(len)]
    points.push(a);places.push(a)
    continue
   }
   const path=geo.map(g=>'M'+g.map(v=>v.x+','+v.y).join(' ')+(f.type===3?'Z':'')).join('')
   groups[key]=(groups[key]||'')+path
  }
 }
 data.push({sx,sy,groups,points})
}
fs.writeFileSync('surat.json',JSON.stringify(data))
console.log('names',places.length, 'bytes',fs.statSync('surat.json').size)
console.log(places.filter(a=>Math.abs(a[0])<2200&&Math.abs(a[1])<2200&&['place','road','park','garden'].includes(a[3])).map(a=>a.join(' ')).join('\n'))
