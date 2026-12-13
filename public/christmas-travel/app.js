const $=s=>document.querySelector(s), key='at-trip-v1'
let days=[]
const tasks=['Βινιέτα και έλεγχος πινακίδας','Επιβεβαίωση δείπνου παραμονής','Επιβεβαίωση δείπνου Χριστουγέννων','Ώρα εισόδου Schönbrunn','Απόφαση για Belvedere','Έγγραφα, δίπλωμα και οδική βοήθεια','Χειμερινά λάστιχα και εξοπλισμός','Χάρτες εκτός σύνδεσης','Guest Mobility Ticket','Δύο κάρτες WienMobil','Εβδομαδιαίο P+R','Νερό και σνακ πριν τις αργίες']
const api='https://mnjgkwxdlydpdjoyqmgy.supabase.co'
const pub='sb_publishable_t6Plaf2HC5SmW2a8WO7Ymg_UBPv4TJp'
const authClient=window.supabase?.createClient(api,pub,{auth:{storageKey:'christmas-travel-auth',detectSessionInUrl:false}})
const msg=t=>$('#message').textContent=t
let revision=0,dirty=false,busy=false,gen=0,timer,active=false
let s={notes:{},checked:[],expenses:[],budget:[],hotels:[],start:''}
const statusText=t=>$('#sync').textContent=t
function save(){
 dirty=true;gen++;statusText('Αποθήκευση…');clearTimeout(timer);timer=setTimeout(sync,550)
}
function safe(v){return v&&typeof v.notes==='object'&&v.notes&&Array.isArray(v.checked)&&typeof v.start==='string'&&(!v.start||/^\d{4}-\d\d-\d\d$/.test(v.start)&&Number.isFinite(Date.parse(v.start)))&&Array.isArray(v.hotels)&&v.hotels.every(a=>Array.isArray(a)&&a.every(x=>typeof x==='string'))&&[v.expenses,v.budget].every(a=>Array.isArray(a)&&a.every(r=>Array.isArray(r)&&Number.isFinite(r[1])))&&Array.isArray(v.events||[])&&(v.events||[]).every(r=>Array.isArray(r)&&Number.isInteger(r[0])&&typeof r[1]==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(r[1])&&typeof r[2]==='string')}
async function sync(){
 if(!active||busy)return
 busy=true
 try{
 const editing=()=>['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)
 const write=dirty,g=gen
 if(!write&&editing())return
 let table=authClient.from('christmas_trip')
 const {data,error}=await(write?table.update({data:s,revision:revision+1}).eq('id',1).eq('revision',revision).select('revision'):table.select('revision,data').eq('id',1))
 if(error)throw error
 if(!data.length){
 if(!write){await logout();return}
 clearTimeout(timer);busy=false
 if(confirm('Έγινε αλλαγή από άλλη συσκευή. ΟΚ για φόρτωση της κοινής έκδοσης και απόρριψη των μη αποθηκευμένων αλλαγών. Ακύρωση για εξαγωγή του δικού σου αντιγράφου.')){location.reload()}else{active=false;statusText('Σύγκρουση · Εξαγωγή και ανανέωση σελίδας')}
 return
 }
 const row=data[0]
 if(write){revision=row.revision;dirty=gen!==g}
 else if(!dirty&&!editing()&&revision!==row.revision&&safe(row.data)){revision=row.revision;s=row.data;render()}
 statusText(dirty?'Αποθήκευση…':'✓ Συγχρονισμένο')
 }catch{statusText('Χωρίς συγχρονισμό · Θα ξαναδοκιμάσω')}finally{busy=false}
}
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
async function logout(){active=false;await authClient.auth.signOut({scope:'local'});dirty=false;location.reload()}
$('#logout').onclick=()=>{if(!dirty||confirm('Υπάρχουν μη αποθηκευμένες αλλαγές. Αποσύνδεση;'))logout()}
async function enter(){
 const {data,error}=await authClient.from('christmas_trip').select('*').eq('id',1).maybeSingle()
 if(error){msg('Δεν φορτώθηκε το ταξίδι. Ελέγξτε τη σύνδεση και ανανεώστε.');return}
 if(!data||!safe(data.data)){await authClient.auth.signOut({scope:'local'});msg('Δεν υπάρχει πρόσβαση στο ταξίδι.');return}
 days=data.itinerary;s=data.data;revision=data.revision;day=inTrip()?current():0;active=true
 $('#gate').hidden=true;$('#inside').hidden=false;$('#exports').hidden=false
 statusText('✓ Συγχρονισμένο');render()
}
$('#again').onclick=()=>location.reload()
$('#login').onsubmit=async e=>{
 e.preventDefault();$('#go').disabled=true
 const email=$('#email').value.trim().toLowerCase()
 try{
 if($('#codeLabel').hidden){
 let res=await fetch(api+'/functions/v1/christmas-login',{method:'POST',headers:{apikey:pub,'Content-Type':'application/json'},body:JSON.stringify({email})})
 if(!res.ok){msg(res.status===429?'Περίμενε πριν ζητήσεις νέο κωδικό.':'Η αποστολή email δεν είναι διαθέσιμη.');return}
 $('#codeLabel').hidden=$('#again').hidden=false;$('#email').readOnly=true;$('#code').required=true;$('#code').focus();$('#go').textContent='Σύνδεση';msg('Αν έχεις πρόσβαση, έλεγξε το email σου.')
 }else{
 const {error}=await authClient.auth.verifyOtp({email,token:$('#code').value.trim(),type:'email'})
 if(error){msg('Ο κωδικός είναι λάθος ή έχει λήξει.');return}
 await enter()
 }
 }catch{msg('Έλεγξε τη σύνδεση και δοκίμασε ξανά.')}finally{$('#go').disabled=false}
}
async function boot(){
 if(!authClient){msg('Απαιτείται σύνδεση για είσοδο. Ανανέωσε τη σελίδα.');$('#go').disabled=true;return}
 authClient.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&active){active=false;dirty=false;location.reload()}})
 const {data}=await authClient.auth.getSession()
 if(data.session)await enter()
 setInterval(()=>{if(!document.hidden)sync()},12000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden||dirty)sync()})
}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const euro=n=>n.toLocaleString('el-GR',{style:'currency',currency:'EUR'}),sum=a=>a.reduce((n,r)=>n+Number(r[1]),0)
const clock=()=>new Date().toLocaleString('sv-SE',{timeZone:'Europe/Vienna'}),today=()=>clock().slice(0,10)
const current=()=>Math.round((Date.parse(today())-Date.parse(s.start))/86400000)
const inTrip=()=>current()>=0&&current()<9
let day=inTrip()?current():0,tab=0,follow=true
function stamp(i,short=false){if(!s.start)return short?i+1:'Ημέρα '+(i+1)
let d=new Date(Date.parse(s.start)+86400000*i);return short?d.getUTCDate():d.toLocaleDateString('el-GR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})}
const map=q=>'<a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q)+'">Χάρτης ↗</a>'
function plan(){
const [city,title,...list]=days[day],now=clock().slice(11,16)
for(let [,t,n] of personal(day))list.push(t+'|'+esc(n.replaceAll('|','/'))+'|Προσωπικό ραντεβού');list.sort((a,b)=>a.slice(0,5).localeCompare(b.slice(0,5)))
let next=day===current()?list.findIndex(l=>l.slice(0,5)>=now):-1
return `<div class="grid"><aside>${days.map(([c],i)=>`<button aria-label="${stamp(i)} · ${c}" aria-pressed="${day===i}" data-day="${i}" class="${day===i?'on':''}"><b>${stamp(i,true)}</b>${i===current()?'Σήμερα':c}</button>`).join('')}</aside>
<article><div class="between"><small>${stamp(day)} · ${city}</small><div class="row"><button class="arrow" aria-label="Προηγούμενη" data-day="${day-1}" ${day?'':'disabled'}>‹</button><button class="arrow" aria-label="Επόμενη" data-day="${day+1}" ${day===8?'disabled':''}>›</button></div></div>
<h2>${title}</h2>${inTrip()&&current()!==day?'<button data-day="'+current()+'">Επιστροφή στο σήμερα</button>':''}
${list.map((l,i)=>{let [time,t,p,q]=l.split('|');return `<details class="stop ${i===next?'next':''}"><summary><time>${time}</time>${i===next?'<small>ΕΠΟΜΕΝΗ</small>':''}<b>${t}</b></summary><p>${p}</p>${q?map(q):''}</details>`}).join('')}
<details><summary>Οι σημειώσεις μας${s.notes[day]?" •":""}</summary><textarea aria-label="Σημειώσεις ημέρας" placeholder="Ώρα κράτησης, ιδέες ή αλλαγές…">${esc(s.notes[day]||'')}</textarea></details></article></div>`}
function budget(){return `<h2>Έξοδα για δύο</h2><p>Καταγράψαμε <b>${euro(sum(s.expenses))}</b> · Προϋπολογισμός ${euro(sum(s.budget))}</p>${s.budget.length?'<p>Διαφορά από τον στόχο '+euro(sum(s.budget)-sum(s.expenses))+'</p>':''}
<form class="row wrap" id="money"><input required maxlength="70" placeholder="Περιγραφή" aria-label="Περιγραφή"><input type="number" step=".01" min=".01" required placeholder="Ποσό €" aria-label="Ποσό"><select aria-label="Τύπος"><option value="expenses">Πληρωμή</option><option value="budget">Πρόβλεψη</option></select><button class="primary">Προσθήκη</button></form>
${['expenses','budget'].map((k,i)=>'<details><summary>'+['Πληρωμές','Προβλέψεις'][i]+' ('+s[k].length+')</summary>'+s[k].map(([t,v],j)=>`<section class="between"><span>${esc(t)}</span><div class="row price">${euro(v)}<button data-remove="${k}:${j}" aria-label="Διαγραφή">×</button></div></section>`).join('')+'</details>').join('')}`}
function checklist(){return '<h2>Πριν φύγουμε</h2><p>'+s.checked.length+' από '+tasks.length+' έτοιμα</p><progress value="'+s.checked.length+'" max="'+tasks.length+'"></progress>'+tasks.map((v,i)=>`<label class="row"><input type="checkbox" data-task="${i}" ${s.checked.includes(i)?'checked':''}>${v}</label>`).join('')}
function info(){return '<h2>Η διαδρομή μας</h2>'+s.hotels.map(([t,address,details])=>'<details><summary>'+esc(t)+'</summary>'+esc(address)+'<p>'+esc(details)+'</p>'+map(address)+'</details>').join('')+`
<section><b>Ημερομηνία αναχώρησης</b> <input aria-label="Αναχώρηση" type="date" id="start" value="${esc(s.start)}"><p>Η μέρα αλλάζει αυτόματα με την ώρα της Βιέννης. Οι αλλαγές ισχύουν και για τους δύο ταξιδιώτες.</p></section>
<details><summary>Στον δρόμο</summary><p>Δεκαήμερη ψηφιακή βινιέτα με έναρξη την ημέρα αναχώρησης. Ελέγξτε χώρα και αριθμό κυκλοφορίας. Έκτακτη ανάγκη 112 · Οδική βοήθεια Αυστρίας 120.</p><a href="https://shop.asfinag.at/">ASFINAG</a> · <a href="https://evidenz.asfinag.at/">Έλεγχος ισχύος</a> · <a href="https://verkehrsinfo.asfinag.at/">Κίνηση</a></details>
<details><summary>Στάθμευση και μετακινήσεις</summary><p>Σάλτσμπουργκ • Ζητήστε Guest Mobility Ticket στη ρεσεψιόν. Βιέννη • 7 Tage Digital WIEN για κάθε άτομο. Στο P+R Hütteldorf ζητήστε μειωμένη Wochenkarte την πρώτη μέρα με την κάρτα Wiener Linien. U4 στο επίπεδο 4.</p><a href="https://shop.wienmobil.at/">WienMobil</a> · <a href="https://www.bestinparking.com/de/at/garage/park-ride-huetteldorf">P+R</a> · <a href="https://www.hallstatt.net/parken-in-hallstatt/pkw/">Hallstatt</a></details>
<details><summary>Εισιτήρια και αγορές</summary><a href="https://www.festung-hohensalzburg.at/de/ihr-besuch/tickets">Κάστρο</a> · <a href="https://www.schoenbrunn.at/en/">Schönbrunn</a> · <a href="https://www.belvedere.at/en/visit">Belvedere</a> · <a href="https://www.onb.ac.at/museen/prunksaal/oeffnungszeiten/">Prunksaal</a> · <a href="https://www.christkindlmarkt.at/">Rathausplatz</a></details>`}
// Animate intentional navigation only. Keep edits and background refreshes still.
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let transition
function navigate(){
 $('#view').scrollTop=0
 if(reduceMotion.matches){render();return}
 if(document.startViewTransition){
  transition?.skipTransition()
  transition=document.startViewTransition(render)
 }else{
  render()
  $('#view').animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})
 }
}
function render(){
$('#dates').textContent=s.start?new Date(s.start).toLocaleDateString('el-GR',{day:'numeric',month:'short',timeZone:'UTC'})+' – '+new Date(Date.parse(s.start)+691200000).toLocaleDateString('el-GR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'ΑΥΣΤΡΙΑ   /   9 ΗΜΕΡΕΣ'
$('nav').innerHTML=['Πρόγραμμα','Λίστα','Έξοδα','Οδηγός','Ημερολόγιο'].map((t,i)=>'<button data-tab="'+i+'" class="'+(tab===i?'on':'')+'">'+t+'</button>').join('')
$('#view').innerHTML=[plan,checklist,budget,info,calendar][tab]()
 $('#view').className='pane'+tab
 if(tab===4&&s.start)$('.picker').open=!matchMedia('(max-width:720px)').matches
$('.hero').style.setProperty('--pos',(day*5+32)+'%')
if(tab===0 && matchMedia('(min-width:721px) and (min-height:820px)').matches){
 const pane=$('#view')
 for(const stop of pane.querySelectorAll('.stop')){
  stop.open=true
  if(pane.scrollHeight>pane.clientHeight){stop.open=false;break}
 }
}
let a=$('aside');if(a)a.scrollLeft=$('aside .on').offsetLeft-a.offsetLeft-a.clientWidth/2+45

}
$('main').onclick=e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset
if(b.id==='importNow')dialog.showModal();if(b.id==='ics')exportCalendar();if(d.event!=null&&confirm('Διαγραφή ραντεβού;')){s.events.splice(+d.event,1);save();render()}
if(d.day!=null&&day!==+d.day){day=+d.day;follow=day===current()||!inTrip();navigate()}
if(d.tab!=null&&tab!==+d.tab){tab=+d.tab;navigate()}
if(d.remove&&confirm('Διαγραφή εγγραφής;')){let [k,i]=d.remove.split(':');s[k].splice(+i,1);save();render()}}
$('#view').oninput=e=>{if(e.target.matches('textarea')){s.notes[day]=e.target.value;save()}}
$('#view').onchange=e=>{let el=e.target;if(el.id==='start'){s.start=el.value;day=inTrip()?current():0;follow=true}else if(el.dataset.task!=null){let i=+el.dataset.task;s.checked=el.checked?[...s.checked,i]:s.checked.filter(x=>x!==i)}else return;save();render()}
$('#view').onsubmit=e=>{e.preventDefault();let [t,v,k]=e.target.elements;if(e.target.id==='appointment'){if(v.value.trim()){(s.events??=[]).push([day,t.value,v.value.trim()]);save();render()}return}if(!t.value.trim())return;s[k.value].push([t.value.trim(),+v.value]);save();render()}
const dialog=$('dialog')
$('#options').onclick=()=>dialog.showModal()
$('#close').onclick=()=>dialog.close()
$('#backup').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='Austria-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('#file').onchange=async e=>{try{let v=JSON.parse(await e.target.files[0].text())
if(!safe(v)||(v.events!==undefined&&(!Array.isArray(v.events)||!v.events.every(a=>Array.isArray(a)&&a.length===3&&Number.isInteger(a[0])&&typeof a[1]==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a[1])&&typeof a[2]==='string')))||v.version!==1||!v.notes||typeof v.notes!=='object'||!Array.isArray(v.checked)||!Array.isArray(v.hotels)||!v.hotels.every(a=>Array.isArray(a)&&a.every(x=>typeof x==='string'))||typeof v.start!=='string'||(v.start&&isNaN(Date.parse(v.start)))||![v.budget,v.expenses].every(a=>Array.isArray(a)&&a.every(r=>Array.isArray(r)&&Number.isFinite(r[1]))))throw Error()
if(confirm('Αντικατάσταση των κοινών στοιχείων και στις δύο συσκευές με αυτό το αρχείο;')){s=v;save();dialog.close();render()}}catch{alert('Μη έγκυρο αρχείο ταξιδιού.')}e.target.value=''}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();$('#install').hidden=false;$('#install').onclick=()=>{e.prompt();$('#install').hidden=true}})
let last=clock().slice(0,16)
function update(){if(!active)return;let t=clock().slice(0,16);if(last===t)return;last=t;if(['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){last='';return}if(follow&&inTrip())day=current();if((!tab||tab===4)&&inTrip())render()}
setInterval(update,15000);document.addEventListener('visibilitychange',update)
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
boot()

let frame=0
function scrollLight(){
 frame=0
 const hero=$('.hero')
 const progress=Math.min(1,Math.max(0,scrollY/(hero.offsetHeight+65)))
 hero.style.setProperty('--shift',Math.round(progress*24)+'px')
 hero.style.opacity=String(1-.78*progress*progress)
}
addEventListener('scroll',()=>{
 if(!reduceMotion.matches&&!frame)frame=requestAnimationFrame(scrollLight)
},{passive:true})
reduceMotion.addEventListener?.('change',()=>{
 if(reduceMotion.matches){cancelAnimationFrame(frame);frame=0;$('.hero').style.opacity='1';transition?.skipTransition()}
 else scrollLight()
})
function iso(i){return new Date(Date.parse(s.start)+86400000*i).toISOString().slice(0,10)}
function personal(i){return (s.events||[]).map((a,j)=>[...a,j]).filter(a=>a[0]===i).sort((a,b)=>a[1].localeCompare(b[1]))}
function calendar(){
if(!s.start)return '<h2>Ημερολόγιο ταξιδιού</h2><p>Εισαγάγετε το αρχείο σας ή ορίστε την πρώτη ημέρα για να εμφανιστούν και οι εννέα ημέρες.</p><input id="start" type="date" aria-label="Αρχή ταξιδιού"> <button class="primary" id="importNow">Εισαγωγή</button>'
let date=new Date(iso(day)),year=date.getUTCFullYear(),m=date.getUTCMonth()
const shift=(new Date(Date.UTC(year,m,1)).getUTCDay()+6)%7
let cells=Array.from({length:shift},()=>'<span></span>').join('')
for(let j=1;j<=new Date(Date.UTC(year,m+1,0)).getUTCDate();j++){
 let i=(Date.UTC(year,m,j)-Date.parse(s.start))/86400000
 cells+=i<0||i>8?'<span>'+j+'</span>':'<button data-day="'+i+'" class="'+(i===day?'chosen ':'')+(i===current()?'now ':'')+(personal(i).length||s.notes[i]?'marked':'')+'">'+j+'</button>'
}
return `<div class="grid"><div><details class="picker"><summary>${date.toLocaleDateString('el-GR',{month:'long',year:'numeric',timeZone:'UTC'})}</summary>
<div class="month">${['Δ','Τ','Τ','Π','Π','Σ','Κ'].map(x=>'<b>'+x+'</b>').join('')+cells}</div>
<p class="muted">Η τελεία δείχνει προσωπική καταχώριση.</p><button class="btn" id="ics">Εξαγωγή 9 ημερών (.ics)</button><p class="muted">Περιλαμβάνει τις προτεινόμενες στάσεις και τα ραντεβού. Η εισαγωγή στο κινητό δημιουργεί αντίγραφο.</p></details></div>
<article><div class="between"><b>${stamp(day)}</b><div class="row"><button class="arrow" data-day="${day-1}" ${day?'':'disabled'}>‹</button><button class="arrow" data-day="${day+1}" ${day===8?'disabled':''}>›</button></div></div>
<h3>${days[day][1]}</h3>
${days[day].slice(2).map(l=>'<div class="row"><time>'+l.slice(0,5)+'</time>'+l.split('|')[1]+'</div>').join('')}
<button data-tab="0" class="btn">Πλήρες πρόγραμμα →</button>
<h3>Τα ραντεβού μας</h3>${personal(day).map(([,t,n,i])=>'<div class="row"><time>'+t+'</time>'+esc(n)+'<button data-event="'+i+'">Διαγραφή</button></div>').join('')}
<form id="appointment" class="row wrap"><input required type="time" aria-label="Ώρα"><input required placeholder="π.χ. Δείπνο" maxlength="100" aria-label="Τίτλος"><button class="primary">Προσθήκη</button></form>
<h3>Ημερολόγιο ημέρας</h3><textarea aria-label="Σημειώσεις ημέρας" placeholder="Τι θέλουμε να θυμόμαστε από σήμερα;">${esc(s.notes[day]||'')}</textarea></article></div>`}
function exportCalendar(){
 const out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Austria//Trip Planner//EL','CALSCALE:GREGORIAN']
 const clean=x=>x.replaceAll('\\','\\\\').replaceAll(',','\\,').replaceAll(';','\\;').replace(/\r?\n/g,'\\n')
 const dt=x=>new Date(x).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 for(let i=0;i<9;i++){
 let items=days[i].slice(2).map(l=>l.split('|')).concat(personal(i).map(([,time,n])=>[time,n,'']))
 items.forEach(([time,t,p],j)=>{
 const base=Date.parse(iso(i)+'T'+time+':00Z')
 const local=new Date(base).toLocaleString('sv-SE',{timeZone:'Europe/Vienna'}).replace(' ','T')
 const utc=base-(Date.parse(local+'Z')-base)
 out.push('BEGIN:VEVENT','UID:at-'+iso(i)+'-'+j+'@christoskataxenos.com','DTSTAMP:'+dt(Date.now()),'DTSTART:'+dt(utc),'DTEND:'+dt(utc+1800000),'SUMMARY:'+clean(t),'DESCRIPTION:'+clean(p),'END:VEVENT')
 })
 }
 out.push('END:VCALENDAR')
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}));a.download='Austria.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
