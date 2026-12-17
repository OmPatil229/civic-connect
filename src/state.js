const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const icon=(n,z=21,cl='')=>`<svg width="${z}" height="${z}" aria-hidden="true" class="ic ${cl}"><use href="#i-${n}"></use></svg>`
const logo=`<svg aria-hidden="true" class="logo" viewBox="0 0 38 44"><path fill="#1769ed" d="M19 43C15 38 2 26 2 18a17 17 0 0 1 34 0c0 8-13 20-17 25Z"/><path fill="#11b9a5" d="M2 18C2 24 8 31 11 34L27 16 18 8Z"/><circle cx="19" cy="17.5" r="10.8" fill="white"/><path fill="none" stroke="#1769ed" stroke-width="3.9" stroke-linecap="round" d="M23 13a6.1 6.1 0 1 0 0 9"/><circle cx="24.5" cy="17.5" r="1.8" fill="#11b9a5"/></svg>`
const brand=`<span class="brand">${logo}Civic<span>Connect</span></span>`
const cats=[
 ['Potholes','triangle-alert','#ec493d','Pothole'],['Garbage','trash-2','#089966','Garbage'],
 ['Water leaks','droplets','#1674ed','Water leak'],['Streetlights','lightbulb','#f69a09','Streetlight'],
 ['Drainage','waves','#8456d6','Drainage'],['Notices','megaphone','#d64f95','Planned notice']
]
const phases=['Reported','In progress','Repair submitted','Resolved','Disputed','Unconfirmed']
const home=[-102,-209],unit=.557
const dist=(a,b=home)=>Math.hypot(a[0]-b[0],a[1]-b[1])*unit
const meters=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
const ago=t=>{let m=Math.max(0,Math.floor((Date.now()-t)/60000));return !m?'Just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+' hr ago':m<2880?'Yesterday':Math.floor(m/1440)+' days ago'}
const seeds=[
 [0,-411,216,'Pothole on Hazira Road','Hazira Road, Adajan',0,12,8,0,'A deep pothole has opened up near the junction. The edges are crumbling into the lane.'],
 [1,211,-686,'Overflowing garbage bin','Anand Mahal Road, Adajan',1,34,12,1,'The public bin near the junction is full. Rubbish is spreading onto the footpath.'],
 [2,537,16,'Water pipe leaking','Riverfront, Adajan',0,68,5,2,'A pipe by the pavement has been leaking since this morning.'],
 [3,-811,-545,'Streetlight out','LP Savani Road, Adajan',2,132,7,3,'The lamp by the garden has been dark for two nights.'],
 [4,-832,543,'Blocked storm drain','Hazira Road, Adajan',1,195,6,4,'Leaves have blocked the grate and rainwater is pooling by the curb.'],
 [0,886,-1201,'Waterlogged pothole','Adajan Flyover, Surat',0,256,4,5,'A pothole near the flyover fills up after rain.'],
 [1,-1339,-915,'Waste on the footpath','LP Savani Road, Surat',0,317,3,6,'Loose bags are blocking part of the footpath.'],
 [2,-457,-1307,'Leaking public tap','Adajan, Surat',1,483,10,7,'The tap keeps running even when it is fully closed.'],
 [3,760,1446,'Streetlight repaired','Athwalines Road, Surat',3,1450,9,8,'Lighting has been restored along the pavement.'],
 [5,1471,-911,'Planned pipe maintenance','Morarji Desai Garden, Surat',1,733,0,null,'Demo notice for maintenance at this point tomorrow morning.'],
 [4,-1660,243,'Drain cover damaged','Pal Road, Surat',0,1490,2,null,'The drain cover is cracked near a crossing.'],
 [3,-1524,-1723,'Lamp flickering','Adajan, Surat',1,2240,4,null,'The light flickers after sunset.']
]
function defaults(){
 const cases=seeds.map(([cat,x,y,title,place,status,m,count,pic,body],i)=>({id:1042-i,cat,p:[x,y],title,place,status,at:Date.now()-m*60000,count,pic,body,events:status?[{at:Date.now()-m*30000,status,note:status===2?'Lamp replaced. Please check the repair.':status===3?'Repair confirmed by residents.':'The service team is working on this issue.'}]:[],round:status===2?1:0}))
 return {cases,places:[{name:'Home',p:[-716,-490]}],favorites:[1041,1039],alerts:[{id:1042,title:'New pothole nearby',why:'Near you',at:cases[0].at},{id:1039,title:'Can you check the new lamp?',why:'Following',at:cases[3].events[0].at},{id:1041,title:'Bin cleanup in progress',why:'Saved place · Home',at:cases[1].events[0].at,read:true}].sort((a,b)=>b.at-a.at),prefs:{near:true,places:true,updates:true,digest:false},reports:[],votes:{},radius:500}
}
function load(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
const demo={name:'Om Patil',email:'om@example.com',demo:true}
const legacy=load('cc-user',null)
const users=load('civic-accounts',{})
let who=load('civic-login',legacy?.email||demo.email)
if(legacy?.email&&!users[legacy.email])users[legacy.email]={name:legacy.name||'Demo resident',email:legacy.email,demo:true}
const user=()=>users[who]||demo
const key=()=>`civic-map-v2-${who||demo.email}`
let db=load(key(),defaults()),page=who?'explore':'login',selected=null,origin='explore',cat=-1,filter=-1,order='nearest',range=0,level=1,query='',searching=false,layer='standard',labels=true,alertCircle=false,pick=null,draft=null,spot=null
let zoom,center=home.slice(),offset=0,scrolled=0
const mobile=()=>matchMedia('(max-width: 759px)').matches
const item=id=>db.cases.find(c=>c.id==id)
const chosen=()=>item(selected)
const initials=()=>esc(user().name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())
function save(){try{localStorage.setItem(key(),JSON.stringify(db));localStorage.setItem('civic-login',JSON.stringify(who));localStorage.setItem('civic-accounts',JSON.stringify(users));return true}catch{toast('Browser storage is full. Changes will only last in this tab.');return false}}
let timer
function toast(s){const t=$('#toast');t.hidden=false;t.textContent=s;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,2900)}
function filtered(){
 return db.cases.filter(c=>(cat<0||cat===c.cat)&&(filter<0||c.status===filter)&&(!range||dist(c.p)<=range)&&(!query||[c.title,c.place,c.id,cats[c.cat][0]].join(' ').toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>order==='recent'?b.at-a.at:order==='support'?b.count-a.count:dist(a.p)-dist(b.p))
}
function notify(c,title,update=false) {
 const reasons=[],prefs=db.prefs
 if(prefs.near&&dist(c.p)<=db.radius)reasons.push('Near you')
 if(prefs.places)for(const p of db.places)if(dist(c.p,p.p)<=db.radius)reasons.push('Saved place · '+p.name)
 if(update&&(db.favorites.includes(c.id)||db.reports.includes(c.id)))reasons.push('Following')
 if(reasons.length&&(!update||prefs.updates))db.alerts.unshift({id:c.id,title,at:Date.now(),why:reasons.join(' · '),read:false})
}
function toggleSave(id){
 const had=db.favorites.includes(id)
 db.favorites=had?db.favorites.filter(i=>i!==id):[id,...db.favorites]
 save();refresh();toast(had?'Removed from saved issues':'Saved. You’re following this issue.')
}
function setCat(n){cat=n;query='';spot=null;level=1;$('#panel').scrollTop=0;render();if(n>=0&&filtered().length)fly(filtered()[0].p)}
function clearFilters(){cat=-1;filter=-1;range=0;query='';spot=null;render();fly(home,baseZoom())}
function go(to) {
 if($('#modal').open)$('#modal').close()
 if(to==='report'){startPick('report');return}
 if(page==='explore')scrolled=$('#results')?.scrollTop||0
 const prev=page
 page=to;pick=null;searching=false
 if(to==='explore'){
  if(prev==='explore'){level=1;clearFilters();return}
  if(prev!=='detail')level=1
 }
 render()
 if(to==='explore'&&prev==='detail')$('#results').scrollTop=scrolled
}
function detail(id){
 if(page!=='detail')origin=page==='explore'||page==='saved'||page==='alerts'||page==='mine'?page:'explore'
 selected=id;go('detail');fly(chosen().p,Math.max(zoom,baseZoom()*1.16))
}
function refresh(){let box=$('#results')||$('#panel'),top=box.scrollTop;render();($('#results')||$('#panel')).scrollTop=top}
function setLevel(n){level=n;$('#app').dataset.level=n;draw()}
function back(){
 if($('#modal').open)return $('#modal').close()
 if(searching)return stopSearch()
 if(page==='detail')go(origin)
 else if(page==='editor')startPick('report',draft.p,true)
 else if(page==='pick')go(pick.back)
 else if(['officer','mine','settings'].includes(page))go('profile')
 else if(page==='login'||page==='register')go('login')
 else if(page==='explore'&&level===2)setLevel(1)
 else go('explore')
}
