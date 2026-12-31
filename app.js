'use strict';
{
/* ---------- constants ---------- */
const KEY='my2027',COLORS=[['#faf0cd','#3f3318'],['#dcebdc','#1f3a2d'],['#e3ddf3','#2f2850']];
const SW=[['Raspberry','#d9718c'],['Blush','#ffb3cc'],['Coral','#ff8066'],['Tangerine','#ef873a'],['Butter','#ffd95c'],['Gold','#d99a12'],['Lime','#b5d44b'],['Mint','#8fdcb4'],['Green','#3fa077'],['Teal','#1f8a94'],['Sky','#86cdf2'],['Blue','#3d8bd0'],['Navy','#27408b'],['Lavender','#bba6f2'],['Purple','#8a62d3'],['Plum','#7d2a5e'],['White','#ffffff'],['Gray','#7b8794']];
const PC=['#dd8a9c','#86aacb','#e6bf6a','#8fb79b','#a895cf','#e0a27c','#a3a8b0'];
const MO=['January','February','March','April','May','June','July','August','September','October','November','December'];
const PARTS=['Wake up','Today','Bedtime'],TITLES=['Wake up','Sometime<br>today','Bedtime'];
const ZONES=[['','Same as mine'],['America/New_York','Eastern'],['America/Chicago','Central'],['America/Denver','Mountain'],['America/Phoenix','Arizona'],['America/Los_Angeles','Pacific']];
const P=[0,[25,5],[50,10]],DAYMS=864e5;
const blank=()=>({v:1,uid:100,habits:[[],[],[]],todos:[],classes:[],friends:[],groups:[],family:[],
  cats:[{id:'c1',t:'Study',cls:1,eff:1},{id:'c2',t:'Family call',fam:1},{id:'c3',t:'Just social'},{id:'c4',t:'Workout'},{id:'c5',t:'Meal'},{id:'c6',t:'Creating'},{id:'c7',t:'Rest'}],
  goals:[],books:[],res:[],events:[],lines:[],
  filters:[{id:'m0',t:'Family call',from:['calls']},{id:'m1',t:'Workout',from:['c:c4']}],
  cards:[{id:'n0',t:'Habits',s:'finished this week',m:'habits',from:[],wide:1},{id:'n1',t:'Family',s:'calls this week',m:'count',from:['calls']},{id:'n2',t:'Friends',s:'together this week',m:'social',from:[]},{id:'n3',t:'Focus',s:'of real focus this week',m:'focus',from:[],wide:1},{id:'n4',t:'Health',s:'workouts this week',m:'count',from:['c:c4']},{id:'n5',t:'Reading',s:'books finished this year',m:'books',from:[]}],days:{},calls:[],log:[],thoughts:[],col:{}});

/* ---------- helpers ---------- */
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"'`]/g,c=>'&#'+c.charCodeAt(0)+';');
const pad=n=>String(n).padStart(2,'0'),key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const ymd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)},add=(s,n)=>{const d=ymd(s);d.setDate(d.getDate()+n);return key(d)};
const between=(a,b)=>Math.round((ymd(b)-ymd(a))/DAYMS);
// A day runs until 4 am, so a late bedtime still counts for the night it belongs to.
const dayOf=t=>key(new Date(t-4*36e5)),td=()=>dayOf(Date.now()),cal=()=>key(new Date()),gap=s=>between(cal(),s);
const monday=s=>add(s,-((ymd(s).getDay()+6)%7));
const hm=m=>m<60?Math.round(m)+'m':(Math.round(m/6)/10)+'h',pl=(n,w)=>n+' '+w+(n===1?'':'s');
const nowPart=()=>{const h=new Date().getHours();return h<4||h>=21?2:h<11?0:1};
const isApp=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;

/* ---------- state ---------- */
let S=null,T={cat:'',sub:'',who:['Alone'],mode:0,start:null,eff:80,manual:null,on:null,ph:'',draft:''};
let quick=false,tab='now',when=nowPart(),editing=false,backup=false,incoming=null,hereAnyway=false,pick=null,card=null,ed=null,open=null,pv=0,mf=0,mb=0,rg=0,prev=null,tm,seen=td(),formDays=null,formFrom=null;
const LISTS=['todos','classes','friends','groups','family','cats','goals','books','res','events','lines','filters','cards','calls','log','thoughts'];
const DATE=/^\d{4}-\d\d-\d\d$/;
function clean(o){ // accepts a setup or backup file, throws if it is something else
  if(!o||typeof o!=='object'||o.app!=='my2027'||!o.data||typeof o.data!=='object')throw Error('not ours');
  const d={...blank(),...o.data};
  if(!Array.isArray(d.habits)||d.habits.length!==3||!d.habits.every(Array.isArray))throw Error('habits');
  for(const k of LISTS){if(!Array.isArray(d[k])||d[k].some(x=>!x||typeof x!=='object'))throw Error(k)}
  for(const k of['days','col'])if(!d[k]||typeof d[k]!=='object'||Array.isArray(d[k]))throw Error(k);
  if(d.log.some(x=>!DATE.test(x.on)||!(x.min>=0)||!Array.isArray(x.who))||d.calls.some(x=>!DATE.test(x.on))||d.events.some(x=>!DATE.test(x.on))||d.thoughts.some(x=>!DATE.test(x.on)||typeof x.t!=='string')||d.goals.some(x=>!Array.isArray(x.steps))||[...d.lines,...d.filters,...d.cards].some(x=>!Array.isArray(x.from)))throw Error('entries');
  for(const k in d.days)if(!DATE.test(k)||!Array.isArray(d.days[k].d))throw Error('days');else d.days[k]={d:d.days[k].d,s:Array.isArray(d.days[k].s)?d.days[k].s:[],n:+d.days[k].n||0};
  for(const k in d.col)if(!/^#[0-9a-f]{6}$/i.test(d.col[k]))delete d.col[k];
  d.filters.forEach((x,i)=>x.id=x.id||'m'+i);d.cards.forEach((x,i)=>x.id=x.id||'n'+i);
  d.uid=Math.max(+d.uid||0,100);return d}
let broken=false;
try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);S=clean(o);if(o.T)T={...T,...o.T}}}catch(e){broken=true}
const pack=t=>JSON.stringify({app:'my2027',saved:new Date().toISOString(),data:S,...(t?{T}:{})});
function save(){if(!S)return;try{localStorage.setItem(KEY,pack(true))}catch(e){toast('Could not save. Make a backup now.')}}
const nid=p=>p+(S.uid++);
const mark=()=>{prev=JSON.stringify(S)};
function toast(m,u){$('toast').hidden=false;$('msg').textContent=m;$('undo').hidden=!u;clearTimeout(tm);tm=setTimeout(()=>$('toast').hidden=true,u?5000:2800)}

/* ---------- habits ---------- */
const dayRec=(d=td())=>S.days[d]||(S.days[d]={d:[],s:[],n:0});
const isKid=(L,i)=>L[i].sub&&i>0;
const kids=(L,x)=>{const i=L.indexOf(x),r=[];if(x.sub)return r;for(let j=i+1;L[j]&&L[j].sub;j++)r.push(L[j]);return r};
function shown(p,d=td()){const L=S.habits[p],s=(S.days[d]||{}).s||[],w=ymd(d).getDay();let hide=false;
  return L.filter(x=>{const off=s.includes(x.id)||(x.days&&!x.days.includes(w));if(!x.sub)hide=off;return !off&&!(x.sub&&hide)})}
const leaves=L=>L.filter(x=>!kids(L,x).length);
const did=(x,L)=>{const D=(S.days[td()]||{}).d||[],k=kids(L,x);return k.length?k.every(y=>D.includes(y.id)):D.includes(x.id)};
function setDone(ids,on,d=td()){const r=dayRec(d);r.d=r.d.filter(x=>!ids.includes(x));if(on)r.d.push(...ids);snap(d)}
function snap(d=td()){const r=dayRec(d);r.n=[0,1,2].reduce((a,p)=>a+leaves(shown(p,d)).length,0)}
const todos=()=>S.todos.filter(x=>x.on<=td()&&(!x.d||x.d===td()));
const openStill=()=>{const L=shown(1);return[...leaves(L).filter(x=>!did(x,L)).map(x=>[x,'h']),...todos().filter(x=>!x.d).map(x=>[x,'t'])]};

/* ---------- family ---------- */
const lastCall=f=>S.calls.filter(c=>c.f===f.id).reduce((a,c)=>c.on>a?c.on:a,f.last||'')||null;
const since=f=>{const l=lastCall(f);return l?Math.max(0,between(l,td())):null},left=f=>{const n=since(f);return n===null?0:Math.floor(f.every)-n};
const famSort=()=>[...S.family].sort((a,b)=>{const r=f=>{const n=since(f);return n===null?1+1/f.every:n/f.every};return r(b)-r(a)});
const leftT=n=>n>1?n+' days left':n===1?'1 day left':n===0?'Due today':n===-1?'1 day overdue':-n+' days overdue';
const dueNames=()=>famSort().filter(f=>left(f)<=0).slice(0,2).map(f=>f.t);
function called(f,on){if(!S.calls.some(c=>c.f===f.id&&c.on===on))S.calls.push({id:nid('k'),f:f.id,on});tickLike(x=>x.call,on)}
function tickLike(fn,on){let hit=false;const ids=[];S.habits.forEach(L=>L.forEach(x=>{if(fn(x)){hit=true;const K=kids(L,x);ids.push(...(K.length?K:[x]).map(y=>y.id))}}));if(hit)setDone(ids,true,on);return hit}
function there(f){if(!f.tz)return'';try{const o={hour:'numeric',minute:'2-digit'},n=new Date(),a=n.toLocaleTimeString('en-US',{...o,timeZone:f.tz});return a===n.toLocaleTimeString('en-US',o)?'':a+' there'}catch(e){return''}}

/* ---------- counting ---------- */
const inR=(on,a,b)=>on>=a&&on<=b;
function count(from,a,b){let n=0;const days=Object.keys(S.days).filter(d=>inR(d,a,b)),all=S.habits.flat();
  for(const f of from){
    if(f==='calls'){const C=S.calls.filter(c=>inR(c.on,a,b));n+=C.length;const ch=all.filter(x=>x.call).map(x=>x.id);n+=days.filter(d=>!C.some(c=>c.on===d)&&S.days[d].d.some(i=>ch.includes(i))).length}
    else if(f.startsWith('c:')){const c=S.cats.find(x=>'c:'+x.id===f);if(c)n+=S.log.filter(e=>e.cat===c.t&&!e.hk&&inR(e.on,a,b)).length}
    else if(f.startsWith('h:'))n+=days.filter(d=>S.days[d].d.includes(f.slice(2))).length}
  return n}
const range=()=>{const t=td();return rg===0?monday(t):rg===1?t.slice(0,8)+'01':'0000-00-00'};
const logs=(a=range())=>S.log.filter(e=>e.on>=a&&e.on<=td());
const firstDay=()=>[...Object.keys(S.days),...S.log.map(e=>e.on)].sort()[0]||td();
const studyCats=()=>S.cats.filter(c=>c.eff).map(c=>c.t);

/* ---------- pieces ---------- */
const TICK='<svg aria-hidden="true" width="30" height="30" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.500l3.500 3.500L13 4.500"/></svg>';
const head=(t,r='')=>`<div class="top"><h1>${t}</h1><p id="n">${r}</p></div>`;
const under=(r,l)=>`<div class="under" aria-hidden="true"><span class="r">${r}</span><span class="l">${l}</span></div>`;
const item=(x,k,d,note='')=>`<li class="${d?'done ':''}${x.sub?'sub':''}" data-id="${esc(x.id)}" data-k="${k}">${under(k==='t'?'Tomorrow':'',k==='h'?'Not today':'Delete')}<button class="row" id="r-${esc(x.id)}" aria-pressed="${!!d}"><span><span class="t">${esc(x.t)}</span>${note?`<span class="note">${esc(note)}</span>`:''}</span>${TICK}</button></li>`;
const swipeRow=(x,k,right='',note='')=>`<li class="${x.sub?'sub':''}" data-id="${esc(x.id)}" data-k="${k}">${under('','Delete')}<button class="row" id="r-${esc(x.id)}"><span>${esc(x.t)}${note?`<span class="note">${esc(note)}</span>`:''}</span>${right?`<b>${esc(right)}</b>`:''}</button></li>`;
const hItem=(x,L)=>item(x,'h',did(x,L),x.call&&S.family.length?(dueNames().length?'Due: '+dueNames().join(', '):'Everyone is caught up'):'');
const addForm=(k,ph,max=120)=>`<form data-add="${k}"><input id="add-${k}" aria-label="${ph}" placeholder="${ph}" maxlength="${max}" autocomplete="off" enterkeyhint="done"><button>Add</button></form>`;
const seg=(id,a,on,label,dis)=>`<div class="seg" role="group" aria-label="${label}">${a.map((x,i)=>`<button id="${id}${i}" data-${id}="${i}" aria-pressed="${on===i}" ${dis?'disabled':''}>${x}</button>`).join('')}</div>`;
const chips=(id,a,on)=>`<div class="chips">${a.map((x,i)=>`<button type="button" id="${id}${i}" data-${id}="${esc(x)}" aria-pressed="${!!on(x)}">${esc(x)}</button>`).join('')}</div>`;
const sorted=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
function pie(title,d){d=d.filter(x=>x[1]>0).map(x=>[x[0],x[1],S.col[x[0]]||x[2]]);const s=d.reduce((a,x)=>a+x[1],0),id=title.replace(/\W/g,'');let a=0;
  if(!s)return `<div class="pie"><h3>${title}</h3><p style="grid-column:1/-1;margin:0">Nothing logged yet.</p></div>`;
  const g=d.map(x=>{const b=a+x[1]/s*100,z=d.length>1?b-.9:b,r=`${x[2]} ${a}% ${z}%, #fff ${z}% ${b}%`;a=b;return r}),on=pick&&pick[0]===title?d.find(x=>x[0]===pick[1]):null;
  return `<div class="pie"><h3>${title}</h3><div class="disc" role="img" aria-label="${esc(title+': '+d.map(x=>x[0]+' '+hm(x[1])).join(', '))}" style="background:conic-gradient(${g.join(',')})"></div><div>${d.map((x,i)=>`<button class="lg" id="lg-${id}${i}" data-pie="${esc(title)}" data-name="${esc(x[0])}" aria-expanded="${!!on&&on[0]===x[0]}" aria-label="${esc(x[0]+', '+hm(x[1])+', change color')}"><i style="background:${x[2]}"></i><span>${esc(x[0])}</span><b>${hm(x[1])}</b></button>`).join('')}</div>${on?`<div class="sw"><p>Color for ${esc(on[0])}</p>${SW.map(c=>`<button data-sw="${c[1]}" aria-label="${c[0]}" aria-pressed="${c[1]===on[2]}" style="background:${c[1]}"></button>`).join('')}<label>Any color<input type="color" id="anyc" value="${on[2]}"></label></div>`:''}</div>`}
const RG=()=>seg('rg',['This week','This month','All'],rg,'Time range');

/* ---------- timer ---------- */
const mmss=s=>{s=Math.floor(s);const h=Math.floor(s/3600);return (h?h+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60)};
function clock(){const m=P[T.mode];if(!T.start)return{t:m?m[0]*60:0,ph:m?`${m[0]} minutes on, ${m[1]} off`:'Counts up until you stop',min:0};
  const el=Math.max(0,(Date.now()-T.start)/1000);if(!m)return{t:el,ph:'Going',min:el/60};
  const f=m[0]*60,b=m[1]*60,n=Math.floor(el/(f+b)),r=el-n*(f+b);return r<f?{t:Math.ceil(f-r),ph:`Focus, round ${n+1}`,min:(n*f+r)/60}:{t:Math.ceil(f+b-r),ph:'Break',min:(n+1)*f/60}}
let au=null,lock=null;
function sound(){try{au=au||new (window.AudioContext||window.webkitAudioContext)();au.resume()}catch(e){}}
function chime(){if(!au)return;try{[660,880].forEach((f,i)=>{const o=au.createOscillator(),g=au.createGain(),t=au.currentTime+i*.28;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.9);o.connect(g).connect(au.destination);o.start(t);o.stop(t+1)})}catch(e){}}
async function awake(){try{if(T.start&&T.mode&&document.visibilityState==='visible'){if(!lock||lock.released)lock=await navigator.wakeLock.request('screen');if(!T.start)awake()}else if(lock){const l=lock;lock=null;await l.release()}}catch(e){}}
const curCat=()=>S.cats.find(c=>c.t===T.cat)||S.cats[0]||{t:''};
const subs=c=>c.cls?S.classes.map(x=>x.t):c.subs||[];
function fixT(){const c=curCat();T.cat=c.t;const s=subs(c);if(!s.includes(T.sub))T.sub=s[0]||'';const ok=c.fam?S.family.map(x=>x.t):['Alone',...S.friends.map(x=>x.t),...S.groups.map(x=>x.t)];T.who=T.who.filter(x=>ok.includes(x));if(!T.who.length){T.auto=1;T.who=c.fam?(dueNames().slice(0,1).length?dueNames().slice(0,1):ok.slice(0,1)):['Alone']}}

/* ---------- events and goals ---------- */
const nextOn=e=>{if(!e.yr)return e.on;const y=new Date().getFullYear(),m=e.on.slice(4),f=y=>key(ymd(y+m));return gap(f(y))<0?f(y+1):f(y)},dn=e=>gap(nextOn(e));
const evs=()=>S.events.filter(e=>dn(e)>=0).sort((a,b)=>dn(a)-dn(b));
const bigNext=()=>S.goals.filter(g=>!g.d).map(g=>({t:g.t,days:g.on&&gap(g.on)>=0?gap(g.on):null,s:g.steps.find(x=>!x.d)})).sort((x,y)=>(x.days??9999)-(y.days??9999)||!x.s-!y.s)[0];
function ends(){const n=ymd(cal()),y=n.getFullYear(),m=n.getMonth(),ml=new Date(y,m+1,0).getDate();return[{name:'this week',left:(7-n.getDay())%7,all:7,to:'Ends Sunday'},{name:'this month',left:ml-n.getDate(),all:ml,to:'Ends '+MO[m]+' '+ml},{name:'this year',left:gap(y+'-12-31'),all:between(y+'-01-01',y+'-12-31')+1,to:'Ends December 31'}]}
const long=s=>ymd(s).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});

/* ---------- edit forms ---------- */
const fin=(id,l,v,x='')=>`<label for="${id}">${l}</label><input id="${id}" value="${esc(v)}" autocomplete="off" maxlength="120" ${x}>`;
const chk=(id,l,v)=>`<label class="ck"><input type="checkbox" id="${id}" ${v?'checked':''}>${l}</label>`;
const wrap=(k,s,add)=>`<form class="f" data-form="${k}">${s}<button class="big">${add?'Add':'Save'}</button></form>`;
const F={
  H:x=>wrap('H',fin('f-t','Name',x.t)+`<label>Days</label><div class="wd">${['S','M','T','W','T','F','S'].map((d,i)=>`<button type="button" id="wd${i}" data-wd="${i}" aria-label="${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][i]}" aria-pressed="${formDays.includes(i)}">${d}</button>`).join('')}</div>`+(S.habits[when][0]===x||kids(S.habits[when],x).length?'':chk('f-sub','Part of the one above it',x.sub))+chk('f-call','This is my family call',x.call)+`<div class="two"><button type="button" class="line" data-move="-1">Move up</button><button type="button" class="line" data-move="1">Move down</button></div>`),
  N:(x,k)=>wrap(k,fin('f-t','Name',x.t)+(k==='friends'?chk('f-both','Show in the groups pie too',x.both):'')+(k==='cats'&&!x.cls&&!x.fam?fin('f-subs','Kinds, with commas between them',(x.subs||[]).join(', ')):'')+(k==='cats'&&!x.fam?chk('f-eff','Ask how focused I was',x.eff):'')),
  family:x=>wrap('family',fin('f-t','Name',x.t)+fin('f-ev','Days between calls',x.every,'type="number" inputmode="decimal" min="1" max="365" step="any"')+fin('f-last','Last call',lastCall(x)||'',`type="date" max="${td()}"`)+`<label for="f-tz">Their time zone</label><select id="f-tz">${ZONES.map(z=>`<option value="${z[0]}" ${z[0]===(x.tz||'')?'selected':''}>${z[1]}</option>`).join('')}</select>`),
  goals:(x,add)=>wrap(add?'goals+':'goals',fin('f-t','Goal',x.t)+fin('f-on','Date, if it has one',x.on||'','type="date"')+fin('f-lab','What happens that day',x.lab||'','placeholder="race day"')+(add?'':chk('f-d','I did it',x.d)),add),
  events:(x,add)=>wrap(add?'events+':'events',fin('f-t','What',x.t,'placeholder="Birthday"')+fin('f-on','When',x.on||'','type="date"')+chk('f-yr','Every year',x.yr),add),
  thoughts:x=>wrap('thoughts',`<label for="f-t">${long(x.on)}</label><textarea id="f-t" maxlength="4000">${esc(x.t)}</textarea>`),
  res:x=>wrap('res',fin('f-t','Resolution',x.t)),
  filters:x=>wrap('filters',fin('f-t','Name',x.t)+F.src()),
  cards:x=>wrap('cards',fin('f-t','Name',x.t)+fin('f-s','Small line under the number',x.s)+((x.m||'count')==='count'?F.src():'')),
  lines:x=>wrap('lines',fin('f-t','I\'m…',x.t)+F.src()),
  src:()=>`<label>What counts</label><div class="chips">${sources().map(([v,t],i)=>`<button type="button" id="src${i}" data-src="${esc(v)}" aria-pressed="${formFrom.includes(v)}">${esc(t)}</button>`).join('')}</div>`};
const sources=()=>{const seenT={};const h=S.habits.flatMap((L,p)=>leaves(L).filter(x=>!x.call).map(x=>['h:'+x.id,x.t,p]));h.forEach(x=>seenT[x[1]]=(seenT[x[1]]||0)+1);return[...h.map(([v,t,p])=>[v,seenT[t]>1?`${t} (${PARTS[p].toLowerCase()})`:t]),['calls','Family calls'],...S.cats.filter(c=>!c.fam).map(c=>['c:'+c.id,c.t+' time'])]};
const rows=(L,k,f,r=()=>'',n=()=>'')=>`<ul>${L.map(x=>ed===x.id?`<li data-ed>${f(x,k)}</li>`:swipeRow(x,k,r(x),n(x))).join('')}</ul>`;
const HINT='<p class="hint">Tap one to change it. Swipe left to delete it.</p>';
const every=f=>f.every===1?'Every day':f.every===2?'Every other day':f.every===7?'Every week':f.every===14?'Every 2 weeks':f.every===30?'Every month':'Every '+f.every+' days';
const daysT=x=>!x.days||x.days.length===7?'':x.days.map(i=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]).join(', ');
const E={
  now:()=>`${seg('when',PARTS,when,'List to edit')}`+head('Edit list')+HINT+rows(S.habits[when],'H',F.H,()=>'',daysT)+addForm('H','Add a habit'),
  time:()=>head('Edit time')+HINT+'<h2>My classes</h2>'+rows(S.classes,'classes',F.N)+addForm('classes','Add a class')+'<h2>What I do</h2>'+rows(S.cats,'cats',F.N,()=>'',x=>x.cls?'Uses my class list':(x.subs||[]).join(', '))+addForm('cats','Add something'),
  people:()=>head('Edit people')+HINT+'<h2>Family calls</h2>'+rows(S.family,'family',F.family,()=>'',every)+addForm('family','Add family')+'<h2>Friends</h2>'+rows(S.friends,'friends',F.N)+addForm('friends','Add a friend')+'<h2>Groups</h2>'+rows(S.groups,'groups',F.N)+addForm('groups','Add a group'),
  progress:()=>head('Who I am')+'<p class="hint">Tap one to choose what counts as a vote for it.</p>'+rows(S.lines,'lines',F.lines)+addForm('lines',"I'm…")+'<h2>Month choices</h2>'+rows(S.filters,'filters',F.filters)+addForm('filters','Add a month choice')+'<h2>Cards</h2>'+rows(S.cards,'cards',F.cards,()=>'',x=>x.s)+addForm('cards','Add a card')};

/* ---------- cards on the goals tab ---------- */
const C={
  big:()=>head('Big goals')+S.goals.map((g,i)=>{const d=g.on?gap(g.on):null,o=open===g.id,n=g.steps.find(x=>!x.d);return `<section class="goal"><button id="go${i}" data-goal="${esc(g.id)}" aria-expanded="${o}"><span><strong>${esc(g.t)}</strong>${o?'':`<span class="note">${esc(g.d?'You did it':n?n.t:g.steps.length?'Every step is done':'No steps yet')}</span>`}</span><em>${g.d?'Done':d!==null&&d>=0?pl(d,'day'):d===null?esc(g.lab||''):''}</em></button>${!o?'':ed===g.id?F.goals(g):`${d!==null&&d>=0?`<p style="margin:0 0 8px">${pl(d,'day')}${g.lab?' to the '+esc(g.lab):' to go'}</p>`:''}<ul>${g.steps.map(x=>item(x,'g',x.d)).join('')}</ul>${addForm('g','Add a step')}<div class="two" style="margin-bottom:20px"><button class="txt" data-chg="${esc(g.id)}">Change goal</button><button class="txt" data-delg="${esc(g.id)}">Delete goal</button></div>`}</section>`}).join('')+(ed==='+'?F.goals({t:''},1):'<button class="line" id="newgoal" style="margin-top:22px">Add a goal</button>'),
  read(){const bk=S.books.filter(x=>x.m),ex=S.books.filter(x=>!x.m),n=x=>[x.m?MO[x.m-1]:'',x.by].filter(Boolean).join(', ');return head('Reading list',`${bk.filter(x=>x.d).length} of ${bk.length}`)+`<p class="hint">Double tap when you finish a book. Swipe left to delete.</p><ul>${bk.map(x=>item(x,'r',x.d,n(x))).join('')}</ul>${addForm('r','Add a book')}${ex.length?`<h2>If I finish early</h2><ul>${ex.map(x=>item(x,'r',x.d,n(x))).join('')}</ul>`:''}`},
  res:()=>head('My 2027')+HINT+rows(S.res,'res',F.res)+addForm('res','Add a resolution',160),
  days:()=>head('Days left')+ends().map(d=>`<div class="stat"><div class="dl"><span class="giant">${d.left}</span><span>${d.left===0?'Last day of '+d.name:(d.left===1?'day':'days')+' left '+d.name}<small>${d.to}</small></span></div><div class="bar"><i style="width:${(d.all-d.left)/d.all*100}%"></i></div></div>`).join(''),
  ev:()=>head('Big events')+HINT+`<div class="evl">${rows(evs(),'events',F.events,e=>dn(e)===0?'Today':pl(dn(e),'day'),e=>long(nextOn(e))+(e.yr?', every year':''))}</div>${ed?'':`<h2>Add an event</h2>${F.events({t:''},1)}`}`};

/* ---------- tabs ---------- */
const V={
  now(){const L=shown(when),sk=((S.days[td()]||{}).s||[]).filter(i=>S.habits[when].some(x=>x.id===i)).length,op=when===2?openStill():[],later=S.todos.filter(x=>!x.d&&x.on>td());
    return seg('when',PARTS,when,'Time of day')+head(TITLES[when])+`<p class="hint">Double tap to finish. Swipe left to skip${when===1?', or right to move a to-do to tomorrow':''}.</p><ul>${L.map(x=>hItem(x,L)).join('')}</ul>${S.habits[when].length?'':'<p>Tap Edit to add your habits.</p>'+(S.habits.some(L=>L.length)?'':'<button class="line" id="quick">Quick setup</button>')}<p id="fin" hidden></p>${sk?`<button class="txt" id="unskip">Bring back ${sk} skipped</button>`:''}`
    +(when===1?`<h2>To do</h2><ul>${todos().map(x=>item(x,'t',x.d)).join('')}</ul>${addForm('t','Add a to-do')}${later.length?`<p id="tmr">Tomorrow: ${esc(later.map(x=>x.t).join(', '))}</p>`:''}`:'')
    +(op.length?`<h2>Still open today</h2><ul>${op.map(([x,k])=>k==='h'?hItem({...x,sub:0},[x]):item(x,k,false)).join('')}</ul>`:'')},
  time(){fixT();const c=clock(),run=!!T.start,man=T.manual!==null,cat=curCat(),st=studyCats(),lg=logs().filter(x=>st.includes(x.cat)),by=[...new Set([...S.classes.map(x=>x.t),...lg.map(x=>x.sub||x.cat)])].map((n,i)=>{const e=lg.filter(x=>(x.sub||x.cat)===n);return[n,e.reduce((a,x)=>a+x.min,0),PC[i%7],e.reduce((a,x)=>a+x.min*x.eff/100,0)]}),mx=Math.max(1,...by.map(x=>x[1])),rec=[...S.log].sort((a,b)=>a.on<b.on?1:a.on>b.on?-1:b.at-a.at).slice(0,8),s=subs(cat);
    return head('Time')+(man?`<h2 style="margin-top:0">${esc(T.sub||T.cat)}</h2><div class="f" style="margin-top:0"><div class="two"><div><label for="man">Minutes</label><input id="man" type="number" inputmode="numeric" min="1" max="1440" value="${T.manual}"></div><div><label for="mon">Day</label><input id="mon" type="date" max="${td()}" value="${T.on||td()}"></div></div></div>${cat.eff?`<div class="eff"><label for="eff">How focused were you?</label><b id="ev">${T.eff}%</b></div><input type="range" id="eff" min="0" max="100" step="5" value="${T.eff}"><p id="ef2">${hm(T.manual*T.eff/100)} of real focus</p>`:''}<button class="big" id="keep">Save it</button><button class="line" id="toss">Throw it out</button>`
      :seg('md',['Count up','25 / 5','50 / 10'],T.mode,'Timer type',run)+`<div id="clock">${mmss(c.t)}</div><p id="phase">${c.ph}</p><button class="big" id="go">${run?'Stop':'Start'}</button>${run?'':'<button class="line" id="later">Fill in time I forgot</button>'}`)
    +`<h3>Doing what?</h3>${chips('cat',S.cats.map(x=>x.t),x=>x===T.cat)}${s.length?`<h3>${cat.cls?'Which class?':'Which kind?'}</h3>${chips('sub',s,x=>x===T.sub)}`:''}<h3>With who?</h3>${chips('who',cat.fam?S.family.map(x=>x.t):['Alone',...S.friends.map(x=>x.t),...S.groups.map(x=>x.t)],x=>T.who.includes(x))}
    <h2>Study by class</h2>${RG()}<p class="hint">Tap a name to change its color.</p>${pie('Total time',by)}${pie('Focused time',by.map(x=>[x[0],x[3],x[2]]))}${by.some(x=>x[1])?'<p>The full bar is total time. The solid part is focused time.</p>':''}${by.filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>`<div class="stat"><div><span>${esc(x[0])}</span><span>${Math.round(x[3]/x[1]*100)}% focused</span></div><p>${hm(x[1])} total, ${hm(x[3])} focused</p><div class="bar" style="width:${Math.max(4,x[1]/mx*100)}%"><i style="width:${x[3]/x[1]*100}%"></i></div></div>`).join('')}
    ${rec.length?`<h2>Latest</h2><p class="hint">Swipe left to delete a mistake.</p><ul>${rec.map(e=>swipeRow({id:e.id,t:e.sub||e.cat},'L',hm(e.min),(e.on===td()?'Today':e.on===add(td(),-1)?'Yesterday':long(e.on))+(e.who[0]==='Alone'?'':', with '+e.who.join(', ')))).join('')}</ul>`:''}`},
  people(){const one={},gr={},fr=S.friends.map(x=>x.t),g=S.groups.map(x=>x.t),both=S.friends.filter(x=>x.both).map(x=>x.t);
    logs().forEach(e=>{const w=e.who.filter(x=>fr.includes(x)||g.includes(x));if(w.length===1&&fr.includes(w[0]))one[w[0]]=(one[w[0]]||0)+e.min;const k=w.length===1&&(g.includes(w[0])||both.includes(w[0]))?w[0]:w.length>1?w.join(', '):null;if(k)gr[k]=(gr[k]||0)+e.min});
    const col=n=>PC[Math.max(0,fr.indexOf(n))%7];
    return head('My people')+RG()+'<p class="hint">Tap a name in a chart to change its color.</p>'+pie('One on one',sorted(one).map(([n,m])=>[n,m,col(n)]))+pie('Groups',sorted(gr).map(([n,m],i)=>[n,m,both.includes(n)?col(n):PC[1+i%6]]))
    +(S.family.length?`<h2>Last call</h2><p class="hint">Double tap someone when you've called them.</p><ul class="fam">${famSort().map(f=>{const n=since(f),z=there(f);return `<li data-id="${esc(f.id)}" data-k="f"><button class="row" id="r-${esc(f.id)}"><span>${esc(f.t)}${z?`<span class="note">${z}</span>`:''}</span><span class="lft"><span>${n===null?'No calls yet':n===0?'Today':n===1?'1 day ago':n+' days ago'}</span><b class="${left(f)<=0?'due':''}">${leftT(left(f))}</b></span></button></li>`}).join('')}</ul>`:'')},
  goals(){if(card)return `<button class="back" id="back">&larr; All goals</button>`+C[card]();const g=bigNext(),bk=S.books.filter(x=>x.m),cur=bk.find(x=>!x.d),L=evs(),e=L[0];
    return head('Goals')+`<div class="cards">
    <button class="card wide fill" id="c-big" data-card="big"><h2>Big goals</h2>${g?`<span class="huge">${esc(g.t)}</span><span>${g.s?'Next: '+esc(g.s.t):''}</span><b>${g.days!==null?pl(g.days,'day'):''}</b>`:`<b>${S.goals.length?'All done':'Add your first one'}</b>`}</button>
    <button class="card" id="c-read" data-card="read"><h2>Reading list</h2><span class="mid">${cur?esc(cur.t):bk.length?'All read':'Add a book'}</span><b>${bk.filter(x=>x.d).length} of ${bk.length}</b></button>
    <button class="card" id="c-res" data-card="res"><h2>My new year's resolutions</h2><span class="huge">${S.res.length}</span><b>Add or change</b></button>
    <button class="card wide" id="c-days" data-card="days"><h2>Days left</h2><span class="tri">${ends().map(d=>`<span><span class="huge">${d.left}</span>${d.name}</span>`).join('')}</span></button>
    <button class="card wide fill" id="c-ev" data-card="ev"><h2>Big events</h2>${e?`<span class="huge">${dn(e)===0?'Today':dn(e)}</span><b>${dn(e)===0?'':dn(e)===1?'day until ':'days until '}${esc(e.t)}</b>${L.slice(1,3).map(x=>`<span class="nx"><span>${esc(x.t)}</span><span>${dn(x)}</span></span>`).join('')}`:'<b>Add your first one</b>'}</button></div>`},
  thoughts(){const L=[...S.thoughts].sort((a,b)=>b.at-a.at),by={};L.forEach(x=>(by[x.on.slice(0,7)]=by[x.on.slice(0,7)]||[]).push(x));const yr=td().slice(0,4);
    return head('Thoughts',L.length?String(L.length):'')+`<form class="f th" data-add="thoughts"><textarea id="think" aria-label="New thought" placeholder="A tiny reflection" maxlength="4000">${esc(T.draft)}</textarea><button class="big">Keep it</button></form>`
    +(L.length?'<p class="hint">Tap one to change it. Swipe left to delete it.</p>':'')+Object.entries(by).map(([k,a])=>`<h2>${MO[+k.slice(5)-1]}${k.slice(0,4)===yr?'':' '+k.slice(0,4)}</h2><div class="ths">${rows(a,'thoughts',F.thoughts,()=>'',x=>long(x.on))}</div>`).join('')},
  progress(){return head('Progress')+seg('pv',['Votes','Month','Cards'],pv,'View')+[votes,month,wins][pv]()}};
function votes(){const t=td(),a=monday(t),la=add(a,-7),lt=add(t,-7),first=firstDay()>=a;
  return '<p class="lead">Everything you finish is a vote for who you are becoming.</p>'+(S.lines.map(x=>[x,count(x.from,a,t),count(x.from,la,lt)]).map(([x,v,l])=>`<div class="vote"><span class="giant">${v}</span><span><b>${esc(x.t)}</b>${first?'this week':v>l?`${v-l} more than by this time last week`:v<l?`${l} by this time last week`:'Same as this time last week'}</span></div>`).join('')||'<p>Tap Edit to write your first one.</p>')}
function month(){const n=ymd(td()),M=new Date(n.getFullYear(),n.getMonth()-mb,1,12),y=M.getFullYear(),m=M.getMonth(),len=new Date(y,m+1,0).getDate(),t=td(),fst=firstDay(),fl=S.filters.filter(x=>x.from.length);if(mf>fl.length)mf=0;const q=fl[mf-1];let full=0,c='';
  for(let d=1;d<=len;d++){const k=y+'-'+pad(m+1)+'-'+pad(d);let l=-1;if(k<=t&&k>=fst){if(q)l=count(q.from,k,k)?3:0;else{const r=S.days[k],f=r&&r.n?Math.min(r.d.length,r.n)/r.n:0;l=f>=1?3:f>=.5?2:f>0?1:0}}if(l===3)full++;c+=`<span class="dy l${l}${k===t?' td':''}">${d}</span>`}
  return `${fl.length?`<div class="chips">${['Everything',...fl.map(x=>x.t)].map((x,i)=>`<button id="mf${i}" data-mf="${i}" aria-pressed="${mf===i}">${esc(x)}</button>`).join('')}</div>`:''}<div class="mv"><h2>${MO[m]}</h2><span><button id="mprev" aria-label="Month before" ${key(M)<=fst.slice(0,8)+'01'?'disabled':''}>&larr;</button><button id="mnext" aria-label="Month after" ${mb?'':'disabled'}>&rarr;</button></span></div><div class="mon">${['S','M','T','W','T','F','S'].map(x=>`<b>${x}</b>`).join('')}${'<span></span>'.repeat(M.getDay())}${c}</div><p style="font-weight:500;margin:16px 0 0">${q?`${esc(q.t)}: ${pl(full,'day')}`:pl(full,'full day')}</p>${q?'':'<p style="margin:2px 0 0">The darker the day, the more you finished.</p>'}`}
function wins(){const t=td(),a=monday(t),L=logs(a),yr=t.slice(0,4),fam=S.cats.filter(c=>c.fam).map(c=>c.t),val={habits:()=>Object.keys(S.days).filter(d=>inR(d,a,t)).reduce((s,d)=>s+S.days[d].d.length,0),count:x=>count(x.from,a,t),social:()=>hm(L.filter(e=>!e.who.includes('Alone')&&!fam.includes(e.cat)).reduce((s,e)=>s+e.min,0)),focus:()=>hm(L.filter(e=>studyCats().includes(e.cat)).reduce((s,e)=>s+e.min*e.eff/100,0)),books:()=>S.books.filter(x=>x.d&&String(x.d).startsWith(yr)).length};
  return `<div class="cards">${S.cards.map(x=>`<div class="card ${x.wide?'wide fill':''}"><h2>${esc(x.t)}</h2><span class="huge">${(val[x.m]||val.count)(x)}</span><b>${esc(x.s)}</b></div>`).join('')}</div>`}

/* ---------- first open and backups ---------- */
const filePick=(t,c)=>`<label class="${c} file">${t}<input type="file" id="file" accept=".json,application/json,text/plain"></label>`;
function welcome(){const ios=/iPhone|iPad/.test(navigator.userAgent);
  if(broken)return head('Hold on')+`<p class="lead">Your saved data could not be opened. Nothing was erased. Load your latest backup to continue.</p>${filePick('Load a backup','big')}<button class="line" id="rawsave">Save the unreadable data</button>`;
  if(!isApp()&&!hereAnyway)return head('My 2027')+`<p class="lead">Put this on your Home Screen first. What you track is kept inside the Home Screen app.</p><ol class="lead">${/Android/.test(navigator.userAgent)?'<li>Tap the menu (three dots) in Chrome.</li><li>Tap Add to Home screen, then Install.</li>':'<li>Tap the Share button in Safari.</li><li>Tap Add to Home Screen, then Add.</li>'}<li>Open My 2027 from your Home Screen.</li></ol>${ios?'<button class="txt" id="here">Use it in the browser instead</button>':'<button class="line" id="here">Use it in this browser</button>'}`;
  return head('Welcome')+`<p class="lead">List your habits, people and goals in a few minutes. Everything you add stays on this phone.</p><button class="big" id="quick">Quick setup</button>${filePick('Load a setup or backup file','line')}<button class="txt" id="fresh" style="margin-top:14px">Start with a blank app</button>`}
const QUICK=[
  ['h0','Morning habits',['Make bed','Brush teeth, wash face','Get dressed','Pray','Stretch','Eat breakfast','Look over the day']],
  ['h1','Habits for any time of day',['Work out','Read','Drink water','Clean my room','Go outside','Call family']],
  ['h2','Bedtime habits',['Brush teeth, wash face','Lay out tomorrow\'s clothes','Pray','Journal','Put my phone away']],
  ['family','Family to call','Everyone starts at one call a week. You can change that for each person later.'],
  ['friends','Friends','First names are fine.'],['groups','Groups','Roommates, a team, a club.'],
  ['classes','Classes','Skip this if you are not in school.'],['goals','Big goals','You can add dates and steps later.'],['res','New year\'s resolutions','']];
let Q={};try{Q=JSON.parse(localStorage.getItem(KEY+'-quick'))||{}}catch(e){}
const linesOf=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
const quickView=()=>head('Quick setup')+`<p class="lead">Put each thing on its own line. Skip anything you want. You can change it all later.</p><form class="f" data-form="quick">${QUICK.map(([k,l,x])=>`<h2>${l}</h2>${Array.isArray(x)?`<div class="chips">${x.map((s,i)=>`<button type="button" id="q-${k}${i}" data-sug="${esc(s)}" data-for="${k}" aria-pressed="${linesOf(Q[k]).includes(s)}">${esc(s)}</button>`).join('')}</div>`:x?`<p class="hint">${x}</p>`:''}<textarea id="q-${k}" aria-label="${esc(l)}" placeholder="${Array.isArray(x)?'Tap some above, or type your own':'One on each line'}" maxlength="4000">${esc(Q[k]||'')}</textarea>`).join('')}<p class="hint" style="margin-top:20px">To put a habit under another one, start its line with a dash.</p><button class="big">Finish</button><button type="button" class="line" id="qback" style="background:#fff;color:var(--ink)">Go back</button></form>`;
const keepQ=()=>{try{localStorage.setItem(KEY+'-quick',JSON.stringify(Q))}catch(e){}};
function finishQuick(){if(!S){S=blank();begin()}else mark();
  for(const[k]of QUICK)for(const l of linesOf(Q[k])){const sub=k[0]==='h'&&/^[-–—•]/.test(l),name=l.replace(/^[-–—•]\s*/,'').slice(0,120);if(!name)continue;
    if(k[0]==='h'&&k.length===2){const L=S.habits[+k[1]];L.push({id:nid('h'),t:name,sub:sub&&L.length?1:0,...(name==='Call family'?{call:1}:{})})}
    else if(!taken(k,name)){const x={id:nid(k[0]),t:name};if(k==='family')Object.assign(x,{every:7,last:null,tz:''});if(k==='goals')Object.assign(x,{on:'',lab:'',d:0,steps:[]});S[k].push(x)}}
  Q={};try{localStorage.removeItem(KEY+'-quick')}catch(e){}quick=false;tab='now';leave();draw();top();toast('You are all set')}
function backupView(){const l=localStorage.getItem(KEY+'-backup');
  if(incoming)return head('Replace?')+`<p class="lead">This file has ${pl(incoming.log.length,'time entr').replace(/entrs$/,'entries').replace(/entr$/,'entry')} and ${pl(Object.keys(incoming.days).length,'day')} of habits. It will replace everything in the app now.</p><button class="big" id="yes">Replace everything</button><button class="line" id="no">Keep what I have</button>`;
  return head('Backup')+`<p class="lead">Everything lives only on this phone. A backup is one file you can keep in Files or iCloud Drive.</p><p>${l?'Last backup: '+esc(long(l)):'No backup yet.'}</p><button class="big" id="mkback">Save a backup</button>${filePick('Restore from a file','line')}<button class="txt" id="closeback" style="margin-top:16px">Back to the app</button>`}
async function share(text,name,done){const f=new File([text],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})&&/iPhone|iPad|Android/.test(navigator.userAgent)){await navigator.share({files:[f]});done();return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);done()}
async function readFile(f){let d;try{if(f.size>2e7)throw 0;d=clean(JSON.parse(await f.text()))}catch(e){toast('That is not a file from this app');return}
  if(S){incoming=d;backup=true;draw();scrollTo(0,0)}else{S=d;broken=false;backup=false;prev=null;begin();draw();scrollTo(0,0);toast('Your app is ready')}}
function begin(){try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}}

/* ---------- drawing ---------- */
const IC={now:['Now','<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.500 1.500M16.900 16.900l1.500 1.500M5.600 18.400l1.500-1.500M16.900 7.100l1.500-1.500"/>'],time:['Time','<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>'],people:['People','<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5.500a3.300 3.300 0 0 1 0 6.300M18 14.600c2.200.7 3.500 2.600 3.500 5.400"/>'],goals:['Goals','<path d="M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6L3.400 9.800l6-.8z"/>'],thoughts:['Thoughts','<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.500 3.500V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>'],progress:['Progress','<path d="M5 20v-7M12 20V5M19 20v-10"/>']};
function tally(){if(quick||tab!=='now'||editing||backup||!S)return;const L=shown(when),A=[...leaves(L).map(x=>did(x,L)),...(when===1?todos().map(x=>!!x.d):[])],d=A.filter(Boolean).length;$('n').textContent=A.length?`${d} of ${A.length}`:'';const f=$('fin');f.hidden=!(A.length&&d===A.length);f.textContent=['Morning done. Go get it.','Everything is done. Enjoy your day.','All done. Sleep well.'][when]}
function draw(){const c=COLORS[when],r=document.documentElement.style,m=$('m');r.setProperty('--bg',c[0]);r.setProperty('--ink',c[1]);document.querySelector('meta[name=theme-color]').content=c[0];
  if(S)snap();
  m.innerHTML=quick?quickView():!S?welcome():backup?backupView():editing&&E[tab]?E[tab]():V[tab]();
  const e=m.querySelector('.top'),h=document.createElement('header');while(m.firstChild!==e)h.append(m.firstChild);h.append(e);m.prepend(h);
  $('date').textContent=new Date(Date.now()-4*36e5).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  $('b-edit').hidden=!S||quick||backup||!E[tab];$('b-edit').textContent=editing?'Done':'Edit';$('b-back').hidden=!S||quick||backup||editing;
  const l=localStorage.getItem(KEY+'-backup');$('b-back').textContent=S&&between(l||firstDay(),td())>=14?'Back up soon':'Backup';
  $('nav').hidden=!S||quick;$('nav').innerHTML=Object.entries(IC).map(([k,v])=>`<button id="n-${k}" data-tab="${k}" aria-pressed="${k===tab&&!backup}"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${v[1]}</svg>${v[0]}</button>`).join('');
  m.querySelectorAll('textarea').forEach(grow);tally();save()}
const grow=x=>{x.style.height='auto';x.style.height=x.scrollHeight+'px'};
const redraw=()=>{const a=document.activeElement,id=a&&a.id;draw();if(id&&$(id))$(id).focus({preventScroll:true})};
const top=()=>scrollTo(0,0);

/* ---------- changing lists ---------- */
const listOf=k=>k==='t'?S.todos:k==='H'?S.habits[when]:k==='r'?S.books:k==='g'?(S.goals.find(g=>g.id===open)||{steps:[]}).steps:k==='L'?S.log:S[k];
const NAMED=['classes','friends','groups','family','cats'];
function rename(k,a,b){if(a===b)return;S.log.forEach(e=>{if(k==='cats'){if(e.cat===a)e.cat=b}else if(k==='classes'){if(e.sub===a&&S.cats.some(c=>c.cls&&c.t===e.cat))e.sub=b}else e.who=e.who.map(x=>x===a?b:x)});if(k!=='cats'&&S.col[a]){S.col[b]=S.col[a];delete S.col[a]}
  if(k==='cats'){if(T.cat===a)T.cat=b}else if(k==='classes'){if(T.sub===a)T.sub=b}else T.who=T.who.map(x=>x===a?b:x)}
const taken=(k,t,id)=>NAMED.includes(k)&&(['friends','groups','family'].includes(k)?[{t:'Alone'},...S.friends,...S.groups,...S.family]:S[k]).some(x=>x.id!==id&&x.t.toLowerCase()===t.toLowerCase());
const dropRefs=r=>{for(const L of[S.lines,S.filters,S.cards])L.forEach(x=>x.from=x.from.filter(f=>!r.includes(f)))};
function openEd(k,id){ed=id;const x=listOf(k).find(y=>y.id===id);if(k==='H')formDays=x.days?[...x.days]:[0,1,2,3,4,5,6];if(x.from)formFrom=[...x.from];draw();const f=$('f-t');f.closest('li,section').scrollIntoView({block:'nearest'})}
function submitForm(k){if(k==='quick'){finishQuick();return}const g=i=>$(i)?$(i).value.trim():'',c=i=>!!($(i)&&$(i).checked),t=g('f-t'),add=k.endsWith('+');if(add)k=k.slice(0,-1);
  if(!t){toast('Add a name first');return}
  const L=listOf(k),x=add?{id:nid(k[0])}:L.find(y=>y.id===ed);if(!x)return;if(taken(k,t,x.id)){toast('That name is already used');return}
  if(k==='events'&&!DATE.test(g('f-on'))){toast('Add a date');return}
  const ev=+g('f-ev');if(k==='family'&&!(ev>=1)){toast('Add how many days between calls');return}
  if(k==='H'&&!formDays.length){toast('Pick at least one day');return}
  mark();if(NAMED.includes(k))rename(k,x.t,t);x.t=t;
  if(k==='H'){x.days=formDays.length===7?undefined:formDays.sort();if($('f-sub'))x.sub=c('f-sub')?1:0;x.call=c('f-call')?1:undefined}
  if(k==='friends')x.both=c('f-both')?1:0;
  if(k==='cats'){if($('f-subs'))x.subs=[...new Set(g('f-subs').split(',').map(s=>s.trim()).filter(Boolean))];if($('f-eff'))x.eff=c('f-eff')?1:0}
  if(k==='family'){x.every=ev;x.tz=g('f-tz');const l=g('f-last');if(l!==(lastCall(x)||'')){S.calls=S.calls.filter(q=>q.f!==x.id||(l&&q.on<=l));x.last=l||null}}
  if(k==='goals'){x.on=g('f-on')||'';x.lab=g('f-lab');x.steps=x.steps||[];x.d=c('f-d')?td():0;open=x.id}
  if(k==='events'){x.on=g('f-on');x.yr=c('f-yr')?1:0}
  if(x.from)x.from=[...formFrom];if(k==='cards')x.s=g('f-s');
  if(add)L.push(x);ed=null;document.activeElement&&document.activeElement.blur();draw();toast(k==='events'&&dn(x)<0?'Saved, but that date has passed':add?'Added':'Saved',true)}
function addTo(k,t){if(taken(k,t)){toast('That name is already used');return false}mark();const x={id:nid(k==='lines'?'i':k[0].toLowerCase()),t};
  if(k==='t'){x.on=td();x.d=0}else if(k==='g'||k==='r')x.d=0;else if(k==='family')Object.assign(x,{every:7,last:null,tz:''});else if(['lines','filters','cards'].includes(k)){x.from=[];if(k==='cards')Object.assign(x,{s:'this week',m:'count'})}
  listOf(k).push(x);if(k==='family'||x.from){openEd(k,x.id);return true}redraw();toast('Added',true);return true}
function move(dir){const L=S.habits[when],x=L.find(y=>y.id===ed),i=L.indexOf(x),n=1+kids(L,x).length;let j;
  if(x.sub){j=i+dir;if(!L[j]||!L[j].sub){toast(dir<0?'Already first':'Already last');return}mark();L.splice(i,1);L.splice(j,0,x)}
  else{if(dir<0){if(i===0){toast('Already first');return}j=i-1;while(j>0&&L[j].sub)j--;mark();const B=L.splice(i,n);L.splice(j,0,...B)}else{if(i+n>=L.length){toast('Already last');return}mark();const nx=L[i+n],m=1+kids(L,nx).length;const B=L.splice(i,n);L.splice(i+m,0,...B)}}
  L[0].sub=0;const v=$('f-t').value;draw();$('f-t').value=v;$('f-t').closest('li').scrollIntoView({block:'nearest'})}

/* ---------- one action on one row ---------- */
function act(li,a){const k=li.dataset.k,id=li.dataset.id;
  if(k==='f'){const f=S.family.find(x=>x.id===id);if(a==='done'&&f){mark();called(f,td());redraw();toast('Called '+f.t+' today',true)}return}
  if(k==='h'){const p=S.habits.findIndex(L=>L.some(x=>x.id===id)),x=p<0?null:S.habits[p].find(y=>y.id===id);if(!x)return;const L=shown(p),K=kids(L,L.find(y=>y.id===id)||x);mark();
    if(a==='del'){dayRec().s.push(id);redraw();toast('Not today: '+x.t,true);return}
    const on=!did(x,L);setDone(K.length?K.map(y=>y.id):[id],on);
    document.querySelectorAll('li[data-k=h]').forEach(q=>{const y=L.find(z=>z.id===q.dataset.id);if(y)paint(q,did(y,L))});tally();save();buzz(on);toast((on?'Done: ':'Not done: ')+x.t,true);return}
  if(a==='done'&&!['t','g','r'].includes(k)){if(k!=='L')openEd(k,id);return}
  const L=listOf(k),x=L.find(y=>y.id===id);if(!x)return;mark();
  if(a==='done'){x.d=x.d?0:td();paint(li,x.d);tally();save();buzz(x.d);if(k==='r'){const b=S.books.filter(y=>y.m);$('n').textContent=`${b.filter(y=>y.d).length} of ${b.length}`}toast((x.d?'Done: ':'Not done: ')+x.t,true);return}
  if(a==='tom'){x.on=add(td(),1);x.d=0;redraw();toast('Tomorrow: '+x.t,true);return}
  const gone=[x,...(k==='H'?kids(L,x):[])];gone.forEach(y=>L.splice(L.indexOf(y),1));
  if(k==='H'){dropRefs(gone.map(y=>'h:'+y.id));if(L[0])L[0].sub=0}if(k==='cats')dropRefs(['c:'+x.id]);if(k==='family')S.calls=S.calls.filter(c=>c.f!==x.id);
  if(k==='L'&&x.calls)S.calls=S.calls.filter(c=>!x.calls.includes(c.id));
  ed=null;redraw();{const n=x.t||x.sub||x.cat;toast('Deleted: '+(n.length>40?n.slice(0,40)+'…':n),true)}}
const paint=(li,d)=>{li.classList.toggle('done',!!d);li.querySelector('.row').setAttribute('aria-pressed',!!d)};
const buzz=on=>{if(on&&navigator.vibrate)try{navigator.vibrate(12)}catch(e){}};

/* ---------- events ---------- */
const M=$('m');
const leave=()=>{pick=card=ed=null;editing=backup=false;incoming=null};
$('nav').onclick=e=>{const b=e.target.closest('button');if(b){tab=b.dataset.tab;leave();redraw();top()}};
$('b-edit').onclick=()=>{editing=!editing;ed=pick=null;draw();top()};
$('b-back').onclick=()=>{backup=true;draw();top()};
$('undo').onclick=()=>{if(prev){S=JSON.parse(prev);prev=null;ed=null;redraw();toast('Put back')}};
M.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(f.dataset.form){submitForm(f.dataset.form);return}if(f.dataset.add==='thoughts'){const t=$('think').value.trim();if(!t)return;mark();S.thoughts.push({id:nid('o'),t,on:td(),at:Date.now()});T.draft='';$('think').blur();draw();toast('Kept',true);return}const i=f.querySelector('input'),t=i.value.trim();if(t)addTo(f.dataset.add,t)});
M.addEventListener('input',e=>{const v=e.target.value;if(e.target.tagName==='TEXTAREA'){grow(e.target);if(quick){const k=e.target.id.slice(2);Q[k]=v;keepQ();M.querySelectorAll(`[data-for="${k}"]`).forEach(b=>b.setAttribute('aria-pressed',linesOf(v).includes(b.dataset.sug)));return}if(e.target.id==='think'){T.draft=v;save()}return}if(e.target.id==='eff')T.eff=+v;else if(e.target.id==='man')T.manual=Math.max(0,Math.min(1440,Math.floor(+v)||0));else return;save();if($('ev')){$('ev').textContent=T.eff+'%';$('ef2').textContent=hm(T.manual*T.eff/100)+' of real focus'}});
M.addEventListener('change',e=>{const i=e.target.id;if(i==='anyc'&&pick){mark();S.col[pick[1]]=e.target.value;redraw()}else if(i==='mon'){T.on=DATE.test(e.target.value)&&e.target.value<=td()?e.target.value:td();e.target.value=T.on;save()}else if(i==='file'&&e.target.files[0]){readFile(e.target.files[0]);e.target.value=''}});
const byId={
  quick(){quick=true;draw();top()},qback(){quick=false;draw();top()},
  back(){const c=card;card=ed=null;redraw();top();$('c-'+c).focus({preventScroll:true})},
  go(){if(T.start){const c=clock();T.manual=Math.min(1440,Math.max(1,Math.round(c.min)));T.on=dayOf(T.start);T.start=null}else{T.start=Date.now();T.ph='';sound()}awake();redraw()},
  later(){T.manual=60;T.on=td();redraw()},
  toss(){T.start=T.manual=T.on=null;redraw();toast('Thrown out')},
  keep(){const m=T.manual;if(!(m>0)){toast('Add some minutes first');return}fixT();const c=curCat(),on=T.on||td();mark();const e={id:nid('l'),at:Date.now(),on,cat:T.cat,sub:T.sub,who:[...T.who],min:m,eff:c.eff?T.eff:100};
    if(c.fam){const b=S.calls.length;S.family.filter(f=>T.who.includes(f.t)).forEach(f=>called(f,on));e.calls=S.calls.slice(b).map(x=>x.id)}
    if(tickLike(x=>!x.call&&(x.t===T.sub||x.t===T.cat),on))e.hk=1;
    S.log.push(e);T.manual=T.on=null;redraw();toast('Saved: '+(e.sub||e.cat)+', '+hm(m),true)},
  unskip(){mark();const r=dayRec(),ids=S.habits[when].map(x=>x.id);r.s=r.s.filter(i=>!ids.includes(i));redraw()},
  newgoal(){ed='+';open=null;draw();$('f-t').focus()},
  mprev(){mb++;redraw()},mnext(){mb=Math.max(0,mb-1);redraw()},
  here(){hereAnyway=true;draw()},fresh(){S=blank();begin();draw();toast('Tap Edit to add your habits')},
  mkback(){share(pack(false),'my-2027-backup-'+cal()+'.json',()=>{localStorage.setItem(KEY+'-backup',cal());draw();toast('Backup made')})},
  rawsave(){share(localStorage.getItem(KEY)||'','my-2027-unreadable.json',()=>{})},
  closeback(){backup=false;draw();top()},
  yes(){mark();S=incoming;incoming=null;backup=false;draw();top();toast('Restored',true)},no(){incoming=null;draw()}};
M.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const q=b.dataset;
  if(b.classList.contains('row')){if(e.detail===0)act(b.closest('li'),'done');return}
  if(byId[b.id]){byId[b.id]();return}
  if(q.sug){const k=q.for,L=linesOf(Q[k]),on=!L.includes(q.sug);Q[k]=(on?[...L,q.sug]:L.filter(x=>x!==q.sug)).join('\n');$('q-'+k).value=Q[k];grow($('q-'+k));keepQ();b.setAttribute('aria-pressed',on);return}
  if(q.pie){pick=pick&&pick[0]===q.pie&&pick[1]===q.name?null:[q.pie,q.name];redraw()}
  else if(q.sw){mark();S.col[pick[1]]=q.sw;redraw()}
  else if(q.when){when=+q.when;ed=null;redraw();top()}
  else if(q.md){T.mode=+q.md;redraw()}else if(q.rg){rg=+q.rg;pick=null;redraw()}
  else if(q.cat){T.cat=q.cat;fixT();redraw()}
  else if(q.sub){T.sub=q.sub;redraw()}
  else if(q.who){const w=q.who;if(w==='Alone')T.who=['Alone'];else{const n=T.auto?[w]:T.who.includes(w)?T.who.filter(x=>x!==w):[...T.who.filter(x=>x!=='Alone'),w];T.who=n.length?n:curCat().fam?[w]:['Alone']}T.auto=0;redraw()}
  else if(q.pv){pv=+q.pv;redraw()}else if(q.mf){mf=+q.mf;redraw()}
  else if(q.card){card=q.card;ed=null;redraw();top()}
  else if(q.goal){open=open===q.goal?null:q.goal;ed=null;redraw()}
  else if(q.chg)openEd('goals',q.chg);
  else if(q.delg){mark();const g=S.goals.find(x=>x.id===q.delg);S.goals=S.goals.filter(x=>x!==g);open=null;redraw();toast('Deleted: '+g.t,true)}
  else if(q.wd){const i=+q.wd;formDays=formDays.includes(i)?formDays.filter(x=>x!==i):[...formDays,i];b.setAttribute('aria-pressed',formDays.includes(i))}
  else if(q.src){formFrom=formFrom.includes(q.src)?formFrom.filter(x=>x!==q.src):[...formFrom,q.src];b.setAttribute('aria-pressed',formFrom.includes(q.src))}
  else if(q.move)move(+q.move)});
setInterval(()=>{if(!S||!T.start)return;const c=clock();if(T.mode&&T.ph&&c.ph!==T.ph)chime();T.ph=c.ph;if(tab==='time'&&$('clock')){$('clock').textContent=mmss(c.t);$('phase').textContent=c.ph}},500);
// Coming back later: move to the right part of the day, and start a new day when there is one.
let hid=Date.now();
const wake=()=>{if(document.visibilityState==='hidden'){hid=Date.now();return}if(!S)return;const n=td(),fresh=n!==seen;awake();
  if(fresh||Date.now()-hid>15*6e4){if(fresh){prev=null;$('toast').hidden=true;mb=0}seen=n;when=nowPart();const busy=ed||editing||backup;if(!busy)draw()}};
document.addEventListener('visibilitychange',wake);
setInterval(()=>{if(S&&td()!==seen&&!ed&&!editing&&!backup){hid=0;wake()}},3e4);

/* ---------- gestures ---------- */
let g=null,last={id:null,t:0};
const TAP=k=>!['h','t','g','r','f'].includes(k);
M.addEventListener('pointerdown',e=>{const r=e.target.closest('.row');if(!r||e.button||g)return;const li=r.closest('li');g={fix:li.dataset.k==='f',r,li,x:e.clientX,y:e.clientY,id:e.pointerId,dx:0,on:false}});
addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;let dx=e.clientX-g.x;const dy=e.clientY-g.y;
  if(!g.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){g=null;return}if(Math.abs(dx)<10||g.fix)return;g.on=true;try{g.r.setPointerCapture(g.id)}catch(_){}g.r.style.transition='none';g.li.querySelector('.under').style.visibility='visible'}
  if(dx>0&&g.li.dataset.k!=='t')dx=Math.min(24,dx/5);g.dx=dx;g.r.style.transform=`translateX(${dx}px)`;g.li.querySelector('.l').style.opacity=dx<0?1:0;g.li.querySelector('.r').style.opacity=dx>0?1:0});
function up(e){if(!g||e.pointerId!==g.id)return;const q=g,k=q.li.dataset.k;g=null;
  if(q.on){const lim=Math.min(120,q.li.clientWidth*.28),a=e.type==='pointercancel'?null:q.dx<-lim?'del':q.dx>lim?'tom':null;q.r.style.transition='transform .18s';
    if(a){q.r.style.transform=`translateX(${a==='del'?-110:110}%)`;setTimeout(()=>act(q.li,a),170)}
    else{q.r.style.transform='';setTimeout(()=>q.li.querySelector('.under').style.visibility='hidden',190)}last.id=null;return}
  if(e.type==='pointercancel')return;const id=q.li.dataset.id;if(TAP(k)){setTimeout(()=>act(q.li,'done'),0);return}
  if(last.id===id&&e.timeStamp-last.t<380){last.id=null;act(q.li,'done')}else last={id,t:e.timeStamp}}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
M.addEventListener('dblclick',e=>e.preventDefault());
M.addEventListener('keydown',e=>{const r=e.target.closest('.row');if(!r)return;const li=r.closest('li');if(li.dataset.k==='f')return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();act(li,'del')}else if(e.key==='ArrowRight'&&li.dataset.k==='t'){e.preventDefault();act(li,'tom')}});

draw();if(S){begin();awake()}
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
