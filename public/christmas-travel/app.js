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
function save(ack=false){
 if(!ack)s.receipt={by:me}
 $('#seen').textContent=''
 dirty=true;gen++;statusText('Αποθήκευση…');clearTimeout(timer);timer=setTimeout(sync,550)
}
function safe(v){return v&&(!v.agenda||(Array.isArray(v.agenda)&&v.agenda.length===9&&v.agenda.every(d=>Array.isArray(d)&&d.every(x=>typeof x?.title==='string'&&typeof x.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)))))&&(!v.todo||Array.isArray(v.todo)&&v.todo.every(x=>typeof x?.title==='string'&&(!x.due||typeof x.due==='string')))&&(!v.people||Array.isArray(v.people)&&v.people.length===3&&v.people.every(x=>typeof x==='string'))&&(!v.deadlines||Array.isArray(v.deadlines)&&v.deadlines.length===3&&v.deadlines.every(x=>typeof x==='string'&&/^[0-9T:-]+$/.test(x)))&&(!v.choices||Array.isArray(v.choices)&&v.choices.length===3)&&typeof v.notes==='object'&&v.notes&&Array.isArray(v.checked)&&typeof v.start==='string'&&(!v.start||/^\d{4}-\d\d-\d\d$/.test(v.start)&&Number.isFinite(Date.parse(v.start)))&&Array.isArray(v.hotels)&&v.hotels.every(a=>Array.isArray(a)&&a.every(x=>typeof x==='string'))&&[v.expenses,v.budget].every(a=>Array.isArray(a)&&a.every(r=>Array.isArray(r)&&Number.isFinite(r[1])))&&Array.isArray(v.events||[])&&(v.events||[]).every(r=>Array.isArray(r)&&Number.isInteger(r[0])&&typeof r[1]==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(r[1])&&typeof r[2]==='string')}
async function sync(){
 if(!active||busy)return
 busy=true
 try{
 const editing=()=>editor.open||['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)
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
 else if(!dirty&&!editing()&&revision!==row.revision&&safe(row.data)){revision=row.revision;s=row.data;prepare();render()}
 if(!dirty)syncedNow()
 }catch{statusText('Χωρίς συγχρονισμό · Θα ξαναδοκιμάσω')}finally{busy=false}
}
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
async function logout(){active=false;await authClient.auth.signOut({scope:'local'});dirty=false;location.reload()}
$('#logout').onclick=()=>{if(confirm(dirty?'Υπάρχουν μη αποθηκευμένες αλλαγές. Αποσύνδεση;':'Αποσύνδεση από τη συσκευή;'))logout()}
async function enter(){
 const {data,error}=await authClient.from('christmas_trip').select('*').eq('id',1).maybeSingle()
 if(error){msg('Δεν φορτώθηκε το ταξίδι. Ελέγξτε τη σύνδεση και ανανεώστε.');return}
 if(!data||!safe(data.data)){await authClient.auth.signOut({scope:'local'});msg('Δεν υπάρχει πρόσβαση στο ταξίδι.');return}
 me=(await authClient.auth.getUser()).data.user?.id
 if(!me)return
 days=data.itinerary;s=data.data;prepare();revision=data.revision;day=inTrip()?current():0;active=true
 $('#gate').hidden=true;$('#inside').hidden=false;$('#exports').hidden=false
 syncedNow();render()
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
const editor=$('#editor')
let me='', synced=''
let people=['Κοινό','Άτομο 1','Άτομο 2']
const categories=['Διαμονή','Parking','Βινιέτα','Καύσιμα','Μετακινήσεις','Φαγητό','Αξιοθέατα','Λοιπά']
const category=t=>categories[[/hampton|crowne|ξενοδοχ/i,/parking|p\+r/i,/βινι/i,/βενζ|καύσ/i,/mobil|μετρό/i,/μεσημ|βραδ|δείπ|καφέ/i,/αξιο/i].findIndex(r=>r.test(t))]||'Λοιπά'
const decisions=[['Hallstatt · καιρός','Μέσω Hallstatt','Απευθείας Βιέννη'],['Parking Βιέννης','P+R Hütteldorf','Ξενοδοχείο'],['Επιστροφή','Μόναχο','Passau']]
const states=['Προγραμματισμένο','Έγινε','Ακυρώθηκε']
function prepare(){
 if(s.people)people=s.people
 if(!s.start)s.start='2026-12-19'
 s.agenda??=days.map((d,i)=>d.slice(2).map((l,j)=>{
  let [time,title,body='',place='']=l.split('|')
  return {time,title,body,place,id:'original-'+i+'-'+j}
 }))
 for(const [i,time,title] of s.events||[])s.agenda[i]?.push({time,title,id:crypto.randomUUID(),personal:true})
 s.events=[]
 s.todo??=tasks.map((title,i)=>({title:i===1?'RIKE · Παραμονή':i===2?'RIKE · Χριστούγεννα':title,done:s.checked.includes(i),priority:i<3,due:i<3?iso(-1):'',owner:'Μαζί'}))
 s.choices??=['','','']
 s.deadlines??=[iso(1)+'T20:00',iso(2)+'T07:15',iso(8)+'T07:30']
 for(const r of [...s.expenses,...s.budget])r[2]??=category(r[0])
}
const button=(act,label,i='',cls='')=>'<button class="'+cls+'" data-act="'+act+'" data-i="'+i+'">'+esc(label)+'</button>'
const link=(url,title)=>'<a target="_blank" rel="noreferrer" href="'+esc(url)+'">'+esc(title)+' ↗</a>'
const weather=city=>link('https://www.google.com/search?q='+encodeURIComponent(city+' Austria weather forecast'),city)
const poi=()=>validMap(s.poi)?link(s.poi,'My Maps · 47 POI'):button('guide','+ My Maps')
function validMap(url){return /^https:\/\/(?:(?:www\.)?google\.(?:com|de|at|gr)\/maps\/|maps\.app\.goo\.gl\/|maps\.google\.com\/)/i.test(url||'')}
function drive(origin,destination,via,label='Οδήγηση'){
 const p=new URLSearchParams({api:1,origin,destination,travelmode:'driving'})
 if(via)p.set('waypoints',via)
 return link('https://www.google.com/maps/dir/?'+p,label)
}
function entries(i){
 const direct=s.choices[0]===decisions[0][2], hotel=s.choices[1]===decisions[1][2]
 const dest=hotel?s.hotels[1]?.[1]:s.agenda[2].find(x=>x.id==='original-2-4')?.place
 return s.agenda[i].map((x,j)=>{
  const e={...x,j},id=x.id
  if(i===2&&direct){
   if(id==='original-2-0')Object.assign(e,{title:'Salzburg → Βιέννη',via:'',place:dest||e.place,body:'Απευθείας για Βιέννη. Ελέγξτε την ώρα άφιξης.'})
   if(['original-2-1','original-2-2','original-2-3'].includes(id))e.skip=true
  }
  if(hotel){
   if(id==='original-2-3')Object.assign(e,{place:dest,body:'Στάση για φαγητό και μετά στο ξενοδοχείο.'})
   if(['original-2-4','original-8-0'].includes(id))e.skip=true
  }
  if(id==='original-8-1'&&s.choices[2])e.via=s.choices[2]==='Passau'?'Passau, Germany':'München, Germany'
  return e
 }).sort((a,b)=>a.time.localeCompare(b.time))
}
function upcoming(){
 if(!inTrip())return ''
 for(let i=current();i<9;i++){
  const e=entries(i).find(x=>!x.skip&&(!x.state||x.state===states[0])&&(i!==current()||x.time>=clock().slice(11,16)))
  if(e)return '<div class="soon">'+button('jump','Σήμερα · '+stamp(current(),true),current())+button('jump','Επόμενο · '+(i===current()?'':stamp(i,true)+'/12 ')+e.time+' '+e.title,i)+'</div>'
 }
 return button('jump','Σήμερα · Δεν υπάρχει επόμενη στάση',current())
}
function cards(){
 const rows=decisions.map(([name],i)=>({name,i,d:s.deadlines[i]})).sort((a,b)=>Number(!!s.choices[a.i])-Number(!!s.choices[b.i])||a.d.localeCompare(b.d))
 const card=({name,i,d})=>'<div class="decision">'+button('choice',(s.choices[i]?'✓ ':'◷ ')+name+' · '+d.slice(8,10)+'/'+d.slice(5,7)+' '+d.slice(11)+(s.choices[i]?' · '+s.choices[i]:''),i)+(i===0?weather('Hallstatt'):link('https://verkehrsinfo.asfinag.at/','Κίνηση'))+'</div>'
 return '<details class="choices"><summary>Αποφάσεις · '+rows.filter(r=>!s.choices[r.i]).length+' εκκρεμούν</summary>'+rows.map(card).join('')+'</details>'
}
function openVisits(){
 const visits=s.flexible||[]
 if(!Array.isArray(visits)||!visits.length||day<2||day>7)return ''
 return '<details><summary>Χωρίς ημερομηνία · '+esc(visits.map(v=>(v.done?'✓ ':'')+v.title).join(', '))+'</summary>'+visits.map((x,i)=>
 '<section><b>'+esc(x.title)+'</b><p>'+esc(x.body)+'</p>'+map(x.place)+
 (x.done?'':button('schedule','Ορισμός ώρας για '+stamp(day,true)+'/12',i))+button('visit',x.done?'✓ Έγινε · Αναίρεση':'Έγινε',i)+'</section>').join('')+'</details>'
}
function agendaView(){
 return '<article><div class="between"><small>'+esc(stamp(day)+' · '+days[day][0])+'</small>'+button('stop','＋ Στάση',-1,'primary')+'</div><h2>'+esc(days[day][1])+'</h2>'+
 entries(day).map(x=>{
 const done=x.state===states[1],cancel=x.skip||x.state===states[2]
 const route=x.place?(x.origin?drive(x.origin,x.place,x.via):map(x.place)):''
 return '<div class="line '+(cancel?'cancel':done?'done':'')+'"><details class="stop"><summary><time>'+esc(x.time)+'</time><b>'+esc(x.title)+'</b></summary><p>'+esc(x.body||'')+'</p>'+
 (x.flexibleTicket?button('unschedule','Χωρίς ημερομηνία',x.j):'')+states.map((t,k)=>button('state'+k,t,x.j,(x.state||states[0])===t?'primary':'')).join('')+'</details><div class="actions">'+(cancel?'Εκτός':done?'✓ ':'')+(!cancel?route:'')+button('stop','Αλλαγή',x.j)+'</div></div>'
 }).join('')+openVisits()+'<details><summary>Σημειώσεις '+(s.notes[day]?'•':'')+'</summary><textarea aria-label="Σημειώσεις">'+esc(s.notes[day]||'')+'</textarea></details>'+(s.archive?.[day]?'<details><summary>Αρχική σημείωση · αρχείο</summary>'+esc(s.archive[day])+'</details>':'')+'</article>'
}
function plan(){
 const dates=days.map(([c],i)=>'<button data-day="'+i+'" aria-label="'+esc(stamp(i)+' '+c)+'" class="'+(day===i?'on':'')+'"><b>'+stamp(i,true)+'</b>'+(i===current()?'Σήμερα':esc(c))+'</button>').join('')
 const due=s.deadlines.map((d,i)=>({d,i})).filter(x=>!s.choices[x.i]).sort((a,b)=>a.d.localeCompare(b.d))[0]
 return upcoming()+'<div class="tools">'+(due?button('choice','◷ '+decisions[due.i][0]+' · '+due.d.slice(8,10)+'/'+due.d.slice(5,7)+' '+due.d.slice(11),due.i):'✓ Αποφάσεις')+poi()+'</div><div class="grid"><aside>'+dates+'</aside><div>'+agendaView()+cards()+'</div></div>'
}
function webAddress(value){
 try{
  const url=new URL(value)
  return url.protocol==='https:'&&!url.username&&!url.password?url.href:''
 }catch{return ''}
}
function taskActions(t){
 const title=t.title
 const actions=[]
 const add=(name,url)=>actions.push(link(url,name))
 let hint=''
 if(/βινι|βιννι|vignette/i.test(title)){
  add('Αγορά 10ήμερης ΙΧ','https://shop.asfinag.at/en/toll-products/digital-vignette/10-day-vignette-car')
  add('Έλεγχος ισχύος','https://evidenz.asfinag.at/en/')
  hint='Έναρξη '+iso(0).split('-').reverse().join('/')+' · Έλεγξε χώρα ταξινόμησης και πινακίδα.'
 }else if(/\bRIKE\b/i.test(title)){
  actions.push('<a href="tel:+43136163900">Κλήση στη ρεσεψιόν</a>')
  hint=title.includes('25/12')?'Ρώτησε αν υπάρχει δεύτερη κράτηση.':'Επιβεβαίωσε ώρα και τραπέζι για δύο.'
 }else if(/schönbrunn/i.test(title)){
  add('Palace Ticket · ώρες','https://www.imperialtickets.com/en/schoenbrunn-palace/grand-tour-schoenbrunn-palace/45?_locale=en&_localeoverride=en')
 }else if(/belvedere/i.test(title)){
  add('Upper Belvedere · εισιτήρια','https://www.belvedere.at/en/visit/upper-belvedere')
 }else if(/δίπλωμα|οδική βοήθεια/i.test(title)){
  add('Δίπλωμα και ασφάλεια','https://europa.eu/youreurope/citizens/travel/driving-abroad/driving-licence-and-insurance/index_el.htm')
  actions.push('<button data-tab="3">Τηλέφωνα ανάγκης</button>')
 }else if(/λάστιχα|ελαστικά/i.test(title)){
  add('Κανόνες στην Αυστρία','https://www.oesterreich.gv.at/en/themen/mobilitaet/kfz/10/2/Seite.063100')
 }else if(/εκτός σύνδεσης|offline/i.test(title)){
  add('Λήψη χαρτών σε Android','https://support.google.com/maps/answer/6291838?co=GENIE.Platform%3DAndroid&hl=el')
  if(validMap(s.poi))actions.push(poi())
 }else if(/guest mobility/i.test(title)){
  hint='Ζήτησέ το από τη ρεσεψιόν στο Salzburg.'
  add('Πώς λειτουργεί','https://www.guestmobilityticket.at/')
 }else if(/wienmobil/i.test(title)){
  hint='Αναζήτησε το 7 Tage Digital WIEN για κάθε ταξιδιώτη.'
  add('Αγορά στο WienMobil','https://shop.wienmobil.at/')
 }else if(/p\+r/i.test(title)){
  add('Τιμές Hütteldorf','https://www.bestinparking.com/de/at/garage/park-ride-huetteldorf')
  add('Πλοήγηση','https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=Deutschordenstra%C3%9Fe%203a%20Wien')
 }else if(/σνακ/i.test(title)){
  add('Σούπερ μάρκετ κοντά μου','https://www.google.com/maps/search/?api=1&query=supermarket+near+me')
 }
 const custom=webAddress(t.url)
 if(custom)add(t.caption||new URL(custom).hostname,custom)
 if(!actions.length)return ''
 return '<div class="taskLinks">'+(hint&&!t.done?'<div>'+esc(hint)+'</div>':'')+actions.join('')+'</div>'
}
function checklist(){
 return '<div class="between"><h2>Λίστα · '+s.todo.filter(t=>t.done).length+'/'+s.todo.length+'</h2>'+button('task','＋ Προσθήκη',-1,'primary')+'</div>'+cards()+s.todo.map((t,i)=>({...t,i})).sort((a,b)=>Number(a.done)-Number(b.done)||Number(!!b.priority)-Number(!!a.priority)||(a.due||'z').localeCompare(b.due||'z')).map(t=>'<div class="taskItem"><div class="between"><label class="row"><input type="checkbox" data-task="'+t.i+'" '+(t.done?'checked':'')+'><span>'+(t.priority?'<small>ΚΡΙΣΙΜΟ · </small>':'')+esc(t.title)+'<br><span class="muted">'+esc(t.owner||'Μαζί')+' · '+(t.due?esc(t.due.split('-').reverse().join('/')):'Χωρίς προθεσμία')+'</span></span></label>'+button('task','Αλλαγή',t.i)+'</div>'+taskActions(t)+'</div>').join('')
}
function budget(){
 const total=(key,c)=>sum(s[key].filter(r=>r[2]===c))
 const paid=p=>sum(s.expenses.filter(r=>r[3]===p))
 const split=(paid(people[1])-paid(people[2]))/2
 return '<div class="between"><h2>Έξοδα για δύο</h2>'+button('expenses','＋ Πληρωμή',-1,'primary')+'</div><p>Πληρωμές '+euro(sum(s.expenses))+' από '+euro(sum(s.budget))+'</p><table><thead><tr><th>Κατηγορία</th><th>Πρόβλεψη</th><th>Πραγματικά</th></tr></thead><tbody>'+categories.map(c=>'<tr><td>'+c+'</td><td>'+euro(total('budget',c))+'</td><td>'+euro(total('expenses',c))+'</td></tr>').join('')+'</tbody></table><p>Μοίρασμα 50/50 · '+(split?(split>0?esc(people[2]+' → '+people[1]):esc(people[1]+' → '+people[2]))+' '+euro(Math.abs(split)):'Ισοπαλία')+'<br>Κοινές πληρωμές εκτός μοιράσματος · '+euro(sum(s.expenses)-paid(people[1])-paid(people[2]))+'</p>'+button('budget','＋ Πρόβλεψη')+['expenses','budget'].map((k,i)=>'<details><summary>'+['Πληρωμές','Προβλέψεις'][i]+'</summary>'+s[k].map(([title,v,c,p],j)=>'<div class="between">'+esc(title+' · '+(p||c))+button(k,euro(v)+' ✎',j)+'</div>').join('')+'</details>').join('')
}

function info(){const price=pattern=>{const rows=s.budget.filter(r=>pattern.test(r[4]||r[0]));return rows.length?euro(sum(rows)):'—'}
 return `<div class="between"><h2>Οδηγός</h2>${button('guide','Επεξεργασία')}</div>
 <div class="help"><a href="tel:112">112 SOS</a><a href="tel:133">133 Αστυνομία</a><a href="tel:144">144 Ασθενοφόρο</a><a href="tel:1455">1455 Φαρμακείο</a>
 <a href="tel:+43150615">Ελληνική πρεσβεία</a>${s.insurance?'<a href="tel:'+esc(s.insurance)+'">Ασφάλεια αυτοκινήτου</a>':button('guide','＋ Ασφάλεια αυτοκινήτου')}</div>
 <p>Καιρός · ${['Salzburg','Hallstatt','Vienna'].map(weather).join(' · ')}</p>
 ${poi()}<p style="white-space:pre-wrap">${esc(s.guide||'')}</p>
 <p>Προβλέψεις από τα Έξοδα · Βινιέτα ${price(/βινι/i)} · P+R ${price(/p\+r/i)} · Καύσιμα ${price(/βενζ|καύσ/i)}</p>`+s.hotels.map(([t,address,details],i)=>'<details><summary>'+esc(t)+'</summary>'+esc(address)+'<p>'+esc(details.replace(/[\d.,]+\s*€\s*·?/,''))+' · '+price(i?/crowne/i:/hampton/i)+'</p>'+map(address)+'</details>').join('')+`
<section><b>Ημερομηνία αναχώρησης</b> <input aria-label="Αναχώρηση" type="date" id="start" value="${esc(s.start)}"><p>Η μέρα αλλάζει αυτόματα με την ώρα της Βιέννης. Οι αλλαγές ισχύουν και για τους δύο ταξιδιώτες.</p></section>
<details><summary>Στον δρόμο</summary><p>Δεκαήμερη ψηφιακή βινιέτα με έναρξη την ημέρα αναχώρησης. Ελέγξτε χώρα και αριθμό κυκλοφορίας. Έκτακτη ανάγκη 112 · Οδική βοήθεια Αυστρίας 120.</p><a href="https://shop.asfinag.at/">ASFINAG</a> · <a href="https://evidenz.asfinag.at/">Έλεγχος ισχύος</a> · <a href="https://verkehrsinfo.asfinag.at/">Κίνηση</a></details>
<details><summary>Στάθμευση και μετακινήσεις</summary><p>Σάλτσμπουργκ • Ζητήστε Guest Mobility Ticket στη ρεσεψιόν. Βιέννη • 7 Tage Digital WIEN για κάθε άτομο. Στο P+R Hütteldorf ζητήστε μειωμένη Wochenkarte (19 €) την πρώτη μέρα με την κάρτα Wiener Linien. U4 στο επίπεδο 4.</p><a href="https://shop.wienmobil.at/">WienMobil</a> · <a href="https://www.bestinparking.com/de/at/garage/park-ride-huetteldorf">P+R</a> · <a href="https://www.hallstatt.net/parken-in-hallstatt/pkw/">Hallstatt</a></details>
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
 $('.hero').hidden=tab!==0||inTrip()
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
function field(name,label,value='',type='text'){
 return '<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value??'')+'" '+(['title','time','amount','deadline'].includes(name)?'required':'')+(type==='number'?' step=".01" min="0" max="999999"':' maxlength="600"')+'></label>'
}
function select(name,label,options,value){
 return '<label>'+label+'<select name="'+name+'">'+options.map(t=>'<option value="'+esc(t)+'" '+(t===value?'selected':'')+'>'+esc(t||'Εκκρεμεί')+'</option>').join('')+'</select></label>'
}
function edit(k,i){
 let fields='',target,apply,heading
 if(k==='stop'||k==='schedule'){
  target=s.agenda[day]
  const x=k==='schedule'?s.flexible[i]:target[i]||{}
  heading='Στάση ή ραντεβού'
  fields=field('time','Ώρα Βιέννης',x.time,'time')+field('title','Τίτλος',x.title)+field('body','Περιγραφή',x.body)+select('state','Κατάσταση',states,x.state)+field('place','Τοποθεσία ή προορισμός',x.place)+field('origin','Αφετηρία για οδήγηση',x.origin)+field('via','Ενδιάμεσο σημείο',x.via)
  apply=v=>({...x,...v,id:x.id||crypto.randomUUID(),personal:true})
 }else if(k==='task'){
  target=s.todo
  const x=target[i]||{}
  heading='Εργασία'
  fields=field('title','Εργασία',x.title)+field('due','Προθεσμία',x.due,'date')+select('owner','Ανάθεση',['Μαζί',...people.slice(1)],x.owner)+select('level','Προτεραιότητα',['Κανονική','Κρίσιμη'],x.priority?'Κρίσιμη':'Κανονική')
  fields+=field('url','Δικός σου σύνδεσμος (https://)',x.url,'url')+field('caption','Κείμενο κουμπιού',x.caption)
  apply=v=>({...v,done:!!x.done,priority:v.level==='Κρίσιμη'})
 }else if(k==='expenses'||k==='budget'){
  target=s[k]
  const [t,v,c,p]=target[i]||[]
  heading=k==='expenses'?'Πληρωμή':'Πρόβλεψη'
  fields=field('title','Περιγραφή',t)+field('amount','Ποσό €',v,'number')+select('cat','Κατηγορία',categories,c||'Λοιπά')+(k==='expenses'?select('payer','Ποιος πλήρωσε',people,p):'')
  apply=v=>[v.title,Number(v.amount),v.cat,v.payer||'',target[i]?.[4]||target[i]?.[0]||v.title]
 }else if(k==='choice'){
  const [name,...opts]=decisions[i]
  heading=name
  fields=field('deadline','Απόφαση έως · ώρα Βιέννης',s.deadlines[i],'datetime-local')+select('answer','Επιλογή',['',...opts],s.choices[i])+
   [weather('Hallstatt')+' · '+weather('Salzburg'),link('https://www.bestinparking.com/de/at/garage/park-ride-huetteldorf','Τιμές P+R'),['München','Passau'].map(t=>drive(s.hotels[1]?.[1]||'Wien',s.home||s.agenda[0][0]?.origin||'',t+', Germany',t)).join(' · ')][i]+'<p>Η επιλογή αλλάζει τη διαδρομή. Οι στάσεις εκτός διαδρομής μένουν στο πρόγραμμα με ένδειξη «Εκτός».</p>'
  apply=v=>{s.deadlines[i]=v.deadline;s.choices[i]=v.answer}
 }else if(k==='guide'){
  heading='Κοινός οδηγός'
  fields=field('poi','Google My Maps',s.poi,'url')+field('insurance','Ασφάλεια αυτοκινήτου · τηλέφωνο',s.insurance,'tel')+'<label>Δικές μας πληροφορίες<textarea name="guide">'+esc(s.guide||'')+'</textarea></label>'+s.hotels.map(([name,address,details],j)=>field('hotel'+j,'Ξενοδοχείο',name)+field('address'+j,'Διεύθυνση',address)+field('details'+j,'Πληροφορίες',details)).join('')
  apply=v=>{s.poi=v.poi;s.insurance=v.insurance;s.guide=v.guide;s.hotels=s.hotels.map((_,j)=>[v['hotel'+j],v['address'+j],v['details'+j]])}
 }else return
 editor.innerHTML='<form><div class="between"><h3>'+heading+'</h3><button type="button" aria-label="Κλείσιμο">×</button></div>'+fields+'<div class="between"><button class="primary">Αποθήκευση</button>'+(target&&i>=0?'<button type="button" class="erase">Διαγραφή</button>':'')+'</div></form>'
 editor.querySelector('button').onclick=()=>editor.close()
 const finish=()=>{editor.close();save();render()}
 const remove=editor.querySelector('.erase')
 if(remove&&k==='schedule')remove.hidden=true
 if(remove)remove.onclick=()=>{if(confirm('Διαγραφή και για τους δύο;')){target.splice(i,1);finish()}}
 editor.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const v=Object.fromEntries(new FormData(e.target))
  if(v.title!==undefined&&!v.title.trim())return alert('Συμπλήρωσε τίτλο.')
  if(v.url&&!webAddress(v.url))return alert('Βάλε πλήρη διεύθυνση που ξεκινά με https://')
  if(v.poi&&!validMap(v.poi))return alert('Χρειάζεται σύνδεσμος Google Maps HTTPS.')
  if(v.insurance&&!/^\+?[\d ()-]{5,30}$/.test(v.insurance))return alert('Έλεγξε τον αριθμό τηλεφώνου.')
  const row=apply(v)
  if(k==='schedule'){s.flexible.splice(i,1);target.push(row)}
  else if(target)target[i<0?target.length:i]=row
  finish()
 }
 editor.showModal()
}
function receipt(){
 const r=s.receipt
 $('#seen').innerHTML=!r?'':r.seen?'✓ Επιβεβαιώθηκε και από τους δύο · '+esc(r.seen):r.by===me?'Αναμονή επιβεβαίωσης':button('ack','Είδα την αλλαγή')
}
function syncedNow(){
 synced=clock().slice(11,19)
 statusText('✓ Συγχρονισμένο '+synced)
 receipt()
}
$('main').onclick=e=>{
 const b=e.target.closest('button')
 if(!b||!active)return
 const {act,day:d,tab:t}=b.dataset,i=Number(b.dataset.i)
 if(b.id==='ics')return exportCalendar()
 if(b.id==='importNow')return dialog.showModal()
 if(act==='ack'){if(dirty||busy)return alert('Περίμενε να ολοκληρωθεί ο συγχρονισμός.');s.receipt.seen=clock().slice(0,16);save(true);return}
 if(act==='jump'||d!=null){day=act==='jump'?i:+d;if(act==='jump')tab=0;follow=day===current()||!inTrip();navigate();return}
 if(t!=null){tab=+t;navigate();return}
 if(act==='unschedule'){const [ticket]=s.agenda[day].splice(i,1);delete ticket.time;delete ticket.state;s.flexible.push(ticket);save();render();return}
 if(act==='visit'){s.flexible[i].done=!s.flexible[i].done;save();render();return}
 if(act?.startsWith('state')){s.agenda[day][i].state=states[+act.slice(-1)];save();render();return}
 if(act)edit(act,i)
}
$('#view').oninput=e=>{if(e.target.matches('textarea')){s.notes[day]=e.target.value;save()}}
$('#view').onchange=e=>{
 const el=e.target
 if(el.id==='start'&&el.value){s.start=el.value;day=inTrip()?current():0;follow=true}
 else if(el.dataset.task!=null)s.todo[+el.dataset.task].done=el.checked
 else return
 save();render()
}

const dialog=$('dialog')
$('#options').onclick=()=>dialog.showModal()
$('#close').onclick=()=>dialog.close()
$('#backup').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='Austria-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('#file').onchange=async e=>{try{let v=JSON.parse(await e.target.files[0].text())
if(!safe(v)||(v.events!==undefined&&(!Array.isArray(v.events)||!v.events.every(a=>Array.isArray(a)&&a.length===3&&Number.isInteger(a[0])&&typeof a[1]==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a[1])&&typeof a[2]==='string')))||v.version!==1||!v.notes||typeof v.notes!=='object'||!Array.isArray(v.checked)||!Array.isArray(v.hotels)||!v.hotels.every(a=>Array.isArray(a)&&a.every(x=>typeof x==='string'))||typeof v.start!=='string'||(v.start&&isNaN(Date.parse(v.start)))||![v.budget,v.expenses].every(a=>Array.isArray(a)&&a.every(r=>Array.isArray(r)&&Number.isFinite(r[1]))))throw Error()
if(confirm('Αντικατάσταση των κοινών στοιχείων και στις δύο συσκευές με αυτό το αρχείο;')){s=v;prepare();save();dialog.close();render()}}catch{alert('Μη έγκυρο αρχείο ταξιδιού.')}e.target.value=''}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();$('#install').hidden=false;$('#install').onclick=()=>{e.prompt();$('#install').hidden=true}})
let last=clock().slice(0,16)
function update(){if(!active||editor.open||document.querySelector("#view details[open]:focus-within"))return;let t=clock().slice(0,16);if(last===t)return;last=t;if(['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){last='';return}if(follow&&inTrip())day=current();if((!tab||tab===4)&&inTrip())render()}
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
function calendar(){
if(!s.start)return '<h2>Ημερολόγιο ταξιδιού</h2><p>Εισαγάγετε το αρχείο σας ή ορίστε την πρώτη ημέρα για να εμφανιστούν και οι εννέα ημέρες.</p><input id="start" type="date" aria-label="Αρχή ταξιδιού"> <button class="primary" id="importNow">Εισαγωγή</button>'
let date=new Date(iso(day)),year=date.getUTCFullYear(),m=date.getUTCMonth()
const shift=(new Date(Date.UTC(year,m,1)).getUTCDay()+6)%7
let cells=Array.from({length:shift},()=>'<span></span>').join('')
for(let j=1;j<=new Date(Date.UTC(year,m+1,0)).getUTCDate();j++){
 let i=(Date.UTC(year,m,j)-Date.parse(s.start))/86400000
 cells+=i<0||i>8?'<span>'+j+'</span>':'<button data-day="'+i+'" class="'+(i===day?'chosen ':'')+(i===current()?'now ':'')+(entries(i).some(x=>x.personal)||s.notes[i]?'marked':'')+'">'+j+'</button>'
}
return `<div class="grid"><div><details class="picker"><summary>${date.toLocaleDateString('el-GR',{month:'long',year:'numeric',timeZone:'UTC'})}</summary>
<div class="month">${['Δ','Τ','Τ','Π','Π','Σ','Κ'].map(x=>'<b>'+x+'</b>').join('')+cells}</div>
<p class="muted">Η τελεία δείχνει προσωπική καταχώριση.</p><button class="btn" id="ics">Εξαγωγή 9 ημερών (.ics)</button><p class="muted">Περιλαμβάνει τις προτεινόμενες στάσεις και τα ραντεβού. Η εισαγωγή στο κινητό δημιουργεί αντίγραφο.</p></details></div>
${agendaView()}</div>`}
function exportCalendar(){
 const out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Austria//Trip Planner//EL','CALSCALE:GREGORIAN']
 const clean=x=>x.replaceAll('\\','\\\\').replaceAll(',','\\,').replaceAll(';','\\;').replace(/\r?\n/g,'\\n')
 const dt=x=>new Date(x).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 for(let i=0;i<9;i++){
  const items=entries(i).filter(x=>!x.skip&&x.state!==states[2])
 items.forEach(({time,title:t,body:p='',id,state})=>{
 const base=Date.parse(iso(i)+'T'+time+':00Z')
 const local=new Date(base).toLocaleString('sv-SE',{timeZone:'Europe/Vienna'}).replace(' ','T')
 const utc=base-(Date.parse(local+'Z')-base)
 out.push('BEGIN:VEVENT','UID:at-'+iso(i)+'-'+String(id).replace(/[^a-z0-9-]/gi,'')+'@christoskataxenos.com','DTSTAMP:'+dt(Date.now()),'DTSTART:'+dt(utc),'DTEND:'+dt(utc+1800000),'SUMMARY:'+clean(t),'DESCRIPTION:'+clean(p),...(state===states[1]?[]:['BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:'+clean(t),'END:VALARM']),'END:VEVENT')
 })
 }
 out.push('END:VCALENDAR')
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}));a.download='Austria.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
