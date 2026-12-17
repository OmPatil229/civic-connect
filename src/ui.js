function button(i,label,action,style='round',size=21){
 return `<button type="button" class="${style}" title="${label}" aria-label="${label}" onclick="${action}">${icon(i,size)}</button>`
}
function panelTitle(title,extra='',act='back()'){
 return `<div class="titlebar">${button('arrow-left','Back',act)}<h1>${title}</h1>${extra}</div>`
}
function nav(){
 const active=page==='detail'?origin:['mine','settings','officer'].includes(page)?'profile':page
 $('#nav').innerHTML=[['explore','compass','Explore'],['saved','bookmark','Saved'],['report','plus','Report'],['alerts','bell','Alerts'],['profile','circle-user-round','Profile']].map(([p,i,t])=>`<button class="${p===active?'active ':''}${p}" ${p===active?'aria-current="page"':''} onclick="go('${p}')"><span>${icon(i,p==='report'?27:23)}${p==='alerts'&&db.alerts.some(a=>!a.read&&!db.prefs.digest)?'<i></i>':''}</span>${t}</button>`).join('')
}
function tools(){
 let active=range||filter>=0||order!=='nearest'
 const chips=`<div class="chips" aria-label="Issue categories">${[['All issues','layout-grid','#1769ed'],...cats].map(([t,i,c],j)=>`<button class="chip ${cat===j-1?'current':''}" style="--clr:${c}" aria-pressed="${cat===j-1}" onclick="setCat(${j-1})">${icon(i,17)}${t}</button>`).join('')}</div>`
 $('#tools').innerHTML=page==='explore'?`<div id="searchbar">
 <div class="desktop brandline">${brand}<button class="place" onclick="placesMenu()">${icon('map-pin',15)}Adajan, Surat${icon('chevron-down',14)}</button></div>
 <div class="searchbox"><span class="mob mark">${logo}</span><span class="desktop">${icon('search',21)}</span>
 <input type="text" autocomplete="off" placeholder="Search issues or places" id="search" aria-label="Search issues or places" value="${esc(query||spot?.[2]||'')}" onfocus="searchNow()" oninput="searchNow()" onkeydown="searchKey(event)">
 ${button('x','Clear search','resetSearch()','round clear','18')}
 ${button('sliders-horizontal','Filter and sort','filtersDialog()','round '+(active?'on':''),19)}
 <button aria-label="Open profile" class="avatar mob" onclick="go('profile')">${initials()}</button>
 </div><div id="matches" hidden></div></div>${chips}`:''
 const sel=$('.chip.current');if(sel){
  const strip=sel.parentNode
  strip.scrollLeft=offset
  strip.onwheel=e=>{if(e.deltaY&&strip.scrollWidth>strip.offsetWidth){e.preventDefault();strip.scrollLeft+=e.deltaY}}
 }
 const credit=`<div class="credit"><a target="_blank" rel="noopener" href="https://openfreemap.org">OpenFreeMap</a> · <a target="_blank" rel="noopener" href="https://openmaptiles.org/">© OpenMapTiles</a> · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></div>`
 $('#floating').innerHTML=`<div class="layers">${button('layers-3','Map layers','layersDialog()','round lift',22)}</div>
 <div class="mapcontrols">${button('locate-fixed','Recenter on demo location','locate()','round lift loc',23)}<div class="zoom lift">${button('plus','Zoom in','scale(1.4)')}${button('minus','Zoom out','scale(1/1.4)')}</div></div>
 <div class="scale" id="scale"></div>${credit}`
}
function photo(c,cl=''){
 if(c.image)return `<img class="photo ${cl}" alt="Attached evidence" src="${esc(c.image)}">`
 if(c.pic==null)return `<div class="photo fallback ${cl}" style="--c:${cats[c.cat][2]}">${icon(cats[c.cat][1],30)}</div>`
 return `<div role="img" aria-label="${cats[c.cat][3]} demo photo" class="photo sample ${cl}" style="background-position:${.5+c.pic%3*49.5}% ${.5+Math.floor(c.pic/3)*49.5}%"></div>`
}
function status(c){return `<span class="status s${c.status}">${phases[c.status]}</span>`}
function bookmark(c){
 const yes=db.favorites.includes(c.id)
 return button('bookmark',yes?'Remove from saved':'Save issue',`toggleSave(${c.id})`,`round save ${yes?'filled':''}`,20)
}
function row(c){
 return `<div class="row" onmouseenter="highlight(${c.id})" onmouseleave="highlight(0)">
 <button class="rowbody" onclick="detail(${c.id})">${photo(c)}
 <span class="summary"><strong>${esc(c.title)}</strong><span class="meta">${meters(dist(c.p))} away <b>·</b> ${ago(c.at)}</span><span class="rowend">${status(c)} ${c.count?`<span class="support">${icon('users-round',14)} ${c.count+(db.votes[c.id+'-0']===0?1:0)}</span>`:''}</span></span></button>${bookmark(c)}</div>`
}
function highlight(id){for(const el of $$('.pin'))el.classList.toggle('hot',el.dataset.id==id)}
function empty(i,t,s,action=''){return `<div class="empty"><span class="bubble">${icon(i,27)}</span><h2>${t}</h2><p>${s}</p>${action}</div>`}
function explore(){
 const f=filtered()
 return `<button id="handle" class="mob" aria-label="Expand or collapse nearby issues"><span></span></button>
 <div class="near"><h1>${query?'Search results':'Nearby issues'} <small>${f.length}</small></h1>
 <button class="link desktop" onclick="filtersDialog()">${icon('list-filter',17)} ${{nearest:'Nearest',recent:'Newest',support:'Most confirmed'}[order]}${icon('chevron-down',14)}</button>
 <button class="link mob more" onclick="setLevel(2)">View all ${icon('chevron-right',16)}</button><button class="link mob less" onclick="setLevel(1)">${icon('map',17)} Map view</button></div>
 <div id="results">${f.map(row).join('')||empty('search','No matching issues','Try another category or distance.','<button class="link" onclick="clearFilters()">Clear filters</button>')}</div>`
}
function wireHandle(){
 const el=$('#handle');if(!el)return
 let y
 el.onpointerdown=e=>{y=e.clientY;el.setPointerCapture(e.pointerId)}
 el.onpointerup=e=>{const d=e.clientY-y;setLevel(Math.abs(d)<14?level===2?1:level===0?1:2:clamp(level-Math.sign(d),0,2))}
 el.onclick=e=>{if(!e.detail)setLevel(level===2?1:2)}
 let first
 const box=$('#results')
 box.ontouchstart=e=>{first=box.scrollTop===0?e.touches[0].clientY:null}
 box.ontouchend=e=>{if(first===null||!mobile())return;const d=e.changedTouches[0].clientY-first;if(d>65)setLevel(Math.max(0,level-1));if(d<-65&&level===1)setLevel(2)}
}
function modal(title,body){
 const el=$('#modal')
 el.innerHTML=`<div class="titlebar"><h2>${title}</h2>${button('x','Close',"$('#modal').close()")}</div><div class="pad">${body}</div>`
 if(!el.open)el.showModal()
}
$('#modal').onclick=e=>{if(e.target===$('#modal')&&e.target.getBoundingClientRect().top>e.clientY||e.target===$('#modal')&&!e.target.matches(':hover'))e.target.close()}
function filtersDialog(){
 stopSearch()
 const radio=(name,data,current)=>`<div class="options">${data.map(([v,t])=>`<label><input type="radio" name="${name}" value="${v}" ${v==current?'checked':''}><span>${t}</span></label>`).join('')}</div>`
 modal('Filter and sort',`<form onsubmit="applyFilters(event)"><h3>Sort by</h3>${radio('sort',[['nearest','Nearest'],['recent','Newest'],['support','Most confirmed']],order)}<h3>Distance from you</h3>${radio('distance',[[0,'Any'],[500,'500 m'],[1000,'1 km'],[2000,'2 km']],range)}
 <h3>Status</h3>${radio('status',[[-1,'All'],...phases.map((p,i)=>[i,p])],filter)}
 <div class="actions"><button type="button" class="soft" onclick="order='nearest';$('#modal').close();clearFilters()">Reset</button><button class="primary">Show issues</button></div></form>`)
}
function applyFilters(e){e.preventDefault();const v=new FormData(e.target);range=+v.get('distance');order=v.get('sort');filter=+v.get('status');$('#modal').close();level=1;render();if(filtered().length)fly(filtered()[0].p)}
function layersDialog(){
 modal('Map layers',`<div class="styles">${['standard','simple','night'].map(s=>`<button onclick="layer='${s}';draw();layersDialog()" class="${layer===s?'applied':''}"><span class="swatch ${s}"></span>${s[0].toUpperCase()+s.slice(1)}</button>`).join('')}</div>
 ${toggle('Map labels','Roads, places and landmarks',labels,'labels=this.checked;draw()')}
 ${toggle('Alert radius',meters(db.radius)+' around your active points',alertCircle,'alertCircle=this.checked;draw()')}
 <button class="primary wide" onclick="$('#modal').close()">Done</button>`)
}
function placesMenu(){
 modal('Go to a place',[[...home,'My demo location'],...db.places.map(p=>[...p.p,p.name]),...extras.filter(a=>a[3]==='district').slice(0,4)].map(p=>`<button class="menu" onclick="$('#modal').close();fly([${p[0]},${p[1]}],baseZoom())">${icon('map-pin')}${esc(p[2])}${icon('chevron-right',18)}</button>`).join(''))
}
let hits=[]
function searchNow(){
 searching=true;$('#app').classList.add('searching')
 const q=$('#search').value.toLowerCase().trim()
 let cs=db.cases.filter(c=>[c.title,c.place,c.id,cats[c.cat][0]].join(' ').toLowerCase().includes(q)).slice(0,4)
 let seen=new Set()
 hits=[...db.places.map(p=>[...p.p,p.name,'Saved place']),...landmarks].filter(p=>{if(!p[2].toLowerCase().includes(q)||seen.has(p[2]))return false;seen.add(p[2]);return true}).slice(0,5)
 $('#matches').hidden=false
 $('#matches').innerHTML=(q&&cs.length?`<button onclick="runSearch()" class="menu">${icon('search',18)}Search for “${esc(q)}”</button>`:'')+cs.map(c=>`<button class="menu" onclick="detail(${c.id})">${icon(cats[c.cat][1],18)}${esc(c.title)}</button>`).join('')+hits.map((p,i)=>`<button class="menu" onclick="jump(${i})">${icon('map-pin',18)}${esc(p[2])}</button>`).join('')||'<p>No issues or places found in the demo area.</p>'
}
function jump(i){spot=hits[i];query='';stopSearch();level=0;render();fly(spot,Math.max(zoom,.28))}
function searchKey(e){if(e.key==='Enter'){$('#matches button')?.click()}if(e.key==='ArrowDown'){$('#matches button')?.focus()}}
function stopSearch(){searching=false;$('#app').classList.remove('searching');if($('#matches')){$('#matches').hidden=true;$('#search').value=query||spot?.[2]||'';$('#search').blur()}}
function runSearch(){query=$('#search').value.trim();cat=filter=-1;range=0;spot=null;stopSearch();level=1;render();if(filtered().length)fly(filtered()[0].p)}
function resetSearch(){query='';spot=null;stopSearch();render();fly(home,baseZoom())}
document.addEventListener('pointerdown',e=>{if(searching&&!e.target.closest('#searchbar'))stopSearch()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').open)back()})
function detailScreen(){
 const c=chosen(),mine=db.reports.includes(c.id),repair=c.status===2||c.status===5,key=c.id+'-'+c.round,answer=db.votes[key],follow=db.favorites.includes(c.id)
 const proof=c.events.findLast(e=>e.img)
 return `<div class="detailhead">${button('arrow-left','Back','back()')}<span>${cats[c.cat][3]} · CC-${c.id}</span>${bookmark(c)}</div>
 <div class="pad"><h1>${esc(c.title)}</h1><p class="where">${icon('map-pin',16)}${esc(c.place)} · ${meters(dist(c.p))}</p>
 <div class="cover">${photo(c,'large')}<div>${status(c)}<p>${esc(c.body)}</p><small>${ago(c.at)} · Anonymous</small></div></div>
 <div class="actions"><button class="soft" onclick="toggleSave(${c.id})">${icon(follow?'bookmark-check':'bookmark',18)}${follow?'Following':'Follow'}</button><a class="soft" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords(c.p))}">Google Maps ${icon('arrow-up-right',17)}</a></div>
 ${proof?`<h3>Repair evidence</h3><img src="${esc(proof.img)}" class="evidence" alt="Repair evidence">`:''}
 ${!mine&&![3,4].includes(c.status)&&c.cat!==5?`<section class="check"><h2>${repair?'Has this been fixed?':'Have you seen this issue?'}</h2>
 <p>${answer!=null?'Your response is saved. You can change it here.':'Answer only if you checked this location yourself.'}</p><div class="votes">${(repair?['Fixed','Still there','Unsure']:['Present','Absent','Unsure']).map((s,i)=>`<button class="${answer===i?'voted':''}" onclick="vote(${i})">${icon(['circle-check','circle-alert','circle-help'][i],18)}${s}</button>`).join('')}</div></section>`:''}
 ${mine?'<p>You reported this issue. Other residents can verify it.</p>':''}
 ${c.cat!==5?`<p class="where">${icon('users-round',17)} ${c.count+(db.votes[c.id+'-0']===0?1:0)} residents confirmed the original issue</p>`:''}
 <h2 class="section">Issue history</h2><div class="timeline">${[...c.events,{status:0,note:'Resident submitted a report',at:c.at}].map(e=>`<div><strong>${phases[e.status]}</strong><small>${ago(e.at)}</small><p>${esc(e.note)}</p></div>`).join('')}</div><p class="hint">Demo case · No municipal submission</p></div>`
}
function vote(v){
 const c=chosen()
 db.votes[c.id+'-'+c.round]=v
 if((c.status===2||c.status===5)&&v===1){c.status=4;c.events.unshift({status:4,note:'Resident says the issue remains. Review requested.',at:Date.now()});notify(c,'Repair disputed',true)}
 save();refresh();toast(v===2?'Marked as unsure. No vote counted.':'Observation recorded')
}
function saved(){
 const f=db.favorites.map(item).filter(Boolean)
 return `${panelTitle('Saved')}<div class="pad"><div class="between"><h2>Alert locations</h2><button class="link" onclick="startPick('place')">${icon('plus',18)}Add place</button></div>
 ${db.places.map((p,i)=>`<div class="savedplace"><button onclick="go('explore');spot=[...db.places[${i}].p,db.places[${i}].name];level=0;render();fly(spot)"><span class="bubble">${icon('house')}</span><span><strong>${esc(p.name)}</strong><small>${vicinity(p.p)} · ${db.prefs.places?meters(db.radius):'Off'}</small></span></button>${button('trash-2','Remove place',`removePlace(${i})`,'round',18)}</div>`).join('')||'<p>Add a place to get alerts even when you’re away.</p>'}
 <h2 class="section">Following · ${f.length}</h2>${f.map(row).join('')||empty('bookmark','No saved issues','Tap the bookmark on an issue to follow updates.')}</div>`
}
function removePlace(i){modal('Remove this place?',`<p>You’ll stop receiving alerts for ${esc(db.places[i].name)}.</p><button class="primary wide" onclick="db.places.splice(${i},1);save();$('#modal').close();refresh()">Remove place</button>`)}
function alerts(){
 const unread=db.alerts.filter(a=>!a.read).length
 return `${panelTitle('Alerts',button('settings-2','Alert settings',"go('settings')"))}<div class="pad"><div class="between"><p>${unread} unread</p>${unread?`<button class="link" onclick="db.alerts.forEach(a=>a.read=true);save();refresh()">${icon('check-check',17)} Mark all read</button>`:''}</div>
 ${db.alerts.map((a,i)=>{const c=item(a.id);return `<button class="notification ${a.read?'':'unread'}" onclick="db.alerts[${i}].read=true;save();detail(${a.id})"><span class="bubble" style="--c:${cats[c.cat][2]}">${icon(cats[c.cat][1])}</span><span><strong>${esc(a.title)}</strong><small>${esc(c.place)}</small><small>${esc(a.why)} · ${ago(a.at)}</small></span></button>`}).join('')}
 <p class="hint">Alerts are simulated on this device.</p></div>`
}
function menu(i,t,to){return `<button class="menu" onclick="go('${to}')">${icon(i,20)}${t}${icon('chevron-right',18)}</button>`}
function profile(){
 return `${panelTitle('Profile')}<div class="pad"><div class="person"><span class="avatar">${initials()}</span><h2>${esc(user().name)}</h2><p>${esc(user().email)}</p><small>${user().demo?'Demo resident':'Demo Aadhaar provided · Unverified'}</small></div>
 ${menu('file-text','My reports','mine')}${menu('bookmark','Saved places and issues','saved')}${menu('bell','Alert settings','settings')}${menu('briefcase-business','Officer demo','officer')}
 <button class="menu" onclick="logout()">${icon('log-out')}Sign out</button>
 <button class="soft wide" onclick="logout('register')">Create a demo account</button>
 <div class="about">${brand}<p>Hackathon demo for Surat. All reports, locations and service updates are simulated. Data stays in this browser.</p></div></div>`
}
function toggle(t,s,on,action){
 return `<label class="toggle"><span>${t}<small>${s}</small></span><input type="checkbox" role="switch" ${on?'checked':''} onchange="${action}"></label>`
}
function settings(){
 return `${panelTitle('Alert settings')}<div class="pad">
 <div class="note">${icon('radius',24)}<span>Alerts use the distance from an incident pin to your demo position or saved points.</span></div>
 <label class="field">Alert radius<select onchange="db.radius=+this.value;save();draw()">${[250,500,1000,2000].map(i=>`<option value="${i}" ${db.radius===i?'selected':''}>${meters(i)}</option>`).join('')}</select></label>
 ${[['near','Nearby issues','Use your demo location in Adajan'],['places','Saved places','Include locations in your Saved tab'],['updates','Repair updates','Get updates on nearby and followed issues'],['digest','Quiet inbox','Hide the unread dot on the Alerts tab']].map(([k,t,s])=>toggle(t,s,db.prefs[k],`db.prefs.${k}=this.checked;save();nav();draw()`)).join('')}
 <button class="soft wide" onclick="go('saved')">Manage saved places</button></div>`
}
function mine(){return panelTitle('My reports')+`<div class="pad">${db.reports.map(id=>row(item(id))).join('')||empty('file-text','No reports yet','Your reports will appear here.',`<button class="primary" onclick="go('report')">Report an issue</button>`)}</div>`}
function officer(){return panelTitle('Officer demo')+`<div class="pad"><p class="note">This queue simulates service updates. Residents can see the changes in this browser.</p>${db.cases.map(c=>`<div class="job"><div class="between"><small>CC-${c.id}</small>${status(c)}</div><h3>${esc(c.title)}</h3><p>${esc(c.assigned||c.place)}</p><button class="soft wide" onclick="editJob(${c.id})">${icon('square-pen',17)}Update case</button></div>`).join('')}</div>`}
function render(){
 offset=$('.chips')?.scrollLeft||0
 $('#app').dataset.page=page;$('#app').dataset.level=level;$('#app').classList.remove('searching')
 const pages={explore,saved,detail:detailScreen,profile,alerts,settings,officer,mine,login:auth,register:auth,pick:picking,editor:editor}
 tools();nav()
 $('#panel').innerHTML=pages[page]();$('#panel').scrollTop=0
 map.inert=page==='register'||page==='login'||(mobile()&&!['explore','pick','detail'].includes(page))
 $('#floating').inert=map.inert
 wireHandle();buildPins();draw()
}
