const $=s=>document.querySelector(s), DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{alert('Could not save. Turn off private browsing.')}};
let EX={},TPL={},profile=load('profile',null),plan=load('plan',null),logs=load('logs',{}),tab=plan?'plan':'profile',day=(new Date().getDay()+6)%7,date=key(new Date());

function key(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const allowed=e=>{const p=profile;return (e.equipment==='none'||p.equipment==='gym'||e.equipment===p.equipment)&&e.level<=p.level&&!(e.avoid&&p.avoid.includes(e.avoid))};

function item(e){
 const g=profile.goal,strength=e.unit==='reps';
 return {id:e.id,sets:e.unit==='min'?1:(profile.level==1||profile.age>=60?2:3),
  amount:e.unit==='min'?profile.minutes:e.unit==='time'?(profile.level==1?'20':'40'):g==='muscle'?'8-12':g==='fatloss'?'12-15':'15-20',
  rest:e.unit==='min'?0:strength&&g==='muscle'?90:45};
}
function generate(){
 const groups={lower:['glutes','legs','abs'],upper:['chest','back','shoulders','arms'],core:['abs','glutes','back'],full:['legs','chest','back','glutes','shoulders','abs','arms']};
 const n=profile.minutes<=30?4:profile.minutes<=45?5:6, used={};
 const pick=m=>{const pool=Object.values(EX).filter(e=>e.muscle===m&&allowed(e))
  .sort((a,b)=>(used[a.id]||0)-(used[b.id]||0)||(b.equipment!=='none')-(a.equipment!=='none')||b.level-a.level);
  return pool};
 plan=TPL[profile.goal].map(type=>{
  if(type==='rest')return {type,items:[]};
  if(type==='cardio'){const c=pick('cardio')[0];if(!c)return {type,items:[]};used[c.id]=(used[c.id]||0)+1;return {type,items:[item(c)]}}
  const ms=[...groups[type]].sort((a,b)=>profile.targets.includes(b)-profile.targets.includes(a));
  const order=[...ms,...ms.filter(m=>profile.targets.includes(m)),...ms],items=[];
  for(const m of order){if(items.length>=n)break;
   const e=pick(m).find(x=>!items.some(i=>i.id===x.id));
   if(e){items.push(item(e));used[e.id]=(used[e.id]||0)+1}}
  return {type,items};
 });
 save('plan',plan);
}

const amountText=i=>{const u=EX[i.id].unit;return u==='min'?esc(i.amount)+' min':`${esc(i.sets)} sets × ${esc(i.amount)} ${u==='time'?'sec':'reps'}, rest ${esc(i.rest)} sec`};
const info=i=>{const e=EX[i.id];return `<b>${e.name}</b><br><small>Target: ${e.target}</small><p>${e.how}</p><div>${amountText(i)}</div>`};
const sel=(v,list)=>list.map(([k,t])=>`<option value="${k}"${k==v?' selected':''}>${t}</option>`).join('');

const views={
profile(){const p=profile||{age:'',weight:'',height:'',level:1,goal:'muscle',equipment:'none',minutes:45,targets:[],avoid:[]};
 const checks=(name,list)=>list.map(([k,t])=>`<label><input type="checkbox" name="${name}" value="${k}"${p[name].includes(k)?' checked':''}>${t}</label>`).join('');
 return `<h1>Your profile</h1><form id="f" class="card">
 <div class="grid"><label>Age<input name="age" type="number" min="18" max="99" required value="${esc(p.age)}"></label>
 <label>Weight (kg)<input name="weight" type="number" min="30" max="300" value="${esc(p.weight)}"></label>
 <label>Height (cm)<input name="height" type="number" min="100" max="250" value="${esc(p.height)}"></label>
 <label>Level<select name="level">${sel(p.level,[[1,'Beginner'],[2,'Intermediate'],[3,'Advanced']])}</select></label>
 <label>Goal<select name="goal">${sel(p.goal,[['muscle','Build muscle'],['fatloss','Lose fat'],['fitness','Cardio fitness']])}</select></label>
 <label>Equipment<select name="equipment">${sel(p.equipment,[['gym','Gym access'],['dumbbell','Dumbbells only'],['none','Nothing']])}</select></label>
 <label>Minutes per session<select name="minutes">${sel(p.minutes,[[30,30],[45,45],[60,60]])}</select></label></div>
 <h2>Muscles to focus on</h2><div class="chips">${checks('targets',[['glutes','Glutes'],['legs','Legs'],['abs','Abs'],['shoulders','Shoulders'],['chest','Chest'],['arms','Arms']])}</div>
 <h2>Any pain or limits?</h2><div class="chips">${checks('avoid',[['k','Knee'],['s','Shoulder'],['b','Lower back']])}</div>
 <p><small>For adults. If you have pain or a health condition, check with a doctor first.</small></p>
 <button class="main">Create my 7-day plan</button></form>`},

plan(){if(!plan)return '<p>Fill in your profile first.</p>';const d=plan[day];
 const options=Object.values(EX).filter(allowed).map(e=>[e.id,e.muscle+': '+e.name]).sort((a,b)=>a[1].localeCompare(b[1]));
 return `<h1>Your week</h1><div class="row">${DAYS.map((n,i)=>`<button data-day="${i}" class="${i==day?'on':''}">${n.slice(0,3)}</button>`).join('')}</div>
 <h2>${DAYS[day]}: ${d.type==='rest'?'rest and recover':d.type}</h2><div class="grid">${d.items.map((i,x)=>`<div class="card">${info(i)}
 <div class="row">${EX[i.id].unit==='min'?'':`<label>Sets<input data-x="${x}" data-f="sets" value="${esc(i.sets)}"></label>`}
 <label>${{reps:'Reps',time:'Seconds',min:'Minutes'}[EX[i.id].unit]}<input data-x="${x}" data-f="amount" value="${esc(i.amount)}"></label></div>
 <label>Swap exercise<select data-x="${x}" data-f="id">${sel(i.id,options.some(o=>o[0]===i.id)?options:[[i.id,EX[i.id].name],...options])}</select></label>
 <button data-remove="${x}">Remove</button></div>`).join('')}</div>
 <label>Add an exercise<select id="add">${sel('',[['','Choose…'],...options])}</select></label>`},

today(){if(!plan)return '<p>Fill in your profile first.</p>';
 const i=(new Date(date+'T12:00').getDay()+6)%7,d=plan[i],l=logs[date]||{done:[],mood:'',note:''};
 return `<h1>Checklist</h1><label>Date<input type="date" id="date" value="${date}" max="${key(new Date())}"></label><h2>${DAYS[i]}: ${d.type}</h2>
 <div class="grid">${d.items.map(it=>`<label class="card"><input type="checkbox" data-done="${it.id}"${l.done.includes(it.id)?' checked':''}>${info(it)}</label>`).join('')||'<p>Rest day. Take it easy.</p>'}</div>
 <h2>How do you feel?</h2><div class="row">${['😀 Great','🙂 Good','😐 Okay','😓 Tired','😣 Sore'].map(m=>`<button data-mood="${m}" class="${l.mood===m?'on':''}">${m}</button>`).join('')}</div>
 <label>Note<textarea id="note">${esc(l.note)}</textarea></label><small>Saved automatically.</small>`},

progress(){const start=new Date();start.setHours(12,0,0,0);start.setDate(start.getDate()-((start.getDay()+6)%7)-175);let cells='';
 for(let n=0;n<182;n++){const d=new Date(start);d.setDate(start.getDate()+n);const k=key(d);if(k>key(new Date()))break;
  const l=logs[k],r=l&&l.total?l.done.length/l.total:0,lv=r===0?0:r<.5?1:r<1?2:3;
  cells+=`<button class="l${lv}" data-see="${k}" aria-label="${k}: ${Math.round(r*100)}% done" title="${k}"></button>`}
 return `<h1>Progress</h1><div class="card"><div id="heat">${cells}</div><small>Last 26 weeks. Darker means more of that day's plan was done. Tap a box.</small><p id="detail"></p></div>
 <h2>Backup</h2><div class="row"><button id="export">Download backup</button><label>Restore<input type="file" id="import" accept=".json"></label></div>`}
};

function render(){
 $('#app').innerHTML=views[tab]();
 $('#nav').innerHTML=[['profile','Profile'],['plan','Plan'],['today','Checklist'],['progress','Progress']].map(([k,t])=>`<button data-tab="${k}" class="${tab===k?'on':''}">${t}</button>`).join('');
 const h=$('#heat');if(h)h.scrollLeft=h.scrollWidth;
}
function log(change){
 const d=plan[(new Date(date+'T12:00').getDay()+6)%7],l=logs[date]||{done:[],mood:'',note:''};
 change(l);const ids=d.items.map(i=>i.id);l.done=l.done.filter(id=>ids.includes(id));l.total=ids.length;logs[date]=l;save('logs',logs);
}
document.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
 if(plan&&!confirm('Replace your current plan and edits?'))return;
 profile={...Object.fromEntries(f),targets:f.getAll('targets'),avoid:f.getAll('avoid')};
 profile.level=+profile.level;profile.minutes=+profile.minutes;save('profile',profile);generate();tab='plan';render();scrollTo(0,0)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){tab=d.tab;render();scrollTo(0,0)}
 else if(d.day){day=+d.day;render()}
 else if(d.remove){plan[day].items.splice(+d.remove,1);save('plan',plan);render()}
 else if(d.mood){log(l=>l.mood=d.mood);render()}
 else if(d.see){const l=logs[d.see];$('#detail').textContent=d.see+(l?`: ${l.done.length} of ${l.total} done. ${l.mood} ${l.note}`:': nothing recorded')}
 else if(b.id==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({profile,plan,logs})],{type:'application/json'}));a.download='training-backup.json';a.click()}});
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
 if(d.f){if(d.f==='id'){if(plan[day].items.some((i,x)=>i.id===t.value&&x!=d.x))alert('Already in this day.');else plan[day].items[d.x]=item(EX[t.value])}else plan[day].items[d.x][d.f]=t.value;save('plan',plan);render()}
 else if(t.id==='add'&&t.value){if(!plan[day].items.some(i=>i.id===t.value))plan[day].items.push(item(EX[t.value]));if(plan[day].type==='rest')plan[day].type='custom';save('plan',plan);render()}
 else if(d.done)log(l=>{l.done=l.done.filter(x=>x!==d.done);if(t.checked)l.done.push(d.done)});
 else if(t.id==='note')log(l=>l.note=t.value);
 else if(t.id==='date'&&t.value){date=t.value;render()}
 else if(t.id==='import'){try{const b=JSON.parse(await t.files[0].text());if(!b.profile||!b.plan)throw 0;
  ({profile,plan}=b);logs=b.logs||{};save('profile',profile);save('plan',plan);save('logs',logs);render()}catch{alert('That file is not a valid backup.')}}});

Promise.all(['exercises.json','templates.json'].map(u=>fetch(u).then(r=>r.json()))).then(([x,t])=>{
 for(const row of x.list)EX[row[0]]=Object.fromEntries(x.fields.map((f,i)=>[f,row[i]]));
 TPL=t;render();
}).catch(()=>$('#app').textContent='Could not load the exercise files. Open this site through GitHub Pages, with all three files in the same folder.');
