
const $=id=>document.getElementById(id), load=(k,d)=>JSON.parse(localStorage.getItem(k))??d, save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const say=t=>$('st').textContent=t, practice=()=>$('practice').checked;
let pos,map,me,active,count,watch,rec,timer,ac,osc,link='',topic,key,last=0,quiet=0;
/* calculator */
let ex='';['C','(',')','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','⌫','='].forEach(k=>{const b=document.createElement('button');b.textContent=k;b.onclick=()=>{
if(k=='C')ex='';else if(k=='⌫')ex=ex.slice(0,-1);else if(k=='='){if(ex==load('pin','1234')){$('calc').style.display='none';document.title='Saheli AI';ex='';window.pickLang?.()}else try{ex=/^[\d+\-*/(). ]+$/.test(ex)?String(Function('return '+ex)()):''}catch{ex=''}}else ex+=k;
$('scr').textContent='\u200e'+(ex||'0').replace(/\*/g,'×').replace(/\//g,'÷').replace(/-/g,'−')};b.textContent={'/':'÷','*':'×','-':'−'}[k]||k;$('calc').append(b)});
function tab(n){document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id==n));if(n=='safar')initMap()}
/* location */
const locate=()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(p=>{pos=[p.coords.latitude,p.coords.longitude];ok(pos)},e=>{say('Location nahi mili. Permission aur GPS on karein.');no(e)},{enableHighAccuracy:true,timeout:15000}));
const gmap=()=>pos?`https://maps.google.com/?q=${pos}`:'(location nahi mili)';
const nums=()=>load('nums',[]).filter(Boolean);
function links(text){const d=$('send');d.textContent='';const add=(t,u)=>{const a=document.createElement('a');a.href=u;a.target='_blank';const b=document.createElement('button');b.className='a';b.textContent=t;a.append(b);d.append(a)};
if(practice())return say('Practice mode: message nahi bheja jayega.\n'+text);
if(!nums().length)return say('Pehle Settings mein contacts jodein.');
nums().forEach(n=>add('WhatsApp '+n,`https://wa.me/91${n}?text=${encodeURIComponent(text)}`));add('SMS sabko',`sms:${nums()}?body=${encodeURIComponent(text)}`)}
/* encrypted live link: Cloudflare Worker se */
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,''), unb=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const relay=async body=>{const r=await fetch(AI_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});if(!r.ok)throw r.status};
let sending=false,shared='';
const where=()=>link&&shared===topic?`Live location: ${link}`:`Location: ${gmap()}`;
setInterval(()=>{if(shared&&!active&&!count){relay({type:'loc',id:shared,data:''}).catch(()=>{});shared=''}},2000);
async function push(){if(!active||!pos||!key||!link||practice()||sending||Date.now()-last<20000)return;sending=true;
try{const iv=crypto.getRandomValues(new Uint8Array(12)),c=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(pos)));
await relay({type:'loc',id:topic,data:b64(iv)+'.'+b64(c)});last=Date.now();shared=topic;quiet||say('SOS chalu. Location update gaya '+new Date().toLocaleTimeString())}
catch(e){quiet||say(T('SOS चालू। Live link update नहीं हुआ, SMS भेजें','SOS on. Live link not updated, send SMS')+' ('+(e===501?T('Worker में database नहीं जुड़ा','database not added to Worker'):typeof e=='number'?'server error '+e:navigator.onLine?T('server तक नहीं पहुँच पाए','could not reach server'):T('internet बंद','internet off'))+')')}finally{sending=false}}
/* SOS */
function sos(){if(active||count)return;let n=5;say('SOS 5 second mein… cancel: PIN button');count=setInterval(()=>{if(--n)return say(`SOS ${n}…`);clearInterval(count);count=0;start()},1000)}
async function start(){active=true;quiet||say('SOS chalu');navigator.vibrate?.(200);record();
topic='saheli-'+b64(crypto.getRandomValues(new Uint8Array(12)));const raw=crypto.getRandomValues(new Uint8Array(32));key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);last=0;
link=AI_URL?location.href.split('#')[0].split('?')[0]+'#v='+topic+'.'+b64(raw):'';try{await locate()}catch{}
await Promise.race([push(),new Promise(o=>setTimeout(o,4000))]);
quiet||links(`SOS! Mujhe madad chahiye. ${where()}`);
watch=navigator.geolocation.watchPosition(p=>{pos=[p.coords.latitude,p.coords.longitude];push()});push()}
function stopSOS(){if(!active&&!count)return say('Koi SOS chalu nahi hai.');const p=prompt('PIN');if(p==load('dpin','9999')){quiet=1;if(osc)siren();say('Alert band.');$('send').textContent='';return}
if(p!=load('pin','1234'))return say('Galat PIN.');clearInterval(count);count=0;active=false;quiet=0;navigator.geolocation.clearWatch(watch);if(rec?.state=='recording')rec.stop();$('send').textContent='';say('Alert band. Aap safe hain.')}
/* evidence */
function idb(mode,fn){return new Promise(ok=>{const o=indexedDB.open('saheli',1);o.onupgradeneeded=()=>o.result.createObjectStore('r',{autoIncrement:true});o.onsuccess=()=>{const q=fn(o.result.transaction('r',mode).objectStore('r'));q.onsuccess=()=>ok(q.result)}})}
async function record(){try{const s=await navigator.mediaDevices.getUserMedia({audio:true});const parts=[];rec=new MediaRecorder(s);
rec.ondataavailable=e=>{parts.push(e.data);idb('readwrite',st=>st.put(new Blob(parts,{type:rec.mimeType}),topic))};rec.onstop=()=>s.getTracks().forEach(t=>t.stop());rec.start(5000)}catch{}}
async function evidence(){const all=await idb('readonly',s=>s.getAll());$('ev').textContent=all.length?'':'Koi recording nahi.';all.forEach(b=>{const a=document.createElement(b.type.startsWith('image')?'img':'audio');a.width=200;a.controls=true;a.src=URL.createObjectURL(b);$('ev').append(a)})}
/* voice, shake, siren, call */
let listening;function voice(){if(listening)return say('Pehle se sun rahi hoon.');const S=window.SpeechRecognition||window.webkitSpeechRecognition;if(!S)return say('Is browser mein voice nahi chalta. Chrome use karein.');const r=new S();r.lang='hi-IN';r.continuous=true;
r.onresult=e=>{const t=e.results[e.results.length-1][0].transcript.toLowerCase();if(/(सहेली|saheli).*(बचाओ|bachao)/.test(t))sos()};let off=false;r.onerror=e=>{if(e.error=='not-allowed'){off=true;say('Mic permission dein.')}};r.onend=()=>off||r.start();r.start();listening=true;say('Sun rahi hoon… (app khuli rakhein)')}
let shaking,hits=[];async function shakeOn(){if(DeviceMotionEvent?.requestPermission&&await DeviceMotionEvent.requestPermission()!='granted')return;if(!shaking)addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(a&&Math.hypot(a.x,a.y,a.z)>25){const t=Date.now();hits=hits.filter(h=>t-h<2000);if(t-(hits.at(-1)||0)>250)hits.push(t);if(hits.length>=3){hits=[];sos()}}});shaking=true;say('Shake alert chalu: 3 baar zor se hilayein.')}
function tone(f){ac??=new AudioContext();const o=ac.createOscillator();o.type='square';o.frequency.value=f;o.connect(ac.destination);o.start();return o}
function siren(){if(osc){osc.o.stop();clearInterval(osc.i);osc=null;return}const o=tone(700);let h=0;osc={o,i:setInterval(()=>o.frequency.value=(h^=1)?1400:700,350)}}
let bell;function ring(){$('ring').style.display='block';$('rs').textContent='Incoming call…';bell=setInterval(()=>{const o=tone(480);o.stop(ac.currentTime+.8);navigator.vibrate?.(600)},2000)}
function answer(){clearInterval(bell);$('rs').textContent='Connected';speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance('बेटा कहाँ हो? जल्दी घर आओ, मैं बाहर इंतज़ार कर रही हूँ।'),{lang:'hi-IN'}))}
function hang(){clearInterval(bell);speechSynthesis.cancel();$('ring').style.display='none'}
/* map */
function initMap(){if(!window.L)return say('Map load nahi hua. Internet check karein.');if(map)return setTimeout(()=>map.invalidateSize(),50);map=L.map('map').setView([25.6,85.14],13);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
load('reports',[]).forEach(p=>L.circle(p,{radius:150,color:'#b91c1c'}).addTo(map));load('places',[]).forEach(x=>pin([x[0],x[1]],x[2]));locate().then(p=>{map.setView(p,15);me=L.circleMarker(p).addTo(map)}).catch(()=>{})}
const pin=(p,t)=>{const e=document.createElement('span');e.textContent=t;L.marker(p).addTo(map).bindPopup(e)};
async function places(){await locate();say('Dhoondh rahi hoon…');try{const q=`[out:json];(nwr(around:2000,${pos})[amenity~"police|hospital|marketplace"];);out center 30;`;
const j=await(await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:q})})).json();j.elements.forEach(e=>{const c=e.center||e;pin([c.lat,c.lon],(e.tags.name||'')+' ('+e.tags.amenity+')')});save('places',j.elements.map(e=>{const c=e.center||e;return[c.lat,c.lon,(e.tags.name||'')+' ('+e.tags.amenity+')']}));say(j.elements.length+' jagah mili. Bazaar = bheed ka andaza, live count nahi.')}catch{load('places',[]).forEach(x=>pin([x[0],x[1]],x[2]));say('नेटवर्क नहीं, सेव की हुई जगहें दिखाईं।')}}
async function route(){try{await locate();const g=await(await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent($('dest').value))).json();if(!g[0])return say('Jagah nahi mili.');
const j=await(await fetch(`https://router.project-osrm.org/route/v1/driving/${pos[1]},${pos[0]};${g[0].lon},${g[0].lat}?alternatives=3&overview=full&geometries=geojson`)).json();
dp=[+g[0].lat,+g[0].lon];const near=await poi(j.routes[0].geometry.coordinates);const rs=j.routes.map(r=>{const l=r.geometry.coordinates.map(c=>[c[1],c[0]]);return{l,r,good:near.filter(p=>l.some(x=>map.distance(x,p)<300)).length,bad:load('reports',[]).filter(p=>l.some(x=>map.distance(x,p)<150)).length}}).sort((a,b)=>a.bad-b.bad||b.good-a.good||a.r.duration-b.r.duration);
rs.reverse().forEach((x,i)=>L.polyline(x.l,{color:i==rs.length-1?'#0f766e':'#999',weight:5}).addTo(map));map.fitBounds(rs.at(-1).l);say(`Hara route: ${(rs.at(-1).r.distance/1000).toFixed(1)} km, ${rs.at(-1).bad} unsafe report, ${rs.at(-1).good} मदद की जगह पास। ये अंदाज़ा है।`)}catch{say('Route nahi bana.')}}
async function report(){await locate();save('reports',[...load('reports',[]),pos]);L.circle(pos,{radius:150,color:'#b91c1c'}).addTo(map);say('Report phone mein save hui.')}
async function deadZone(){await locate();save('dead',[...load('dead',[]),pos]);say('Weak network jagah yaad rakhi.')}
function checkin(){clearTimeout(timer);const m=+$('mins').value||15;timer=setTimeout(()=>{timer=0;say('Check-in miss hua!');sos()},m*60000);say(m+' minute ka timer chalu (app khuli rakhein).')}
async function pact(){try{await locate()}catch{}links(`Safar Pact: main ${$('dest').value||'safar par'} ja rahi hoon, ${$('mins').value} min mein pahunchungi. Location: ${gmap()}`);tab('home')}
async function plate(f){if(!f)return;if(practice())return say('Practice mode: share nahi hua.');notify('इस गाड़ी में बैठ रही हूँ। '+gmap(),f);if(navigator.canShare?.({files:[f]}))navigator.share({files:[f],text:'Is gaadi mein baith rahi hoon. '+gmap()}).catch(()=>{});else say('Photo gallery se WhatsApp par bhejein.')}
/* cyber */
function check(){const t=$('msg').value.toLowerCase(),n=[/viral|leak|वायरल/,/paise|पैसे|upi|payment/,/otp|password|kyc/,/dunga|warna|धमकी|kill/,/bit\.ly|tinyurl|http:\/\/|\.apk/,/urgent|turant|lottery|prize/].filter(r=>r.test(t)).length;say(`Risk: ${['kam','madhyam','zyada'][Math.min(n,2)]}. Ye guidance hai, proof nahi. Shak ho to 1930.`)}
async function photo(f){if(!f)return;const h=new TextDecoder('latin1').decode(await f.slice(0,200000).arrayBuffer()),edit=/Photoshop|GIMP|Canva|Picsart|FaceApp|Midjourney|DALL|Stable Diffusion|c2pa/i.test(h),cam=h.includes('Exif');
say(`Risk: ${edit?'zyada (editing/AI tool ka nishaan)':cam?'kam':'madhyam (camera details nahi)'}. Proof nahi hai. Deepfake pakadna abhi build nahi hua.`)}
function draft(){$('out').value=`Seva mein,\nCyber Crime Cell\n\nVishay: Online utpeedan ki shikayat\n\nMahoday,\n${$('what').value}\n\nMere paas screenshot/saboot hain. Kripya karyavahi karein aur meri pehchaan gupt rakhein.\n\nNaam:\nMobile:\nTareekh: ${new Date().toLocaleDateString('en-IN')}`}
/* settings, battery, dead zone */
const cs=[...document.querySelectorAll('.c')];cs.forEach((c,i)=>c.value=load('nums',[])[i]||'');$('code').value=load('code','');$('ok').checked=nums().length>0;
function saveSet(){const v=cs.map(c=>c.value.replace(/\D/g,'').slice(-10));if(v.some(x=>x&&x.length!=10))return say('Number 10 digit ka hona chahiye.');if(!$('ok').checked)return say('Contacts ki sehmati zaroori hai.');const a=$('pin').value||load('pin','1234'),b=$('dpin').value||load('dpin','9999');if(a==b)return say('Dono PIN alag rakhein.');save('nums',v);save('pin',a);save('dpin',b);say('Save ho gaya')}

let warned=0;setInterval(()=>{if(!load('dead',[]).length||Date.now()-warned<600000)return;locate().then(p=>{const r=Math.PI/180;if(load('dead',[]).some(d=>Math.hypot(d[0]-p[0],(d[1]-p[1])*Math.cos(p[0]*r))*111000<500)){warned=Date.now();say('500 m ke andar weak network area. Safar Pact bhejein.');if(timer)links('कमज़ोर नेटवर्क इलाके में जा रही हूँ। '+gmap())}}).catch(()=>{})},60000);
/* contact viewer */
if(location.hash.startsWith('#v=')){const[t,k]=location.hash.slice(3).split('.');document.title='Saheli live location';document.body.innerHTML='<h2>Live location</h2><p id="i">Intezaar…</p><div id="map"></div>';
crypto.subtle.importKey('raw',unb(k),'AES-GCM',false,['decrypt']).then(K=>{let m,mk;const show=async()=>{try{const d=await(await fetch(AI_URL+'?loc='+t,{cache:'no-store'})).json();if(!d.data){$('i').textContent='Abhi koi location nahi (SOS band ho gaya ya shuru hi hua hai).';return}
const[iv,c]=d.data.split('.').map(unb),p=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},K,c)));
if(!m){m=L.map('map').setView(p,16);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(m);mk=L.circleMarker(p).addTo(m)}else{mk.setLatLng(p);m.panTo(p)}$('i').textContent='Aakhri update: '+new Date(d.time).toLocaleTimeString()}catch{$('i').textContent='Update nahi mila, dobara try ho raha hai.'}};show();setInterval(show,10000)})}
let dp,wl;
['spk','snapon'].forEach(i=>{$(i).checked=load(i,false);$(i).addEventListener('change',()=>save(i,$(i).checked))});
function notify(){}
const camOK=()=>navigator.mediaDevices.getUserMedia({video:true}).then(s=>s.getTracks().forEach(t=>t.stop())).catch(()=>say('कैमरा permission नहीं मिली।'));
async function snap(){try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}}),v=document.createElement('video');v.muted=true;v.srcObject=st;await v.play();await new Promise(o=>setTimeout(o,800));
const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);st.getTracks().forEach(t=>t.stop());c.toBlob(b=>{idb('readwrite',s=>s.put(b,topic+'p'));notify('SOS फोटो',b)},'image/jpeg',.7)}catch{}}
const s0=start;start=async()=>{navigator.wakeLock?.request('screen').then(w=>wl=w).catch(()=>{});await s0();if(quiet)notify(`SOS! ${gmap()} ${link}`);
if($('spk').checked&&!quiet){const t=()=>{if(!active||quiet)return;const u=new SpeechSynthesisUtterance('बचाओ! मेरी मदद करो!');u.lang='hi-IN';u.onend=()=>setTimeout(t,1500);speechSynthesis.speak(u)};t()}if($('snapon').checked)snap()};
document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})});
function cancel(){if(!count)return say('कोई काउंटडाउन चालू नहीं।');clearInterval(count);count=0;say('रद्द कर दिया।')}
addEventListener('offline',()=>locate().then(p=>save('dead',[...load('dead',[]),p])).catch(()=>{}));
setInterval(()=>{if(timer&&dp)locate().then(p=>{if(map.distance(p,dp)<150){clearTimeout(timer);timer=0;say('पहुँच गईं check-in अपने-आप बंद।')}}).catch(()=>{})},30000);
async function poi(line){try{const la=line.map(c=>c[1]),lo=line.map(c=>c[0]),q=`[out:json];nwr(${Math.min(...la)},${Math.min(...lo)},${Math.max(...la)},${Math.max(...lo)})[amenity~"police|hospital|marketplace"];out center 200;`;
const j=await(await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:q})})).json();return j.elements.map(e=>{const c=e.center||e;return[c.lat,c.lon]})}catch{return[]}}
function help(){const q=$('ask').value.toLowerCase(),a=[[/photo|viral|black|फोटो|धमकी/,'पैसे न भेजें, screenshot रखें, 1930 पर कॉल करें। Cyber टैब देखें।'],[/peecha|follow|पीछा/,'भीड़ वाली जगह जाएँ, 112 पर कॉल करें, SOS दबाएँ।'],[/ghar|maar|घर|मार/,'181 महिला हेल्पलाइन पर कॉल करें। खतरा अभी है तो 112।'],[/dar|udaas|tension|डर|उदास/,'आप अकेली नहीं हैं। किसी अपने से बात करें या Tele-MANAS 14416 पर कॉल करें।']].find(x=>x[0].test(q));$('ans').textContent=a?a[1]:'खतरे में हैं तो 112। किसी भरोसेमंद को बताएँ।'}
function pocket(){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:#000;z-index:4000';d.ondblclick=()=>d.remove();document.body.append(d);navigator.wakeLock?.request('screen').catch(()=>{})}
if(location.search=='?sos'){$('calc').style.display='none';sos()}
const SEL=['#cx','#stop','[onclick="voice()"]','[onclick="shakeOn()"]','[onclick="siren()"]','[onclick^="setTimeout(ring"]','[onclick="places()"]','[onclick="route()"]','[onclick="report()"]','[onclick="deadZone()"]','[onclick="checkin()"]','[onclick^="clearTimeout"]','[onclick="pact()"]','[onclick="saveSet()"]','[onclick="draft()"]','[onclick="check()"]','nav button:nth-child(2)','nav button:nth-child(3)','nav button:nth-child(4)'];
const LG={
'Hinglish':'Cancel|Main safe hoon (PIN)|"Saheli bachao" sunein|Shake alert|Siren|Fake call|Paas ki madad|Safe route|Unsafe report|Weak network|Check-in shuru|Main pahunch gayi|Family ko trip bhejein|Save|Draft banayein|Check karein|Safar|Cyber|Settings',
'हिन्दी':'रद्द करें|मैं सुरक्षित हूँ (PIN)|"सहेली बचाओ" सुनें|हिलाने वाला अलर्ट|सायरन|नकली कॉल|पास की मदद|सुरक्षित रास्ता|असुरक्षित बताएँ|कमज़ोर नेटवर्क|चेक-इन शुरू|मैं पहुँच गई|परिवार को सफ़र भेजें|सेव करें|ड्राफ़्ट बनाएँ|जाँचें|सफ़र|साइबर|सेटिंग',
'English':'Cancel|I am safe (PIN)|Listen for "Saheli bachao"|Shake alert|Siren|Fake call|Help nearby|Safe route|Report unsafe|Weak network|Start check-in|I have reached|Send trip to family|Save|Make draft|Check|Travel|Cyber|Settings',
'मराठी':'रद्द करा|मी सुरक्षित आहे (PIN)|"सहेली बचाओ" ऐका|फोन हलवून अलर्ट|सायरन|खोटा कॉल|जवळची मदत|सुरक्षित रस्ता|असुरक्षित कळवा|कमकुवत नेटवर्क|चेक-इन सुरू|मी पोहोचले|कुटुंबाला प्रवास पाठवा|जतन करा|मसुदा बनवा|तपासा|प्रवास|सायबर|सेटिंग',
'ગુજરાતી':'રદ કરો|હું સુરક્ષિત છું (PIN)|"સહેલી બચાઓ" સાંભળો|ફોન હલાવી એલર્ટ|સાયરન|નકલી કૉલ|નજીકની મદદ|સુરક્ષિત રસ્તો|અસુરક્ષિત જણાવો|નબળું નેટવર્ક|ચેક-ઇન શરૂ|હું પહોંચી ગઈ|પરિવારને સફર મોકલો|સેવ કરો|ડ્રાફ્ટ બનાવો|તપાસો|સફર|સાયબર|સેટિંગ',
'বাংলা':'বাতিল|আমি নিরাপদ (PIN)|"সহেলী বাঁচাও" শুনুন|ফোন ঝাঁকিয়ে সতর্কতা|সাইরেন|নকল কল|কাছের সাহায্য|নিরাপদ পথ|অনিরাপদ জানান|দুর্বল নেটওয়ার্ক|চেক-ইন শুরু|আমি পৌঁছে গেছি|পরিবারকে যাত্রা পাঠান|সেভ করুন|খসড়া বানান|যাচাই করুন|যাত্রা|সাইবার|সেটিং',
'தமிழ்':'ரத்து செய்|நான் பாதுகாப்பாக உள்ளேன் (PIN)|"சஹேலி பச்சாவோ" கேள்|குலுக்கல் எச்சரிக்கை|சைரன்|போலி அழைப்பு|அருகிலுள்ள உதவி|பாதுகாப்பான வழி|பாதுகாப்பற்றது என புகார்|பலவீன நெட்வொர்க்|செக்-இன் தொடங்கு|நான் சேர்ந்துவிட்டேன்|குடும்பத்திற்கு பயணம் அனுப்பு|சேமி|வரைவு உருவாக்கு|சரிபார்|பயணம்|சைபர்|அமைப்பு',
'తెలుగు':'రద్దు చేయి|నేను సురక్షితం (PIN)|"సహేలీ బచావో" వినండి|ఫోన్ ఊపితే అలర్ట్|సైరన్|నకిలీ కాల్|దగ్గరి సహాయం|సురక్షిత మార్గం|అసురక్షితమని తెలపండి|బలహీన నెట్‌వర్క్|చెక్-ఇన్ మొదలు|నేను చేరుకున్నాను|కుటుంబానికి ప్రయాణం పంపండి|సేవ్|డ్రాఫ్ట్ చేయండి|తనిఖీ|ప్రయాణం|సైబర్|సెట్టింగ్',
'ਪੰਜਾਬੀ':'ਰੱਦ ਕਰੋ|ਮੈਂ ਸੁਰੱਖਿਅਤ ਹਾਂ (PIN)|"ਸਹੇਲੀ ਬਚਾਓ" ਸੁਣੋ|ਫ਼ੋਨ ਹਿਲਾ ਕੇ ਅਲਰਟ|ਸਾਇਰਨ|ਨਕਲੀ ਕਾਲ|ਨੇੜੇ ਦੀ ਮਦਦ|ਸੁਰੱਖਿਅਤ ਰਾਹ|ਅਸੁਰੱਖਿਅਤ ਦੱਸੋ|ਕਮਜ਼ੋਰ ਨੈੱਟਵਰਕ|ਚੈੱਕ-ਇਨ ਸ਼ੁਰੂ|ਮੈਂ ਪਹੁੰਚ ਗਈ|ਪਰਿਵਾਰ ਨੂੰ ਸਫ਼ਰ ਭੇਜੋ|ਸੇਵ ਕਰੋ|ਡਰਾਫ਼ਟ ਬਣਾਓ|ਜਾਂਚੋ|ਸਫ਼ਰ|ਸਾਈਬਰ|ਸੈਟਿੰਗ'};
for(const n in LG)$('lang').add(new Option(n));
function setLang(n){LG[n].split('|').forEach((t,i)=>{const e=document.querySelector(SEL[i]);if(e)e.textContent=t});save('lang',n)}
$('lang').onchange=()=>setLang($('lang').value);$('lang').value=load('lang','हिन्दी');setLang($('lang').value);
const mc=[...document.querySelectorAll('.mc')];mc.forEach((e,i)=>{e.value=load('mc',[])[i]||'';e.onchange=()=>save('mc',mc.map(x=>x.value))});
function card(){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:#fff;z-index:4000;padding:32px;font-size:1.5rem;white-space:pre-line';d.textContent=`MADAD CARD\n\n${mc.map(e=>e.value).join('\n')}\n\nContacts:\n${nums().join('\n')}\nEmergency: 112`;d.onclick=()=>d.remove();document.body.append(d)}
function caller(){const c=load('code','');say(!c?'Pehle Cyber tab mein code word save karein.':$('said').value.trim().toLowerCase()==c.trim().toLowerCase()?'Code sahi hai':'Code galat. Call kaatein, parivaar ko khud call karein.')}
function askPin(ok){if($('pb'))return;const d=document.createElement('div');d.id='pb';d.style.cssText='position:fixed;inset:0;background:#0a3234;z-index:5000;padding:80px 24px';d.innerHTML='<input type="password" inputmode="numeric" placeholder="PIN"><button class="a">OK</button><button>✕</button>';
const[i,y,x]=d.children;x.onclick=()=>d.remove();y.onclick=()=>{const p=i.value;d.remove();ok(p)};document.body.append(d);i.focus()}
const real=p=>p==load('pin','1234'),duress=p=>p==load('dpin','9999'),siren0=siren;
siren=()=>{if(!osc||!active)return siren0();askPin(p=>real(p)||duress(p)?siren0():say('Galat PIN.'))};
stopSOS=()=>{if(count)return cancel();if(!active)return say('Koi SOS chalu nahi hai.');askPin(p=>{if(duress(p)){quiet=1;say('Alert band.')}else if(real(p)){clearInterval(count);count=0;active=false;quiet=0;navigator.geolocation.clearWatch(watch);if(rec?.state=='recording')rec.stop();say('Alert band. Aap safe hain.')}else return say('Galat PIN.');if(osc)siren0();speechSynthesis.cancel();$('send').textContent=''})};
setInterval(()=>document.body.classList.toggle('alarm',!!active&&!quiet),500);
if($('home')){const T=document.createElement('section');T.id='tools';$('home').after(T);
const q=x=>document.querySelector(x),hs=[];
const head=(before,en,hi)=>{const h=document.createElement('h3');h.dataset.en=en;h.dataset.hi=hi;before?before.before(h):T.append(h);hs.push(h)};
head(q('.grid'),'Quick alert','तुरंत मदद');
head(null,'Alarm and call','अलार्म और कॉल');const g=document.createElement('div');g.className='grid';g.append(q('[onclick="siren()"]'),q('[onclick^="setTimeout"]'));T.append(g);
head(null,'Check-in timer','चेक-इन टाइमर');T.append($('mins'),q('[onclick="checkin()"]'),q('[onclick^="clearTimeout"]'));
head(null,'Vehicle photo','गाड़ी की फोटो');T.append(q('[onchange^="plate"]').parentElement);
head(null,'My cards','मेरे कार्ड');T.append($('spk').closest('section').querySelector('.mc').parentElement,q('[onclick="pocket()"]'));
$('cyber').append($('said').parentElement);
head($('dest'),'Route','रास्ता');head(q('[onclick="places()"]'),'Around me','आस-पास');
head($('cyber').firstElementChild,'Online safety','ऑनलाइन सुरक्षा');head($('set').firstElementChild,'Contacts and PIN','संपर्क और PIN');
const b=document.createElement('button');b.onclick=()=>tab('tools');q('nav').append(b);
const names=()=>{const h=$('lang').value,hi=h=='हिन्दी';hs.forEach(e=>e.textContent=hi?e.dataset.hi:e.dataset.en);b.textContent={'हिन्दी':'औज़ार','मराठी':'साधने','ગુજરાતી':'સાધનો','বাংলা':'সরঞ্জাম','தமிழ்':'கருவிகள்','తెలుగు':'సాధనాలు','ਪੰਜਾਬੀ':'ਔਜ਼ਾਰ'}[h]||'Tools'};
$('lang').addEventListener('change',names);names()}
window.pickLang=()=>{if(load('picked',false))return;const d=document.createElement('div');d.id='pl';d.style.cssText='position:fixed;inset:0;background:#0a3234;z-index:1500;padding:48px 20px;overflow:auto;color:#fff;text-align:center';
d.innerHTML='<h1>भाषा चुनें</h1><p>Select language</p>';const g=document.createElement('div');g.className='grid';
for(const n in LG){const b=document.createElement('button');b.textContent=n;b.onclick=()=>{$('lang').value=n;setLang(n);$('lang').dispatchEvent(new Event('change'));save('picked',true);d.remove()};g.append(b)}d.append(g);document.body.append(d)};
navigator.serviceWorker?.register('sw.js');

/* turant SOS */
sos=()=>{if(!active)start()};$('cx').style.display='none';
/* check-in: seconds / minutes / hours */
const un=document.createElement('select');un.id='unit';[['Seconds',1],['Minutes',60],['Hours',3600]].forEach(([t,v])=>un.add(new Option(t,v)));un.value=60;$('mins').after(un);$('mins').setAttribute('aria-label','Check-in time');
const dur=()=>`${+$('mins').value||15} ${un.selectedOptions[0].text}`;
checkin=()=>{clearTimeout(timer);const n=+$('mins').value||15;timer=setTimeout(()=>{timer=0;say('Check-in miss hua!');sos()},Math.min(n*un.value,86400)*1000);say(dur()+' ka timer chalu (app khuli rakhein).')};
pact=async()=>{try{await locate()}catch{}links(`Safar Pact: main ${$('dest').value||'safar par'} ja rahi hoon, ${dur()} mein pahunchungi. Location: ${gmap()}`);tab('home')};
/* low battery: apne-aap location */

/* weak network: apne-aap chetavni */
const conn=navigator.connection,weak=()=>!navigator.onLine||/2g/.test(conn?.effectiveType||'');
let was=false;const net=()=>{const w=weak();if(w&&!was){say('Network weak hai. SMS ya call use karein.');locate().then(p=>save('dead',[...load('dead',[]),p])).catch(()=>{})}was=w};
addEventListener('online',net);addEventListener('offline',net);conn?.addEventListener('change',net);net();
/* manzil ki jankari */
const info=document.createElement('p');info.className='box';info.textContent='Manzil likhein: rush, police, hospital aur weak network ki jankari yahan aayegi.';$('dest').after(info);
const km=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos(a[0]*Math.PI/180))*111;
async function about(){info.textContent='Jankari nikal rahi hoon…';const near=k=>load(k,[]).filter(p=>km(p,dp)<1).length;let t='';
try{const q=`[out:json];(nwr(around:500,${dp})[shop];nwr(around:500,${dp})[amenity];);out tags 300;`;const e=(await over(q)).elements,c=x=>e.filter(i=>i.tags?.amenity==x).length;
t=`Rush ka andaza: ${e.length>60?'zyada':e.length>15?'medium':'kam (sunsaan ho sakta hai)'}\nPaas mein police: ${c('police')}, hospital: ${c('hospital')}\n`}catch{t='Rush ki jankari nahi mili.\n'}
info.textContent=t+`Aapke save kiye weak network spot: ${near('dead')}\nUnsafe reports: ${near('reports')}\nAbhi ka network: ${weak()?'weak':'theek'}`;info.style.whiteSpace='pre-line'}
const route1=route;route=async()=>{dp=null;await route1();if(dp)await about()};
$('dest').onchange=()=>route();

/* apne weak network spots: yaad, map aur route */
const slow=()=>weak()||(conn?.downlink>0&&conn.downlink<0.5);
const mark=p=>map&&window.L.circle(p,{radius:200,color:'#7b3563'}).addTo(map).bindPopup('Network weak/slow tha');
async function remember(){try{const p=await locate(),d=load('dead',[]);if(!d.some(x=>km(x,p)<0.2)){save('dead',[...d,p]);mark(p)}}catch{}}
deadZone=async()=>{await remember();say('Weak network jagah yaad rakhi.')};
setInterval(()=>{if(document.getElementById('calc').style.display=='none'&&slow())remember()},60000);
const im1=initMap;initMap=()=>{const first=!map;im1();if(first&&map)load('dead',[]).forEach(mark)};
const about1=about;about=async()=>{await about1();let line;map.eachLayer(l=>{if(l instanceof window.L.Polyline&&l.options.color=='#0f766e')line=l.getLatLngs()});if(!line)return;
const n=load('dead',[]).filter(d=>line.some(x=>km(d,[x.lat,x.lng])<0.3)).length;info.textContent+=`\nIs raaste par aapke weak network spot: ${n}${n?' (nikalne se pehle Safar Pact bhejein)':''}`};

/* kisko call */
const who=document.createElement('select');who.id='who';['Mummy|मम्मी','Papa|पापा','Sister|दीदी','Brother|भैया','Friend|दोस्त'].forEach(x=>{const[a,b]=x.split('|');who.add(new Option(a+' / '+b,x))});
document.querySelector('[onclick^="setTimeout(ring"]').parentElement.before(who);
const ring0=ring;ring=()=>{ring0();document.querySelector('#ring h1').textContent=who.value.split('|')[$('lang').value=='English'?0:1]};
answer=()=>{clearInterval(bell);$('rs').textContent='Connected';const n=who.value.split('|')[1];speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(`हेलो, मैं ${n} बोल रही आवाज़। तुम कहाँ हो? जल्दी आओ, मैं बाहर इंतज़ार में हूँ।`.replace(' बोल रही आवाज़','')),{lang:'hi-IN'}))};
/* mic aur location: allow / off */
let micOn=load('mic',true),locOn=load('loc',true),sr;const G=navigator.geolocation,gc=G.getCurrentPosition.bind(G),gw=G.watchPosition.bind(G);
G.getCurrentPosition=(a,b,c)=>locOn?gc(a,b,c):b?.({code:1});G.watchPosition=(a,b,c)=>locOn?gw(a,b,c):0;
if(navigator.mediaDevices){const um=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=c=>c.audio&&!micOn?Promise.reject(new Error('off')):um(c)}
voice=()=>{const S=window.SpeechRecognition||window.webkitSpeechRecognition;if(!micOn)return say('Mic off hai.');if(!S)return say('Is browser mein voice nahi chalta. Chrome use karein.');if(sr)return say('Pehle se sun rahi hoon.');
const r=sr=new S();r.lang='hi-IN';r.continuous=true;r.onresult=e=>{if(/(सहेली|saheli).*(बचाओ|bachao)/i.test(e.results[e.results.length-1][0].transcript))sos()};r.onerror=e=>{if(e.error=='not-allowed'){sr=null;say('Mic permission dein.')}};r.onend=()=>{if(sr===r)r.start()};r.start();say('Sun rahi hoon… (app khuli rakhein)')};
const perm=document.createElement('div');perm.className='grid';const mb=document.createElement('button'),lb=document.createElement('button');perm.append(mb,lb);$('send').before(perm);
const paint=()=>{mb.textContent=micOn?'Mic: ON':'Mic: OFF';lb.textContent=locOn?'Location: ON':'Location: OFF'};paint();
mb.onclick=async()=>{micOn=!micOn;save('mic',micOn);paint();if(micOn){try{(await navigator.mediaDevices.getUserMedia({audio:true})).getTracks().forEach(t=>t.stop())}catch{say('Mic permission dein.')}}else{const r=sr;sr=null;r?.stop();if(rec?.state=='recording')rec.stop()}};
lb.onclick=()=>{locOn=!locOn;save('loc',locOn);paint();if(locOn)locate().catch(()=>{});else{pos=null;navigator.geolocation.clearWatch(watch)}};
/* manzil par nishaan */
let goal;const route2=route;route=async()=>{if(!map)initMap();await route2();if(dp&&map){goal?.remove();goal=window.L.marker(dp).addTo(map).bindPopup($('dest').value).openPopup()}};
/* poori site ki language: [asli, English, Hindi] */
const TR=`तुरंत मदद|Quick help
अलार्म और कॉल|Alarm and call
चेक-इन टाइमर|Check-in timer
गाड़ी की नंबर प्लेट की फोटो|Vehicle number plate photo
गाड़ी की फोटो|Vehicle photo
मेरे कार्ड|My cards
आस-पास|Around me
रास्ता|Route
ऑनलाइन सुरक्षा|Online safety
संपर्क और PIN|Contacts and PIN
सहेली हेल्पर|Saheli helper
पूछें|Ask
पॉकेट मोड (काली स्क्रीन)|Pocket mode (black screen)
ब्लैकमेल हो रहा है?|Being blackmailed?
मैसेज या लिंक जाँच|Message or link check
फोटो जाँच|Photo check
शिकायत का ड्राफ़्ट|Complaint draft
आपके अधिकार|Your rights
सेव सबूत देखें|See saved evidence
सबूत मिटाएँ|Delete evidence
SOS पर बोलने वाला अलार्म|Spoken alarm on SOS
SOS पर सामने वाले कैमरे से फोटो|Front camera photo on SOS
अपने-आप अलर्ट: contacts "ntfy" app में ये चैनल subscribe करें:|Auto alert: contacts subscribe to this channel in the "ntfy" app:
तैयार हूँ।|Ready.
उठाएँ|Answer
काटें|Decline
Incoming call…|Incoming call…|कॉल आ रही है…
181 Mahila|181 Women|181 महिला
1098 Bachche|1098 Children|1098 बच्चे
Madad card|Help card|मदद कार्ड
Show card|Show card|कार्ड दिखाएँ
Manzil likhein: rush, police, hospital aur weak network ki jankari yahan aayegi.|Enter a destination to see rush, police, hospital and weak network details.|मंज़िल लिखें: भीड़, पुलिस, अस्पताल और कमज़ोर नेटवर्क की जानकारी यहाँ आएगी।
Ghabraiye mat, galti aapki nahi hai. 1) Paise ya aur photo mat bhejein. 2) Chat delete na karein, screenshot lein. 3) Kisi bharosemand ko batayein. 4)|Do not panic, it is not your fault. 1) Do not send money or more photos. 2) Do not delete chats; take screenshots. 3) Tell someone you trust. 4)|घबराइए मत, गलती आपकी नहीं है। 1) पैसे या और फोटो न भेजें। 2) चैट न मिटाएँ, स्क्रीनशॉट लें। 3) किसी भरोसेमंद को बताएँ। 4)
par report karein. Photo hatane ke liye:|to report. To remove photos:|पर रिपोर्ट करें। फोटो हटाने के लिए:
Photo phone se bahar nahi jaati. Ye sirf guidance hai, proof nahi.|The photo stays on your phone. This is guidance, not proof.|फोटो फोन से बाहर नहीं जाती। यह सिर्फ़ मार्गदर्शन है, सबूत नहीं।
Fake profile report kaise karein|How to report a fake profile|नकली प्रोफ़ाइल की रिपोर्ट कैसे करें
Profile ka link aur screenshot save karein → profile par ⋮ → Report → "Pretending to be someone" → phir cybercrime.gov.in par complaint.|Save the profile link and screenshot → ⋮ on the profile → Report → "Pretending to be someone" → then complain on cybercrime.gov.in.|प्रोफ़ाइल का लिंक और स्क्रीनशॉट सेव करें → प्रोफ़ाइल पर ⋮ → Report → "Pretending to be someone" → फिर cybercrime.gov.in पर शिकायत।
Zero FIR: kisi bhi police station mein FIR likhwa sakti hain. Mahila ka bayaan mahila adhikari likhe. Pehchaan gupt rakhne ka adhikar hai.|Zero FIR: you can file an FIR at any police station. A woman's statement is recorded by a woman officer. You have a right to keep your identity private.|ज़ीरो FIR: किसी भी थाने में FIR लिखवा सकती हैं। महिला का बयान महिला अधिकारी लिखे। पहचान गुप्त रखने का अधिकार है।
Family code word (voice-clone scam)|Family code word (voice-clone scam)|पारिवारिक कोड शब्द (आवाज़ की नकल वाली ठगी)
Paise maangne wali call par pehle code word poochein.|Ask for the code word first on any call asking for money.|पैसे माँगने वाली कॉल पर पहले कोड शब्द पूछें।
Caller code check|Caller code check|कॉलर का कोड जाँचें
Check|Check|जाँचें
3 trusted contacts|3 trusted contacts|3 भरोसेमंद संपर्क
(10 digit number)|(10 digit number)|(10 अंकों का नंबर)
Inki sehmati li hai|I have their consent|इनकी सहमति ली है
Practice mode (koi asli alert nahi)|Practice mode (no real alert)|अभ्यास मोड (कोई असली अलर्ट नहीं)
अपनी परेशानी लिखें|Write your problem
कहाँ जाना है?|Where are you going?
Name|Name|नाम
Blood group|Blood group|ब्लड ग्रुप
Note / address|Note / address|नोट / पता
Message ya link paste karein|Paste a message or link|मैसेज या लिंक यहाँ डालें
Kya hua, kab, kis account se?|What happened, when, from which account?|क्या हुआ, कब, किस अकाउंट से?
Code word|Code word|कोड शब्द
Secret PIN (default 1234)|Secret PIN (default 1234)|गुप्त PIN (default 1234)
Duress PIN (default 9999)|Duress PIN (default 9999)|दबाव वाला PIN (default 9999)
Mic: ON|Mic: ON|माइक: चालू
Mic: OFF|Mic: OFF|माइक: बंद
Location: ON|Location: ON|लोकेशन: चालू
Location: OFF|Location: OFF|लोकेशन: बंद
Seconds|Seconds|सेकंड
Minutes|Minutes|मिनट
Hours|Hours|घंटे
SOS chalu. Location update FAIL, SMS bhejein.|SOS active. Location update failed, send an SMS.|SOS चालू। लोकेशन नहीं गई, SMS भेजें।
SOS chalu. Location update gaya|SOS active. Location sent|SOS चालू। लोकेशन गई
SOS chalu|SOS active|SOS चालू
Alert band. Aap safe hain.|Alert stopped. You are safe.|अलर्ट बंद। आप सुरक्षित हैं।
Alert band.|Alert stopped.|अलर्ट बंद।
Koi SOS chalu nahi hai.|No SOS is active.|कोई SOS चालू नहीं है।
Galat PIN.|Wrong PIN.|गलत PIN।
Pehle Settings mein contacts jodein.|First add contacts in Settings.|पहले सेटिंग में संपर्क जोड़ें।
Location nahi mili. Permission aur GPS on karein.|Location not found. Turn on permission and GPS.|लोकेशन नहीं मिली। अनुमति और GPS चालू करें।
Network weak hai. SMS ya call use karein.|Network is weak. Use SMS or call.|नेटवर्क कमज़ोर है। SMS या कॉल करें।
Mic off hai.|Mic is off.|माइक बंद है।
Check-in ho gaya|Check-in done|चेक-इन हो गया
Check-in miss hua!|Check-in missed!|चेक-इन छूट गया!
Save ho gaya|Saved|सेव हो गया`.split('\n').map(l=>{const[a,en,hi]=l.split('|');return[a,en,hi||a]}).sort((x,y)=>y[0].length-x[0].length);
const orig=new WeakMap();
function tr(root){const h=$('lang').value,i=h=='Hinglish'?0:h=='हिन्दी'?2:1;
const fix=s=>{if(!i)return s;const done=[];for(const e of TR)if(s.includes(e[0])){s=s.split(e[0]).join('\u0001'+done.length+'\u0001');done.push(e[i])}return s.replace(/\u0001(\d+)\u0001/g,(_,n)=>done[n])};
const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n=root.nodeType==3?root:w.nextNode();while(n){if(!/SCRIPT|TEXTAREA/.test(n.parentNode?.tagName)){if(!orig.has(n))orig.set(n,n.data);const v=fix(orig.get(n));if(v!=n.data)n.data=v}n=w.nextNode()}
root.querySelectorAll?.('[placeholder]').forEach(e=>{e.dataset.o??=e.placeholder;e.placeholder=fix(e.dataset.o)})}
new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(tr))).observe(document.body,{childList:true,subtree:true});
$('lang').addEventListener('change',()=>tr(document.body));tr(document.body);

/* SOS photo: ek tap se WhatsApp/share */
const pbox=document.createElement('div');$('send').after(pbox);
function photoBtn(b){pbox.textContent='';const f=new File([b],'sos-photo.jpg',{type:'image/jpeg'}),x=document.createElement('button');x.className='a';x.textContent=$('lang').value=='English'?'Send photo':'फोटो भेजें';
x.onclick=()=>{if(practice())return say('Practice mode: photo nahi bheji.');if(navigator.canShare?.({files:[f]}))navigator.share({files:[f],text:'SOS! '+gmap()}).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()}};pbox.append(x)}
snap=async()=>{try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}}),v=document.createElement('video');v.muted=true;v.srcObject=st;await v.play();await new Promise(o=>setTimeout(o,800));
const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);st.getTracks().forEach(t=>t.stop());c.toBlob(b=>{idb('readwrite',s=>s.put(b,topic+'p'));notify('SOS photo',b);quiet||photoBtn(b)},'image/jpeg',.7)}catch{say('Camera se photo nahi li ja saki.')}};
const stop2=stopSOS;stopSOS=()=>{stop2();const t=setInterval(()=>{if(!$('pb')){clearInterval(t);if(!active||quiet)pbox.textContent=''}},300)};

/* baaki status messages ki language */
TR.push(...`Shake alert chalu: 3 baar zor se hilayein.|Shake alert on: shake hard 3 times.|हिलाने वाला अलर्ट चालू: 3 बार ज़ोर से हिलाएँ।
Sun rahi hoon… (app khuli rakhein)|Listening… (keep the app open)|सुन रही हूँ… (ऐप खुली रखें)
Mic permission dein.|Allow mic permission.|माइक की अनुमति दें।
Is browser mein voice nahi chalta. Chrome use karein.|Voice does not work in this browser. Use Chrome.|इस ब्राउज़र में आवाज़ नहीं चलती। Chrome इस्तेमाल करें।
Pehle se sun rahi hoon.|Already listening.|पहले से सुन रही हूँ।
Map load nahi hua. Internet check karein.|Map did not load. Check internet.|नक्शा नहीं खुला। इंटरनेट देखें।
Dhoondh rahi hoon…|Searching…|ढूँढ रही हूँ…
jagah mili. Bazaar = bheed ka andaza, live count nahi.|places found. Market = a crowd estimate, not a live count.|जगहें मिलीं। बाज़ार = भीड़ का अंदाज़ा, लाइव गिनती नहीं।
नेटवर्क नहीं, सेव की हुई जगहें दिखाईं।|No network, showing saved places.
Jagah nahi mili.|Place not found.|जगह नहीं मिली।
Route nahi bana.|Could not make a route.|रास्ता नहीं बना।
Hara route:|Green route:|हरा रास्ता:
unsafe report,|unsafe reports,|असुरक्षित रिपोर्ट,
मदद की जगह पास। ये अंदाज़ा है।|help places nearby. This is an estimate.
Report phone mein save hui.|Report saved on phone.|रिपोर्ट फोन में सेव हुई।
Weak network jagah yaad rakhi.|Weak network spot saved.|कमज़ोर नेटवर्क जगह याद रखी।
ka timer chalu (app khuli rakhein).|timer started (keep the app open).|का टाइमर चालू (ऐप खुली रखें)।
पहुँच गईं ✅ check-in अपने-आप बंद।|You reached. Check-in closed automatically.
पहुँच गईं check-in अपने-आप बंद।|You reached. Check-in closed automatically.
Practice mode: message nahi bheja jayega.|Practice mode: no message will be sent.|अभ्यास मोड: संदेश नहीं जाएगा।
Practice mode: share nahi hua.|Practice mode: not shared.|अभ्यास मोड: शेयर नहीं हुआ।
Practice mode: photo nahi bheji.|Practice mode: photo not sent.|अभ्यास मोड: फोटो नहीं भेजी।
Photo gallery se WhatsApp par bhejein.|Send from gallery on WhatsApp.|गैलरी से WhatsApp पर भेजें।
Number 10 digit ka hona chahiye.|Number must have 10 digits.|नंबर 10 अंकों का होना चाहिए।
Contacts ki sehmati zaroori hai.|Contacts' consent is required.|संपर्कों की सहमति ज़रूरी है।
Dono PIN alag rakhein.|Keep the two PINs different.|दोनों PIN अलग रखें।
Saara evidence delete ho gaya|All evidence deleted|सारे सबूत मिट गए
Koi recording nahi.|No recordings.|कोई रिकॉर्डिंग नहीं।
रद्द कर दिया।|Cancelled.
अपने-आप अलर्ट भेजा गया|Auto alert sent
अपने-आप अलर्ट फेल, SMS भेजें|Auto alert failed, send SMS
Ye guidance hai, proof nahi. Shak ho to 1930.|This is guidance, not proof. If in doubt call 1930.|यह मार्गदर्शन है, सबूत नहीं। शक हो तो 1930।
Camera se photo nahi li ja saki.|Could not take a photo.|कैमरे से फोटो नहीं ली जा सकी।
कैमरा permission नहीं मिली।|Camera permission not given.
SMS sabko|SMS all|सबको SMS
Jankari nikal rahi hoon…|Getting details…|जानकारी निकाल रही हूँ…
Rush ka andaza:|Crowd estimate:|भीड़ का अंदाज़ा:
kam (sunsaan ho sakta hai)|low (may be deserted)|कम (सुनसान हो सकता है)
Paas mein police:|Police nearby:|पास में पुलिस:
Aapke save kiye weak network spot:|Your saved weak network spots:|आपके सेव किए कमज़ोर नेटवर्क स्थान:
Is raaste par aapke weak network spot:|Weak spots on this route:|इस रास्ते पर कमज़ोर स्थान:
Unsafe reports:|Unsafe reports:|असुरक्षित रिपोर्ट:
Abhi ka network:|Network now:|अभी का नेटवर्क:
WhatsApp/SMS khul gaya, wahan Send dabayein.|WhatsApp/SMS opened, press Send there.|WhatsApp/SMS खुल गया, वहाँ Send दबाएँ।`.split('\n').map(l=>{const[a,en,hi]=l.split('|');return[a,en,hi||a]}));TR.sort((x,y)=>y[0].length-x[0].length);
$('send').addEventListener('click',()=>say('WhatsApp/SMS khul gaya, wahan Send dabayein.'));
/* मराठी, ગુજરાતી, বাংলা headings */
const KEYS='Quick help|Alarm and call|Check-in timer|Vehicle photo|My cards|Around me|Route|Online safety|Contacts and PIN|Saheli helper|Being blackmailed?|Message or link check|Photo check|Complaint draft|Your rights|Ready.|Answer|Decline'.split('|');
const MORE={'मराठी':'तातडीची मदत|अलार्म आणि कॉल|चेक-इन टायमर|गाडीचा फोटो|माझी कार्डे|आजूबाजूला|मार्ग|ऑनलाइन सुरक्षा|संपर्क आणि PIN|सहेली मदतनीस|ब्लॅकमेल होत आहे?|संदेश किंवा लिंक तपासा|फोटो तपासा|तक्रारीचा मसुदा|तुमचे हक्क|तयार आहे.|उचला|कट करा',
'ગુજરાતી':'ઝડપી મદદ|એલાર્મ અને કૉલ|ચેક-ઇન ટાઇમર|ગાડીનો ફોટો|મારા કાર્ડ|આસપાસ|રસ્તો|ઑનલાઇન સુરક્ષા|સંપર્ક અને PIN|સહેલી સહાયક|બ્લેકમેલ થઈ રહ્યું છે?|મેસેજ કે લિંક તપાસો|ફોટો તપાસ|ફરિયાદનો ડ્રાફ્ટ|તમારા અધિકાર|તૈયાર છું.|ઉપાડો|કાપો',
'বাংলা':'দ্রুত সাহায্য|অ্যালার্ম ও কল|চেক-ইন টাইমার|গাড়ির ছবি|আমার কার্ড|আশেপাশে|পথ|অনলাইন নিরাপত্তা|যোগাযোগ ও PIN|সহেলী সহায়ক|ব্ল্যাকমেল হচ্ছে?|মেসেজ বা লিংক যাচাই|ছবি যাচাই|অভিযোগের খসড়া|আপনার অধিকার|প্রস্তুত।|ধরুন|কেটে দিন'};
const tr0=tr;tr=root=>{tr0(root);const m=MORE[$('lang').value]?.split('|');if(!m)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n=root.nodeType==3?root:w.nextNode();while(n){const i=KEYS.indexOf(n.data.trim());if(i>=0)n.data=m[i];n=w.nextNode()}};
new MutationObserver(x=>x.forEach(r=>r.addedNodes.forEach(n=>tr(n)))).observe(document.body,{childList:true,subtree:true});
tr(document.body);

/* ---- sudhaar ---- */
const T=(hi,en)=>['हिन्दी','Hinglish'].includes($('lang').value)?hi:en;
const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const linkBtn=(box,text,url)=>{const a=mk('a');a.href=url;a.target='_blank';a.append(mk('button',text,'a'));box.append(a)};
const under=(el,id)=>$(id)||(()=>{const d=mk('div','','box');d.id=id;d.style.whiteSpace='pre-line';el.after(d);return d})();
/* SOS par message ka popup */
function alertBox(){$('ab')?.remove();const d=mk('div');d.id='ab';d.style.cssText='position:fixed;left:12px;right:12px;bottom:90px;z-index:1400;background:#fff;border:3px solid #b91c1c;border-radius:18px;padding:14px;max-height:60vh;overflow:auto';
d.append(mk('b',T('SOS चालू। अपने लोगों को संदेश भेजें:','SOS on. Message your people:')));const m=`SOS! Mujhe madad chahiye. ${where()}`;
if(practice())d.append(mk('p',T('Practice mode चालू है, संदेश नहीं जाएगा।','Practice mode is on, nothing will be sent.')));
else if(!nums().length)d.append(mk('p',T('कोई contact सेव नहीं है। सेटिंग में जोड़ें।','No contacts saved. Add them in Settings.')));
else{nums().forEach(n=>linkBtn(d,'WhatsApp '+n,`https://wa.me/91${n}?text=${encodeURIComponent(m)}`));linkBtn(d,'SMS',`sms:${nums()}?body=${encodeURIComponent(m)}`)}
const x=mk('button',T('बंद करें','Close'));x.onclick=()=>d.remove();d.append(x);document.body.append(d)}
const st2=start;start=async()=>{tab('home');await st2();if(!quiet&&active)alertBox()};
/* nakli call: alag awaaz, baatcheet */
const CALL={Mummy:[1.25,.9,0,['हेलो बेटा, कहाँ हो तुम?','इतनी देर क्यों हो गई? खाना ठंडा हो रहा है।','अच्छा सुनो, पापा गाड़ी लेकर निकल गए हैं।','फ़ोन मत काटना, मुझसे बात करती रहो।']],
Papa:[.6,.85,1,['हाँ बेटा, कहाँ पहुँची?','मैं पास में ही हूँ, पाँच मिनट में आ रहा हूँ।','वहीं रोशनी वाली जगह पर रुकना।','फ़ोन चालू रखो, मैं देख रहा हूँ तुम्हारी लोकेशन।']],
Sister:[1.6,1.05,0,['अरे दीदी, कहाँ रह गई?','मम्मी पूछ रही हैं, जल्दी आओ ना।','मैं गेट पर खड़ी हूँ।','अच्छा बताओ, रास्ते में कितनी देर लगेगी?']],
Brother:[.85,1.05,1,['हाँ बोल, कहाँ है तू?','मैं बाइक लेकर आ रहा हूँ, वहीं रुक।','दो दोस्त भी साथ हैं।','फ़ोन पर ही रहना।']],
Friend:[1.35,1.15,0,['हे, कहाँ हो यार?','हम सब तुम्हारा इंतज़ार कर रहे हैं।','लोकेशन भेज दो, मैं लेने आती हूँ।','हाँ हाँ, बोलती रहो, सुन रही हूँ।']]};
let talking;answer=()=>{clearInterval(bell);$('rs').textContent=T('कॉल चालू है','Connected');const[p,r,male,lines]=CALL[who.value.split('|')[0]];
const hv=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('hi')),v=hv.find(x=>male?/male|hie|hid/i.test(x.name)&&!/female/i.test(x.name):/female|swara|lekha/i.test(x.name))||hv[0];
let i=0;talking=true;const next=()=>{if(!talking||i>=lines.length)return;const u=new SpeechSynthesisUtterance(lines[i++]);u.lang='hi-IN';if(v)u.voice=v;u.pitch=p;u.rate=r;u.onend=()=>setTimeout(next,3500);speechSynthesis.speak(u)};speechSynthesis.cancel();next()};
const hang0=hang;hang=()=>{talking=false;hang0()};
/* paas ki madad */
let get=async(u,o={})=>{const r=await fetch(u,{...o,signal:AbortSignal.timeout(12000)});if(!r.ok)throw 0;return r.json()};
places=async()=>{if(!map)initMap();const box=under($('dest').previousElementSibling?.previousElementSibling||$('map'),'near');try{await locate()}catch{box.textContent=T('लोकेशन on करें।','Turn location on.');return}
box.textContent=T('ढूँढ रही हूँ…','Searching…');const q=`[out:json][timeout:10];(nwr(around:3000,${pos})[amenity~"^(police|hospital|pharmacy)$"];nwr(around:1000,${pos})[shop~"convenience|supermarket|chemist|general"];);out center 60;`;
let el=[];for(const u of['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){try{el=(await get(u,{method:'POST',body:new URLSearchParams({data:q})})).elements;break}catch{}}
box.textContent='';[['police',T('पुलिस','Police'),'police station'],['hospital',T('अस्पताल','Hospital'),'hospital'],['shop',T('दुकान / मेडिकल','Shop / pharmacy'),'open shops']].forEach(([k,title,query])=>{
box.append(mk('h3',title));el.filter(e=>k=='shop'?e.tags.shop||e.tags.amenity=='pharmacy':e.tags.amenity==k).map(e=>{const c=e.center||e;return{e,p:[c.lat,c.lon],d:km(pos,[c.lat,c.lon])}}).sort((a,b)=>a.d-b.d).slice(0,3).forEach(x=>{
linkBtn(box,`${x.e.tags.name||title} · ${x.d.toFixed(1)} km${x.e.tags.opening_hours?' · '+x.e.tags.opening_hours:''}`,`https://www.google.com/maps/dir/?api=1&destination=${x.p}`);if(map)pin(x.p,x.e.tags.name||title)});
linkBtn(box,T('Google Maps पर देखें','See on Google Maps'),`https://www.google.com/maps/search/${encodeURIComponent(query)}/@${pos},15z`)})};
/* safe route */
let lines=[];route=async()=>{if(!map)initMap();const d=$('dest').value.trim(),box=under($('dest'),'rt');if(!d)return box.textContent=T('पहले जगह लिखें।','Type a place first.');
try{await locate()}catch{box.textContent=T('लोकेशन on करें।','Turn location on.');return}
box.textContent=T('रास्ता ढूँढ रही हूँ…','Finding route…');const gm=()=>linkBtn(box,T('Google Maps पर रास्ता खोलें','Open route in Google Maps'),`https://www.google.com/maps/dir/?api=1&origin=${pos}&destination=${encodeURIComponent(d)}`);
dp=null;try{const g=await get(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&viewbox=${pos[1]-.5},${pos[0]+.5},${pos[1]+.5},${pos[0]-.5}&q=${encodeURIComponent(d)}`);if(!g[0])throw 0;dp=[+g[0].lat,+g[0].lon];
const j=await get(`https://router.project-osrm.org/route/v1/driving/${pos[1]},${pos[0]};${dp[1]},${dp[0]}?alternatives=3&overview=full&geometries=geojson`);
const bad=load('reports',[]),rs=j.routes.map(r=>{const l=r.geometry.coordinates.map(c=>[c[1],c[0]]);return{l,r,bad:bad.filter(p=>l.some(x=>km(x,p)<.15)).length}}).sort((a,b)=>a.bad-b.bad||a.r.duration-b.r.duration);
if(map){lines.forEach(x=>x.remove());lines=[...rs].reverse().map(x=>window.L.polyline(x.l,{color:x==rs[0]?'#0f766e':'#999',weight:6}).addTo(map));lines.push(window.L.marker(dp).addTo(map));map.fitBounds(rs[0].l)}
box.textContent=`${(rs[0].r.distance/1000).toFixed(1)} km, ${Math.round(rs[0].r.duration/60)} min. ${T('असुरक्षित रिपोर्ट','Unsafe reports')}: ${rs[0].bad}. ${T('ये अंदाज़ा है, गारंटी नहीं।','An estimate, not a guarantee.')}`;gm();about().catch(()=>{})}
catch{box.textContent=T('रास्ता नक्शे पर नहीं बन पाया। पूरा पता लिखें या Google Maps खोलें।','Could not draw the route. Type a fuller address or open Google Maps.');gm();dp&&about().catch(()=>{})}};
/* Saheli se poochein */
const QA=[[/blackmail|viral|धमकी|photo leak|फोटो/,'पैसे या और फोटो न भेजें। screenshot रखें, 1930 पर कॉल करें, cybercrime.gov.in पर शिकायत करें।','Do not pay or send more photos. Keep screenshots, call 1930, report on cybercrime.gov.in.'],
[/deepfake|morph|नकली फोटो/,'घबराएँ नहीं। screenshot और link सेव करें, प्लेटफ़ॉर्म पर Report करें, StopNCII.org (18+) और 1930 का इस्तेमाल करें।','Save screenshot and link, report on the platform, use StopNCII.org (18+) and 1930.'],
[/follow|peecha|पीछा/,'घर की तरफ़ अकेले न जाएँ। भीड़ या खुली दुकान में जाएँ, किसी को कॉल करें, 112 मिलाएँ।','Do not walk home alone. Go into a busy place or open shop, call someone, dial 112.'],
[/auto|cab|taxi|ola|uber|driver|ऑटो|ड्राइवर/,'गाड़ी नंबर भेजें, लोकेशन शेयर करें, गलत रास्ता हो तो भीड़ में रुकवाएँ और 112 पर कॉल करें।','Send the vehicle number, share location; if the route is wrong, stop in a busy spot and call 112.'],
[/ghar|husband|pati|maar|घर|पति|मारता/,'घरेलू हिंसा पर 181 महिला हेल्पलाइन पर कॉल करें। खतरा अभी है तो 112।','For violence at home call 181. If in danger now, call 112.'],
[/office|boss|college|teacher|class|ऑफिस|कॉलेज|टीचर/,'तारीख और घटना लिखकर रखें। कॉलेज या ऑफिस की Internal Complaints Committee को लिखित शिकायत दें।','Note dates and incidents. Give a written complaint to the Internal Complaints Committee.'],
[/fir|police|complaint|पुलिस|शिकायत/,'किसी भी थाने में Zero FIR लिखवा सकती हैं। साइबर मामले में 1930 या cybercrime.gov.in।','You can file a Zero FIR at any police station. For cyber cases use 1930.'],
[/fake|profile|account|प्रोफ़ाइल/,'प्रोफ़ाइल का link और screenshot रखें, Report → Pretending to be someone चुनें।','Keep the link and screenshot, then Report → Pretending to be someone.'],
[/otp|upi|bank|fraud|paise|पैसे|ठगी/,'OTP या PIN न बताएँ। पैसे कट गए हों तो तुरंत 1930 और बैंक को कॉल करें।','Never share OTP or PIN. If money is gone, call 1930 and your bank now.'],
[/dar|udaas|sad|tension|anxious|डर|उदास|अकेली/,'ये महसूस करना भारी है, आप अकेली नहीं हैं। किसी अपने से बात करें या Tele-MANAS 14416 पर कॉल करें।','That is heavy, and you are not alone. Talk to someone close or call Tele-MANAS 14416.'],
[/night|raat|रात|अकेले/,'रोशनी वाले रास्ते से जाएँ, trip पहले बताएँ, check-in timer लगाएँ।','Use well-lit roads, share your trip first and set a check-in timer.']];
help=()=>{const q=$('ask').value.toLowerCase(),hit=QA.filter(x=>x[0].test(q)).slice(0,2);$('ans').style.whiteSpace='pre-line';$('ans').textContent=!q?T('सवाल लिखें।','Type a question.'):hit.length?hit.map(x=>T(x[1],x[2])).join('\n\n'):T('ये सवाल मैं समझ नहीं पाई। पीछा, ऑटो, घर, ऑफिस, photo, deepfake, fraud या डर के बारे में पूछें। खतरे में 112।','I did not understand. Ask about being followed, cab, home, office, photos, deepfake, fraud or fear. In danger call 112.')};
/* message / link check */
check=()=>{const t=$('msg').value.trim().toLowerCase(),box=under($('msg').nextElementSibling,'cr');if(!t)return box.textContent=T('मैसेज या link डालें।','Paste a message or link.');
const why=[[/bit\.ly|tinyurl|t\.co\/|goo\.gl|cutt\.ly|rb\.gy/,T('छोटा किया हुआ link','shortened link')],[/http:\/\//,T('असुरक्षित http link','insecure http link')],[/\/\/\d+\.\d+\.\d+\.\d+/,T('नंबर वाला address','IP address link')],[/xn--|\/\/[^\/ ]*@/,T('धोखा देने वाला address','disguised address')],[/\.(apk|xyz|top|click|tk|loan)\b/,T('जोखिम वाली file या domain','risky file or domain')],[/otp|password|kyc|upi|bank/,T('OTP या बैंक की जानकारी','asks OTP or bank details')],[/lottery|prize|free|winner|reward|इनाम/,T('इनाम का लालच','prize bait')],[/urgent|turant|blocked|suspend|तुरंत/,T('जल्दी करने का दबाव','pressure to act fast')],[/viral|dunga|warna|kill|धमकी|वायरल/,T('धमकी','threat')]].filter(x=>x[0].test(t)).map(x=>x[1]);
box.textContent=`${T('जोखिम','Risk')}: ${why.length>1?T('ज़्यादा','high'):why.length?T('मध्यम','medium'):T('कोई साफ़ निशान नहीं','no clear sign')}\n${why.join(', ')}\n${T('ये guidance है, proof नहीं। शक हो तो link न खोलें।','Guidance, not proof. If in doubt do not open it.')}`};
/* photo check aur watermark */
const pinput=document.querySelector('[onchange^="photo"]');
photo=async f=>{if(!f)return;const box=under(pinput,'pr');box.textContent=T('जाँच रही हूँ…','Checking…');
const h=new TextDecoder('latin1').decode(await f.slice(0,300000).arrayBuffer()),tool=h.match(/Photoshop|GIMP|Canva|Picsart|FaceApp|Remini|Snapseed|Midjourney|DALL|Stable Diffusion|c2pa/i)?.[0];
box.textContent=(tool?T(`editing या AI tool का निशान मिला: ${tool}`,`Editing or AI tool trace: ${tool}`):h.includes('Exif')?T('editing tool का निशान नहीं मिला।','No editing tool trace found.'):T('camera की जानकारी नहीं है (forward या screenshot हो सकती है)।','No camera details (may be forwarded or a screenshot).'))+'\n'+T('इससे deepfake पक्का पता नहीं चलता।','This cannot confirm a deepfake.')};
const wm=mk('input');wm.type='file';wm.accept='image/*';const lab=mk('label',T('शेयर करने से पहले फोटो पर watermark लगाएँ','Watermark a photo before sharing'),'box');lab.append(wm);pinput.parentElement.append(lab);
wm.onchange=async()=>{const i=await createImageBitmap(wm.files[0]),c=mk('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);x.font=`${Math.max(20,i.width/18)}px sans-serif`;x.fillStyle='#ffffff66';x.rotate(-.5);for(let y=0;y<i.height*2;y+=i.width/4)x.fillText('Private · Do not forward   Private · Do not forward',-i.width/2,y);
const a=mk('a');a.href=c.toDataURL('image/jpeg',.85);a.download='watermarked.jpg';a.click()};

/* har call mein nayi baat */
const MORE_LINES={
Mummy:[['हेलो बेटा, अभी तक पहुँची नहीं?','सुनो, घर आते हुए दूध लेती आना।','कहाँ पर हो? कोई निशानी बताओ।'],['मैंने तुम्हारी पसंद का खाना बनाया है।','पापा पूछ रहे हैं कितनी देर और लगेगी।','तुम्हारी मौसी आई हुई हैं, जल्दी आओ।','आज बहुत थक गई होगी ना?','भाई को लेने भेज दूँ क्या?'],['अच्छा, फ़ोन चालू रखना।','मैं दरवाज़े पर ही खड़ी हूँ।','पाँच मिनट में फिर पूछूँगी, बताती रहना।']],
Papa:[['बेटा, कहाँ हो अभी?','हाँ, मैं स्कूटर निकाल रहा हूँ।'],['चौराहे पर मेरा दोस्त भी खड़ा है।','लोकेशन मेरे फ़ोन पर आ रही है।','भीड़ वाले रास्ते से आना।','घर पर सब खाने पर इंतज़ार कर रहे हैं।'],['बस वहीं रुको, मैं आ रहा हूँ।','फ़ोन मत काटना।']],
Sister:[['दीदी, कहाँ हो?','अरे सुनो ना, एक बात बतानी है।'],['मम्मी बार बार पूछ रही हैं।','मेरा चार्जर तुम ले गई थी क्या?','रास्ते से कुछ मीठा लाना।','मैं बालकनी से देख रही हूँ।'],['जल्दी आओ, बात करती रहो।','अच्छा, मैं पापा को भेजती हूँ।']],
Brother:[['कहाँ पहुँची?','सुन, मैं बाहर ही हूँ।'],['बाइक में पेट्रोल भरवा लिया है।','मेरे दोस्त भी साथ आ रहे हैं।','लोकेशन देख रहा हूँ तेरी।','पापा ने मुझे भेजा है।'],['वहीं रुक, दो मिनट में आया।','फ़ोन कान पर ही रख।']],
Friend:[['हे, कहाँ गायब हो?','सुन, कल का प्लान याद है ना?'],['मैं तेरे घर के पास ही हूँ।','हम तीनों साथ हैं, तू बता कहाँ आएँ।','आंटी ने तेरे बारे में पूछा।','लोकेशन भेज, अभी आती हूँ।'],['तू बोलती रह, मैं सुन रही हूँ।','रुक, मैं कैब लेकर आती हूँ।']]};
let lastCall='';const pickLines=n=>{const[a,b,c]=MORE_LINES[n],one=x=>x[Math.floor(Math.random()*x.length)];let l;do l=[one(a),...[...b].sort(()=>Math.random()-.5).slice(0,2),one(c)];while(l.join()==lastCall);lastCall=l.join();return l};
const answer1=answer;answer=()=>{const n=who.value.split('|')[0];CALL[n][3]=pickLines(n);answer1()};

/* har baar alag jawab */
const turn={};const pick=(k,a)=>a[(turn[k]=((turn[k]??Math.floor(Math.random()*a.length))+1)%a.length)];
const OPEN=[['मैं आपके साथ हूँ।','I am with you.'],['आपने बताया, ये अच्छा किया।','I am glad you told me.'],['घबराइए मत, एक-एक कदम चलते हैं।','Stay calm, one step at a time.'],['आपकी गलती नहीं है।','This is not your fault.'],['ठीक है, साथ में देखते हैं।','Okay, let us sort this out.']];
const NEXT=[['क्या आप अभी सुरक्षित जगह पर हैं?','Are you somewhere safe right now?'],['किसी एक भरोसेमंद को अभी बता दीजिए।','Tell one trusted person now.'],['ज़रूरत लगे तो SOS दबाइए।','Press SOS if you need to.'],['जो हुआ उसकी तारीख और समय लिख लीजिए।','Note down the date and time.'],['अपना फ़ोन charge रखिए और location on रखिए।','Keep your phone charged and location on.'],['खतरा बढ़े तो तुरंत 112 मिलाइए।','If danger grows, dial 112 at once.']];
help=()=>{const q=$('ask').value.toLowerCase(),out=$('ans'),hit=QA.filter(x=>x[0].test(q)).slice(0,2);out.style.whiteSpace='pre-line';if(!q)return out.textContent=T('सवाल लिखें।','Type a question.');
const o=pick('o',OPEN),n=pick('n',NEXT);const body=hit.length?hit.map(x=>{const s=T(x[1],x[2]).split(/(?<=[।.])\s+/),k=(turn['s'+x[1]]=(turn['s'+x[1]]??-1)+1)%s.length;return[...s.slice(k),...s.slice(0,k)].join(' ')}).join('\n\n'):T('थोड़ा और बताइए: क्या हुआ, कहाँ और कब? खतरे में हैं तो 112।','Tell me a bit more: what happened, where and when? In danger call 112.');
out.textContent=`${T(o[0],o[1])}\n\n${body}\n\n${T(n[0],n[1])}`};

/* ---- phone test ke baad sudhaar ---- */
/* mic aur location: pehle OFF, phir Allow */
if(!load('asked',false)){micOn=locOn=false;save('mic',false);save('loc',false);paint()}
const fresh=G.getCurrentPosition;G.getCurrentPosition=(a,b,c)=>fresh(a,b,{...c,maximumAge:30000});
async function allow(){micOn=locOn=true;save('mic',true);save('loc',true);save('asked',true);paint();try{await locate()}catch{}try{(await navigator.mediaDevices.getUserMedia({audio:true})).getTracks().forEach(t=>t.stop())}catch{say('Mic permission dein.')}}
function askAllow(){if(load('asked',false)||$('perm'))return;const d=mk('div');d.id='perm';d.style.cssText='position:fixed;inset:0;background:#0a3234ee;z-index:1450;padding:30vh 24px;color:#fff;text-align:center';
const y=mk('button',T('Mic और Location Allow करें','Allow mic and location'),'a'),n=mk('button',T('बाद में','Later'));y.onclick=()=>{d.remove();allow()};n.onclick=()=>d.remove();d.append(mk('h2',T('सुरक्षा के लिए अनुमति दें','Allow access for safety')),y,n);document.body.append(d)}
const pick0=window.pickLang;window.pickLang=()=>{pick0();askAllow()};
/* "Saheli bachao": dabao to on, dobara dabao to off */
const vb=document.querySelector('[onclick="voice()"]'),voice0=voice;let off;
const stopVoice=()=>{clearTimeout(off);const r=sr;sr=null;r?.abort();vb.style.outline=''};
voice=()=>{if(sr){stopVoice();return say('सुनना बंद।')}voice0();if(sr){vb.style.outline='4px solid #b91c1c';off=setTimeout(()=>{stopVoice();say('सुनना बंद।')},120000);say('सुन रही हूँ। बंद करने के लिए दोबारा दबाएँ।')}};
/* awaaz ka saboot */
record=async()=>{try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),parts=[],id=topic+'-'+Date.now();rec=new MediaRecorder(s);
rec.ondataavailable=e=>{if(e.data.size){parts.push(e.data);idb('readwrite',st=>st.put(new Blob(parts,{type:rec.mimeType}),id))}};rec.onstop=()=>s.getTracks().forEach(t=>t.stop());rec.start(3000)}catch(e){say('Recording शुरू नहीं हुई: browser settings में mic Allow करें।')}};
const st3=start;start=async()=>{stopVoice();micOn=locOn=true;paint();await st3();if(!quiet&&active)save('live',{topic,link,at:Date.now()})};
const stop3=stopSOS;stopSOS=()=>{stop3();const t=setInterval(()=>{if($('pb'))return;clearInterval(t);if(!active){localStorage.removeItem('live');$('ab')?.remove()}},300)};
/* WhatsApp/SMS se wapas aane par app wahi rahe */
document.addEventListener('click',e=>{if(e.target.closest('a[href^="https://wa.me"],a[href^="sms:"],a[href^="mailto:"],a[href^="tel:"],a[href*="google.com/maps"]'))save('away',Date.now());const a=e.target.closest('a[href^="sms:"]');if(a)a.removeAttribute('target')},true);
document.querySelector('nav button:nth-child(5)').addEventListener('click',()=>localStorage.removeItem('away'));
if(!location.hash&&Date.now()-load('away',0)<600000){$('calc').style.display='none';document.title='Saheli AI';const l=load('live',null);
if(l&&Date.now()-l.at<3600000){active=true;topic=l.topic;link=l.link||'';if(link)crypto.subtle.importKey('raw',unb(link.split('.').pop()),'AES-GCM',false,['encrypt']).then(k=>{key=k;push()});watch=G.watchPosition(p=>{pos=[p.coords.latitude,p.coords.longitude];push()});locate().then(alertBox).catch(alertBox);record();say('SOS chalu')}}
/* samay par pahunchne par contacts ko location */
let trip=false;const check1=checkin;checkin=()=>{trip=true;check1()};
async function arrived(){clearTimeout(timer);timer=0;trip=false;try{await locate()}catch{}tab('home');links(`Main surakshit pahunch gayi hoon. Location: ${gmap()}`);say('पहुँच गई। अपने लोगों को बताने के लिए नीचे बटन दबाएँ।')}
document.querySelector('[onclick^="clearTimeout"]').onclick=arrived;
setInterval(()=>{if(trip&&!timer)trip=false;if(trip&&dp)locate().then(p=>{if(km(p,dp)<.15)arrived()}).catch(()=>{})},15000);
/* phone jaisa call screen, asli awaaz */
const ringBox=$('ring');ringBox.innerHTML='<p>mobile</p><div id="av"></div><h1></h1><p id="rs"></p><div id="cb"><button class="r" onclick="hang()">Decline</button><button id="ac" onclick="answer()">Accept</button></div>';
const css=mk('style','#ring{background:linear-gradient(#27323a,#0b0f12);padding:8vh 24px;height:100dvh}#av{width:130px;height:130px;border-radius:50%;background:#5b6b75;margin:24px auto;font-size:4rem;line-height:130px}#cb{position:absolute;left:24px;right:24px;bottom:8vh;display:flex;justify-content:space-around}#cb button{width:84px;height:84px;border-radius:50%}#ac{background:#16a34a}');document.head.append(css);
let clock,clip;const ring1=ring;ring=()=>{ring1();$('ac').style.display='';const n=ringBox.querySelector('h1').textContent;$('av').textContent=n[0];$('rs').textContent='Incoming call…'};
document.querySelector('.grid [onclick^="setTimeout"]').addEventListener('click',()=>document.documentElement.requestFullscreen?.().catch(()=>{}));
const ans1=answer;answer=()=>{$('ac').style.display='none';let s=0;clearInterval(clock);const saved=load('voice:'+who.value,null);if(saved){clearInterval(bell);clip=new Audio(saved);clip.play()}else ans1();clock=setInterval(()=>{s++;$('rs').textContent=`${String(s/60|0).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`},1000)};
const hang1=hang;hang=()=>{clearInterval(clock);clip?.pause();hang1();if(document.fullscreenElement)document.exitFullscreen()};
const vbtn=mk('button','अपने घरवाले की असली आवाज़ record करें');who.after(vbtn);let vr;
vbtn.onclick=async()=>{if(vr)return vr.stop();try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),c=[],k='voice:'+who.value;vr=new MediaRecorder(s);vr.ondataavailable=e=>c.push(e.data);
vr.onstop=()=>{s.getTracks().forEach(t=>t.stop());const f=new FileReader();f.onload=()=>{try{save(k,f.result);say('आवाज़ सेव हो गई।')}catch{say('Recording बहुत लंबी है।')}};f.readAsDataURL(new Blob(c,{type:vr.mimeType}));vr=null;vbtn.textContent='अपने घरवाले की असली आवाज़ record करें'};vr.start();vbtn.textContent='Recording… रोकने के लिए दबाएँ';setTimeout(()=>vr?.stop(),45000)}catch{say('Mic permission dein.')}};
/* safe route: backup services */
const get0=get;get=async(u,o)=>{try{const j=await get0(u,o);if(u.includes('nominatim')&&!j[0])throw 0;return j}catch(e){
if(u.includes('nominatim')){const q=new URL(u).searchParams.get('q'),j=await get0(`https://photon.komoot.io/api/?limit=1&lat=${pos[0]}&lon=${pos[1]}&q=${encodeURIComponent(q)}`),c=j.features[0]?.geometry.coordinates;return c?[{lat:c[1],lon:c[0]}]:[]}
if(u.includes('router.project-osrm'))return get0(u.replace('router.project-osrm.org/route/v1/driving','routing.openstreetmap.de/routed-car/route/v1/driving'));throw e}};

/* ---- email, Gemini AI, language ---- */
/* har user apne email khud daale: sirf uske phone mein save */
const em=mk('input');em.type='text';em.id='emails';em.placeholder='SOS email (comma se 3 tak)';em.value=load('emails','');$('ev').after(em);
em.onchange=()=>{save('emails',em.value.trim());say('Email save ho gaya.')};
async function mail(type){const to=load('emails','');if(!to||practice())return;if(!MAIL_URL)return say('Email setup baaki hai.');
const q=new URLSearchParams({to,type});if(type=='sos'&&link&&shared===topic)q.set('v',link.split('#v=')[1]);else if(pos){q.set('lat',pos[0]);q.set('lng',pos[1])}
try{await fetch(MAIL_URL+'?'+q,{mode:'no-cors'});quiet||say('Email bhejne ki request gayi.')}catch{quiet||say('Email nahi gaya, SMS bhejein.')}}
const st5=start;start=async()=>{await st5();mail('sos')};
const l3=links;links=t=>{l3(t);if(t.includes('pahunch gayi'))mail('safe');else if(t.startsWith('Battery'))mail('battery')};
/* Gemini: Worker ke through, fail ho to purana jawab */
async function ai(type,text){if(!AI_URL||!navigator.onLine)return null;try{const r=await fetch(AI_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type,text,lang:$('lang').value}),signal:AbortSignal.timeout(type=='translate'?30000:10000)});return r.ok?(await r.json()).answer:null}catch{return null}}
const help1=help,check1b=check;
let asked=0;help=async()=>{const q=$('ask').value.trim(),n=++asked;help1();if(!q||!AI_URL)return;const out=$('ans'),base=out.textContent;out.textContent=base+'\n\n'+T('AI से पूछ रही हूँ…','Asking AI…');const a=await ai('help',q);if(n==asked)out.textContent=a||base+'\n\n'+T('AI से जवाब नहीं मिला। ऊपर वाला जवाब देखें।','No AI reply. Use the answer above.')};
check=async()=>{check1b();const q=$('msg').value.trim();if(!q)return;const a=await ai('check',q);if(a)$('cr').textContent+='\n\nAI: '+a};
/* bache hue text */
TR.push(...`Mummy / मम्मी|Mummy|मम्मी
Papa / पापा|Papa|पापा
Sister / दीदी|Sister|दीदी
Brother / भैया|Brother|भैया
Friend / दोस्त|Friend|दोस्त
अपने घरवाले की असली आवाज़ record करें|Record a family member's real voice|अपने घरवाले की असली आवाज़ रिकॉर्ड करें
शेयर करने से पहले फोटो पर watermark लगाएँ|Watermark a photo before sharing|शेयर करने से पहले फोटो पर वॉटरमार्क लगाएँ
Recording… रोकने के लिए दबाएँ|Recording… press to stop|रिकॉर्डिंग… रोकने के लिए दबाएँ
आवाज़ सेव हो गई।|Voice saved.
Recording बहुत लंबी है।|Recording is too long.|रिकॉर्डिंग बहुत लंबी है।
Recording शुरू नहीं हुई: browser settings में mic Allow करें।|Recording did not start: allow mic in browser settings.|रिकॉर्डिंग शुरू नहीं हुई: ब्राउज़र सेटिंग में माइक की अनुमति दें।
सुनना बंद।|Stopped listening.
सुन रही हूँ। बंद करने के लिए दोबारा दबाएँ।|Listening. Press again to stop.
पहुँच गई। अपने लोगों को बताने के लिए नीचे बटन दबाएँ।|You reached. Press a button below to tell your people.
Accept|Accept|उठाएँ
Decline|Decline|काटें
Lock|Lock|लॉक
mobile|mobile|मोबाइल
गुप्त PIN (default 1234)|Secret PIN (default 1234)|गुप्त PIN (पहले से 1234)
दबाव वाला PIN (default 9999)|Duress PIN (default 9999)|दबाव वाला PIN (पहले से 9999)
अपने-आप अलर्ट: contacts "ntfy" app में ये चैनल subscribe करें:|Auto alert: contacts subscribe to this channel in the "ntfy" app:|अपने-आप अलर्ट: आपके संपर्क "ntfy" ऐप में ये चैनल जोड़ें:
SOS email (comma se 3 tak)|SOS emails (up to 3, comma separated)|SOS ईमेल (3 तक, कॉमा लगाकर)
Email save ho gaya.|Email saved.|ईमेल सेव हो गया।
Email setup baaki hai.|Email setup is pending.|ईमेल सेटअप बाकी है।
Email bhejne ki request gayi.|Email request sent.|ईमेल भेजने का अनुरोध गया।
Email nahi gaya, SMS bhejein.|Email failed, send SMS.|ईमेल नहीं गया, SMS भेजें।`.split('\n').map(l=>{const[a,en,hi]=l.split('|');return[a,en,hi||a]}));TR.sort((x,y)=>y[0].length-x[0].length);
/* baaki bhashayein: Gemini se ek baar translate, phir phone mein save */
const OWN=['Hinglish','English','हिन्दी'];let wait;
function other(){const h=$('lang').value;if(OWN.includes(h))return;const dict=load('i18n:'+h,{}),miss=new Set;
const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.data.trim();if(!/[A-Za-z]{3}/.test(t)||/SCRIPT|STYLE|TEXTAREA|SELECT|OPTION/.test(n.parentNode.tagName)||n.parentNode.closest('#st,#ch,#calc'))continue;if(dict[t])n.data=n.data.replace(t,dict[t]);else miss.add(t)}
if(!miss.size||!AI_URL)return;clearTimeout(wait);wait=setTimeout(async()=>{const list=[...miss].slice(0,120),a=await ai('translate',JSON.stringify(list));try{const out=JSON.parse(a);if(out.length!=list.length)return;list.forEach((s,i)=>dict[s]=out[i]);save('i18n:'+h,dict);if($('lang').value==h)other()}catch{}},600)}
$('lang').addEventListener('change',other);new MutationObserver(other).observe(document.body,{childList:true,subtree:true});
tr(document.body);other();

/* ===== FIXES v17 ===== */
async function over(q){for(const u of['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){try{return await get(u,{method:'POST',body:new URLSearchParams({data:q})})}catch{}}throw 0}
/* 1. pehle language, uske baad permission popup usi language mein */
window.pickLang=()=>{if(load('picked',false))return askAllow();pick0();$('perm')?.remove();$('pl')?.querySelectorAll('button').forEach(b=>b.addEventListener('click',askAllow))};
/* 2. har status message screen par neeche bhi dikhe */
const toast=mk('div');toast.style.cssText='position:fixed;left:12px;right:12px;bottom:96px;z-index:6000;background:#0a3234;color:#fff;border:2px solid #f59e0b;border-radius:14px;padding:12px;display:none;pointer-events:none;white-space:pre-line';document.body.append(toast);let tt;
new MutationObserver(()=>setTimeout(()=>{if($('calc').style.display!='none')return;toast.textContent=$('st').textContent;toast.style.display='block';clearTimeout(tt);tt=setTimeout(()=>toast.style.display='none',4000)},50)).observe($('st'),{childList:true});
/* 4. low battery: 20% par, aur screen par status */
const bat=mk('p','','box');$('send').before(bat);
if(!navigator.getBattery)bat.textContent=T('इस फोन/ब्राउज़र में battery alert नहीं चलता।','Battery alert does not work on this phone/browser.');
else navigator.getBattery().then(b=>{let sent=false;const f=async()=>{const p=Math.round(b.level*100);bat.textContent=`Battery ${p}% · `+T('20% या कम पर अलर्ट (ऐप खुली रखें)','alert at 20% or less (keep app open)');
if(p>25)sent=false;if(sent||p>20||b.charging)return;sent=true;try{await locate()}catch{}links(`Battery ${p}% hai. Meri location: ${gmap()}`)};
b.onlevelchange=f;b.onchargingchange=f;$('lang').addEventListener('change',f);f()});
/* 5. contacts save hue ya nahi, saaf dikhe */
const cinfo=mk('p','','box');document.querySelector('[onclick="saveSet()"]').after(cinfo);
const paintC=()=>cinfo.textContent=nums().length?T('सेव contacts: ','Saved contacts: ')+nums().join(', '):T('अभी कोई contact सेव नहीं है।','No contact saved yet.');
const save0=saveSet;saveSet=()=>{save0();paintC()};$('lang').addEventListener('change',paintC);paintC();

/* 6. SMS (bina internet) aur uske neeche ntfy ki jankari */
const smsBox=mk('div','','box'),smsA=mk('a'),smsBtn=mk('button','','a');smsA.href='sms:';smsA.append(smsBtn);smsBox.append(smsA);cinfo.after(smsBox);$('ch').parentElement.style.display='none';
const paintSms=()=>{smsBtn.textContent=T('SMS से location भेजें (बिना internet)','Send location by SMS (no internet)')};
smsA.addEventListener('click',e=>{if(practice()||!nums().length){e.preventDefault();return say(practice()?T('अभ्यास मोड: SMS नहीं जाएगा।','Practice mode: no SMS.'):T('पहले Settings में contact save करें।','Save a contact in Settings first.'))}
smsA.href=`sms:${nums()}?body=${encodeURIComponent(`SOS! Mujhe madad chahiye. Location: ${gmap()}`)}`;if(!pos)locate().catch(()=>{})});
$('sos').addEventListener('click',()=>locate().catch(()=>{}));if(locOn)locate().catch(()=>{});
$('lang').addEventListener('change',paintSms);paintSms();

/* 7. SOS dabate hi poochho: kahan bhejna hai */
alertBox=()=>{$('ab')?.remove();const d=mk('div');d.id='ab';d.style.cssText='position:fixed;left:12px;right:12px;bottom:90px;z-index:1400;background:#fff;color:#0a3234;border:3px solid #b91c1c;border-radius:18px;padding:14px;max-height:70vh;overflow:auto';
d.append(mk('b',T('Location कहाँ भेजनी है?','Where do you want to send your location?')));
const msg=()=>`SOS! Mujhe madad chahiye. ${active?where():'Location: '+gmap()}`;
const opt=(text,url)=>{const a=mk('a');a.href=url();a.target='_blank';a.append(mk('button',text,'a'));a.addEventListener('click',()=>a.href=url());d.append(a)};
if(practice())d.append(mk('p',T('अभ्यास मोड: संदेश नहीं जाएगा।','Practice mode: nothing will be sent.')));
else{nums().forEach(n=>{opt('WhatsApp · '+n,()=>`https://wa.me/91${n}?text=${encodeURIComponent(msg())}`);opt('SMS · '+n,()=>`sms:${n}?body=${encodeURIComponent(msg())}`)});
if(nums().length>1)opt(T('SMS · सभी contacts','SMS · all contacts'),()=>`sms:${nums()}?body=${encodeURIComponent(msg())}`);
opt(T('WhatsApp · किसी और को चुनें','WhatsApp · choose someone else'),()=>`https://wa.me/?text=${encodeURIComponent(msg())}`);
if(!nums().length)opt(T('SMS · number खुद चुनें','SMS · choose number'),()=>`sms:?body=${encodeURIComponent(msg())}`)}
if(!practice()){opt(T('Email भेजें','Send email'),()=>`mailto:${load('emails','').replace(/\s/g,'')}?subject=${encodeURIComponent('SOS - Saheli AI')}&body=${encodeURIComponent(msg())}`);
if(load('emails','')&&MAIL_URL)d.append(mk('p',T('SOS चालू होते ही सेव email पर अपने-आप भी अनुरोध जाता है (internet चाहिए)।','When SOS starts, an email request is also sent automatically to saved addresses (needs internet).')))}
const x=mk('button',T('बंद करें','Close'));x.onclick=()=>d.remove();d.append(x);document.body.append(d)};
sos=()=>{if(!active){link='';start()}if(!quiet){alertBox();locate().catch(()=>{})}};

/* 8. raasta: chhote naam se bhi dhoondo, aur batao kaunsi jagah mili */
async function find(text){const w=text.split(/[\s,]+/).filter(Boolean),tries=[...new Set([text,w.slice(0,2).join(' '),w[0]])];let reached=false;
for(const q of tries){const e=encodeURIComponent(q);
try{const j=await get0(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&viewbox=${pos[1]-.5},${pos[0]+.5},${pos[1]+.5},${pos[0]-.5}&q=${e}`);reached=true;if(j[0])return{p:[+j[0].lat,+j[0].lon],name:j[0].display_name,part:q!=text&&q}}catch{}
try{const j=await get0(`https://photon.komoot.io/api/?limit=1&lat=${pos[0]}&lon=${pos[1]}&q=${e}`),f=j.features[0];reached=true;if(f&&f.properties.countrycode=='IN'){const c=f.geometry.coordinates,x=f.properties;return{p:[c[1],c[0]],name:[x.name,x.city,x.state].filter(Boolean).join(', '),part:q!=text&&q}}}catch{}
await new Promise(o=>setTimeout(o,1100))}
if(!reached)throw 0;return null}
route=async()=>{if(!map)initMap();const d=$('dest').value.trim(),box=under($('dest'),'rt');dp=null;if(!d)return box.textContent=T('पहले जगह लिखें।','Type a place first.');
try{await locate()}catch{box.textContent=T('लोकेशन on करें।','Turn location on.');return}
box.textContent=T('जगह ढूँढ रही हूँ…','Finding the place…');
const gm=()=>linkBtn(box,T('Google Maps पर रास्ता खोलें','Open route in Google Maps'),`https://www.google.com/maps/dir/?api=1&origin=${pos}&destination=${encodeURIComponent(d)}`);
const fail=m=>{box.textContent=m;info.textContent=m;gm()};let f;
try{f=await find(d)}catch{return fail(T('internet धीमा है, जगह नहीं ढूँढ पाई। दोबारा दबाएँ।','Slow internet, could not search. Press again.'))}
if(!f)return fail(T('ये जगह नक्शे पर नहीं मिली। शहर का नाम भी लिखें।','Place not found on the map. Add the city name.'));
dp=f.p;const found=T('मिली जगह: ','Found: ')+f.name+(f.part?'\n'+T(`ध्यान दें: सिर्फ़ "${f.part}" से मिली है, जाँच लें।`,`Check this: matched only "${f.part}".`):'');
box.textContent=found+'\n'+T('रास्ता बना रही हूँ…','Drawing route…');about().catch(()=>{});
try{const j=await get(`https://router.project-osrm.org/route/v1/driving/${pos[1]},${pos[0]};${dp[1]},${dp[0]}?alternatives=3&overview=full&geometries=geojson`);
const bad=load('reports',[]),rs=j.routes.map(r=>{const l=r.geometry.coordinates.map(c=>[c[1],c[0]]);return{l,r,bad:bad.filter(p=>l.some(x=>km(x,p)<.15)).length}}).sort((a,b)=>a.bad-b.bad||a.r.duration-b.r.duration);
if(map){lines.forEach(x=>x.remove());lines=[...rs].reverse().map(x=>window.L.polyline(x.l,{color:x==rs[0]?'#0f766e':'#999',weight:6}).addTo(map));lines.push(window.L.marker(dp).addTo(map));map.fitBounds(rs[0].l)}
box.textContent=`${found}\n${(rs[0].r.distance/1000).toFixed(1)} km, ${Math.round(rs[0].r.duration/60)} min. ${T('असुरक्षित रिपोर्ट','Unsafe reports')}: ${rs[0].bad}. ${T('ये अंदाज़ा है, गारंटी नहीं।','An estimate, not a guarantee.')}`;gm()}
catch{box.textContent=found+'\n'+T('रास्ता नहीं बन पाया, Google Maps खोलें।','Could not draw the route, open Google Maps.');gm()}};
/* 9. paas ki madad: Overpass fail ho to backup, aur khali list ki wajah */
places=async()=>{if(!map)initMap();const box=under($('dest').previousElementSibling?.previousElementSibling||$('map'),'near');try{await locate()}catch{box.textContent=T('लोकेशन on करें।','Turn location on.');return}
box.textContent=T('ढूँढ रही हूँ…','Searching…');
let el=null;try{el=(await over(`[out:json][timeout:10];(nwr(around:3000,${pos})[amenity~"^(police|hospital|pharmacy)$"];nwr(around:1000,${pos})[shop~"convenience|supermarket|chemist|general"];);out center 60;`)).elements}catch{}
const kinds=[['police',T('पुलिस','Police'),'police station','amenity:police'],['hospital',T('अस्पताल','Hospital'),'hospital','amenity:hospital'],['pharmacy',T('दुकान / मेडिकल','Shop / pharmacy'),'open shops','amenity:pharmacy']];
const out=[];for(const[k,title,query,tag]of kinds){let list=null;
if(el)list=el.filter(e=>k=='pharmacy'?e.tags.shop||e.tags.amenity==k:e.tags.amenity==k).map(e=>{const c=e.center||e;return{name:e.tags.name,p:[c.lat,c.lon]}});
else try{list=(await get0(`https://photon.komoot.io/api/?q=${k}&osm_tag=${tag}&lat=${pos[0]}&lon=${pos[1]}&limit=5`)).features.map(f=>({name:f.properties.name,p:[f.geometry.coordinates[1],f.geometry.coordinates[0]]}))}catch{}
out.push([title,query,list&&list.map(x=>({...x,d:km(pos,x.p)})).filter(x=>x.d<10).sort((a,b)=>a.d-b.d).slice(0,3)])}
box.textContent='';for(const[title,query,list]of out){box.append(mk('h3',title));
if(!list)box.append(mk('p',T('internet धीमा है, list नहीं आई।','Slow internet, list did not load.')));else if(!list.length)box.append(mk('p',T('नक्शे के data में पास कोई नहीं मिली।','None found nearby in map data.')));
else list.forEach(x=>{linkBtn(box,`${x.name||title} · ${x.d.toFixed(1)} km`,`https://www.google.com/maps/dir/?api=1&destination=${x.p}`);if(map)pin(x.p,x.name||title)});
linkBtn(box,T('Google Maps पर देखें','See on Google Maps'),`https://www.google.com/maps/search/${encodeURIComponent(query)}/@${pos},15z`)}};

/* live location: har 25 second, aur SOS band hone par server se hatao */
setInterval(()=>{if(active)push();else if(shared){const id=shared;shared='';relay({type:'loc',id,data:''}).catch(()=>{shared=id})}},25000);

/* 10. Ask Saheli: ek hi jawab (AI, aur AI na mile to tay jawab) */
let askNo=0;help=async()=>{const q=$('ask').value.trim(),n=++askNo,out=$('ans');out.style.whiteSpace='pre-line';if(!q||!AI_URL||!navigator.onLine)return help1();
out.textContent=T('सोच रही हूँ…','Thinking…');const a=await ai('help',q);if(n!=askNo)return;a?out.textContent=a:help1()};
/* 11. manzil: paas wali jagah pehle, door wali ho to user se poochho */
async function candidates(text){const w=text.split(/[\s,]+/).filter(Boolean),tries=[...new Set([text,w.slice(0,2).join(' '),w[0]])],all=[];let reached=false;
const vb=`${pos[1]-.4},${pos[0]+.4},${pos[1]+.4},${pos[0]-.4}`;
for(const q of tries){const e=encodeURIComponent(q);
const r=await Promise.allSettled([get0(`https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&viewbox=${vb}&q=${e}`),get0(`https://photon.komoot.io/api/?limit=5&lat=${pos[0]}&lon=${pos[1]}&q=${e}`)]);
if(r[0].status=='fulfilled'){reached=true;r[0].value.forEach(x=>all.push({p:[+x.lat,+x.lon],name:x.display_name.split(',').slice(0,3).join(','),q}))}
if(r[1].status=='fulfilled'){reached=true;r[1].value.features.forEach(f=>{const c=f.geometry.coordinates,x=f.properties;if(x.countrycode=='IN')all.push({p:[c[1],c[0]],name:[x.name,x.city||x.county,x.state].filter(Boolean).join(', '),q})})}
if(all.some(x=>km(pos,x.p)<40))break;await new Promise(o=>setTimeout(o,1100))}
if(!reached)throw 0;
return all.map(x=>({...x,d:km(pos,x.p)})).sort((a,b)=>a.d-b.d).filter((x,i,a)=>a.findIndex(y=>km(x.p,y.p)<.3)==i).slice(0,4)}
const gmRoute=(box,d)=>linkBtn(box,T('Google Maps पर रास्ता खोलें','Open route in Google Maps'),`https://www.google.com/maps/dir/?api=1&origin=${pos}&destination=${encodeURIComponent(d)}`);
async function draw(c,list,d){const box=$('rt');dp=c.p;const head=`${T('मिली जगह: ','Found: ')}${c.name} (${c.d.toFixed(1)} km)`;box.textContent=head+'\n'+T('रास्ता बना रही हूँ…','Drawing route…');about().catch(()=>{});
const others=()=>{gmRoute(box,d);list.filter(x=>x!==c).forEach(x=>{const b=mk('button',`${T('ये नहीं? ','Not this? ')}${x.name} (${x.d.toFixed(1)} km)`);b.onclick=()=>draw(x,list,d);box.append(b)})};
try{const j=await get(`https://router.project-osrm.org/route/v1/driving/${pos[1]},${pos[0]};${dp[1]},${dp[0]}?alternatives=3&overview=full&geometries=geojson`);
const bad=load('reports',[]),rs=j.routes.map(r=>{const l=r.geometry.coordinates.map(x=>[x[1],x[0]]);return{l,r,bad:bad.filter(p=>l.some(x=>km(x,p)<.15)).length}}).sort((a,b)=>a.bad-b.bad||a.r.duration-b.r.duration);
if(map){lines.forEach(x=>x.remove());lines=[...rs].reverse().map(x=>window.L.polyline(x.l,{color:x==rs[0]?'#0f766e':'#999',weight:6}).addTo(map));lines.push(window.L.marker(dp).addTo(map));map.fitBounds(rs[0].l)}
box.textContent=`${head}\n${(rs[0].r.distance/1000).toFixed(1)} km, ${Math.round(rs[0].r.duration/60)} min. ${T('असुरक्षित रिपोर्ट','Unsafe reports')}: ${rs[0].bad}. ${T('ये अंदाज़ा है।','This is an estimate.')}`}
catch{box.textContent=head+'\n'+T('रास्ता नहीं बन पाया, Google Maps खोलें।','Could not draw the route, open Google Maps.')}others()}
route=async()=>{if(!map)initMap();const d=$('dest').value.trim(),box=under($('dest'),'rt');dp=null;if(!d)return box.textContent=T('पहले जगह लिखें।','Type a place first.');
try{await locate()}catch{box.textContent=T('लोकेशन on करें।','Turn location on.');return}
box.textContent=T('जगह ढूँढ रही हूँ…','Finding the place…');lines.forEach(x=>x.remove());lines=[];let list=[];
try{list=await candidates(d)}catch{box.textContent=T('internet धीमा है। दोबारा दबाएँ।','Slow internet. Press again.');return gmRoute(box,d)}
if(list[0]&&list[0].d<60)return draw(list[0],list,d);
box.textContent=T('पास में ये जगह नक्शे पर पक्की नहीं मिली। Google Maps खोलें, या नीचे से सही जगह चुनें।','No sure match nearby. Open Google Maps, or pick the right place below.');gmRoute(box,d);
list.forEach(x=>{const b=mk('button',`${x.name} (${x.d.toFixed(0)} km)`);b.onclick=()=>draw(x,list,d);box.append(b)})};
/* 12. paas ki madad: turant buttons, phir list (jo service pehle jawab de) */
let nearNo=0;places=async()=>{if(!map)initMap();const n=++nearNo,box=under($('dest').previousElementSibling?.previousElementSibling||$('map'),'near');
try{await locate()}catch{box.textContent=T('लोकेशन on करें।','Turn location on.');return}
const kinds=[['police',T('पुलिस','Police'),'police station','amenity:police'],['hospital',T('अस्पताल','Hospital'),'hospital','amenity:hospital'],['pharmacy',T('दुकान / मेडिकल','Shop / pharmacy'),'open shops','amenity:pharmacy']];
const found={};let done=false;const paint=()=>{if(n!=nearNo)return;box.textContent='';kinds.forEach(([k,title,query])=>{box.append(mk('h3',title));
linkBtn(box,T('Google Maps पर तुरंत देखें','Open in Google Maps now'),`https://www.google.com/maps/search/${encodeURIComponent(query)}/@${pos},15z`);
const l=found[k];if(!l)return box.append(mk('p',done?T('list नहीं आई, ऊपर वाला बटन दबाएँ।','List did not load, use the button above.'):T('list आ रही है…','Loading list…')));
l.map(x=>({...x,d:km(pos,x.p)})).filter(x=>x.d<10).sort((a,b)=>a.d-b.d).slice(0,3).forEach(x=>linkBtn(box,`${x.name||title} · ${x.d.toFixed(1)} km`,`https://www.google.com/maps/dir/?api=1&destination=${x.p}`))})};paint();
const quick=Promise.allSettled(kinds.map(async([k,,,tag])=>{const j=await get0(`https://photon.komoot.io/api/?q=${k}&osm_tag=${tag}&lat=${pos[0]}&lon=${pos[1]}&limit=8`);if(!found[k]){found[k]=j.features.map(f=>({name:f.properties.name,p:[f.geometry.coordinates[1],f.geometry.coordinates[0]]}));paint()}}));
const body=new URLSearchParams({data:`[out:json][timeout:8];nwr(around:3000,${pos})[amenity~"^(police|hospital|pharmacy)$"];out center 60;`});
const full=Promise.any(['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'].map(u=>get0(u,{method:'POST',body}))).then(j=>{kinds.forEach(([k])=>{const l=j.elements.filter(e=>e.tags.amenity==k).map(e=>{const c=e.center||e;return{name:e.tags.name,p:[c.lat,c.lon]}});if(l.length)found[k]=l});paint()}).catch(()=>{});
await Promise.allSettled([quick,full]);done=true;paint()};
