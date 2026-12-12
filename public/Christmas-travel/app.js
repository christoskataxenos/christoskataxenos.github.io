const $=s=>document.querySelector(s), key='at-trip-v1'
const days=[
['Σάλτσμπουργκ','Τα πρώτα φώτα','07:30|Αναχώρηση|Υπολογίστε 5–6 ώρες με στάση. Αφήστε τις αποσκευές και ζητήστε Guest Mobility Ticket.|Salzburg Austria','14:30|Στοές της Getreidegasse|Καφές και βόλτα στην παλιά πόλη.|Getreidegasse Salzburg','16:15|Χριστουγεννιάτικη αγορά|Από τη Residenzplatz προς την Domplatz.|Domplatz Salzburg','18:30|Δείπνο και ποτάμι|Περάστε από τη Makartsteg για τη θέα στο κάστρο.|Makartsteg Salzburg'],
['Σάλτσμπουργκ','Μουσική στο κάστρο','10:00|Mirabell|Περπατήστε στους κήπους και περάστε τη γέφυρα προς την παλιά πόλη.|Mirabell Salzburg','12:00|Μεσημεριανό|Κοντά στην Kapitelplatz.|Kapitelplatz Salzburg','14:00|Hohensalzburg|Ανάβαση με FestungsBahn. Μείνετε για τα πνευστά στην αυλή στις 15:30.|Festungsbahn Salzburg','17:00|Augustiner Bräu|Ή διαλέξτε ένα ήσυχο τραπέζι κοντά στον καθεδρικό.|Augustiner Bräu Mülln'],
['Χάλστατ','Μια στάση στη λίμνη','07:30|Έλεγχος καιρού|Πρωινό και αναχώρηση μέσω Bad Ischl. Αν έχει πάγο προτιμήστε την A1 κατευθείαν για Βιέννη.|Bad Ischl','09:30|P2 ή P1|Ακολουθήστε τις πινακίδες στάθμευσης. Κρατήστε τα τιμαλφή μαζί σας.|P2 Hallstatt','10:00|Παραλίμνια βόλτα|Marktplatz, θέα από τη Gosaumühlstraße και ζεστός καφές.|Hallstatt Classic Village Viewpoint','12:15|Για Βιέννη|Μία στάση για φαγητό. Αφήστε τις βαλίτσες πριν πάτε στο P+R.|Vienna Austria','17:30|P+R Hütteldorf|Εβδομαδιαία κάρτα την πρώτη ημέρα. Επιστροφή με U4 προς Heiligenstadt.|Deutschordenstraße 3a Wien'],
['Βιέννη','Στα στενά του Spittelberg','10:00|Stephansdom|Graben, Kohlmarkt και οι αυλές του Hofburg.|Stephansplatz Wien','12:00|Prunksaal|Μισή ώρα στην Εθνική Βιβλιοθήκη ή το μουσείο της Σίσσυ.|Josefsplatz Wien','13:00|Μεσημεριανό|Καθίστε για καφέ με την ησυχία σας.|Hofburg Wien','16:00|Spittelberg|Περάστε από το MuseumsQuartier προς τα φωτισμένα δρομάκια.|Spittelberggasse Wien'],
['Βιέννη','Στους κήπους του Schönbrunn','09:00|U4 προς Hütteldorf|Κατεβείτε στη στάση Schönbrunn. Φτάστε 20 λεπτά πριν από την κράτηση.|Schönbrunn U4 Wien','10:00|Το παλάτι|Επιλέξτε Palace Ticket ή τη σύντομη επίσκεψη State Apartments.|Schönbrunn Palace','11:30|Κήποι και φαγητό|Αφήστε τη Gloriette αν γλιστράει. Το τρενάκι έχει χειμερινή παύση.|Gloriette Wien','14:30|Αγορά του παλατιού|Μείνετε για τα φώτα. Επιστροφή με U4 προς Heiligenstadt.|Schönbrunn Palace'],
['Βιέννη','Μια βόλτα την παραμονή','10:30|Karlskirche|Περπατήστε από την πλατεία προς την Όπερα.|Karlskirche Wien','11:30|Ταράτσα Albertina|Η Όπερα από ψηλά, δίπλα στην είσοδο του μουσείου.|Albertina Wien','12:30|Νωρίς για φαγητό|Επιστροφή γύρω στις 14:30 για ξεκούραση.','18:30|Δείπνο για δύο|Ελέγξτε την επιβεβαίωση του εστιατορίου.'],
['Βιέννη','Χριστούγεννα στη Βιέννη','12:00|Ringstraße|Αργό πρωινό και καφές στο κέντρο. Αν βρέχει, διαλέξτε την Albertina.|Albertina Wien','15:30|Rathausplatz|Βόλτα στην αγορά και επιστροφή γύρω στις 16:45.|Rathausplatz Wien','18:30|Γιορτινό δείπνο|Μόνο με επιβεβαιωμένο τραπέζι.'],
['Βιέννη','Το «Φιλί» και μια τελευταία βόλτα','10:00|Upper Belvedere|Κλείστε ώρα για τον Klimt ή επιλέξτε μόνο τους κήπους.|Oberes Belvedere Wien','13:00|Μεγάλο μεσημεριανό|Αφήστε το απόγευμα ελεύθερο.','17:00|Η αγαπημένη μας γωνιά|Επιστρέψτε εκεί που περάσατε καλύτερα. Ετοιμάστε αποσκευές απόψε.'],
['Επιστροφή','Στον δρόμο για το σπίτι','08:00|Παραλαβή αυτοκινήτου|U4 προς Hütteldorf. Κρατήστε 45–60 λεπτά για παραλαβή και επιστροφή.|P+R Hütteldorf Wien','09:00|Check-out και αναχώρηση|Ελέγξτε την κίνηση και βάλτε κατευθείαν το σπίτι στην πλοήγηση.','11:00|Μικρή στάση|Ξεκούραση και έλεγχος καυσίμων.','13:00|Φαγητό και ανεφοδιασμός|Προβλέψτε περίπου 7–8,5 ώρες συνολικά, ανάλογα με τις συνθήκες.']]
const tasks=['Βινιέτα και έλεγχος πινακίδας','Επιβεβαίωση δείπνου παραμονής','Επιβεβαίωση δείπνου Χριστουγέννων','Ώρα εισόδου Schönbrunn','Απόφαση για Belvedere','Έγγραφα, δίπλωμα και οδική βοήθεια','Χειμερινά λάστιχα και εξοπλισμός','Χάρτες εκτός σύνδεσης','Guest Mobility Ticket','Δύο κάρτες WienMobil','Εβδομαδιαίο P+R','Νερό και σνακ πριν τις αργίες']
let s={version:1,start:'',notes:{},checked:[],hotels:[],budget:[],expenses:[],...JSON.parse(localStorage.getItem(key)||'{}')}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch{alert('Δεν έγινε αποθήκευση. Εξαγάγετε αντίγραφο.')}} 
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
return `<div class="grid"><aside>${days.map(([c],i)=>`<button data-day="${i}" class="${day===i?'on':''}"><b>${stamp(i,true)}</b>${i===current()?'Σήμερα':c}</button>`).join('')}</aside>
<article><div class="between"><small>${stamp(day)} · ${city}</small><div class="row"><button class="arrow" aria-label="Προηγούμενη" data-day="${day-1}" ${day?'':'disabled'}>‹</button><button class="arrow" aria-label="Επόμενη" data-day="${day+1}" ${day===8?'disabled':''}>›</button></div></div>
<h2>${title}</h2>${inTrip()&&current()!==day?'<button data-day="'+current()+'">Επιστροφή στο σήμερα</button>':''}
${list.map((l,i)=>{let [time,t,p,q]=l.split('|');return `<section class="row ${i===next?'next':''}"><time>${time}</time><div>${i===next?'<small>ΕΠΟΜΕΝΗ ΣΤΑΣΗ</small><br>':''}<b>${t}</b><p>${p}</p>${q?map(q):''}</div></section>`}).join('')}
<h3>Οι σημειώσεις μας</h3><textarea aria-label="Σημειώσεις ημέρας" placeholder="Ώρα κράτησης, ιδέες ή αλλαγές…">${esc(s.notes[day]||'')}</textarea></article></div>`}
function budget(){return `<h2>Έξοδα για δύο</h2><p>Καταγράψαμε <b>${euro(sum(s.expenses))}</b> · Προϋπολογισμός ${euro(sum(s.budget))}</p>${s.budget.length?'<p>Διαφορά από τον στόχο '+euro(sum(s.budget)-sum(s.expenses))+'</p>':''}
<form class="row wrap" id="money"><input required maxlength="70" placeholder="Περιγραφή" aria-label="Περιγραφή"><input type="number" step=".01" min=".01" required placeholder="Ποσό €" aria-label="Ποσό"><select aria-label="Τύπος"><option value="expenses">Πληρωμή</option><option value="budget">Πρόβλεψη</option></select><button class="primary">Προσθήκη</button></form>
${['expenses','budget'].map((k,i)=>'<h3>'+['Πληρωμές','Προβλέψεις'][i]+'</h3>'+s[k].map(([t,v],j)=>`<section class="between"><span>${esc(t)}</span><div class="row price">${euro(v)}<button data-remove="${k}:${j}" aria-label="Διαγραφή">×</button></div></section>`).join('')).join('')}`}
function checklist(){return '<h2>Πριν φύγουμε</h2><p>'+s.checked.length+' από '+tasks.length+' έτοιμα</p><progress value="'+s.checked.length+'" max="'+tasks.length+'"></progress>'+tasks.map((v,i)=>`<label class="row"><input type="checkbox" data-task="${i}" ${s.checked.includes(i)?'checked':''}>${v}</label>`).join('')}
function info(){return '<h2>Η διαδρομή μας</h2>'+s.hotels.map(([t,address,details])=>'<section><h3>'+esc(t)+'</h3>'+esc(address)+'<p>'+esc(details)+'</p>'+map(address)+'</section>').join('')+`
<section><b>Ημερομηνία αναχώρησης</b> <input aria-label="Αναχώρηση" type="date" id="start" value="${esc(s.start)}"><p>Η μέρα αλλάζει αυτόματα με την ώρα της Βιέννης. Για τα ξενοδοχεία και το κόστος εισαγάγετε το ιδιωτικό αρχείο από την «Εφαρμογή μας».</p></section>
<section><h3>Στον δρόμο</h3><p>Δεκαήμερη ψηφιακή βινιέτα με έναρξη την ημέρα αναχώρησης. Ελέγξτε χώρα και αριθμό κυκλοφορίας. Έκτακτη ανάγκη 112 · Οδική βοήθεια Αυστρίας 120.</p><a href="https://shop.asfinag.at/">ASFINAG</a> · <a href="https://evidenz.asfinag.at/">Έλεγχος ισχύος</a> · <a href="https://verkehrsinfo.asfinag.at/">Κίνηση</a></section>
<section><h3>Στάθμευση και μετακινήσεις</h3><p>Σάλτσμπουργκ • Ζητήστε Guest Mobility Ticket στη ρεσεψιόν. Βιέννη • 7 Tage Digital WIEN για κάθε άτομο. Στο P+R Hütteldorf ζητήστε μειωμένη Wochenkarte την πρώτη μέρα με την κάρτα Wiener Linien. U4 στο επίπεδο 4.</p><a href="https://shop.wienmobil.at/">WienMobil</a> · <a href="https://www.bestinparking.com/de/at/garage/park-ride-huetteldorf">P+R</a> · <a href="https://www.hallstatt.net/parken-in-hallstatt/pkw/">Hallstatt</a></section>
<section><h3>Εισιτήρια και αγορές</h3><a href="https://www.festung-hohensalzburg.at/de/ihr-besuch/tickets">Κάστρο</a> · <a href="https://www.schoenbrunn.at/en/">Schönbrunn</a> · <a href="https://www.belvedere.at/en/visit">Belvedere</a> · <a href="https://www.onb.ac.at/museen/prunksaal/oeffnungszeiten/">Prunksaal</a> · <a href="https://www.christkindlmarkt.at/">Rathausplatz</a></section>`}
function render(){
$('#dates').textContent=s.start?new Date(s.start).toLocaleDateString('el-GR',{day:'numeric',month:'short',timeZone:'UTC'})+' – '+new Date(Date.parse(s.start)+691200000).toLocaleDateString('el-GR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'ΑΥΣΤΡΙΑ   /   9 ΗΜΕΡΕΣ'
$('nav').innerHTML=['Πρόγραμμα','Λίστα','Έξοδα','Οδηγός','Ημερολόγιο'].map((t,i)=>'<button data-tab="'+i+'" class="'+(tab===i?'on':'')+'">'+t+'</button>').join('')
$('#view').innerHTML=[plan,checklist,budget,info,calendar][tab]()
$('.hero').style.setProperty('--pos',(day*5+32)+'%')
let a=$('aside');if(a)a.scrollLeft=$('aside .on').offsetLeft-a.offsetLeft-a.clientWidth/2+45
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#view').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:340})
}
$('main').onclick=e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset
if(b.id==='importNow')dialog.showModal();if(b.id==='ics')exportCalendar();if(d.event!=null&&confirm('Διαγραφή ραντεβού;')){s.events.splice(+d.event,1);save();render()}
if(d.day!=null){day=+d.day;follow=day===current()||!inTrip();render()}
if(d.tab!=null){tab=+d.tab;render()}
if(d.remove&&confirm('Διαγραφή εγγραφής;')){let [k,i]=d.remove.split(':');s[k].splice(+i,1);save();render()}}
$('#view').oninput=e=>{if(e.target.matches('textarea')){s.notes[day]=e.target.value;save()}}
$('#view').onchange=e=>{let el=e.target;if(el.id==='start'){s.start=el.value;day=inTrip()?current():0;follow=true}else if(el.dataset.task!=null){let i=+el.dataset.task;s.checked=el.checked?[...s.checked,i]:s.checked.filter(x=>x!==i)}else return;save();render()}
$('#view').onsubmit=e=>{e.preventDefault();let [t,v,k]=e.target.elements;if(e.target.id==='appointment'){if(v.value.trim()){(s.events??=[]).push([day,t.value,v.value.trim()]);save();render()}return}if(!t.value.trim())return;s[k.value].push([t.value.trim(),+v.value]);save();render()}
const dialog=$('dialog')
$('#options').onclick=$('#settings').onclick=()=>dialog.showModal()
$('#close').onclick=()=>dialog.close()
$('#backup').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='Austria-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('#file').onchange=async e=>{try{let v=JSON.parse(await e.target.files[0].text())
if((v.events!==undefined&&(!Array.isArray(v.events)||!v.events.every(a=>Array.isArray(a)&&a.length===3&&Number.isInteger(a[0])&&typeof a[1]==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a[1])&&typeof a[2]==='string')))||v.version!==1||!v.notes||typeof v.notes!=='object'||!Array.isArray(v.checked)||!Array.isArray(v.hotels)||!v.hotels.every(a=>Array.isArray(a)&&a.every(x=>typeof x==='string'))||typeof v.start!=='string'||(v.start&&isNaN(Date.parse(v.start)))||![v.budget,v.expenses].every(a=>Array.isArray(a)&&a.every(r=>Array.isArray(r)&&Number.isFinite(r[1]))))throw Error()
if(confirm('Αντικατάσταση των τοπικών στοιχείων με αυτό το αρχείο;')){s=v;save();location.reload()}}catch{alert('Μη έγκυρο αρχείο ταξιδιού.')}e.target.value=''}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();$('#install').hidden=false;$('#install').onclick=()=>{e.prompt();$('#install').hidden=true}})
let last=clock().slice(0,16)
function update(){let t=clock().slice(0,16);if(last===t)return;last=t;if(['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){last='';return}if(follow&&inTrip())day=current();if((!tab||tab===4)&&inTrip())render()}
setInterval(update,15000);document.addEventListener('visibilitychange',update)
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('#status').textContent='✓ Διαθέσιμο εκτός σύνδεσης').catch(()=>{})
render()

addEventListener('scroll',()=>$('.hero').style.setProperty('--shift',Math.min(scrollY*.08,8)+'px'),{passive:true})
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
return `<div class="grid"><div><h3>${date.toLocaleDateString('el-GR',{month:'long',year:'numeric',timeZone:'UTC'})}</h3>
<div class="month">${['Δ','Τ','Τ','Π','Π','Σ','Κ'].map(x=>'<b>'+x+'</b>').join('')+cells}</div>
<p class="muted">Η τελεία δείχνει προσωπική καταχώριση.</p><button class="btn" id="ics">Εξαγωγή 9 ημερών (.ics)</button><p class="muted">Περιλαμβάνει τις προτεινόμενες στάσεις και τα ραντεβού. Η εισαγωγή στο κινητό δημιουργεί αντίγραφο.</p></div>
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
