function startPick(kind,p,again=false){
 if(!again)draft={cat:cat<0?0:cat,title:'',body:'',image:'',back:page==='editor'?'explore':page}
 pick={kind,back:draft.back};page='pick';searching=false
 cancelAnimationFrame(motion)
 if(p)center=p.slice()
 zoom=Math.max(zoom,baseZoom()*1.25);render()
}
function picking(){
 const loc=pick.kind==='place'
 return `<div class="detailhead">${button('arrow-left','Cancel','back()')}<h2>${loc?'Save an alert location':'Pin the issue'}</h2></div><form class="pad" onsubmit="confirmPoint(event)"><p>Tap or drag the map to position the pin.</p>
 <div class="pininfo">${icon('map-pin',22)}<div><strong id="locname"></strong><small id="coords"></small></div></div>
 ${loc?'<label class="field">Place name<input name="label" maxlength="28" required pattern=".*\\S.*" placeholder="Home, work or school"></label>':''}
 <button class="primary wide">${loc?'Save location':'Confirm location'} ${icon('arrow-right',19)}</button></form>`
}
function confirmPoint(e){
 e.preventDefault();cancelAnimationFrame(motion)
 const p=center.map(Math.round)
 if(pick.kind==='place'){
  const name=e.target.elements.label.value.trim()
  if(db.places.some(a=>a.name.toLowerCase()===name.toLowerCase()))return toast('Choose another place name')
  db.places.push({p,name});save();go('saved');toast('Saved location');return
 }
 draft.p=p;go('editor')
}
function editor(){
 return `${panelTitle('Report an issue',button('x','Cancel report',"go('explore')"))}
 <form class="pad" onsubmit="sendReport(event)"><button class="pininfo wide" type="button" onclick="startPick('report',draft.p,true)">${icon('map-pin')}<span><strong>${esc(vicinity(draft.p))}</strong><small>${coords(draft.p)}</small></span>${icon('pencil',17)}</button>
 <h3>Category</h3><div class="categories">${cats.map(([t,i,c,n],j)=>`<label style="--c:${c}"><input type="radio" name="type" value="${j}" ${draft.cat===j?'checked':''} onchange="draft.cat=${j}"><span>${icon(i,23)}${n}</span></label>`).join('')}</div>
 <label class="field">Short title<input required maxlength="68" value="${esc(draft.title)}" placeholder="What needs attention?" oninput="draft.title=this.value"></label>
 <label class="field">Description <small>Optional</small><textarea maxlength="450" placeholder="Add a detail to help others find the issue" oninput="draft.body=this.value">${esc(draft.body)}</textarea></label>
 ${uploader('Add a photo',draft.image)}
 <p class="hint">Your name stays private. Use sample photos without faces or personal details.</p>
 <button class="primary wide">${icon('send',17)}Submit report</button></form>`
}
function uploader(title,value=''){
 return `<label class="upload"><input type="file" accept="image/*" onchange="attach(this)">${icon('camera',22)}<span>${title} · Optional</span><img alt="Preview" ${value?`src="${value}"`:'hidden'}></label>`
}
async function attach(input){
 const f=input.files[0];if(!f)return
 const upload=input.closest('label'),submit=input.closest('form').querySelector('.primary')
 submit.disabled=true
 try{
  const im=await createImageBitmap(f),el=document.createElement('canvas'),k=Math.min(1,750/Math.max(im.width,im.height))
  el.width=im.width*k;el.height=im.height*k;el.getContext('2d').drawImage(im,0,0,el.width,el.height);im.close()
  const value=el.toDataURL('image/jpeg',.78)
  upload.querySelector('img').src=value;upload.querySelector('img').hidden=false;upload.querySelector('span').textContent='Change photo'
  if(page==='editor')draft.image=value
 }catch{toast('Choose a JPG, PNG or WebP image.')}finally{submit.disabled=false}
}
function sendReport(e){
 e.preventDefault()
 if(!draft.title.trim())return toast('Add a short title')
 const dupe=db.cases.find(c=>c.status!==3&&c.cat===draft.cat&&dist(c.p,draft.p)<=(draft.cat===0?30:100))
 if(dupe)return modal('Is this the same issue?',`<p>${esc(dupe.title)} was reported ${meters(dist(dupe.p,draft.p))} from this pin.</p>
 <button class="primary wide" onclick="if(!db.favorites.includes(${dupe.id}))db.favorites.push(${dupe.id});save();detail(${dupe.id})">Follow existing issue</button>
 <button class="soft wide" onclick="publishReport()">Report a separate issue</button>`)
 publishReport()
}
function publishReport(){
 const {p,cat:category,image,body,title}=draft
 const c={id:Math.max(...db.cases.map(c=>c.id))+1,p,cat:category,title:title.trim(),body:body.trim()||'Reported at the selected point.',image,status:0,place:vicinity(p),count:0,at:Date.now(),round:0,events:[]}
 db.cases.unshift(c);db.reports.unshift(c.id);db.favorites.unshift(c.id)
 notify(c,'New report · '+c.title);const persisted=save();cat=filter=-1;query='';range=0;spot=null;draft=null
 detail(c.id);if(persisted)toast(`Report CC-${c.id} added to the demo`)
}
function editJob(id){
 const c=item(id)
 fly(c.p)
 modal('Update CC-'+id,`<form onsubmit="saveJob(event,${id})"><strong>${esc(c.title)}</strong>
 <label class="field">Assigned team<select name="team">${['Roads','Sanitation','Water supply','Electrical','Drainage','Civic services'].map((s,j)=>`<option ${(c.assigned?c.assigned===s:j===c.cat)?'selected':''}>${s}</option>`).join('')}</select></label>
 <label class="field">Case status<select name="phase">${[0,1,2,5].map(s=>`<option value="${s}" ${c.status===s?'selected':''}>${phases[s]}</option>`).join('')}</select></label>
 <label class="field">Public work update<textarea name="note" required maxlength="300" placeholder="What changed at this location?"></textarea></label>${uploader('Repair photo')}
 <button class="primary wide">Save update</button></form>`)
}
function saveJob(e,id){
 e.preventDefault()
 const c=item(id),form=e.target,phase=+form.elements.phase.value
 const note=form.elements.note.value.trim()
 if(!note)return
 c.assigned=form.elements.team.value
 if(c.status!==2&&phase===2)c.round++
 c.status=phase;c.events.unshift({at:Date.now(),note,status:phase,img:form.querySelector('img')?.getAttribute('src')})
 notify(c,phases[phase]+' · '+c.title,true)
 const persisted=save();$('#modal').close();refresh();if(persisted)toast('Case history updated')
}
function auth(){
 const reg=page==='register'
 return `<div class="auth">${brand}<h1>${reg?'Create an account':'Welcome back'}</h1>
 <p>${reg?'Use fictional details for this local demo.':'Sign in to view your local reports and saved places.'}</p>
 <form onsubmit="authenticate(event)">
 ${reg?`<label class="field">Full name<input required name="fullname" autocomplete="off" maxlength="50" placeholder="Demo resident"></label>`:''}
 <label class="field">Email<input required name="email" type="email" autocomplete="off" placeholder="name@example.com"></label>
 <label class="field">Password<input required name="password" type="password" minlength="6" autocomplete="new-password" placeholder="At least 6 characters"></label>
 ${reg?`<label class="field">Aadhaar number · Demo only<input name="aadhaar" required inputmode="numeric" pattern="[0-9]{12}" maxlength="12" placeholder="999999999999" autocomplete="off"></label><p class="hint">Use 12 dummy digits. The number is discarded without government verification.</p>`:''}
 <button class="primary wide">${reg?'Create account':'Sign in'}</button>
 </form>
 <button class="soft wide" onclick="go('${reg?'login':'register'}')">${reg?'Already registered? Sign in':'Create an account'}</button>
 <button class="link wide" onclick="enter(demo.email)">Explore demo ${icon('arrow-right',16)}</button></div>`
}
function logout(to='login'){save();who='';try{localStorage.setItem('civic-login','""');localStorage.removeItem('cc-user')}catch{}db=defaults();go(to)}
function enter(email){who=email;db=load(key(),defaults());center=home.slice();zoom=baseZoom();level=1;cat=filter=-1;query='';range=0;spot=null;save();go('explore')}
async function authenticate(e){
 e.preventDefault()
 const f=e.target.elements,email=f.email.value.trim().toLowerCase(),reg=page==='register'
 if(reg&&(users[email]||email===demo.email))return toast('Email already registered. Try signing in.')
 const salt=reg?crypto.randomUUID():users[email]?.salt
 if(!salt)return toast('Use a local demo account or choose Explore demo.')
 const encode=s=>new TextEncoder().encode(s)
 const k=await crypto.subtle.importKey('raw',encode(f.password.value),'PBKDF2',false,['deriveBits'])
 const hash=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encode(salt),iterations:160000},k,256))))
 if(reg){users[email]={name:f.fullname.value.trim()||'Resident',email,hash,salt};f.aadhaar.value=''}
 else if(hash!==users[email].hash)return toast('Email or password does not match.')
 enter(email)
}
