import { art } from './visuals.js';

const games = {
  repair: {name:'ENIAC: Emergency Repair', hint:'Click 12 flashing red tubes to repair them. Click Fan before the heat hits 100%.', keys:['1–6','Space'], goal:12, time:45},
  tube: {name:'Inside the Vacuum Tube', hint:'Watch the incoming number. Press 0 to block the signal or 1 to let it through. Match 12 before time runs out.', keys:['0','1'], goal:12, time:40},
  logic: {name:'Vacuum Tube Logic Lab', hint:'Look at the four target lamps. Pick NOT, AND, or OR to match the pattern. Get 10 right.', keys:['1','2','3'], goal:10, time:45},
  tycoon: {name:'Computer Tycoon: 1945', hint:'Start green jobs. Build 3 racks and earn $150 to unlock research.', keys:['1','2','3','Space'], goal:150, time:65}
};
const $ = id => document.getElementById(id);
const pick = list => list[Math.floor(Math.random()*list.length)];
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const range = n => Array.from({length:n},(_,i)=>i);
const gates=['normally-closed','series','parallel'];
const symbols=['NOT','AND','OR'];
const gate = (type,a,b) => type==='normally-closed'?1-a:type==='series'?a&b:type==='parallel'?a|b:null;
const initial = {
  repair:{power:2, fan:false, heat:25, tested:[], bad:[]},
  tube:{hot:true, grid:false},
  logic:{wires:[], level:1, a:0, b:0},
  tycoon:{racks:1,cooling:1,supply:2,heat:15,jammed:-1,cooldown:0}
};
const keyFor = id => 'ict.arcade.best.'+id;
let current='', s=null, last=performance.now(), frame=0;
let best=0;

function loadBest() {
  try { return Number(localStorage.getItem(keyFor(current)))||0; }
  catch { return 0; }
}
function saveBest() {
  if(s.score<=best)return;
  best=s.score;
  try { localStorage.setItem(keyFor(current),String(best)); }
  catch { /* Personal best still works for this page. */ }
}

function makeRound() {
  if(!current){s=null;return;}
  best=loadBest();
  s={...initial[current],score:0,combo:0,progress:0,left:games[current].time,
    phase:'ready',age:0,delay:0,feedback:'',lastAction:'',coins:0,options:[],jobs:[],bits:[0,1,0,1],target:0};
}

function nextChallenge() {
  s.age=0;
  s.delay=0;
  if(current==='repair'){
    const tube=pick(range(6).filter(i=>!s.bad.includes(i)));
    if(tube!==undefined)s.bad=[...s.bad,tube];
    s.tested=s.bad;
  } else if(current==='tube'){
    s.target=pick([0,1]);
  } else if(current==='logic'){
    const previous=s.target;
    s.target=pick(range(3).filter(i=>i!==previous));
    s.wires=[];
    s.a=0;s.b=0;
  } else {
    s.options=range(3).map(workshopOffer);
  }
}

function start() {
  makeRound();
  s.phase='play';
  if(current==='repair')s.bad=[];
  nextChallenge();
  draw();
  $('controls').querySelector('button')?.focus({preventScroll:true});
}

function end(won) {
  s.phase=won?'win':'loss';
  if(won)s.score+=Math.ceil(s.left)*3;
  saveBest();
  draw();
}

function hit(amount=1) {
  s.combo++;
  s.progress+=amount;
  s.score+=100+Math.min(10,s.combo-1)*15+(current==='tycoon'?amount*3:0);
  s.feedback=s.combo>=3?`✓  ×${s.combo} combo`:'✓';
  saveBest();
  if(s.progress>=games[current].goal&&(current!=='tycoon'||s.racks>=3)&&current!=='logic')end(true);
}

function miss(message) {
  s.combo=0;
  s.left=Math.max(0,s.left-2);
  s.feedback=message;
}

function act(action) {
  if(action==='start'){start();return;}
  if(s.phase!=='play')return;
  if(s.delay)return;
  s.lastAction=action;
  s.fx=null;
  if(current==='repair'){
    if(action==='fan'){
      if(s.fan)return;
      s.fan=true;s.fanTime=1.6;s.feedback='❄ Cooling';s.fx={kind:'cool'};
    }else{
      const tube=Number(action);
      if(!s.bad.includes(tube)){miss('× Find the red tube');draw();return;}
      s.bad=s.bad.filter(i=>i!==tube);s.tested=s.bad;s.fx={kind:'repair',tube};
      s.heat=Math.max(12,s.heat-3);
      hit();
      if(s.phase==='play'&&!s.bad.length)nextChallenge();
    }
  }else if(current==='tube'){
    const bit=Number(action);
    if(s.delay)return;
    s.grid=Boolean(bit);s.fx={kind:bit===s.target?(bit?'pulse':'blocked'):'jam'};
    if(bit===s.target){hit();if(s.phase==='play')s.delay=.26;}
    else miss('× Match the incoming bit');
  }else if(current==='logic'){
    if(s.delay)return;
    const choice=Number(action);
    s.wires=[gates[choice]];
    [s.a,s.b]=[[0,0],[0,1],[1,0],[1,1]].find(([a,b])=>gate(gates[choice],a,b)!==gate(gates[s.target],a,b))||[1,1];
    s.fx={kind:choice===s.target?'match':'mismatch'};
    if(choice===s.target){
      hit();
      s.feedback=`✓ Correct! ${symbols[choice]} matches all four lamps.`;
      s.delay=2.5;
    }
    else miss('× Lamps differ');
  }else{
    workshopAction(action);
  }
  if(!s.left&&s.phase==='play')end(false);
  else draw();
}

function tick(ms) {
  if(!s||s.phase!=='play')return;
  const dt=ms/1000;
  if(current==='logic'&&s.delay){
    s.delay=Math.max(0,s.delay-dt);
    if(!s.delay){
      if(s.progress>=games.logic.goal){end(true);return;}
      s.fx=null;s.feedback='';nextChallenge();draw();
    }
    return;
  }
  s.left=Math.max(0,s.left-dt);
  s.age+=dt;
  if(s.delay){
    s.delay=Math.max(0,s.delay-dt);
    if(!s.delay){s.fx=null;nextChallenge();draw();}
  }
  if(current==='repair'){
    if(s.fan){s.fanTime-=dt;if(s.fanTime<=0)s.fan=false;}
    s.heat=clamp(s.heat+dt*(s.fan?-29:5+s.bad.length*2),0,100);
    const threshold=Math.max(.8,2.15-s.progress*.08);
    if(s.age>=threshold&&s.bad.length<5){s.fx=null;nextChallenge();draw();}
    if(s.heat>=100){s.feedback='Overheated';s.fx={kind:'burst',tubes:[...s.bad]};end(false);return;}
  }
  if(current==='tube'&&!s.delay&&s.age>=Math.max(1.25,3.1-s.progress*.11)){
    s.fx={kind:'jam'};miss('× Signal missed');nextChallenge();draw();
  }
  if(current==='tycoon')tickWorkshop(dt);
  if(s.left<=0){end(false);return;}
  updateLive();
}

function button(action,label,cls='',pressed=false,disabled=false) {
  return `<button type="button" class="pad ${cls}" data-action="${action}" aria-pressed="${pressed}" ${disabled?'disabled':''}>${label}</button>`;
}

const workshopOffers=[
  {name:'Tables',need:1,pay:16,duration:2.8,life:10},
  {name:'Weather',need:2,pay:37,duration:4.2,life:10},
  {name:'Science lab',need:3,pay:63,duration:5,life:10},
  {name:'Rush order',need:2,pay:49,duration:5.3,life:5.8,rush:true},
  {name:'Rush order',need:3,pay:78,duration:6,life:6.5,rush:true}
];

function workshopOffer(slot) {
  const offer=workshopOffers[slot===0?0:slot===1?1:pick([2,3,4])];
  return {...offer,left:offer.life};
}

function freeRacks() {
  return range(s.racks).filter(rack=>rack!==s.jammed&&!s.jobs.some(job=>job.racks.includes(rack)));
}

function canResearch() {
  return s.racks>=3&&s.progress>=games.tycoon.goal&&s.coins>=45;
}

function workshopAction(action) {
  if(action==='upgrade'){
    if(s.coins<24||s.racks>=5)return;
    s.coins-=24;s.racks++;s.cooling=s.racks;s.supply=s.racks*2;
    s.fx={kind:'build',rack:s.racks-1};s.feedback='↑ Rack installed';
    return;
  }
  if(action==='cool'){
    if(s.cooldown>0)return;
    s.heat=Math.max(0,s.heat-35);s.cooldown=5;s.fx={kind:'cool'};s.feedback='❄ Workshop cooled';
    return;
  }
  if(action==='fix'){
    if(s.jammed<0)return;
    s.fx={kind:'fix',rack:s.jammed};s.jammed=-1;s.heat=Math.max(0,s.heat-20);s.feedback='⚡ Rack back online';
    return;
  }
  if(action==='research'){
    if(!canResearch())return;
    s.coins-=45;s.fx={kind:'research'};end(true);return;
  }
  const slot=Number(action),offer=s.options[slot];
  if(!offer)return;
  const free=freeRacks();
  if(free.length<offer.need){
    s.fx={kind:'reject'};s.feedback=`Need ${offer.need} free racks`;return;
  }
  s.jobs.push({...offer,racks:free.slice(0,offer.need),left:offer.duration});
  s.options[slot]=workshopOffer(slot);
  s.fx={kind:'dispatch'};s.feedback=`▶ ${offer.name} running`;
}

function tickWorkshop(dt) {
  let changed=false;
  const previousCooldown=s.cooldown;
  s.cooldown=Math.max(0,s.cooldown-dt);
  if(previousCooldown>0&&!s.cooldown)changed=true;
  for(let i=0;i<s.options.length;i++){
    s.options[i].left-=dt;
    if(s.options[i].left<=0){s.options[i]=workshopOffer(i);changed=true;}
  }
  const busy=s.jobs.reduce((total,job)=>total+job.racks.length,0);
  s.heat=clamp(s.heat+dt*(busy===0?-12:busy>=2?5*busy:2),0,100);
  const finished=[];
  for(const job of s.jobs){
    if(job.racks.includes(s.jammed))continue;
    job.left-=dt;
    if(job.left<=0)finished.push(job);
  }
  if(finished.length){
    s.jobs=s.jobs.filter(job=>job.left>0);
    for(const job of finished){
      s.coins+=job.pay;s.progress+=job.pay;s.combo++;
      s.score+=job.pay*6+Math.min(5,s.combo)*15;
    }
    saveBest();
    const total=finished.reduce((sum,job)=>sum+job.pay,0);
    s.fx={kind:'pay',amount:total};s.feedback=`✓ Delivered · +$${total}`;changed=true;
  }
  if(s.heat>=100&&s.jammed<0&&s.jobs.length){
    s.jammed=pick(s.jobs.flatMap(job=>job.racks));
    s.heat=75;s.combo=0;s.fx={kind:'fault',rack:s.jammed};
    s.feedback=`⚠ Rack ${s.jammed+1} down!`;changed=true;
  }
  if(changed)draw();
}

function workshopControls() {
  const free=freeRacks().length;
  return '<div class="pad-grid three workshop-offers">'+s.options.map((job,i)=>
    button(i,`${job.rush?'⚡ ':''}${job.name}<small>▥ ${job.need} · +$${job.pay}</small><span class="offer-clock"><i data-offer="${i}"></i></span>`,free>=job.need?'good':'locked')
  ).join('')+'</div>'+
    '<div class="workshop-tools">'+
    button('upgrade','↑ Rack · $24',s.coins>=24&&s.racks<5?'good':'locked',false,s.coins<24||s.racks>=5)+
    button('cool','❄ Cool',s.cooldown?'locked':'',false,Boolean(s.cooldown))+
    (s.jammed>=0?button('fix',`⚡ Fix rack ${s.jammed+1}`,'fault'):'')+
    button('research','⚗ Research · $45',canResearch()?'primary':'locked',false,!canResearch())+
    '</div>';
}

function workshopQueue() {
  if(!s.jobs.length)return '<p class="workshop-idle">No jobs running</p>';
  return '<div class="workshop-queue" aria-label="Running jobs">'+s.jobs.map((job,i)=>
    `<div class="${job.racks.includes(s.jammed)?'job paused':'job'}"><strong>${job.racks.includes(s.jammed)?'⚠':'▶'} ${job.name}</strong><span class="workshop-progress"><i data-job="${i}"></i></span></div>`
  ).join('')+'</div>';
}

function controls() {
  if(s.phase==='ready')return button('start','▶ Play','primary');
  if(s.phase!=='play')return button('start','↻ Play again','primary');
  if(current==='repair')return `<div class="pad-grid sockets">${range(6).map(i=>button(i,`${i+1} ${s.bad.includes(i)?'⚡':'●'}`,s.bad.includes(i)?'fault':'')).join('')}</div>`+
    button('fan','❄ Fan',s.fan?'good':'',s.fan);
  if(current==='tube')return `<div class="pad-grid two">${button(0,'0 · Block','bit zero')}${button(1,'1 · Flow','bit one')}</div>`;
  if(current==='logic')return `<div class="pad-grid three">${symbols.map((name,i)=>button(i,`<span aria-hidden="true">${['◁','⌒','≫'][i]}</span> ${name}<small>${['Flip A','Both 1','Any 1'][i]}</small>`,s.delay&&i===s.target?'good':'',false,Boolean(s.delay))).join('')}</div>`;
  return workshopControls();
}

function challenge() {
  if(s.phase!=='play')return '';
  if(current==='tycoon')return workshopQueue();
  if(current==='tube')return `<div class="signal-strip"><span>INCOMING</span><strong class="pulse-bit">${s.target}</strong><div class="track" aria-hidden="true"><i id="arrival"></i></div></div>`;
  if(current==='logic'){
    const pairs=[[0,0],[0,1],[1,0],[1,1]];
    return '<strong class="lamp-label">Inputs → Target lamps</strong><div class="lamp-grid" aria-label="Target lamps">'+pairs.map(([a,b])=>{
      const out=gate(gates[s.target],a,b);
      return `<span><small>${a} ${b}</small><b class="${out?'lamp on':'lamp'}">${out}</b></span>`;
    }).join('')+'</div>';
  }
  return '';
}

function updateLive() {
  if(!s)return;
  $('stats').innerHTML=`<span>⏱ ${Math.ceil(s.left)}s</span><span>★ ${s.score}</span><span>Best ${best}</span>`+
    (current==='repair'?`<span class="${s.heat>=70?'hot':''}">♨ ${Math.round(s.heat)}%</span>`:current==='tycoon'?`<span>$${s.coins} · ▥ ${freeRacks().length}/${s.racks} free</span><span class="${s.heat>=75?'hot':''}">♨ ${Math.round(s.heat)}%</span>`:'')+
    `<span>${current==='tycoon'?'$':''}${s.progress}/${games[current].goal}</span>`;
  if(current==='tycoon'&&s.phase==='play'){
    for(const meter of $('controls').querySelectorAll('[data-job]')){
      const job=s.jobs[Number(meter.dataset.job)];
      if(job)meter.style.width=((1-job.left/job.duration)*100)+'%';
    }
    for(const meter of $('controls').querySelectorAll('[data-offer]')){
      const offer=s.options[Number(meter.dataset.offer)];
      meter.style.width=(offer.left/offer.life*100)+'%';
    }
  }
  const arrival=$('arrival');
  if(arrival)arrival.style.width=`${clamp(s.age/Math.max(1.25,3.1-s.progress*.11)*100,0,100)}%`;
  if(current==='repair'){
    const gauge=$('visual').querySelector('[data-heat]');
    if(gauge)gauge.setAttribute('width',Math.round(s.heat)*2);
    const value=$('visual').querySelector('[data-heat-label]');
    if(value)value.textContent=`${Math.round(s.heat)}%`;
  }
}

function draw() {
  const focus=document.activeElement?.dataset.action;
  $('visual').innerHTML=art(current,s,false,gate);
  $('visual').classList.toggle('tap-panel',current==='repair'&&s.phase==='play');
  $('controls').innerHTML=challenge()+controls();
  $('feedback').classList.toggle('correct-feedback',current==='logic'&&Boolean(s.delay));
  $('feedback').textContent=s.phase==='win'?'🏆 Mission complete!':s.phase==='loss'?`⏱ Try again${s.feedback==='Overheated'?' · Overheated':''}`:s.feedback;
  updateLive();
  if(focus)$('controls').querySelector(`[data-action="${focus}"]`)?.focus({preventScroll:true});
}

function route() {
  const id=location.hash.slice(1);
  current=Object.hasOwn(games,id)?id:'';
  $('catalog').hidden=Boolean(current);
  $('game').hidden=!current;
  makeRound();
  if(!current){if(id==='activities')$('catalog').querySelector('a')?.focus();return;}
  $('game-title').textContent=games[current].name;
  $('instructions').textContent=games[current].hint;
  $('game-title').tabIndex=-1;
  draw();
  $('game-title').focus();
}

$('catalog').innerHTML=Object.entries(games).map(([id,g])=>`<a class="card" href="#${id}">${art(id,initial[id],true,gate)}<span><strong>${g.name}</strong></span></a>`).join('');
$('visual').addEventListener('click',event=>{
  if(current!=='repair'||s.phase!=='play')return;
  const socket=event.target.closest('[data-socket]');
  if(socket)act(socket.dataset.socket);
});
$('controls').addEventListener('click',event=>{
  const target=event.target.closest('button[data-action]');
  if(target)act(target.dataset.action);
});
document.addEventListener('keydown',event=>{
  if(!s||s.phase!=='play'||event.repeat||event.altKey||event.ctrlKey||event.metaKey)return;
  let action;
  if(current==='tube'&&['0','1'].includes(event.key))action=event.key;
  if(current!=='tube'&&/^[1-6]$/.test(event.key)&&(current==='repair'||Number(event.key)<=3))action=String(Number(event.key)-1);
  if(event.code==='Space'&&(current==='repair'||current==='tycoon'))action=current==='repair'?'fan':'upgrade';
  if(current==='tycoon'&&['c','f','r'].includes(event.key.toLowerCase()))action={c:'cool',f:'fix',r:'research'}[event.key.toLowerCase()];
  if(action!==undefined){event.preventDefault();act(action);}
});
window.addEventListener('hashchange',route);
window.render_game_to_text=()=>JSON.stringify({activity:current,state:s});
window.advanceTime=tick;
function animate(now) {
  const elapsed=now-last;
  last=now;
  if(!document.hidden&&elapsed<500){frame+=elapsed;if(frame>=80){tick(frame);frame=0;}}
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
route();

