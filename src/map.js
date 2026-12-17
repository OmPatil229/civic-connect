const cv=$('canvas'),ctx=cv.getContext('2d'),map=$('#map'),marks=$('#markers')
const tiles=JSON.parse($('#mapdata').textContent)
const names=tiles.flatMap(t=>t.points)
const extras=[
 [-599,-974,'Adajan','district'],[1399,1580,'Athwalines','district'],[-2860,-90,'Pal','district'],[2520,-2400,'Rander','district'],
 [242,735,'Tapi River','river',-28],[-2247,1552,'Tapi River','river',-9],[2260,-428,'Tapi River','river',-48],
 [-1304,675,'Hazira Rd','road',-11,1170],[49,951,'Sardar Bridge','road',62,1250],
 [-1100,-453,'LP Savani Rd','road',62,1180],[584,-1400,'Anand Mahal Rd','road',56,1160],[456,-907,'Adajan Flyover','road',-36,1290],
 [-2500,-1280,'Pal Gam','district'],[3240,-915,'Nanpura','district'],[-260,-425,'Kavi Kalapi Garden','park'],[521,-529,'BAPS Hospital','hospital'],[956,-625,'Morarji Desai Garden','park'],[-1171,-1485,'Shantikunj Garden','park']
]
const landmarks=[...extras,...names].filter(p=>p[2].length<53)
function coords([x,y]){
 let a=(11505+x/4096)/16384*360-180,b=Math.atan(Math.sinh(Math.PI*(1-2*(7205+y/4096)/16384)))*180/Math.PI
 return b.toFixed(5)+', '+a.toFixed(5)
}
function vicinity(p){
 const nearby=landmarks.filter(a=>['district','place','road','park'].includes(a[3])).sort((a,b)=>dist(p,a)-dist(p,b))
 return dist(p,nearby[0])<600?'Near '+nearby[0][2]:'Surat, Gujarat'
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
function baseZoom(){return mobile()?clamp(Math.min(innerWidth/2020,(innerHeight-240)/2770),.14,.25):clamp((innerWidth-390)/3420,.20,.36)}
let W,H,ox,oy,dpr,motion=0
function metrics(){
 W=map.clientWidth;H=map.clientHeight
 dpr=Math.min(2,window.devicePixelRatio||1)
 if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=W*dpr;cv.height=H*dpr}
 ox=W/2;oy=H/2
 if(mobile()){
  let h=$('#panel').getBoundingClientRect().top
  if(page==='explore'){if(level===2)h=H*.6;oy=(h+103)*.5}
  else if(page==='pick'||page==='detail')oy=(h+45)*.5
 }
 center[0]=clamp(center[0],-12282+ox/zoom,12282-(W-ox)/zoom)
 center[1]=clamp(center[1],-8186+oy/zoom,8186-(H-oy)/zoom)
}
const screen=p=>[(p[0]-center[0])*zoom+ox,(p[1]-center[1])*zoom+oy]
const world=(x,y)=>[(x-ox)/zoom+center[0],(y-oy)/zoom+center[1]]
const local=ev=>[ev.clientX-map.getBoundingClientRect().left,ev.clientY]
function fly(p,z=zoom){
 cancelAnimationFrame(motion)
 const old=center.slice(),z0=zoom,start=performance.now()
 let frame=t=>{
  const a=1-Math.pow(1-clamp((t-start)/320,0,1),3)
  center=old.map((c,i)=>c+(p[i]-c)*a);zoom=z0+(z-z0)*a
  draw();if(a<1)motion=requestAnimationFrame(frame)
 };motion=requestAnimationFrame(frame)
}
function scale(f,x=ox,y=oy) {
 cancelAnimationFrame(motion);const a=world(x,y)
 zoom=clamp(zoom*f,Math.max(.083,W/23500,H/13800),1.27)
 center=[a[0]-(x-ox)/zoom,a[1]-(y-oy)/zoom];draw()
}
function locate(){spot=null;fly(home,baseZoom());toast('Centered on your demo location in Adajan')}
const paints={
 standard:['#edf0f2','#e1e6ea','#b3e6bf','#e7e6f7','#fae1e0','#f4ede3','#8ad3f8','#fff','#fff','#fff','#fff','#c3cbd9','#bbc6d8','#a4aebf'],
 simple:['#eef0f3','#eef0f3','#d4e6d9','#eef0f3','#eef0f3','#eef0f3','#beddf2','#fff','#fff','#fff','#fff','#c6cfd8','#c6cfd8','#a7afbf'],
 night:['#212938','#273344','#214a40','#30354b','#473546','#373847','#153c5d','#323c4b','#3c495e','#48586d','#435369','#596a81','#617490','#172537']
}
function base(){
 const p=paints[layer],t=zoom
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=p[0];ctx.fillRect(0,0,W,H)
 const sw=Math.pow(t/.25,.56)
 for(const tile of tiles){
  const [a,b]=screen([tile.sx,tile.sy])
  if(a>=W||b>=H||a+t*4096<=0||b+t*4096<=0)continue
  if(!tile.paths)tile.paths=Object.fromEntries(Object.entries(tile.groups).map(([k,v])=>[k,new Path2D(v)]))
  ctx.save();ctx.translate(a,b);ctx.scale(t,t);ctx.beginPath();ctx.rect(-.25/t,-.25/t,4096+.5/t,4096+.5/t);ctx.clip()
  const plot=(key,color,width=0)=>{
   const path=tile.paths[key];if(!path)return
   if(width){ctx.strokeStyle=color;ctx.lineWidth=width*sw/t;ctx.stroke(path)}
   else{ctx.fillStyle=color;ctx.fill(path,'evenodd')}
  }
  ctx.lineJoin=ctx.lineCap='round'
  plot('shop',p[5]);plot('edu',p[3]);plot('med',p[4]);plot('green',p[2]);plot('water',p[6]);plot('waterway',p[6],2)
  if(layer!=='simple'&&t>.146)plot('building',p[1])
  if(t>.15)plot('lane',p[7],2.4)
  plot('rd',p[8],4.3);plot('tert',p[9],6.5)
  plot('rail',p[13],1.8);ctx.setLineDash([2/t,4/t]);plot('rail',p[0],1.7);ctx.setLineDash([])
  for(const [key,w] of [['sec',7.5],['major',9]])plot(key,p[10],w+2.4)
  plot('sec',p[11],7.5);plot('major',p[12],9)
  ctx.restore()
 }
 if(alertCircle){
  for(const p of [...(db.prefs.near?[home]:[]),...(db.prefs.places?db.places.map(a=>a.p):[])]){
   ctx.beginPath();ctx.arc(...screen(p),db.radius/unit*zoom,0,Math.PI*2)
   ctx.fillStyle='#196bed0e';ctx.fill();ctx.strokeStyle='#196bed85';ctx.lineWidth=1.4;ctx.setLineDash([5,5]);ctx.stroke();ctx.setLineDash([])
  }
 }
}
function buildPins(){
 const set=page==='detail'?[chosen(),...db.cases.filter(c=>c.id!==selected)]:page==='explore'?filtered():page==='saved'?db.cases.filter(c=>db.favorites.includes(c.id)):page==='mine'?db.cases.filter(c=>db.reports.includes(c.id)):db.cases
 marks.innerHTML=`<div id="me" aria-label="Demo position"></div>`+set.map(c=>`<button class="pin ${selected===c.id&&page==='detail'?'selected':''} ${c.status===3?'done':''}" style="--c:${c.status===3?'#149b72':cats[c.cat][2]}" data-id="${c.id}" aria-label="${esc(c.title)}" title="${esc(c.title)}" onclick="detail(${c.id})"><span>${icon(c.status===3?'check':cats[c.cat][1],20)}</span></button>`).join('')+
 (spot&&page==='explore'?`<div id="spot">${icon('map-pin',32)}</div>`:'')+
 (pick?`<div id="target">${icon('map-pin',50)}</div>`:'')
}
function draw(){
 if(!map.clientWidth)return
 metrics();base()
 const boxes=[]
 if(page==='explore')boxes.push([0,0,W,mobile()?117:63])
 if(mobile()&&['detail','pick','explore'].includes(page)){
  const top=$('#panel').getBoundingClientRect().top
  boxes.push([0,top-26,W,H],[W-61,top-78,W,top])
 }
 if(spot&&page==='explore'){
  const [x,y]=screen(spot)
  boxes.push([x-14,y-33,x+14,y])
 }
 const pos=(el,x,y)=>{el.style.left=x+'px';el.style.top=y+'px'}
 const [a,b]=screen(home)
 pos($('#me'),a,b)
 const pts=[]
 for(const el of marks.querySelectorAll('.pin')){
  const [x,y]=screen(item(el.dataset.id).p)
  el.hidden=x<18||x>W-18||y<24||y>H+42||(page==='explore'&&y<(mobile()?138:110))||pts.some(v=>Math.abs(v[0]-x)<36&&Math.abs(v[1]-y)<40)
  if(!el.hidden){pts.push([x,y]);pos(el,x,y);boxes.push([x-24,y-47,x+24,y+2])}
 }
 if($('#spot'))pos($('#spot'),...screen(spot))
 if(pick){pos($('#target'),ox,oy);$('#coords').textContent=coords(center);$('#locname').textContent=vicinity(center)}
 boxes.push([a-13,b-13,a+13,b+13]);mapText(boxes)
 const bar=$('#scale')
 if(bar){let n=[10,20,50,100,200,500,1000].find(s=>s*zoom/unit>=46)||1000;bar.style.width=n*zoom/unit+'px';bar.textContent=meters(n)}
}
let pointers=new Map(),dragged=false,anchor,raf
function repaint(){cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
const gap=([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])
cv.onpointerdown=e=>{
 cancelAnimationFrame(motion);cv.setPointerCapture(e.pointerId)
 const v=local(e);pointers.set(e.pointerId,v)
 if(pointers.size===1){anchor=v;dragged=false}else dragged=true
}
cv.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return
 const v=local(e),last=pointers.get(e.pointerId),g=pointers.size===2?gap([...pointers.values()]):0
 pointers.set(e.pointerId,v)
 if(g>0){const [a,b]=[...pointers.values()];scale(gap([a,b])/g,(a[0]+b[0])/2,(a[1]+b[1])/2);return}
 if(gap([anchor,v])>3)dragged=true
 if(dragged){center=[center[0]-(v[0]-last[0])/zoom,center[1]-(v[1]-last[1])/zoom];repaint()}
}
cv.onpointerup=e=>{
 pointers.delete(e.pointerId)
 if(!dragged&&!pointers.size){
  if(pick)fly(world(...local(e)))
  else if(searching)stopSearch()
  else if(page==='detail')back()
  else if(page==='explore'&&mobile())setLevel(level===1?0:1)
 }
}
cv.onpointercancel=e=>pointers.delete(e.pointerId)
cv.onwheel=e=>{e.preventDefault();scale(Math.exp(-clamp(e.deltaY,-180,180)*.0022),...local(e))}
cv.ondblclick=e=>{if(!pick)scale(1.55,...local(e))}
cv.onkeydown=e=>{
 const delta={ArrowDown:[0,60],ArrowUp:[0,-60],ArrowLeft:[-60,0],ArrowRight:[60,0]}[e.key]
 if(delta){e.preventDefault();fly(world(ox+delta[0],oy+delta[1]))}
 if(e.key==='+'||e.key==='=')scale(1.25)
 if(e.key==='-')scale(.8)
}
zoom=baseZoom()
let wasMobile=mobile()
window.addEventListener('resize',()=>{
 if(wasMobile!==mobile()||page==='explore'&&center[0]===home[0]&&center[1]===home[1])zoom=baseZoom()
 wasMobile=mobile()
 map.inert=page==='register'||page==='login'||(mobile()&&!['explore','pick','detail'].includes(page))
 $('#floating').inert=map.inert
 repaint()
})
document.fonts.ready.then(repaint)
const mapIcons={park:['tree-pine','#268357'],hospital:['cross','#d06167'],college:['graduation-cap','#7272a0'],school:['graduation-cap','#7272a0'],shop:['shopping-bag','#5e83af'],fast_food:['utensils','#d18637'],restaurant:['utensils','#d18637'],railway:['train-front','#547eaf'],cafe:['coffee','#b57639'],fuel:['circle-dot','#768597'],sports_centre:['circle-dot','#29978b']}
const poiImages={}
for(const [k,[name]] of Object.entries(mapIcons)){
 let im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${$('#i-'+name).innerHTML}</svg>`);poiImages[k]=im
}
function mapText(boxes) {
 if(!labels)return
 const night=layer==='night'
 const placed=new Set()
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
 for(let i=0;i<landmarks.length;i++){
  const l=landmarks[i],[x,y]=screen(l),kind=l[3],poi=mapIcons[kind],priority=i<extras.length
  if(x<-75||x>W+75||y<-24||y>H+24||(!poi&&!['road','place','district','river'].includes(kind)))continue
  if(poi&&(!priority&&(layer==='simple'||zoom<.214||l[2].length>25))||kind==='hospital'&&!priority&&zoom<.39)continue
  let s=l[2].replace(' Road',' Rd').replace('Morarji Desai Garden','Morarji Garden')
  if(s.length>32||placed.has(s))continue
  const area=kind==='district'||kind==='place',river=kind==='river',road=kind==='road'
  let size=area?(priority?16:13):river?14:zoom>.36?12:11.5
  let color=poi?poi[1]:river?'#237fa4':area?'#526176':'#5b667b'
  if(night)color=river?'#83b6e3':poi?'#dde7f0':'#c4d0e1'
  if(area)s=s.toUpperCase()
  ctx.font=`${river?'italic ':''}${area?700:road?550:620} ${size}px DM, Arial`
  ctx.letterSpacing=area?'1.6px':'0px'
  let lines=[s]
  if(poi&&s.length>12){let j=s.lastIndexOf(' ',Math.ceil(s.length*.68));if(j>3)lines=[s.slice(0,j),s.slice(j+1)]}
  const w=Math.max(...lines.map(z=>ctx.measureText(z).width)),angle=(l[4]||0)*Math.PI/180,h=lines.length*13
  if(road&&l[5]*zoom<w*1.02)continue
  const bw=Math.abs(w*Math.cos(angle))+Math.abs(h*Math.sin(angle)),bh=Math.abs(w*Math.sin(angle))+Math.abs(h*Math.cos(angle))
  let px=x,py=y
  if(poi){px+=w/2+13}
  const box=[px-bw/2-5-(poi?19:0),py-bh/2-4,px+bw/2+5,py+bh/2+4]
  if(box[0]<0||box[2]>W||boxes.some(r=>box[0]<r[2]&&box[2]>r[0]&&box[1]<r[3]&&box[3]>r[1]))continue
  boxes.push(box);placed.add(s)
  if(poi){
   ctx.beginPath();ctx.arc(x,y,8.7,0,7);ctx.fillStyle=poi[1];ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.3;ctx.stroke()
   if(poiImages[kind].naturalWidth)ctx.drawImage(poiImages[kind],x-5.6,y-5.6,11.2,11.2)
  }
  ctx.save();ctx.translate(px,py);ctx.rotate(angle);ctx.strokeStyle=night?'#232d40':river?'#ace2fa':'rgba(255,255,255,.94)';ctx.fillStyle=color;ctx.lineWidth=road?2.7:3.3
  lines.forEach((s,j)=>{const y=(j-(lines.length-1)/2)*13;ctx.strokeText(s,0,y);ctx.fillText(s,0,y)})
  ctx.restore()
 }
}
