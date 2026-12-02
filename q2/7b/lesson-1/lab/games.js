import { art } from './visuals.js';

const games = {
  repair: {name:'ENIAC: Emergency Repair', hint:'Click 12 flashing red tubes to repair them. Click Fan before the heat hits 100%.', keys:['1–6','Space'], goal:12, time:45},
  tube: {name:'Inside the Vacuum Tube', hint:'Watch the incoming number. Press 0 to block the signal or 1 to let it through. Match 12 before time runs out.', keys:['0','1'], goal:12, time:40},
  logic: {name:'Vacuum Tube Logic Lab', hint:'Look at the four target lamps. Pick NOT, AND, or OR to match the pattern. Get 10 right.', keys:['1','2','3'], goal:10, time:45},
  tycoon: {name:'Computer Tycoon: 1945', hint:'Choose green jobs to earn money. Spend $18 on each extra rack. Build 3 racks and earn $120 in total.', keys:['1','2','3','Space'], goal:120, time:50}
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
  tycoon:{racks:1,cooling:1,supply:2}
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
    phase:'ready',age:0,delay:0,feedback:'',lastAction:'',coins:0,options:[],bits:[0,1,0,1],target:0};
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
    const ready=pick(range(s.racks).map(i=>i+1));
    s.options=[ready,1+Math.floor(Math.random()*5),1+Math.floor(Math.random()*5)];
    s.options.sort((a,b)=>a-b);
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
    if(action==='upgrade'){
      if(s.coins<18||s.racks>=5)return;
      s.coins-=18;s.racks++;s.fx={kind:'build',rack:s.racks-1};s.cooling=s.racks;s.supply=s.racks*2;s.feedback='↑ Rack installed';
      if(s.progress>=games[current].goal&&s.racks>=3)end(true);
      else nextChallenge();
    }else{
      const need=s.options[Number(action)];
      if(need>s.racks){s.fx={kind:'reject'};miss('× Need more racks');draw();return;}
      const payment=6+need*6;
      s.coins+=payment;s.fx={kind:'pay',amount:payment};
      hit(payment);
      if(s.phase==='play')nextChallenge();
    }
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
  if(current==='tycoon'&&s.age>=3.2){s.fx=null;nextChallenge();draw();}
  if(s.left<=0){end(false);return;}
  updateLive();
}

function button(action,label,cls='',pressed=false,disabled=false) {
  return `<button type="button" class="pad ${cls}" data-action="${action}" aria-pressed="${pressed}" ${disabled?'disabled':''}>${label}</button>`;
}

function controls() {
  if(s.phase==='ready')return button('start','▶ Play','primary');
  if(s.phase!=='play')return button('start','↻ Play again','primary');
  if(current==='repair')return `<div class="pad-grid sockets">${range(6).map(i=>button(i,`${i+1} ${s.bad.includes(i)?'⚡':'●'}`,s.bad.includes(i)?'fault':'')).join('')}</div>`+
    button('fan','❄ Fan',s.fan?'good':'',s.fan);
  if(current==='tube')return `<div class="pad-grid two">${button(0,'0 · Block','bit zero')}${button(1,'1 · Flow','bit one')}</div>`;
  if(current==='logic')return `<div class="pad-grid three">${symbols.map((name,i)=>button(i,`<span aria-hidden="true">${['◁','⌒','≫'][i]}</span> ${name}<small>${['Flip A','Both 1','Any 1'][i]}</small>`,s.delay&&i===s.target?'good':'',false,Boolean(s.delay))).join('')}</div>`;
  return `<div class="pad-grid three">${s.options.map((need,i)=>button(i,`▥ ${need}<small>+$${6+need*6}</small>`,need<=s.racks?'good':'locked')).join('')}</div>`+
    button('upgrade',`↑ Rack · $18`,s.coins>=18&&s.racks<5?'good':'locked');
}

function challenge() {
  if(s.phase!=='play')return '';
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
    (current==='repair'?`<span class="${s.heat>=70?'hot':''}">♨ ${Math.round(s.heat)}%</span>`:current==='tycoon'?`<span>$${s.coins} · ▥ ${s.racks}</span>`:'')+
    `<span>${current==='tycoon'?'$':''}${s.progress}/${games[current].goal}</span>`;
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

