const CLIENT_ID='400428052908-h53v6in5ufhfs0ng88pbpc9763ciu4jg.apps.googleusercontent.com';
const $=s=>document.querySelector(s), DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const COLORS=['#ffc9cf','#ffdcb5','#fff0a8','#cdeec0','#bfe4f8','#d5d0fa','#f3cdec'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{alert('Could not save. Turn off private browsing.')}};
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dow=s=>(new Date(s+'T12:00').getDay()+6)%7;
let EX={},TPL={},profile=load('profile',null),plan=load('plan',null),logs=load('logs',{});
let tab=plan?'plan':'progress',date=key(new Date()),day=dow(date),open=!plan,editing=!plan,swap=null,month=new Date(new Date().getFullYear(),new Date().getMonth(),1);

/* Avatars: [skin, hair colour, style] */
const AV=[['#f1c7a3','#3b2a20','short'],['#8d5a3b','#171212','curly'],['#f5d0b5','#9a4a24','long'],['#c68a62','#231a2e','bun']];
const avatar=n=>{const [skin,hair,s]=AV[n]||AV[0];
 const back={long:`<rect x="13" y="16" width="38" height="42" rx="18" fill="${hair}"/>`,bun:`<circle cx="32" cy="10" r="8" fill="${hair}"/>`}[s]||'';
 const top=s==='curly'?[18,25,32,39,46].map((x,i)=>`<circle cx="${x}" cy="${i%4?17:22}" r="7" fill="${hair}"/>`).join(''):`<path d="M17 29Q17 13 32 13T47 29Q38 19 17 29" fill="${hair}"/>`;
 return `<svg class="av" viewBox="0 0 64 64" role="img" aria-label="Avatar ${n+1}: ${['boy, short hair','boy, curly hair','girl, long hair','girl, hair bun'][n]}"><rect width="64" height="64" fill="${COLORS[n+3]}"/>${back}<path d="M12 64Q14 46 32 46T52 64" fill="#2f4fd8"/><circle cx="32" cy="31" r="15" fill="${skin}"/>${top}<circle cx="26" cy="31" r="2"/><circle cx="38" cy="31" r="2"/><path d="M26 38q6 5 12 0" fill="none" stroke="#22183a" stroke-width="2"/></svg>`};

/* Stick figures: [head x, head y, body lines] */
const POSE={bridge:[10,46,'M16 48L34 34L46 40V54M16 50H30'],squat:[30,12,'M30 19L24 36L42 38L36 56M28 24H48'],lunge:[30,12,'M30 19V36L46 42V56M30 36L20 50L8 52'],
hinge:[46,20,'M40 25L22 32L24 56M40 26V46'],plank:[52,28,'M46 32L10 48M44 34L40 48H52'],push:[52,22,'M46 26L10 48M44 28V50'],
press:[32,22,'M32 29V44L24 58M32 44L40 58M32 32L20 26V8M32 32L44 26V8'],raise:[32,12,'M32 19V42L24 58M32 42L40 58M8 26H56'],curl:[30,12,'M30 19V42L24 58M30 42L36 58M30 24L32 36L44 26'],
core:[10,46,'M16 48H34L42 32L52 40M24 48L20 26'],pull:[30,20,'M30 27V42H46V56M30 30L40 18L46 8M20 8H56'],side:[12,34,'M18 38L40 48L58 50M30 42L56 28'],
walk:[34,10,'M32 17L30 36L42 46V58M30 36L22 48L12 54M32 23L44 30M32 23L20 32'],bike:[36,12,'M34 19L26 34L40 38L36 50M34 23L48 28M14 50a10 10 0 1 0 .1 0M50 40a10 10 0 1 0 .1 0']};
const MAP={bridge:'g1 g2 g5',side:'g3 a4',hinge:'g4 g6 s5 b2',squat:'l1 l4 l6 r2',lunge:'l2 l5',raise:'l3 s4 k2',core:'l7 a1 a3 a5 a6 b1',plank:'a2',push:'s2 c1 c2 r1',press:'s1 s3 r5 c3 c4 c5 c6',curl:'r3 r4 r6',pull:'s6 b3',walk:'k1 k3 k5',bike:'k4'};
const pic=id=>{const k=Object.keys(MAP).find(p=>MAP[p].split(' ').includes(id))||'curl',[x,y,d]=POSE[k];return `<svg class="pic" viewBox="0 0 64 64" aria-hidden="true"><circle cx="${x}" cy="${y}" r="6"/><path d="${d}"/></svg>`};

const allowed=e=>{const p=profile;return (e.equipment==='none'||p.equipment==='gym'||e.equipment===p.equipment)&&e.level<=p.level&&!(e.avoid&&p.avoid.includes(e.avoid))};
function item(e){const g=profile.goal;return {id:e.id,sets:e.unit==='min'?1:(profile.level==1||profile.age>=60?2:3),
 amount:e.unit==='min'?profile.minutes:e.unit==='time'?(profile.level==1?'20':'40'):g==='muscle'?'8-12':g==='fatloss'?'12-15':'15-20',rest:e.unit==='min'?0:e.unit==='reps'&&g==='muscle'?90:45}}
function generate(){
 const groups={lower:['glutes','legs','abs'],upper:['chest','back','shoulders','arms'],core:['abs','glutes','back'],full:['legs','chest','back','glutes','shoulders','abs','arms']};
 const n=profile.minutes<=30?4:profile.minutes<=45?5:6,used={};
 const pick=m=>Object.values(EX).filter(e=>e.muscle===m&&allowed(e)).sort((a,b)=>(used[a.id]||0)-(used[b.id]||0)||(b.equipment!=='none')-(a.equipment!=='none')||b.level-a.level);
 plan=TPL[profile.goal].map(type=>{const items=[];
  const add=e=>{items.push(item(e));used[e.id]=(used[e.id]||0)+1};
  if(type==='cardio'){const c=pick('cardio')[0];if(c)add(c)}
  else if(type!=='rest'){const ms=[...groups[type]].sort((a,b)=>profile.targets.includes(b)-profile.targets.includes(a));
   for(const m of [...ms,...ms.filter(m=>profile.targets.includes(m)),...ms]){if(items.length>=n)break;const e=pick(m).find(x=>!items.some(i=>i.id===x.id));if(e)add(e)}}
  return {type,items}});
 save('plan',plan);
}
const amount=i=>{const u=EX[i.id].unit;return u==='min'?esc(i.amount)+' min':`${esc(i.sets)} × ${esc(i.amount)} ${u==='time'?'sec':'reps'}`};
const card=(i,extra)=>{const e=EX[i.id];return `<div class="card ex">${pic(i.id)}<div><b>${e.name}</b><br><small>${amount(i)}</small><details><summary>How to do it</summary><p>Target: ${e.target}. ${e.how}${i.rest?` Rest ${esc(i.rest)} sec.`:''}</p></details>${extra}</div></div>`};
const sel=(v,list)=>list.map(([k,t])=>`<option value="${k}"${k==v?' selected':''}>${t}</option>`).join('');

function form(){const p=profile||{name:'',avatar:0,age:'',weight:'',height:'',level:1,goal:'muscle',equipment:'none',minutes:45,targets:[],avoid:[]};
 const checks=(n,l)=>l.map(([k,t])=>`<label><input type="checkbox" name="${n}" value="${k}"${p[n].includes(k)?' checked':''}>${t}</label>`).join('');
 return `<form id="f"><label>Name<input name="name" maxlength="30" required value="${esc(p.name)}"></label>
 <div class="pick">${AV.map((a,n)=>`<label><input type="radio" name="avatar" value="${n}"${n==(p.avatar||0)?' checked':''}>${avatar(n)}</label>`).join('')}</div>
 <div class="grid"><label>Age<input name="age" type="number" min="18" max="99" required value="${esc(p.age)}"></label>
 <label>Weight (kg)<input name="weight" type="number" value="${esc(p.weight)}"></label><label>Height (cm)<input name="height" type="number" value="${esc(p.height)}"></label>
 <label>Level<select name="level">${sel(p.level,[[1,'Beginner'],[2,'Intermediate'],[3,'Advanced']])}</select></label>
 <label>Goal<select name="goal">${sel(p.goal,[['muscle','Build muscle'],['fatloss','Lose fat'],['fitness','Cardio fitness']])}</select></label>
 <label>Equipment<select name="equipment">${sel(p.equipment,[['gym','Gym access'],['dumbbell','Dumbbells only'],['none','Nothing']])}</select></label>
 <label>Minutes<select name="minutes">${sel(p.minutes,[[30,30],[45,45],[60,60]])}</select></label></div>
 <b>Focus on</b><div class="chips">${checks('targets',[['glutes','Glutes'],['legs','Legs'],['abs','Abs'],['shoulders','Shoulders'],['chest','Chest'],['arms','Arms']])}</div>
 <b>Pain or limits</b><div class="chips">${checks('avoid',[['k','Knee'],['s','Shoulder'],['b','Lower back']])}</div>
 <p><small>For adults. Check with a doctor if you have pain or a health condition.</small></p><button class="main">Save profile</button></form>`}

function profileBox(){const p=profile;
 if(!p||editing)return `<div class="card profile"><h2>${p?'Edit profile':'Create your profile'}</h2>${form()}</div>`;
 const names={gym:'Gym',dumbbell:'Dumbbells',none:'No equipment',muscle:'Build muscle',fatloss:'Lose fat',fitness:'Cardio fitness'};
 return `<div class="card profile"><div class="row">${avatar(+p.avatar||0)}<div><b>${esc(p.name||'You')}</b><br><small>Age ${esc(p.age)}</small></div><button data-act="open">${open?'Hide':'Show more'}</button></div>
 ${open?`<p>${names[p.goal]}, ${names[p.equipment]}, ${esc(p.minutes)} min<br>${esc(p.weight||'–')} kg, ${esc(p.height||'–')} cm<br>Focus: ${esc(p.targets.join(', ')||'all')}</p><button data-act="edit">Edit</button>`:''}</div>`}

const views={
plan(){if(!plan)return '<p>Create your profile on the Progress page first.</p>';const d=plan[day];
 const opts=Object.values(EX).filter(allowed);
 return `<h1>Your week</h1><div class="row days">${DAYS.map((n,i)=>`<button style="--d:${COLORS[i]}" data-day="${i}" class="${i==day?'on':''}">${n.slice(0,3)}</button>`).join('')}</div>
 <h2><span class="hl">${DAYS[day]}: ${d.type}</span></h2><div class="grid">${d.items.map((i,x)=>{const u=EX[i.id].unit;
  return card(i,`<div class="row"><button data-swap="${x}">Swap</button><button data-remove="${x}">Remove</button></div>
  ${swap===x?`<div class="row">${u==='min'?'':`<label>Sets<input data-x="${x}" data-f="sets" value="${esc(i.sets)}"></label>`}<label>${{reps:'Reps',time:'Seconds',min:'Minutes'}[u]}<input data-x="${x}" data-f="amount" value="${esc(i.amount)}"></label></div><small>Swipe to choose</small><div class="slide">${opts.filter(e=>e.muscle===EX[i.id].muscle&&!d.items.some(j=>j.id===e.id)).map(e=>`<button data-to="${e.id}" data-x="${x}">${pic(e.id)}<br>${e.name}</button>`).join('')||'<small>No other match</small>'}</div>`:''}`)}).join('')||'<p>Rest day.</p>'}</div>
 <label>Add an exercise<select id="add">${sel('',[['','Choose…'],...opts.map(e=>[e.id,e.muscle+': '+e.name])])}</select></label>`},
today(){if(!plan)return '<p>Create your profile on the Progress page first.</p>';
 const i=dow(date),d=plan[i],l=logs[date]||{done:[],skip:[],mood:'',note:''};
 return `<div style="--d:${COLORS[i]}"><h1>Checklist</h1><label>Date<input type="date" id="date" value="${date}" max="${key(new Date())}"></label><h2><span class="hl">${DAYS[i]}: ${d.type}</span></h2>
 <div class="grid">${d.items.map(it=>{const y=l.done.includes(it.id),n=(l.skip||[]).includes(it.id);return card(it,`<div class="row"><button data-mark="done" data-id="${it.id}" aria-pressed="${y}" class="yes${n?' dim':''}">✓ ${y?'Done':'Do'}</button><button data-mark="skip" data-id="${it.id}" aria-pressed="${n}" class="no${y?' dim':''}">✕ ${n?'Skipped':'Skip'}</button></div>`)}).join('')||'<p>Rest day. Take it easy.</p>'}</div>
 <h2>How do you feel?</h2><div class="row">${['😀 Great','🙂 Good','😐 Okay','😓 Tired','😣 Sore'].map(m=>`<button data-mood="${m}" class="${l.mood===m?'on':''}">${m}</button>`).join('')}</div>
 <label>Note<textarea id="note">${esc(l.note)}</textarea></label></div>`},
progress(){const y=month.getFullYear(),m=month.getMonth(),len=new Date(y,m+1,0).getDate();
 let cells=['M','T','W','T','F','S','S'].map(x=>`<small>${x}</small>`).join('')+'<span></span>'.repeat((month.getDay()+6)%7);
 for(let n=1;n<=len;n++){const k=key(new Date(y,m,n)),l=logs[k],r=l&&l.total?l.done.length/l.total:0;cells+=`<button class="l${r===0?0:r<.5?1:r<1?2:3}" data-see="${k}" aria-label="${k}, ${Math.round(r*100)}% done">${n}</button>`}
 return profileBox()+`<div class="card" id="month"><div class="row"><button data-month="-1" aria-label="Previous month">‹</button><b>${month.toLocaleDateString('en',{month:'long',year:'numeric'})}</b><button data-month="1" aria-label="Next month">›</button></div><div class="cal">${cells}</div><p id="detail"><small>Swipe for other months. Darker means more done.</small></p></div>
 <h2>Google Drive</h2><div class="row"><button data-drive="save">Save to Drive</button><button data-drive="load">Load from Drive</button></div>
 <h2>Backup file</h2><div class="row"><button data-act="export">Download</button><label>Restore<input type="file" id="import" accept=".json"></label></div>`}
};
function render(){$('#app').innerHTML=views[tab]();$('#nav').innerHTML=[['plan','Plan'],['today','Checklist'],['progress','Progress']].map(([k,t])=>`<button data-tab="${k}" class="${tab===k?'on':''}">${t}</button>`).join('')}
function log(change){const d=plan[dow(date)],l=logs[date]||{done:[],mood:'',note:''};l.skip=l.skip||[];change(l);
 const ids=d.items.map(i=>i.id);l.done=l.done.filter(id=>ids.includes(id));l.total=ids.length;logs[date]=l;save('logs',logs)}
function restore(b){if(!b.profile||!b.plan)throw 0;({profile,plan}=b);logs=b.logs||{};save('profile',profile);save('plan',plan);save('logs',logs);editing=false;render()}

/* Google Drive (hidden app data folder) */
let token='',expires=0,client;
function drive(action){
 if(token&&Date.now()<expires)return sync(action);
 if(!window.google)return alert('Google sign-in is still loading. Try again.');
 client=client||google.accounts.oauth2.initTokenClient({client_id:CLIENT_ID,scope:'https://www.googleapis.com/auth/drive.appdata',callback:()=>{}});
 client.callback=r=>{if(r.error)return alert('Sign-in failed.');token=r.access_token;expires=Date.now()+(r.expires_in-60)*1000;sync(action)};
 client.requestAccessToken();
}
async function api(url,opt={}){const r=await fetch('https://www.googleapis.com/'+url,{...opt,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});if(!r.ok){if(r.status===401)token='';throw new Error(r.status)}return r.json()}
async function sync(action){try{
 const found=(await api("drive/v3/files?spaces=appDataFolder&fields=files(id,modifiedTime)&q="+encodeURIComponent("name='training.json'"))).files[0];
 const when=found&&new Date(found.modifiedTime).toLocaleString();
 if(action==='load'){if(!found)return alert('Nothing saved in Drive yet.');if(!confirm('Replace this device with the Drive copy from '+when+'?'))return;restore(await api(`drive/v3/files/${found.id}?alt=media`));return alert('Loaded.')}
 if(!profile||!plan)return alert('Create your profile first.');
 if(found&&!confirm('Replace the Drive copy from '+when+'?'))return;
 const id=found?found.id:(await api('drive/v3/files',{method:'POST',body:JSON.stringify({name:'training.json',parents:['appDataFolder']})})).id;
 await api(`upload/drive/v3/files/${id}?uploadType=media`,{method:'PATCH',body:JSON.stringify({profile,plan,logs})});alert('Saved to Drive.');
}catch(e){alert('Drive did not work. Sign in again and retry.')}}

document.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),old=profile;
 const p={...Object.fromEntries(f),targets:f.getAll('targets'),avoid:f.getAll('avoid')};p.level=+p.level;p.minutes=+p.minutes;p.avatar=+p.avatar;
 const sig=o=>JSON.stringify([o.level,o.goal,o.equipment,+o.minutes,o.targets,o.avoid,o.age>=60]);
 const redo=!plan||!old||sig(old)!==sig(p);
 if(redo&&plan&&!confirm('This replaces your current plan and edits. Continue?'))return;
 profile=p;save('profile',p);editing=false;open=false;if(redo){generate();tab='plan'}render();scrollTo(0,0)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('form'))return;const d=b.dataset;
 if(d.tab){tab=d.tab;swap=null;render();scrollTo(0,0)}
 else if(d.day){day=+d.day;swap=null;render()}
 else if(d.swap){swap=swap===+d.swap?null:+d.swap;render()}
 else if(d.to){plan[day].items[d.x]=item(EX[d.to]);swap=null;save('plan',plan);render()}
 else if(d.remove){plan[day].items.splice(+d.remove,1);swap=null;save('plan',plan);render()}
 else if(d.mark){log(l=>{const had=l[d.mark].includes(d.id);l.done=l.done.filter(x=>x!==d.id);l.skip=l.skip.filter(x=>x!==d.id);if(!had)l[d.mark].push(d.id)});render()}
 else if(d.mood){log(l=>l.mood=d.mood);render()}
 else if(d.month){month.setMonth(month.getMonth()+ +d.month);render()}
 else if(d.see){const l=logs[d.see];$('#detail').textContent=d.see+(l?`: ${l.done.length} of ${l.total} done, ${(l.skip||[]).length} skipped. ${l.mood} ${l.note}`:': nothing recorded')}
 else if(d.drive)drive(d.drive);
 else if(d.act==='open'){open=!open;render()}
 else if(d.act==='edit'){editing=true;render()}
 else if(d.act==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({profile,plan,logs})],{type:'application/json'}));a.download='training-backup.json';a.click()}});
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
 if(d.f){plan[day].items[d.x][d.f]=t.value;save('plan',plan);render()}
 else if(t.id==='add'&&t.value){if(!plan[day].items.some(i=>i.id===t.value))plan[day].items.push(item(EX[t.value]));if(plan[day].type==='rest')plan[day].type='custom';save('plan',plan);render()}
 else if(t.id==='note')log(l=>l.note=t.value);
 else if(t.id==='date'&&t.value){date=t.value;render()}
 else if(t.id==='import'){try{restore(JSON.parse(await t.files[0].text()))}catch{alert('That file is not a valid backup.')}}});
let startX=null;
document.addEventListener('touchstart',e=>{startX=e.target.closest('#month')?e.touches[0].clientX:null},{passive:true});
document.addEventListener('touchend',e=>{if(startX===null)return;const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>60){month.setMonth(month.getMonth()+(dx<0?1:-1));render()}});

Promise.all(['exercises.json','templates.json'].map(u=>fetch(u).then(r=>r.json()))).then(([x,t])=>{
 for(const row of x.list)EX[row[0]]=Object.fromEntries(x.fields.map((f,i)=>[f,row[i]]));TPL=t;render();
}).catch(()=>$('#app').textContent='Could not load the exercise files. Open the site through GitHub Pages with all files in the same folder.');
