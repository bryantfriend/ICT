const palettes = {
  repair: ['#19273b', '#091521', '#75ffd1', '#deb477'],
  tube: ['#163c53', '#071a2e', '#7de5ff', '#ffc26b'],
  logic: ['#223a35', '#0d211c', '#a3f098', '#b9d680'],
  tycoon: ['#3b2b39', '#191823', '#ffc981', '#e3a5bf']
};

const box = (x,y,w,h,fill,stroke='none',r=7) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const text = (x,y,value,style='legend',anchor='start') => `<text x="${x}" y="${y}" class="${style}" text-anchor="${anchor}">${value}</text>`;
const trace = (d,live=false) => `<path d="${d}" class="trace"/>${live?`<path d="${d}" class="signal"/>`:''}`;
const led = (x,y,live,color='var(--neon)') => `<circle cx="${x}" cy="${y}" r="6" fill="${live?color:'#253740'}" stroke="#64818a" ${live?'class="live-led"':''}/>`;

function tubeShape(prefix,x,y,lit,broken=false) {
  return `<g transform="translate(${x} ${y})">
    <ellipse cy="65" rx="32" ry="7" fill="#0a151a" opacity=".7"/>
    <path d="M-23 42v-58a23 23 0 0 1 46 0v58Z" fill="url(#${prefix}-glass)" stroke="#97c3c8" stroke-width="1.5"/>
    <path d="M-16 29v-36q0-16 12-19" fill="none" stroke="#cee8ed" opacity=".55" stroke-width="2"/>
    <path d="M-12 37V4h24v33M-15 16h30M-15 23h30" fill="none" stroke="#487582" stroke-width="1.5"/>
    <path d="m-11 32 7-25 8 25 8-25" stroke="${broken?'#ff8d85':lit?'var(--gold)':'#7097a0'}" stroke-width="3" fill="none" class="${lit?'filament':''}"/>
    ${box(-25,42,50,15,'#54717f','#8dabb5',3)}
    <path d="M-15 57v9m10-9v9m10-9v9m10-9v9" stroke="#b7c5d3" stroke-width="2"/>
  </g>`;
}

function cabinet(prefix, x, y, index, powered, broken, known, compact=false) {
  const status = known ? broken ? 'FAULT' : 'READY' : powered ? 'ACTIVE' : 'STANDBY';
  return `<g transform="translate(${x} ${y})" ${compact?'':`data-socket="${Number(index)-1}"`} class="${broken?'arcade-fault':''}">
    ${box(0,0,106,179,'#293b49','#657687')}
    ${broken?'<path d="M67 40 72 49 82 46 75 58 88 63 74 66 75 77 66 68 57 79 58 64 49 60 59 55 55 46 64 50Z" fill="#ffb184" opacity=".8" class="spark"/>':''}
    ${box(8,10,90,151,'#12252f','#456875')}
    ${box(15,20,76,15,'#415661','#688793',3)}
    ${led(24,28,powered && !broken)}${led(42,28,broken,'#ff8d85')}
    ${text(88,32,index,'serial','end')}
    ${tubeShape(prefix,53,82,powered && !broken,broken)}
    ${text(53,155,compact?'RACK':status,'serial','middle')}
    <path d="M15 168h76m-68 4h60" stroke="#587485" stroke-width="2"/>
  </g>`;
}

function repairScene(prefix,s,preview) {
  const power = preview || Boolean(s.power);
  const temperature = preview ? 48 : Math.round(s.heat);
  const width = Math.max(0,Math.min(100,temperature))*2;
  return `${text(40,45,'ENIAC  /  VALVE SERVICE PANEL','display-label')}
    ${text(778,44,'1946','minor','end')}
    ${box(28,66,764,199,'#142633','#577181',14)}
    ${Array.from({length:6},(_,i)=>cabinet(prefix,47+i*124,77,String(i+1).padStart(2,'0'),power,s.tested.includes(i)&&s.bad.includes(i),s.tested.includes(i))).join('')}
    ${text(40,298,'CABINET HEAT','minor')}${box(185,281,200,15,'#263e4c','none',8)}
    ${box(185,281,width,15,temperature>=82?'#ff8881':'#edb36c','none',8).replace('<rect ','<rect data-heat ')}
    ${text(401,297,`${temperature}%`,'serial').replace('<text ','<text data-heat-label ')}
    ${trace('M530 289H660',s.fan || preview)}${text(777,297,s.fan||preview?'FANS ON':'FANS OFF','minor','end')}`;
}

function vacuumScene(prefix,s,preview) {
  const hot = preview || s.hot, flowing = preview || (s.hot && s.grid);
  const end = flowing ? 643 : 400;
  return `${text(39,45,'TRIODE  /  SIGNAL VIEW','display-label')}
    ${text(779,45,flowing?'OUTPUT 1':'OUTPUT 0','minor','end')}
    <rect x="60" y="69" width="700" height="170" rx="82" fill="url(#${prefix}-glass)" stroke="#639caf" stroke-width="3"/>
    <path d="M121 97Q142 86 217 87H595" stroke="#a9e8fd" stroke-width="2" fill="none" opacity=".55"/>
    <path d="M166 112v82m-14-76 28 12-28 12 28 12-28 12 28 12-28 10" stroke="${hot?'var(--gold)':'#5b798a'}" stroke-width="5" fill="none" class="${hot?'filament':''}"/>
    <path d="M417 106v102" stroke="${flowing?'#8eeef4':'#e1a1c1'}" stroke-width="13" stroke-dasharray="5 7"/>
    <path d="M653 114h12v80h-12" stroke="#b0c5d7" stroke-width="5" fill="none"/>
    ${hot?[132,154,177].map((y,row)=>`<path d="M192 ${y}H${end}" class="trace light"/>
      ${Array.from({length:4},(_,i)=>`<g transform="translate(192 ${y})"><circle class="electron" cx="${i*15}" cy="0" r="4" style="--travel:${end-240}px;--delay:${-i*.35-row*.18}s"/></g>`).join('')}`).join(''):''}
    ${text(166,274,'CATHODE','minor','middle')}${text(417,274,'CONTROL GRID','minor','middle')}${text(658,274,'POSITIVE PLATE','minor','middle')}
    ${text(166,296,hot?'HEATED':'COLD','serial','middle')}${text(417,296,preview||s.grid?'NEAR 0 V':'NEGATIVE','serial','middle')}${text(658,296,flowing?'CURRENT':'NO CURRENT','serial','middle')}`;
}

function logicScene(prefix,s,preview,gate) {
  const topology = preview ? 'parallel' : s.wires[0];
  const adder = !preview && s.level===3;
  const active = preview || gate(topology,s.a,s.b)===1;
  const carry = gate(s.wires[1],s.a,s.b)===1;
  let wiring;
  if (adder) {
    wiring = trace('M150 128H280L332 108H510L565 120H668',active) +
      trace('M150 199H280L332 220H510L565 207H668',carry) +
      box(332,82,170,54,'#28483e','#6a927d') + box(332,193,170,54,'#28483e','#6a927d') +
      text(417,115,'SUM  /  XOR','minor','middle') + text(417,225,'CARRY  /  AND','minor','middle');
  } else if(topology==='parallel') {
    wiring = trace('M150 125H229V102H538V157H668 M150 199H229V210H538V157',active) +
      tubeShape(prefix,354,108,preview||!!s.a) + tubeShape(prefix,466,200,preview||!!s.b);
  } else {
    wiring = trace(topology?'M150 125H226L284 160H668':'M150 125H239 M578 160H668',active) +
      (topology?tubeShape(prefix,371,150,active):'') +
      (topology==='series'?tubeShape(prefix,480,150,active):'');
  }
  return `${text(39,45,'LOGIC BENCH  /  PATCH BAY','display-label')}
    ${text(781,45,adder?'ADDER':preview?'GATE TEST':({'normally-closed':'NOT',series:'AND',parallel:'OR'}[topology]||'OPEN CIRCUIT'),'minor','end')}
    ${box(33,69,753,199,'#142c2b','#557c6e',13)}
    ${wiring}
    ${box(57,102,97,48,'#2c4c40','#668f79')}${led(76,125,preview||!!s.a)}${text(94,131,`A · ${preview?1:s.a}`,'minor')}
    ${(preview||s.level>0)?box(57,176,97,48,'#2c4c40','#668f79')+led(76,199,!!s.b)+text(94,205,`B · ${s.b}`,'minor'):''}
    ${box(666,93,91,adder?142:97,'#2c4c40','#668f79')}
    ${led(711,adder?120:139,active)}${text(711,adder?150:170,adder?'SUM':'OUTPUT','serial','middle')}
    ${adder?led(711,207,carry)+text(711,229,'CARRY','serial','middle'):''}
    ${text(55,302,'INPUT TERMINALS','minor')}${text(758,302,'SIGNAL LAMPS','minor','end')}`;
}

function tycoonScene(prefix,s,preview) {
  const racks=preview?4:s.racks;
  const cooling = preview?racks:s.cooling;
  const supply = preview?8:s.supply;
  const powered = Math.min(racks,Math.floor(supply/2),cooling);
  const jammed=preview?-1:s.jammed;
  const running=preview?[0,1,2]:s.jobs?.flatMap(job=>job.racks)||[];
  return `${text(39,45,'COMPUTING WORKSHOP','display-label')}
    ${text(781,45,'1945','minor','end')}
    <path d="M34 223 104 97H717L785 223v54H34Z" fill="#202735" stroke="#736078" stroke-width="2"/>
    <path d="M34 223H785M63 247H755M111 273l125-51m81 53 44-53m142 53-32-53m211 53-104-53" stroke="#5c485b" fill="none"/>
    ${trace('M106 104H706',running.length>0)}
    ${Array.from({length:5},(_,i)=>{
      const x=122+i*124;
      if(i>=racks)return `<path d="M${x} 234v-99h75v99" fill="none" stroke="#826d82" stroke-dasharray="5 6"/>`;
      const broken=i===jammed, active=running.includes(i);
      return `<g transform="translate(${x} 115) scale(.72)">${cabinet(prefix,0,0,String(i+1).padStart(2,'0'),active&&!broken,broken,true,true)}</g>`+
        text(x+37,266,broken?'FAULT':active?'WORKING':'READY','serial','middle');
    }).join('')}
    ${text(42,302,`${racks} RACKS BUILT`,'minor')}${text(779,302,`${running.length} BUSY · ${Math.max(0,powered-running.length-(jammed>=0&&!running.includes(jammed)?1:0))} FREE`,'minor','end')}`;
}

const FX_COLORS = { heat:'#ff8a59', mint:'#7cffcf', cyan:'#7beeff', gold:'#ffcd78', rose:'#ff8a9f' };

function sparks(x,y,color,count=9) {
  return Array.from({length:count},(_,i)=>{
    const angle=i*2.39996;
    const distance=30+(i%4)*14;
    const dx=Math.round(Math.cos(angle)*distance);
    const dy=Math.round(Math.sin(angle)*distance);
    return `<g transform="translate(${x} ${y})"><circle r="${i%3+2}" fill="${color}" class="fx-particle" style="--dx:${dx}px;--dy:${dy}px;--delay:${i*.024}s"/></g>`;
  }).join('');
}

function ring(x,y,color,r=20) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="3" class="fx-ring"/>`;
}

function badge(x,y,value,color) {
  return `<g transform="translate(${x} ${y})"><g class="fx-badge"><rect x="-55" y="-22" width="110" height="34" rx="8" fill="#101c29" stroke="${color}" stroke-width="2"/><text x="0" y="1" text-anchor="middle" style="fill:${color}">${value}</text></g></g>`;
}

function animationOverlay(id,s) {
  const fx=s.fx;
  if(!fx)return '';
  const {heat,mint,cyan,gold,rose}=FX_COLORS;
  let overlay='';
  if(id==='repair'){
    if(fx.kind==='burst'){
      const tubes=fx.tubes.length?fx.tubes:[2,3];
      overlay=tubes.map(i=>{
        const x=100+i*124;
        return `<path d="M${x-24} 201v-57q0-22 24-22t24 22v57Z" fill="#111820" stroke="#5b3d42" stroke-width="2"/>
          <path d="m${x-19} 163 13-7 5 13 12-14 9 5m-21 9-5 16" fill="none" stroke="#ff9374" stroke-width="2"/>
          ${ring(x,158,heat,22)}${sparks(x,157,heat,14)}
          ${Array.from({length:4},(_,p)=>`<g transform="translate(${x-15+p*10} ${146-p*7})"><circle r="${10+p*3}" fill="#a7aeb0" class="fx-smoke" style="--dx:${p*13-17}px;--delay:${p*.14}s"/></g>`).join('')}`;
      }).join('')+badge(410,88,'OVERHEAT',heat);
    }
    if(fx.kind==='repair')overlay=ring(100+fx.tube*124,160,mint)+sparks(100+fx.tube*124,160,mint,6);
    if(fx.kind==='cool')overlay=[101,116,131].map((y,i)=>`<path d="M45 ${y}q55-24 110 0t110 0t110 0t110 0t110 0t110 0" fill="none" stroke="${cyan}" class="fx-breeze" style="--delay:${i*.11}s"/>`).join('');
  } else if(id==='tube'){
    const through=fx.kind==='pulse';
    const x=through?656:417;
    const color=fx.kind==='jam'?rose:cyan;
    overlay=ring(x,153,color)+sparks(x,153,color,7)+
      `<path d="M182 153H${x}" fill="none" stroke="${color}" class="fx-sweep" pathLength="1"/>`;
  } else if(id==='logic'){
    const match=fx.kind==='match';
    const color=match?mint:rose;
    overlay=ring(711,139,color)+sparks(711,139,color,8)+
      `<path d="M155 124H225L284 157H665" fill="none" stroke="${color}" class="fx-sweep" pathLength="1"/>`;
  } else if(fx.kind==='fault'||fx.kind==='fix'){
    const x=160+fx.rack*124, color=fx.kind==='fault'?rose:mint;
    overlay=ring(x,160,color)+sparks(x,160,color)+badge(x,106,fx.kind==='fault'?'FAULT':'FIXED',color);
  } else if(fx.kind==='cool'){
    overlay=ring(410,105,cyan,57)+trace('M106 104H706',true)+badge(410,83,'COOLING',cyan);
  } else if(fx.kind==='research'){
    overlay=ring(410,155,gold,55)+sparks(410,155,gold,24)+badge(410,136,'TRANSISTORS',gold);
  } else if(fx.kind==='dispatch'){
    overlay=ring(410,105,mint,42);
  } else if(fx.kind==='build'){
    const x=160+fx.rack*124;
    overlay=ring(x,183,cyan,37)+sparks(x,160,cyan)+badge(x,109,'RACK UP',cyan);
  } else if(fx.kind==='pay'){
    overlay=sparks(671,123,gold,12)+badge(671,123,'+$'+fx.amount,gold);
  } else if(fx.kind==='reject'){
    overlay=ring(675,146,rose,28)+badge(675,146,'NO SPACE',rose);
  }
  return `<g aria-hidden="true" pointer-events="none">${overlay}</g>`;
}

export function art(id,s,preview,gate) {
  const prefix = (preview?'card':'game')+'-'+id;
  const [top,bottom,neon,gold]=palettes[id];
  const scene = {repair:repairScene,tube:vacuumScene,logic:logicScene,tycoon:tycoonScene}[id];
  const description = {
    repair:'Six numbered vacuum tube cabinets, with fault lights and a heat gauge',
    tube:'Cathode, control grid and positive plate showing electron movement',
    logic:'Patch bay showing the selected switch wiring and live output lamps',
    tycoon:'Workshop with computer racks, power and overhead cooling'
  }[id];
  return `<svg viewBox="0 0 820 320" class="game-scene" style="--neon:${neon};--gold:${gold}" ${preview?'aria-hidden="true"':`role="img" aria-label="${description}"`}>
    <defs>
      <linearGradient id="${prefix}-panel" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <linearGradient id="${prefix}-glass"><stop stop-color="#4b7383" stop-opacity=".48"/><stop offset=".5" stop-color="#214551" stop-opacity=".4"/><stop offset="1" stop-color="#567e9a" stop-opacity=".62"/></linearGradient>
      <pattern id="${prefix}-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#a6cfcd" opacity=".12"/></pattern>
    </defs>
    ${box(0,0,820,320,`url(#${prefix}-panel)`,'none',16)}
    ${box(0,0,820,320,`url(#${prefix}-grid)`,'none',16)}
    ${scene(prefix,s,preview,gate)}
    ${preview?'':animationOverlay(id,s)}
  </svg>`;
}

