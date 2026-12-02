const games = {
  repair: ['ENIAC: Emergency Repair', 'Diagnose tubes, balance heat and power, and transmit three results before the deadline.'],
  tube: ['Inside the Vacuum Tube', 'Heat the cathode and change the grid voltage to send a five-bit message.'],
  logic: ['Vacuum Tube Logic Lab', 'Wire switches, test every input, and build a one-bit binary adder.'],
  tycoon: ['Computer Tycoon: 1945', 'Build a computer business, fulfill contracts, and fund transistor research.']
};

const $ = id => document.getElementById(id);
const button = (label, action, attributes = '') => `<button type="button" data-action="${action}" ${attributes}>${label}</button>`;
const row = (...items) => `<div class="actions">${items.join('')}</div>`;
const label = (x, y, value) => `<text x="${x}" y="${y}">${value}</text>`;
const wire = (d, active = false) => `<path d="${d}" class="${active ? 'flow' : 'wire'}"/>`;
const rect = (x,y,w,h,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}"/>`;
const bulb = (x,y,lit,broken = false) => `<g transform="translate(${x} ${y})">
  <path d="M-17 24V-18a17 17 0 0 1 34 0v42Z" fill="#244955" stroke="#91bdba" stroke-width="2"/>
  <path d="m-10 16 7-25 7 25 7-25" fill="none" stroke="${broken ? '#ff9e79' : lit ? '#ffd47a' : '#557e83'}" stroke-width="3" ${lit && !broken ? 'class="heat"' : ''}/>
  ${rect(-19,22,38,10,'#82a5a6')}</g>`;
const svg = (body, description = '') => `<svg viewBox="0 0 640 220" ${description ? `role="img" aria-label="${description}"` : 'aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">
  <rect width="640" height="220" rx="14" fill="#102b38"/>${body}</svg>`;

const problems = [[17,8,25,32,24],[14,9,23,21,26],[22,16,38,36,42]];
const message = [1,0,1,1,0];
const levels = ['NOT', 'AND', 'OR', 'Binary adder'];
const newStates = {
  repair: () => ({ running:false, left:120, heat:24, power:0, fan:false, spare:5, bad:[1,4], tested:[], completed:0, end:'' }),
  tube: () => ({ hot:false, grid:false, sent:[], end:'' }),
  logic: () => ({ level:0, wires:[], a:0, b:0, passed:[], end:'' }),
  tycoon: () => ({ cash:95, stock:0, racks:0, cooling:0, supply:2, jobs:0, end:'' })
};

let current = '';
let state;
let feedback = '';
let elapsedRemainder = 0;

function art(id, s, thumbnail = false) {
  const title = thumbnail ? '' : games[id][0];
  if (id === 'repair') {
    return svg(rect(45,35,550,149,'#203e4b') + Array.from({length:6}, (_,i) => {
      const x = 99+i*88;
      const known = s.tested.includes(i);
      const broken = known && s.bad.includes(i);
      return bulb(x,98,thumbnail || (s.power && !broken),broken) + label(x-6,159,i+1) +
        (known ? label(x-23,178,broken ? 'FAULT' : 'OK') : '');
    }).join('') + (s.power ? wire('M65 49H576',true) : ''), title);
  }
  if (id === 'tube') {
    const flowing = s.hot && s.grid;
    return svg(`<rect x="55" y="40" width="530" height="126" rx="60" fill="#1a4352" stroke="#91bdba" stroke-width="3"/>
      <path d="M138 67V139" stroke="${s.hot ? '#ffd47a' : '#759095'}" stroke-width="13" ${s.hot ? 'class="heat"' : ''}/>
      <path d="M320 64V139" stroke="#9cc6b8" stroke-width="13" stroke-dasharray="7 5"/>
      <path d="M502 67V139" stroke="#abc1b6" stroke-width="13"/>
      ${s.hot ? wire(flowing ? 'M150 102H494' : 'M150 102H305',true) : ''}
      ${label(99,195,'Cathode')}${label(276,195,'Control grid')}${label(477,195,'Plate')}`, title);
  }
  if (id === 'logic') {
    const topology = s.wires[0] || 'open';
    const parallel = topology === 'parallel';
    const active = thumbnail || (s.level < 3 && gate(topology,s.a,s.b) === 1);
    const diagram = s.level === 3
      ? wire('M90 72H215L295 78H345',Boolean(s.a)) + wire('M90 152H215L295 142H345',Boolean(s.b)) +
        rect(215,54,100,112,'#245a61') + label(237,115,'A / B') +
        rect(345,54,160,48,'#245a61') + rect(345,118,160,48,'#245a61') +
        wire('M505 78H552',gate(s.wires[0],s.a,s.b) === 1) + wire('M505 142H552',gate(s.wires[1],s.a,s.b) === 1) +
        label(374,85,'Sum lamp') + label(374,149,'Carry lamp')
      : wire(parallel ? 'M90 110H205V65H420V110H552 M205 110V155H420V110' : 'M90 110H552',active) +
        bulb(287,parallel ? 65 : 110,true) + (parallel || topology === 'series' ? bulb(376,parallel ? 155 : 110,true) : '') +
        `<circle cx="552" cy="110" r="20" fill="${active ? '#77e9ba' : '#395d61'}" ${active ? 'class="heat"' : ''}/>`;
    return svg(diagram + label(73,197,'Inputs') + label(518,197,'Outputs'), title);
  }
  const racks = thumbnail ? 3 : s.racks;
  return svg(rect(39,166,563,14,'#4b7778') +
    Array.from({length:racks},(_,i) => rect(71+i*104,49,84,117,'#295361') +
      bulb(113+i*104,98,true) + label(96+i*104,150,'RUN')).join('') +
    (s.cooling || thumbnail ? wire('M67 37H568',true) : '') +
    label(71,204, racks ? 'Computer room' : 'Empty workshop'), title);
}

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
  const [a,b,...choices] = problems[s.completed];
  return [stats, row(button('Power off','power0',`aria-pressed="${s.power===0}"`),button('Low power','power1',`aria-pressed="${s.power===1}"`),button('High power','power2',`aria-pressed="${s.power===2}"`),button('Toggle cooling','fan',`aria-pressed="${s.fan}"`)) +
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
    if (Number(action.slice(6)) !== a+b) { feedback = 'Check your arithmetic and try again.'; return; }
    s.completed++;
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
    if (s.sent.length===0 && bit!==1) { feedback='For a 1, heat the cathode and allow the electrons through the grid.'; return; }
    if (!s.hot) { feedback='Keep the cathode hot while signaling. Use the grid to switch the current.'; return; }
    if (bit!==message[s.sent.length]) { feedback='That output differs from the next target bit. Adjust the grid and retry.'; return; }
    s.sent.push(bit);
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
      feedback='This input did not match the goal. Recheck how your switches connect the output.';
      return;
    }
    const input=s.a*2+s.b;
    if(!s.passed.includes(input)) s.passed.push(input);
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
    feedback=`Contract delivered: $${gross} earned, $${electricity} spent on electricity, and one spare tube used.`;
  }
}

const renderers={repair:renderRepair,tube:renderTube,logic:renderLogic,tycoon:renderTycoon};
const handlers={repair,tube,logic,tycoon};

function updateStats() {
  if (!current) return;
  $('stats').innerHTML=renderers[current]()[0].map(stat=>`<span>${stat}</span>`).join('');
}

function draw() {
  const focused=document.activeElement?.dataset.action;
  $('visual').innerHTML=art(current,state);
  const [stats,controls]=renderers[current]();
  $('stats').innerHTML=stats.map(stat=>`<span>${stat}</span>`).join('');
  $('controls').innerHTML=controls;
  $('feedback').textContent=feedback;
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
  state=newStates[current]();
  feedback='';
  elapsedRemainder=0;
  $('game-title').textContent=games[current][0];
  $('game-title').tabIndex=-1;
  $('instructions').textContent=games[current][1];
  draw();
  $('game-title').focus();
}

function advance(ms) {
  if(current!=='repair'||!state.running||state.end)return;
  const s=state, seconds=ms/1000;
  elapsedRemainder+=ms;
  s.left=Math.max(0,s.left-seconds);
  const heatRate=[-.8,.7,3.8][s.power]-(s.fan?3.1:0);
  s.heat=Math.max(22,Math.min(100,s.heat+seconds*heatRate));
  if(s.left<=0||s.heat>=100){
    s.end='loss';
    feedback=s.left<=0?'Time ran out. Try diagnosing tubes first and running at high power only when needed.':'ENIAC overheated. Use cooling and reduce power between calculations.';
    draw();
  } else if(elapsedRemainder>=200){elapsedRemainder%=200;updateStats();}
}

$('catalog').innerHTML=Object.entries(games).map(([id,[name,desc]])=>
  `<a class="card" href="#${id}">${art(id,newStates[id](),true)}<span><strong>${name}</strong><span>${desc}</span></span></a>`).join('');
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
$('reset').addEventListener('click',()=>{state=newStates[current]();feedback='Activity restarted.';elapsedRemainder=0;draw();});
window.addEventListener('hashchange',openRoute);
window.render_game_to_text=()=>JSON.stringify({activity:current,state:current?state:null,feedback:current?feedback:''});
window.advanceTime=advance;
let last=performance.now();
setInterval(()=>{const now=performance.now();advance(now-last);last=now;},100);
openRoute();

