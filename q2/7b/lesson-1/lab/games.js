import { art } from './visuals.js';

const games = {
  repair: ['ENIAC: Emergency Repair', 'Diagnose tubes, balance heat and power, and transmit three results before the deadline.'],
  tube: ['Inside the Vacuum Tube', 'Heat the cathode and change the grid voltage to send three coded dispatches through interference.'],
  logic: ['Vacuum Tube Logic Lab', 'Wire switches, test every input, and build a one-bit binary adder.'],
  tycoon: ['Computer Tycoon: 1945', 'Build a computer business, fulfill contracts, and fund transistor research.']
};

const $ = id => document.getElementById(id);
const button = (label, action, attributes = '') => `<button type="button" data-action="${action}" ${attributes}>${label}</button>`;
const row = (...items) => `<div class="actions">${items.join('')}</div>`;
const shuffle = items => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
const sequence = length => Array.from({length},(_,i)=>i);
const makeJobs = () => sequence(3).map((_,i)=>{
  const [a,b] = shuffle(sequence(26).map(n=>n+8)).slice(0,2);
  const answer = i===1?a*b:a+b;
  return {a,b,multiply:i===1,answer,choices:shuffle([answer,answer+3,answer-2,answer+8])};
});
const packets = () => {
  const [first,second] = shuffle([9,10,11,12,13,14]).slice(0,2);
  return [5,first,second].map(value=>({value,bits:sequence(4).map(i=>(value>>(3-i))&1)}));
};
const contracts = [
  {name:'University tables', racks:1, payout:42, wear:1},
  {name:'Weather bureau', racks:1, payout:51, wear:2},
  {name:'Engineering survey', racks:2, payout:81, wear:1},
  {name:'Priority research', racks:2, payout:106, wear:3},
  {name:'National statistics', racks:3, payout:129, wear:2}
];

const levels = ['NOT', 'AND', 'OR', 'Binary adder'];
const newStates = {
  repair: () => ({ running:false, paused:false, left:120, heat:24, power:0, fan:false, spare:5, bad:shuffle(sequence(6)).slice(0,2), tested:[], completed:0, jobs:makeJobs(), charge:100, diagnostic:0, end:'' }),
  tube: () => ({ hot:false, grid:false, sent:[], streak:0, bestStreak:0, packets:packets(), integrity:3, recalibrate:false, clean:0, end:'' }),
  logic: () => ({ level:0, wires:[], a:0, b:0, passed:[], probe:[Math.floor(Math.random()*2),0], end:'' }),
  tycoon: () => ({ cash:95, stock:0, racks:0, cooling:0, supply:2, jobs:0, ledger:[], week:1, maxWeeks:7, end:'' })
};

let current = '';
let state;
let feedback = '';
let elapsedRemainder = 0;

function gate(topology, a, b) {
  if (topology === 'normally-closed') return 1-a;
  if (topology === 'series') return a & b;
  if (topology === 'parallel') return a | b;
  if (topology === 'xor') return a ^ b;
  return null;
}

function renderRepair() {
  const s=state;
  const stats=[`Time ${Math.ceil(s.left)}s`,`Heat ${Math.round(s.heat)}%`,`Reserve ${Math.floor(s.charge)}%`,
    `Cooling ${s.fan?'On':'Off'}`,`Spare tubes ${s.spare}`,`Jobs ${s.completed}/3`];
  if(!s.running||s.end)return [stats,s.end?'':row(button('Start repair shift','start','class="primary"'))];
  if(s.paused)return [stats,row(button('Resume repair shift','pause','class="primary"'))];
  const job=s.jobs[s.completed];
  const clue = s.bad.length ? `Panel report: ${s.bad.length} faulty tube${s.bad.length===1?'':'s'} across ${[...new Set(s.bad.map(i=>i<3?'bank A (tubes 1–3)':'bank B (tubes 4–6)'))].join(' and ')}.` : 'Panel report: all tubes operational.';
  return [stats,`<div class="mission"><strong>Job ${s.completed+1} · ${['University','Engineering','Statistics'][s.completed]}</strong><p>${clue}</p></div>` +
    row(button('Pause','pause'),...['Power off','Low power','High power'].map((name,i)=>button(name,`power${i}`,`aria-pressed="${s.power===i}"`)),button('Cooling fans','fan',`aria-pressed="${s.fan}"`))+
    '<div class="team" aria-label="Tube diagnostic controls">'+sequence(6).map(i=>{
      const known=s.tested.includes(i);
      return button(known?(s.bad.includes(i)?`Replace tube ${i+1}`:`Tube ${i+1} ✓`):`Test tube ${i+1}`,`socket${i}`,known?(s.bad.includes(i)?'class="alert"':'disabled'):'');
    }).join('')+'</div>'+
    `<strong>Transmit ${job.a} ${job.multiply?'×':'+'} ${job.b}</strong>`+
    row(...job.choices.map(n=>button(n,`answer${n}`)))];
}

function repair(action) {
  const s=state;
  if(action==='start'){s.running=true;feedback='Use the panel report to narrow your search. Power off to replace tubes.';return;}
  if(!s.running||s.end)return;
  if(action==='pause'){s.paused=!s.paused;feedback=s.paused?'Repair shift paused.':'Repair shift resumed.';return;}
  if(s.paused)return;
  if(action.startsWith('power')){s.power=Number(action.slice(5));feedback=s.power===1?'Low power restores reserve slowly.':'Power adjusted.';return;}
  if(action==='fan'){s.fan=!s.fan;feedback=s.fan?'Fans are cooling the cabinets.':'Fans stopped.';return;}
  if(action.startsWith('socket')){
    const i=Number(action.slice(6));
    if(s.tested.includes(i)&&s.bad.includes(i)){
      if(s.power){feedback='Switch off before replacing a tube.';return;}
      s.bad=s.bad.filter(n=>n!==i);
      s.spare--;
      feedback=`Tube ${i+1} replaced.`;
    }else if(!s.tested.includes(i)){
      s.tested.push(i);
      if(s.bad.includes(i))s.diagnostic+=10;
      else s.left=Math.max(0,s.left-3);
      feedback=s.bad.includes(i)?`Tube ${i+1} failed the test.`:`Tube ${i+1} passed. Testing a working tube costs 3 seconds.`;
    }
    return;
  }
  if(!action.startsWith('answer'))return;
  if(s.bad.length){feedback='The faulty tube blocks the calculation.';return;}
  if(s.power!==2){feedback='Switch to high power to run the calculation.';return;}
  if(!s.fan||s.heat>=82){feedback='Use the fans and cool below 82% first.';return;}
  if(s.charge<22){feedback='Reserve too low. Switch off or use low power to recharge.';return;}
  if(Number(action.slice(6))!==s.jobs[s.completed].answer){s.mistakes++;feedback='That result was rejected. Check the calculation.';return;}
  s.completed++;
  s.charge-=22;
  s.heat=Math.min(99,s.heat+16);
  if(s.completed===s.jobs.length){
    s.finishBonus=Math.floor(s.left)+Math.floor(s.charge/5)+(s.heat<70?20:0);
    s.end='win';
    feedback='All jobs delivered. The shift depended on spare tubes, cooling and enough power for each calculation.';
  }else{
    s.bad=shuffle(sequence(6)).slice(0,1);
    s.tested=[];
    if(s.completed===2){s.fan=false;s.heat=Math.min(96,s.heat+12);}
    feedback=s.completed===2?'The cooling breaker tripped and another tube failed. Restore cooling before the final job.':'Result accepted. A new tube failed. Check its bank and save power for the next job.';
  }
}

function renderTube() {
  const s=state, packet=Math.min(2,Math.floor(s.sent.length/4));
  const target=s.packets[packet];
  const output=Number(s.hot&&s.grid);
  const shown=packet===0?target.bits.join(' '):'decode the dispatch';
  const stats=[`Packet ${packet+1}/3`,`Cathode ${s.hot?'Hot':'Cold'}`,`Grid ${s.grid?'Near 0 V':'Negative'}`,
    `Output ${output}`,`Signal integrity ${s.integrity}/3`];
  const options=s.recalibrate?'disabled':'';
  return [stats,`<div class="mission"><strong>${['Training dispatch','After-hours dispatch','Emergency dispatch'][packet]} · code ${target.value}</strong><p>
    ${packet===0?`Send ${shown} from left to right.`:'Use the four place values in the packet log. Select the values that add up to the dispatch code, then send their bits left to right.'}
    ${s.recalibrate?' Grid interference detected. Re-sync before sending.':''}</p></div>`+
    (s.end?'':row(button('Cathode heater','heater',`aria-pressed="${s.hot}"`),button('Change grid voltage','grid',`aria-pressed="${s.grid}"`),
      button('Send output bit','send',`class="primary" ${options}`),
      ...(s.recalibrate?[button('Re-sync grid','sync')]:[])))];
}

function tube(action) {
  const s=state;
  if(s.end)return;
  if(action==='heater'){s.hot=!s.hot;feedback=s.hot?'The heated cathode releases electrons.':'The cathode is cold.';return;}
  if(action==='grid'){s.grid=!s.grid;feedback=s.grid?'The grid allows electrons to reach the plate.':'The negative grid cuts off the plate current.';return;}
  if(action==='sync'){s.recalibrate=false;s.grid=false;feedback='Grid re-synced to 0. Set the output for the next bit.';return;}
  if(action!=='send')return;
  if(s.recalibrate){feedback='Re-sync the grid so the receiver can read your next bit.';return;}
  if(!s.hot){feedback='Heat the cathode first. The grid switches the current while the cathode stays hot.';return;}
  const index=s.sent.length;
  const bit=Number(s.grid);
  const expected=s.packets[Math.floor(index/4)].bits[index%4];
  if(bit!==expected){
    s.integrity--;s.mistakes++;s.streak=0;
    feedback='The receiver rejected that bit. Use the matching place value and try again.';
    if(!s.integrity){s.end='loss';feedback='Signal lost after three rejected bits. Restart and check each dispatch code against 8, 4, 2 and 1.';}
    return;
  }
  s.sent.push(bit);s.streak++;s.bestStreak=Math.max(s.bestStreak,s.streak);
  if(s.sent.length===12){s.end='win';feedback='All three dispatches received. You used the grid to switch the plate current and encode numbers in binary.';return;}
  if(s.sent.length===6||s.sent.length===9){s.recalibrate=true;s.grid=!s.grid;feedback='Interference changed the grid voltage. Re-sync before sending the next bit.';return;}
  feedback=s.sent.length%4===0?'Packet accepted. Decode the next dispatch.':'Bit accepted.';
}

const wiring = [
  ['normally-closed','Normally closed switch controlled by A'],
  ['series','A and B in series'],
  ['parallel','A and B in parallel'],
  ['xor','(A OR B) AND NOT (A AND B)']
];
function selector(name, value, options) {
  return `<select data-action="${name}"><option value="">Choose wiring</option>${options.map(([id,label]) =>
    `<option value="${id}" ${id===value?'selected':''}>${label}</option>`).join('')}</select>`;
}
function logicExpected(level,a,b) {
  return [1-a,a&b,a|b,a^b][level];
}

const circuitBriefs=[
  ['Darkroom alarm','Turn on the alarm when the light sensor is off.'],
  ['Launch interlock','Launch only when both engineers turn their keys.'],
  ['Backup station','Sound the bell when either sensor trips, including when both trip.'],
  ['Binary checkout','Report the low bit on Sum and the high bit on Carry.']
];

function renderLogic() {
  const s=state;
  const oneInput=s.level===0, adder=s.level===3;
  const stats=[`Circuit ${s.level+1}/4`,`A: ${s.a}`,...(!oneInput?[`B: ${s.b}`]:[]),
    `${adder?'Sum':'Output'}: ${gate(s.wires[0],s.a,s.b)??'—'}`,...(adder?[`Carry: ${gate(s.wires[1],s.a,s.b)??'—'}`]:[])];
  if(s.end)return [stats,''];
  const [name,brief]=circuitBriefs[s.level];
  const ready=s.wires[0]&&(!adder||s.wires[1]);
  const [a,b]=s.probe;
  return [stats,`<div class="mission"><strong>${name} · Build ${levels[s.level]}</strong><p>${brief}${adder?' When both inputs are 1, the displayed result is 10₂.':''}</p></div>`+
    `<div class="actions"><label>${adder?'Sum wire':'Output wire'} ${selector('wire0',s.wires[0],adder?wiring:wiring.slice(0,3))}</label>`+
    (adder?`<label>Carry wire ${selector('wire1',s.wires[1],wiring)}</label>`:'')+'</div>'+
    row(button('Toggle A','a',`aria-pressed="${!!s.a}"`),...(!oneInput?[button('Toggle B','b',`aria-pressed="${!!s.b}"` )]:[]))+
    (s.passed.length?row(button('Unlock next circuit','next','class="primary"')):`<strong>Predict the ${adder?'sum':'output'} for A = ${a}${oneInput?'':`, B = ${b}`}, then run all tests.</strong>`+
      row(button('Predict 0','predict0',ready?'':'disabled'),button('Predict 1','predict1',ready?'':'disabled')))];
}

function logic(action,value) {
  const s=state;
  if(s.end)return;
  if(action.startsWith('wire')){
    s.wires[Number(action.slice(4))]=value;
    s.passed=[];
    feedback='Wiring updated. Predict a result, then run the test sweep.';
    return;
  }
  if(action==='a'||action==='b'){s[action]=1-s[action];return;}
  if(action==='next'&&s.passed.length){
    s.level++;s.a=0;s.b=0;s.wires=[];s.passed=[];
    s.probe=shuffle([[0,1],[1,0],[1,1],[0,0]])[0];
    feedback='New circuit challenge unlocked.';
    return;
  }
  if(!action.startsWith('predict')||!s.wires[0]||(s.level===3&&!s.wires[1]))return;
  const adder=s.level===3;
  const inputs=s.level===0?[[0,0],[1,0]]:[[0,0],[0,1],[1,0],[1,1]];
  const broken=inputs.find(([a,b])=>gate(s.wires[0],a,b)!==logicExpected(s.level,a,b)||(adder&&gate(s.wires[1],a,b)!==(a&b)));
  if(broken){
    [s.a,s.b]=broken;
    s.mistakes++;
    feedback=`Test failed at A = ${s.a}${s.level===0?'':`, B = ${s.b}`}. Expected ${logicExpected(s.level,s.a,s.b)}${adder?' for Sum and '+(s.a&s.b)+' for Carry':''}. Try a different connection.`;
    return;
  }
  [s.a,s.b]=s.probe;
  if(Number(action.slice(-1))!==logicExpected(s.level,s.a,s.b)){
    s.mistakes++;
    feedback='The wiring passed, but your prediction missed. Read the lamp and try again.';
    return;
  }
  s.passed=inputs.map(([a,b])=>a*2+b);
  for(const input of s.passed)s.validated.add(s.level+':'+input);
  feedback='Your prediction matched, and every input passed.';
  if(adder){s.end='win';feedback='Adder complete. You built four circuits and correctly predicted how they switch.';}
}

function renderTycoon() {
  const s=state;
  const stats=[`Week ${Math.min(s.week,s.maxWeeks)}/${s.maxWeeks}`,`Cash $${s.cash}`,`Spare tubes ${s.stock}`,`Racks ${s.racks}/5`,`Supply ${s.supply} kW`,`Cooling ${s.cooling}`];
  if(s.end)return [stats,''];
  if(s.finalResearch)return [stats,row(button('Fund transistor research','research','class="primary"'))];
  const offers=market(s);
  return [stats,`<div class="mission"><strong>Fund transistor research before the end of week ${s.maxWeeks}</strong><p>Build two racks, deliver two contracts and save $120. Choose one contract or wait each week. You can shop before choosing.</p></div>`+
    row(button('Buy 4 tubes · $16','buy'),button('Build rack · $18 + 4 tubes','build'),button('Add 2 kW · $20','supply'),button('Cool one rack · $14','cool'))+
    '<div class="offer-grid">'+offers.map(({name,racks,payout,wear,id})=>{
      const ready=s.racks>=racks&&s.supply>=racks*2&&s.cooling>=racks&&s.stock>=wear;
      return `<article><strong>${name}</strong><p>Net $${payout-racks*5} · ${racks} rack${racks===1?'':'s'} · ${wear} spare tube${wear===1?'':'s'}</p>${button(ready?'Accept contract':'Check requirements',`offer${id}`,ready?'class="primary"':'')}</article>`;
    }).join('')+'</div>'+
    row(button('Wait a week','wait'),button('Research transistors · $120','research'))+
    '<p>Each running rack needs 2 kW and cooling. The net payment accounts for electricity. Each job also uses the stated number of spare tubes.</p>'];
}

function market(s) {
  const order = s.week%2 ? [0,2,3] : [1,2,4];
  return order.map(id=>({...contracts[id],id}));
}

function tycoon(action) {
  const s=state;
  if(s.end||(s.finalResearch&&action!=='research'))return;
  const costs={buy:16,build:18,supply:20,cool:14,research:120};
  if(action in costs && s.cash<costs[action]){feedback='The cash balance is too low for that purchase.';return;}
  if(action==='build'&&(s.stock<4||s.racks>=5)){feedback=s.racks>=5?'The workshop holds five racks.':'A rack needs four tubes.';return;}
  if(action==='research'&&(s.racks<2||s.jobs<2)){feedback='Build two racks and deliver two contracts before researching.';return;}
  if(action in costs)s.cash-=costs[action];
  if(action==='buy'){s.stock+=4;feedback='Four tubes added to stock.';}
  if(action==='build'){s.stock-=4;s.racks++;feedback='Rack installed. Make sure you have enough power and cooling for your next contract.';}
  if(action==='supply'){s.supply+=2;feedback='Electrical capacity expanded.';}
  if(action==='cool'){s.cooling++;feedback='Cooling now supports one more rack.';}
  if(action==='research'){s.end='win';feedback='Research funded. Smaller transistor switches could cut electricity and cooling costs.';return;}
  if(action.startsWith('offer')){
    const job=market(s).find(j=>j.id===Number(action.slice(5)));
    if(!job)return;
    const {racks:used,payout:gross,wear,name}=job;
    if(s.racks<used||s.supply<used*2||s.cooling<used||s.stock<wear){feedback=`Requires ${used} rack(s), ${used*2} kW, cooling for ${used}, and ${wear} spare tube(s).`;return;}
    const electricity=5*used;
    s.stock-=wear;s.cash+=gross-electricity;s.jobs++;
    s.ledger.unshift({name,gross,electricity,wear});
    s.ledger.length=Math.min(s.ledger.length,4);
    feedback=`${name} delivered. Earned $${gross-electricity} after electricity and used ${wear} spare tube(s).`;
  }else if(action==='wait'){feedback='A week passed. New offers arrived.';}
  else return;
  if(s.week<s.maxWeeks){s.week++;return;}
  if(s.racks>=2&&s.jobs>=2&&s.cash>=120){
    s.finalResearch=true;
    feedback+=' This was the final contract week. Fund research now.';
  }else{
    s.end='loss';feedback='The research deadline passed. Try spending less up front or choosing contracts with better returns.';
  }
}

const metrics={
  repair:'50 per calculation, 10 per fault found. Finish bonuses reward time, power reserve and cooling. Wrong answers cost 5.',
  tube:'20 per correct bit and 5 per bit in your best streak. Incorrect sends cost 5.',
  logic:'15 per distinct input tested correctly, plus 50 for completing the adder. Failed tests cost 5.',
  tycoon:'25 per contract, 15 per rack and up to 75 for cash on hand. Funding research earns 75 plus 10 for each week remaining.'
};
const medals={
  repair:['ENIAC engineer',285],
  tube:['Signal specialist',300],
  logic:['Circuit designer',260],
  tycoon:['Transistor pioneer',220]
};
const bestScores={};
for (const id of Object.keys(games)) {
  try { bestScores[id]=Math.max(0,Number(localStorage.getItem('ict.best.v1.'+id))||0); }
  catch { bestScores[id]=0; }
}

function freshState() {
  return {...newStates[current](),mistakes:0,finishBonus:0,validated:new Set()};
}

function score() {
  const s=state;
  const value={
    repair:()=>s.completed*50+s.diagnostic+s.finishBonus,
    tube:()=>s.sent.length*20+s.bestStreak*5,
    logic:()=>s.validated.size*15+(s.end==='win'?50:0),
    tycoon:()=>s.jobs*25+s.racks*15+Math.min(75,Math.max(0,Math.floor((s.cash-95)/5)))+(s.end==='win'?75+(7-s.week)*10:0)
  }[current]();
  return Math.max(0,value-s.mistakes*5);
}

function renderScore() {
  const scoreRulesOpen=$('score').querySelector('details')?.open;
  const points=score();
  if(points>bestScores[current]){
    bestScores[current]=points;
    try { localStorage.setItem('ict.best.v1.'+current,String(points)); }
    catch { /* The in-memory best remains available for this visit. */ }
  }
  const [name,threshold]=medals[current];
  const award=state.end==='win'?(points>=threshold?name:'Mission complete'):'';
  $('score').innerHTML=`<div class="score-values"><span>Score <strong>${points}</strong></span><span>Personal best <strong>${bestScores[current]}</strong></span>${award?`<span class="award">${award}</span>`:''}</div><details ${scoreRulesOpen?"open":""}><summary>How scoring works</summary><p>${metrics[current]}</p></details>`;
}

function renderRecord() {
  const s=state;
  if(current==='repair') {
    return `<p>Shift checklist: diagnose → replace with power off → cool the cabinets → run at high power.</p>`;
  }
  if(current==='tube') {
    const packet=Math.min(2,Math.floor(s.sent.length/4));
    return `<div class="record-strip" aria-label="Transmission record"><strong>Current packet</strong>
      ${[8,4,2,1].map((value,i)=>`<span class="${s.sent[packet*4+i]!==undefined?'confirmed':''}">${value}: ${s.sent[packet*4+i]??'·'}</span>`).join('')}
      <span>Received ${Math.floor(s.sent.length/4)}/3 · Streak ${s.streak}</span></div>`;
  }
  if(current==='logic') {
    const inputs=s.level===0?[0,2]:[0,1,2,3];
    return `<div class="record-strip" aria-label="Input combinations"><strong>Test record</strong>
      ${inputs.map(n=>`<span class="${s.passed.includes(n)?'confirmed':''}">${s.level===0?n>>1:`${n>>1}${n&1}`} ${s.passed.includes(n)?'✓':'·'}</span>`).join('')}</div>`;
  }
  return s.ledger.length?`<div class="ledger"><strong>Recent contracts</strong><ul>${s.ledger.map(job=>`<li>${job.name} · ${job.gross-job.electricity} after electricity · ${job.wear} spare tube(s) used</li>`).join('')}</ul></div>`:'';
}

const renderers={repair:renderRepair,tube:renderTube,logic:renderLogic,tycoon:renderTycoon};
const handlers={repair,tube,logic,tycoon};

function updateStats() {
  if (!current) return;
  $('stats').innerHTML=renderers[current]()[0].map(stat=>`<span>${stat}</span>`).join('');
}

function draw() {
  const focused=document.activeElement?.dataset.action;
  $('visual').innerHTML=art(current,state,false,gate);
  const [stats,controls]=renderers[current]();
  $('stats').innerHTML=stats.map(stat=>`<span>${stat}</span>`).join('');
  $('controls').innerHTML=controls;
  $('feedback').textContent=feedback;
  renderScore();
  $('record').innerHTML=renderRecord();
  if (focused) {
    const replacement=$('controls').querySelector(`[data-action="${focused}"]`) || $('controls').querySelector('button, select') || $('reset');
    replacement.focus({preventScroll:true});
  }
}

function openRoute() {
  const id=location.hash.slice(1);
  current=Object.hasOwn(games,id)?id:'';
  $('catalog').hidden=Boolean(current);
  $('game').hidden=!current;
  if(!current){
    if(location.hash==='#activities') $('catalog').querySelector('a').focus();
    return;
  }
  state=freshState();
  feedback='';
  elapsedRemainder=0;
  $('game-title').textContent=games[current][0];
  $('game-title').tabIndex=-1;
  $('instructions').textContent=games[current][1];
  draw();
  $('game-title').focus();
}

function advance(ms) {
  if(current!=='repair'||!state.running||state.paused||state.end)return;
  const s=state, seconds=ms/1000;
  elapsedRemainder+=ms;
  s.left=Math.max(0,s.left-seconds);
  const heatRate=[-.8,.7,3.8][s.power]-(s.fan?3.1:0);
  s.heat=Math.max(22,Math.min(100,s.heat+seconds*heatRate));
  s.charge=Math.max(0,Math.min(100,s.charge+seconds*([9,5,-4][s.power]-(s.fan?1:0))));
  if(s.charge===0){s.power=0;feedback='Power cut out. Stay off or in low power to recharge.';draw();}
  if(s.left<=0||s.heat>=100){
    s.end='loss';
    feedback=s.left<=0?'Time ran out. Try diagnosing tubes first and running at high power only when needed.':'ENIAC overheated. Use cooling and reduce power between calculations.';
    draw();
  } else if(elapsedRemainder>=200){elapsedRemainder%=200;updateStats();
    const meter=$('visual').querySelector('[data-heat]');
    const reading=Math.round(s.heat);
    meter?.setAttribute('width',reading*2);
    meter?.setAttribute('fill',reading>=82?'#ff8881':'#edb36c');
    const value=$('visual').querySelector('[data-heat-label]');
    if(value)value.textContent=reading+'%';}
}

$('catalog').innerHTML=Object.entries(games).map(([id,[name,desc]])=>
  `<a class="card" href="#${id}">${art(id,newStates[id](),true,gate)}<span><strong>${name}</strong><span>${desc}</span></span></a>`).join('');
$('controls').addEventListener('click',event=>{
  const control=event.target.closest('button[data-action]');
  if(!control)return;
  handlers[current](control.dataset.action);
  draw();
});
$('controls').addEventListener('change',event=>{
  const control=event.target.closest('select[data-action]');
  if(!control)return;
  handlers[current](control.dataset.action,control.value);
  draw();
});
$('reset').addEventListener('click',()=>{state=freshState();feedback='Activity restarted.';elapsedRemainder=0;draw();});
window.addEventListener('hashchange',openRoute);
window.render_game_to_text=()=>JSON.stringify({activity:current,state:current?{...state,validated:[...state.validated]}:null,score:current?score():0,feedback:current?feedback:''});
window.advanceTime=advance;
let last=performance.now();
setInterval(()=>{const now=performance.now();advance(now-last);last=now;},100);
openRoute();

