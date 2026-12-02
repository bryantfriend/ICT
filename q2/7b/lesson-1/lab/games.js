import { art } from './visuals.js';

const games = {
  repair: ['ENIAC: Emergency Repair', 'Diagnose tubes, balance heat and power, and transmit three results before the deadline.'],
  tube: ['Inside the Vacuum Tube', 'Heat the cathode and change the grid voltage to send a five-bit message.'],
  logic: ['Vacuum Tube Logic Lab', 'Wire switches, test every input, and build a one-bit binary adder.'],
  tycoon: ['Computer Tycoon: 1945', 'Build a computer business, fulfill contracts, and fund transistor research.']
};

const $ = id => document.getElementById(id);
const button = (label, action, attributes = '') => `<button type="button" data-action="${action}" ${attributes}>${label}</button>`;
const row = (...items) => `<div class="actions">${items.join('')}</div>`;
const problems = [[17,8,25,32,24],[14,9,23,21,26],[22,16,38,36,42]];
const message = [1,0,1,1,0];
const levels = ['NOT', 'AND', 'OR', 'Binary adder'];
const newStates = {
  repair: () => ({ running:false, paused:false, left:120, heat:24, power:0, fan:false, spare:5, bad:[1,4], tested:[], completed:0, end:'' }),
  tube: () => ({ hot:false, grid:false, sent:[], streak:0, bestStreak:0, end:'' }),
  logic: () => ({ level:0, wires:[], a:0, b:0, passed:[], end:'' }),
  tycoon: () => ({ cash:95, stock:0, racks:0, cooling:0, supply:2, jobs:0, ledger:[], end:'' })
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
  const s = state;
  const stats = [`Time ${Math.ceil(s.left)}s`, `Heat ${Math.round(s.heat)}%`, `Power ${['Off','Low','High'][s.power]}`, `Cooling ${s.fan ? 'On' : 'Off'}`, `Spare tubes ${s.spare}`, `Results ${s.completed}/3`];
  if (!s.running || s.end) return [stats,s.end ? '' : row(button('Start 120-second repair shift','start','class="primary"'))];
  if (s.paused) return [stats,row(button('Resume repair shift','pause','class="primary"'))];
  const [a,b,...choices] = problems[s.completed];
  return [stats, row(button('Pause shift','pause'),button('Power off','power0',`aria-pressed="${s.power===0}"`),button('Low power','power1',`aria-pressed="${s.power===1}"`),button('High power','power2',`aria-pressed="${s.power===2}"`),button('Toggle cooling','fan',`aria-pressed="${s.fan}"`)) +
    '<div class="team" aria-label="Tube diagnostic controls">' + Array.from({length:6},(_,i) => button(
      s.tested.includes(i) && s.bad.includes(i) ? `Replace tube ${i+1}` : `Test tube ${i+1}`, `socket${i}`,
      s.tested.includes(i) && s.bad.includes(i) ? 'class="alert"' : ''
    )).join('') + '</div>' +
    `<strong>Transmit the result of ${a} + ${b}</strong>` + row(...choices.map(n=>button(n,`answer${n}`)))];
}

function repair(action) {
  const s = state;
  if (action === 'start') { s.running = true; feedback = 'Test each socket. A numbered fault must be replaced with the power off.'; return; }
  if (!s.running || s.end) return;
  if (action === 'pause') { s.paused = !s.paused; feedback = s.paused ? 'Repair shift paused.' : 'Repair shift resumed.'; return; }
  if (s.paused) return;
  if (action.startsWith('power')) { s.power = Number(action.slice(5)); feedback = 'Power adjusted.'; }
  if (action === 'fan') { s.fan = !s.fan; feedback = s.fan ? 'Cooling is on. Keep power low between jobs.' : 'Cooling is off. Watch the heat.'; }
  if (action.startsWith('socket')) {
    const i = Number(action.slice(6));
    if (s.tested.includes(i) && s.bad.includes(i)) {
      if (s.power) { feedback = 'Switch power off before replacing a tube.'; return; }
      if (!s.spare) { feedback = 'There are no spare tubes left.'; return; }
      s.bad = s.bad.filter(n=>n!==i);
      s.spare--;
      feedback = `Tube ${i+1} replaced. Each repair uses a spare.`;
    } else {
      if (!s.tested.includes(i)) s.tested.push(i);
      feedback = s.bad.includes(i) ? `Tube ${i+1} has failed.` : `Tube ${i+1} passes its test.`;
    }
  }
  if (action.startsWith('answer')) {
    const [a,b] = problems[s.completed];
    if (s.bad.length) { feedback = 'Repair every faulty tube before running the calculation.'; return; }
    if (s.power !== 2) { feedback = 'Switch to high power to run the calculation.'; return; }
    if (!s.fan || s.heat >= 82) { feedback = 'Start cooling and keep heat below 82% before running the calculation.'; return; }
    if (Number(action.slice(6)) !== a+b) { s.mistakes++; feedback = 'Check your arithmetic and try again.'; return; }
    s.completed++;
    if(s.completed===problems.length) s.finishBonus=Math.floor(s.left)+(s.heat<65?20:0);
    s.heat = Math.min(99,s.heat+12);
    if (s.completed === problems.length) {
      s.end = 'win';
      feedback = 'Shift complete. Even this small bank needed spares, electricity and cooling to finish three jobs.';
    } else {
      s.bad = [s.completed === 1 ? 2 : 5];
      s.tested = [];
      feedback = 'Result transmitted. Another tube has failed. Diagnose the new fault before the next job.';
    }
  }
}

function renderTube() {
  const s=state;
  const output = Number(s.hot && s.grid);
  return [[`Cathode ${s.hot?'Hot':'Cold'}`, `Grid ${s.grid?'Near 0 V':'Negative'}`, `Output ${output}`, `Sent ${s.sent.join(' ') || '—'}`],
    `<strong>Target: ${message.join(' ')} · ${s.end ? 'Message complete' : `Next bit: ${message[s.sent.length]}`}</strong>` +
    (s.end ? '' : row(button('Toggle cathode heater','heater',`aria-pressed="${s.hot}"`),button('Change grid voltage','grid',`aria-pressed="${s.grid}"`),button('Send this bit','send','class="primary"')))];
}

function tube(action) {
  const s=state;
  if (s.end) return;
  if (action === 'heater') { s.hot=!s.hot; feedback=s.hot?'The heated cathode releases electrons.':'The cold cathode releases too few electrons for a signal.'; }
  if (action === 'grid') { s.grid=!s.grid; feedback=s.grid?'The grid near 0 V allows released electrons toward the positive plate.':'The negative grid repels electrons and cuts off the plate current in this model.'; }
  if (action === 'send') {
    const bit=Number(s.hot && s.grid);
    if (!s.hot || bit!==message[s.sent.length]) { s.mistakes++; s.streak=0; }
    if (s.sent.length===0 && bit!==1) { feedback='For a 1, heat the cathode and allow the electrons through the grid.'; return; }
    if (!s.hot) { feedback='Keep the cathode hot while signaling. Use the grid to switch the current.'; return; }
    if (bit!==message[s.sent.length]) { feedback='That output differs from the next target bit. Adjust the grid and retry.'; return; }
    s.sent.push(bit);
    s.streak++;
    s.bestStreak=Math.max(s.bestStreak,s.streak);
    feedback='Bit transmitted. Use the grid to set the next output.';
    if (s.sent.length===message.length) { s.end='win'; feedback='Message received. The hot cathode supplied electrons and the grid switched the plate current between 0 and 1.'; }
  }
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
function renderLogic() {
  const s=state;
  const oneInput=s.level===0, adder=s.level===3, total=oneInput?2:4;
  const out=gate(s.wires[0],s.a,s.b);
  const carry=gate(s.wires[1],s.a,s.b);
  const stats=[`Circuit ${s.level+1}/4`,`A: ${s.a}`, ...(!oneInput?[`B: ${s.b}`]:[]),
    `${adder?'Sum':'Output'}: ${out??'—'}`, ...(adder?[`Carry: ${carry??'—'}`]:[]),`Passed ${s.passed.length}/${total}`];
  if(s.end) return [stats,''];
  const goal=['Output is 1 when A is 0.','Output is 1 only when both inputs are 1.','Output is 1 when either or both inputs are 1.',
    'Add A and B. Sum is the low bit and carry is the high bit. For 1 + 1, the answer is 10₂.'][s.level];
  return [stats,`<strong>Build ${levels[s.level]}. ${goal}</strong>` +
    `<div class="actions"><label>${adder?'Sum wire':'Output wire'} ${selector('wire0',s.wires[0],adder?wiring:wiring.slice(0,3))}</label>` +
    (adder?`<label>Carry wire ${selector('wire1',s.wires[1],wiring)}</label>`:'') + '</div>' +
    row(button('Toggle A','a',`aria-pressed="${!!s.a}"`), ...(!oneInput?[button('Toggle B','b',`aria-pressed="${!!s.b}"`)]:[]),
      button('Test this input','test','class="primary"')) +
    (s.passed.length===total && !adder ? row(button('Unlock next circuit','next')) : '')];
}

function logic(action,value) {
  const s=state;
  if(s.end) return;
  if(action.startsWith('wire')) {
    s.wires[Number(action.slice(4))]=value;
    s.passed=[];
    feedback='Wiring changed. Test all input combinations using the new wiring.';
  }
  if(action==='a'||action==='b') s[action]=1-s[action];
  if(action==='next' && s.passed.length===(s.level===0?2:4)) {
    s.level++; s.a=0; s.b=0; s.wires=[]; s.passed=[];
    feedback='New circuit unlocked.';
  }
  if(action==='test') {
    const expected=[1-s.a,s.a&s.b,s.a|s.b,s.a^s.b][s.level];
    const result=gate(s.wires[0],s.a,s.b);
    const carry=gate(s.wires[1],s.a,s.b);
    if(result!==expected || (s.level===3 && carry!==(s.a&s.b))) {
      s.mistakes++;
      feedback='This input did not match the goal. Recheck how your switches connect the output.';
      return;
    }
    const input=s.a*2+s.b;
    if(!s.passed.includes(input)) { s.passed.push(input); s.validated.add(s.level+':'+input); }
    feedback=`Input test passed. ${s.passed.length=== (s.level===0?2:4) ? 'All input combinations passed.' : 'Try another input combination.'}`;
    if(s.level===3 && s.passed.length===4) { s.end='win'; feedback='Adder complete. Logic gates turned two input bits into a sum and a carry.'; }
  }
}

function renderTycoon() {
  const s=state;
  const stats=[`Cash $${s.cash}`,`Tube stock ${s.stock}`,`Racks ${s.racks}/5`,`Supply ${s.supply} kW`,
    `Cooling ${s.cooling} rack${s.cooling===1?'':'s'}`,`Contracts ${s.jobs}/2+`];
  if(s.end)return [stats,''];
  return [stats,'<strong>Build at least two racks, finish two contracts and save $120 for research.</strong>' +
    row(button('Buy 4 tubes · $16','buy'),button('Build rack · $18 + 4 tubes','build'),
      button('Add 2 kW supply · $20','supply'),button('Cool one rack · $14','cool')) +
    row(button('Run small contract','small','class="primary"'),button('Run large contract','large','class="primary"'),
      button('Research transistors · $120','research')) +
    '<p>Each running rack needs 2 kW and one cooling unit. Small jobs use one rack and pay $40 before power costs. Large jobs need two or more racks and pay $35 per rack before power costs. Jobs wear out one tube from stock.</p>'];
}

function tycoon(action) {
  const s=state;
  if(s.end)return;
  const costs={buy:16,build:18,supply:20,cool:14,research:120};
  if(action in costs && s.cash<costs[action]) { feedback='Not enough cash. Complete a contract or restart to try a different budget.'; return; }
  if(action==='build' && (s.stock<4||s.racks>=5)) { feedback=s.racks>=5?'The workshop holds at most five racks.':'A rack needs four tubes from stock.'; return; }
  if(action==='research' && (s.racks<2||s.jobs<2)) { feedback='Build at least two racks and complete two contracts before researching transistors.'; return; }
  if(action in costs)s.cash-=costs[action];
  if(action==='buy'){ s.stock+=4; feedback='Four tubes purchased. Keep at least one spare for contract work.'; }
  if(action==='build'){ s.stock-=4; s.racks++; feedback='New rack built. Check your cooling and electrical capacity before loading it.'; }
  if(action==='supply'){ s.supply+=2; feedback='Electrical supply increased by 2 kW.'; }
  if(action==='cool'){ s.cooling++; feedback='Cooling now supports one more rack.'; }
  if(action==='research'){ s.end='win'; feedback='Transistor research funded. Transistors could do similar switching work with less power and heat, opening the way to the next generation.'; }
  if(action==='small'||action==='large') {
    const used=action==='small'?1:s.racks;
    if(s.racks<(action==='small'?1:2)){ feedback='Build more racks for this contract.'; return; }
    if(s.supply<used*2){ feedback=`This contract needs ${used*2} kW. Expand your power supply or run a smaller job.`; return; }
    if(s.cooling<used){ feedback=`This contract needs cooling for ${used} racks. Install more cooling or run a smaller job.`; return; }
    if(!s.stock){ feedback='Buy spare tubes before running the contract.'; return; }
    const gross=action==='small'?40:35*used;
    const electricity=5*used;
    s.stock--; s.cash+=gross-electricity; s.jobs++;
    s.ledger.unshift({kind:action,gross,electricity});
    s.ledger.length=Math.min(s.ledger.length,4);
    feedback=`Contract delivered: $${gross} earned, $${electricity} spent on electricity, and one spare tube used.`;
  }
}

const metrics={
  repair:'50 per calculation, 10 per replacement. A finished shift earns time and cooling bonuses. Wrong answers cost 5.',
  tube:'20 per correct bit and 5 per bit in your best streak. Incorrect sends cost 5.',
  logic:'15 per distinct input tested correctly, plus 50 for completing the adder. Failed tests cost 5.',
  tycoon:'25 per contract, 15 per rack and up to 75 for cash on hand. Funding research earns 75.'
};
const medals={
  repair:['ENIAC engineer',285],
  tube:['Signal specialist',125],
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
    repair:()=>s.completed*50+(5-s.spare)*10+s.finishBonus,
    tube:()=>s.sent.length*20+s.bestStreak*5,
    logic:()=>s.validated.size*15+(s.end==='win'?50:0),
    tycoon:()=>s.jobs*25+s.racks*15+Math.min(75,Math.max(0,Math.floor((s.cash-95)/5)))+(s.end==='win'?75:0)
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
    return `<div class="record-strip" aria-label="Transmission record"><strong>Signal log</strong>
      ${message.map((bit,i)=>`<span class="${i<s.sent.length?'confirmed':''}" aria-label="Bit ${i+1}: ${s.sent[i]??'pending'}">${s.sent[i]??'·'}</span>`).join('')}
      <span>Streak ${s.streak} · Best ${s.bestStreak}</span></div>`;
  }
  if(current==='logic') {
    const inputs=s.level===0?[0,2]:[0,1,2,3];
    return `<div class="record-strip" aria-label="Input combinations"><strong>Test record</strong>
      ${inputs.map(n=>`<span class="${s.passed.includes(n)?'confirmed':''}">${s.level===0?n>>1:`${n>>1}${n&1}`} ${s.passed.includes(n)?'✓':'·'}</span>`).join('')}</div>`;
  }
  return s.ledger.length?`<div class="ledger"><strong>Recent contracts</strong><ul>${s.ledger.map(job=>`<li>${job.kind==='small'?'Small':'Large'} contract · $${job.gross-job.electricity} after electricity · 1 tube used</li>`).join('')}</ul></div>`:'';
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

