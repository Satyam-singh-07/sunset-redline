'use strict';
const el=id=>document.getElementById(id),root=el('game'),pad=v=>String(v).padStart(2,'0');
function clock(t){
 const ms=Math.round(t*1000);
 return pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60)+'.'+String(ms%1000).padStart(3,'0')
}
const names=['Circuit race','Time trial','Free drive'],labels=['START RACE','START TRIAL','START DRIVE'];
// Opponent speeds in m/s, trial goals in seconds. AI pace never depends on race position.
const levels={
 easy:{
  name:'Easy',pace:[48,50,52.5,54,56],launch:7,cornerLoss:29,passing:1.65,
  slip:.19,wallRetention:.76,recharge:.036,gateFuel:.15,trialGoal:85,
  tip:'Forgiving turns and frequent nitro refills.'
 },
 medium:{
  name:'Medium',pace:[55,57,59,61.5,64],launch:8.2,cornerLoss:24,passing:2.5,
  slip:.225,wallRetention:.65,recharge:.024,gateFuel:.11,trialGoal:68,
  tip:'Faster rivals. Keep your speed through the bends.'
 },
 hard:{
  name:'Hard',pace:[61,63.5,65.5,67,69],launch:9.2,cornerLoss:20,passing:3.4,
  slip:.28,wallRetention:.45,recharge:.012,gateFuel:.075,trialGoal:57,
  tip:'Brake for sharp turns. Save nitro for straights.'
 }
};
const keys=new Set(),S={view:0,mode:0},sounds={enabled:true};
let panel='',beforePanel='',fxTime=0,noteTime=0,previousCount='',lastTick=0;
function soundInit(){
 if(!sounds.enabled)return;
 try{
   if(!sounds.ctx){
    const ctx=sounds.ctx=new AudioContext();
    const motor=sounds.motor=ctx.createGain();motor.gain.value=0;motor.connect(ctx.destination);
    const filter=sounds.filter=ctx.createBiquadFilter();filter.frequency.value=310;filter.connect(motor);
    sounds.tones=[1,2.004,3.003,.497].map((v,i)=>{
      const osc=ctx.createOscillator(),volume=ctx.createGain();osc.type=i===0?'sawtooth':'triangle';
      osc.frequency.value=48*v;volume.gain.value=[.52,.41,.25,.43][i];osc.connect(volume);volume.connect(filter);osc.start();
      return {osc,v}
    });
    const data=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),ar=data.getChannelData(0);
    for(let i=0;i<ar.length;i++)ar[i]=Math.random()*2-1;
    let noise=ctx.createBufferSource(),cut=ctx.createBiquadFilter();noise.buffer=data;noise.loop=true;cut.frequency.value=1700;cut.type='bandpass';
    const wind=sounds.wind=ctx.createGain();wind.gain.value=0;noise.connect(cut);cut.connect(wind);wind.connect(ctx.destination);noise.start()
   }
   if(sounds.ctx.state==='suspended')sounds.ctx.resume().catch(()=>{})
 }catch{}
}
function tone(hz,duration=.13,level=.14){
 if(!sounds.enabled||!sounds.ctx)return;
 const ctx=sounds.ctx,t=ctx.currentTime,n=ctx.createOscillator(),vol=ctx.createGain();
 n.frequency.value=hz;n.connect(vol);vol.connect(ctx.destination);vol.gain.value=level;vol.gain.exponentialRampToValueAtTime(.0001,t+duration);n.start();n.stop(t+duration)
}
function soundUpdate(){
 if(!sounds.motor)return;
 const time=sounds.ctx.currentTime,on=sounds.enabled&&!panel&&['running','countdown'].includes(S.phase);
 sounds.motor.gain.setTargetAtTime(on?.071+(S.throttle?.048:0):0,time,.055);
 sounds.wind.gain.setTargetAtTime(on?(S.drift?.2:S.boost?.115:S.speed*.00052):0,time,.07);
 if(on){
   const rpm=engine().rpm;
   for(const {osc,v} of sounds.tones)osc.frequency.setTargetAtTime((23+rpm*15.2+sin(fxTime*24))*v,time,.042);
   sounds.filter.frequency.setTargetAtTime(130+rpm*47+(S.throttle?123:0),time,.04)
 }
}
function toggleAudio(){
 sounds.enabled=!sounds.enabled;
 if(sounds.enabled){soundInit();tone(660)}
 el('audio').querySelector('use').setAttribute('href',sounds.enabled?'#volume':'#mute');
 el('audio').title=sounds.enabled?'Mute sound (M)':'Enable sound (M)';el('audio').setAttribute('aria-label',el('audio').title);
 soundUpdate()
}
function notify(msg,duration=1.2){
 el('note').textContent=msg;el('note').hidden=false;noteTime=duration
}
function camera(){
 S.view=(S.view+1)%3;
 notify(['CHASE CAM','FAR CHASE','BUMPER CAM'][S.view]);
}
function clearKeys(){
 keys.clear();document.querySelectorAll('#pedals button').forEach(i=>i.classList.remove('down'))
}
function phase(p){
 S.phase=p;root.dataset.phase=p;el('startPanel').hidden=p!=='ready';
 el('hint').hidden=p==='ready'||p==='finish';
 el('levelTip').hidden=p!=='ready'&&S.mode!==1
}
function grid(mode=S.mode,level=null){
 clearKeys();
 S.level=level;
 // Before selection the cars are parked and no simulation can start.
 S.rules=levels[level]||levels.easy;
 Object.assign(S,{mode,s:0,x:0,vx:0,speed:0,yaw:0,steer:0,time:0,lap:1,lapStart:0,lapTimes:[],laps:mode===0?2:1,place:6,gate:0,nextGate:track.checkpoints[0],fuel:1,boost:false,brake:false,drift:false,throttle:false,shake:0,boostFx:0,cooldown:0,empty:false,countdown:0});
 S.cars=mode===0?[-3.75,3.83,-2.46,3.15,.05].map((x,i)=>({x,s:[11,17,28,37,47][i],lane:x,id:i+1,speed:0,top:S.rules.pace[i],cooldown:0,finished:false})):[];
 phase('ready');el('startLabel').textContent=labels[mode];
 root.dataset.level=level||'';
 el('levelPicker').hidden=!!level;
 el('levelTitle').textContent=(mode===0?'':names[mode]+' • ')+'Choose difficulty';
 el('levelInfo').hidden=el('changeLevel').hidden=el('start').hidden=!level;
 el('levelName').textContent=level?S.rules.name:'';
 el('levelTip').textContent=mode===1?'Target '+clock(S.rules.trialGoal):
  mode===2&&level==='medium'?'Less steering assist. Watch the barriers.':S.rules.tip;
 el('posBlock').hidden=mode!==0;el('lapBlock').hidden=mode===2;el('lapTotal').textContent=' / '+S.laps;
 el('timeLabel').textContent=mode===2?'DISTANCE':'TIME';
 previousCount='';el('count').textContent='';noteTime=0;el('note').hidden=true
}
function chooseLevel(level){
 grid(S.mode,level);
 el('start').focus({preventScroll:true})
}
function changeLevel(){
 closePanel();grid()
}
function closePanel(){
 panel='';el('overlay').hidden=true;clearKeys();lastTick=performance.now();document.activeElement?.blur()
}
function start(){
 if(!S.level){el('easy').focus();return}
 soundInit();closePanel();grid(S.mode,S.level);
 if(S.mode===2){phase('running');notify('FREE DRIVE');return}
 phase('countdown');S.countdown=3;count('3');tone(470)
}
function count(message){
 if(message===previousCount)return;
 previousCount=message;
 const c=el('count');c.textContent=message;c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop')
}
function engine(){
 const kmh=Math.round(S.speed*3.6),gear=Math.min(6,Math.floor(kmh/44)+1);
 return {kmh,gear:kmh<2&&!S.throttle?'N':gear,rpm:kmh<44?1+kmh*.143:clamp(4.2+(kmh-44*(gear-1))*.078,1,8.2)}
}
function bestKey(){
 // Easy retains the original handling and record history.
 return 'sunset.redline.v1.'+S.mode+(S.level==='easy'?'':'.'+S.level)
}
function getBest(){
 try{return Number(localStorage.getItem(bestKey()))||0}catch{return 0}
}
function finish(){
 S.place=1+S.cars.filter(r=>r.finished).length;
 const old=getBest();S.record=old===0||S.time<old;
 if(S.record)try{localStorage.setItem(bestKey(),String(S.time))}catch{}
 phase('finish');S.boost=false;S.brake=false;count('');tone(882,.56);show('finish')
}
function updateCars(dt){
 const rules=S.rules;
 for(let i=0;i<S.cars.length;i++){
  const car=S.cars[i];
  if(car.finished)continue;
  let curve=Math.abs(track.at(car.s+33).turn),target=car.top/(1+curve*rules.cornerLoss)+2.2*sin(car.s*.009+i*2);
  let line=car.lane*.86+1.05*sin(.012*car.s+i)+clamp(track.at(car.s+25).turn*126,-1.3,1.3);
  for(const other of S.cars){
   if(other===car||other.finished)continue;
   const gap=other.s-car.s;
   if(gap>0&&gap<14&&Math.abs(other.x-car.x)<2.55){
    line+=car.x>other.x?2.5:-2.5;
    if(gap<5)target=Math.min(target,other.speed*.94);
   }
  }
  // Faster rivals look for an open side before catching the player.
  const ahead=mod(S.s-car.s,track.length);
  if(S.level!=='easy'&&ahead<24&&car.speed>S.speed&&Math.abs(line-S.x)<2.8){
   const side=Math.abs(S.x)>3?-Math.sign(S.x):car.x>=S.x?1:-1;
   line=S.x+side*3.35;
  }
  car.speed+=clamp(target-car.speed,-10*dt,(rules.launch+i*.35)*dt);
  car.s+=car.speed*dt;
  car.x=clamp(car.x+clamp(line-car.x,-rules.passing*dt,rules.passing*dt),-6.2,6.2);
  car.cooldown-=dt;
  let gap=mod(car.s-S.s+track.length/2,track.length)-track.length/2,dx=S.x-car.x;
  if(Math.abs(gap)<4.3&&Math.abs(dx)<2.23){
    if(gap>0&&gap<4.3&&S.speed>car.speed&&Math.abs(dx)<1.95){
     let impact=S.speed-car.speed;
     S.speed=Math.max(0,car.speed-impact*.19);car.speed+=impact*.18;
     S.s-=4.3-gap;
    }else if(gap<0&&car.speed>S.speed){
     car.speed=S.speed*.94;car.s+=-4.32-gap;
     car.lane=clamp(S.x>0?S.x-3.6:S.x+3.6,-5.34,5.34)
    }
    const d=dx>=0?1:-1;
    S.x=clamp(S.x+d*.57*(2.26-Math.abs(dx)),-6.65,6.65);car.x=clamp(car.x-d*.5*(2.26-Math.abs(dx)),-6.75,6.75);
    if(car.cooldown<=0){S.shake=.009;S.vx+=d*2.6;car.cooldown=.57;tone(68,.22)}
  }
  if(car.s>=track.length*S.laps)car.finished=true
 }
 S.place=1+S.cars.filter(c=>c.s>S.s).length
}
function step(dt){
 if(S.phase==='countdown'){
  const prev=Math.ceil(S.countdown);S.countdown-=dt;
  if(S.countdown<=0){phase('running');count('GO!');tone(963,.52)}
  else if(prev!==Math.ceil(S.countdown)){count(String(Math.ceil(S.countdown)));tone(470)}
  return
 }
 if(S.phase!=='running')return;
 if(S.time>.77)count('');
 if(S.speed>3)el('hint').hidden=true;
 S.time+=dt;S.cooldown-=dt;S.shake*=Math.exp(-dt*13);
 const has=(a,b)=>keys.has(a)||keys.has(b);
 const dir=Number(has('ArrowRight','KeyD'))-Number(has('ArrowLeft','KeyA'));
 S.throttle=has('ArrowUp','KeyW');S.brake=has('ArrowDown','KeyS');S.drift=keys.has('Space')&&S.speed>8;
 const wants=has('ShiftLeft','ShiftRight');
 if(!wants||S.fuel>.23)S.empty=false;
 const recovering=S.level==='hard'&&S.cooldown>0;
 S.boost=wants&&!S.empty&&S.fuel>0&&!S.brake&&!recovering;
 S.fuel=clamp(S.fuel+dt*(S.boost?-.245:S.drift?.11:S.rules.recharge),0,1);
 if(S.fuel<=0)S.empty=true;
 S.boostFx+=((S.boost?1:0)-S.boostFx)*dt*7;
 const acceleration=S.brake?-22:recovering?0:S.boost?17:S.throttle?11.7-.098*S.speed:-3.1;
 S.speed=clamp(S.speed+dt*(acceleration-.00115*S.speed*S.speed-(S.drift?4.2:0)),0,S.boost?79:Math.max(66,S.speed-dt*6));
 const bend=track.at(S.s+8).turn;
 S.steer+=(dir-S.steer)*dt*(dir?6.5:10);
 // Steering assist follows the road. An increasingly large outward slip at speed still requires countersteering.
 const slip=-bend*S.speed*S.speed*(S.rules.slip+(S.drift?.07:0));
 const lat=S.steer*Math.min(S.speed*.57,8.5+S.speed*.073)*(S.drift?1.27:1)+slip;
 S.vx+=(lat-S.vx)*dt*(S.drift?3.2:6.75);
 S.x+=S.vx*dt;
 S.yaw+=((S.steer*(S.drift?2:1)+S.vx*.031)*Math.min(1,S.speed/13)-S.yaw)*dt*7;
 if(Math.abs(S.x)>6.76){
  S.x=Math.sign(S.x)*6.75;S.vx=-Math.sign(S.x)*2.6;
  if(S.cooldown<=0&&S.speed>4){
   S.speed*=S.rules.wallRetention;S.shake=.014;tone(56,.28);
   S.cooldown=S.level==='hard'?1.1:.49;
   if(S.level==='hard'){S.boost=false;notify('IMPACT • POWER CUT',S.cooldown)}
  }
 }
 S.s+=S.speed*dt*(S.drift?.94:1);
 updateCars(dt);
 if(S.mode===2)return
 if(S.s>=S.nextGate){
  S.gate++;
  if(S.gate===track.checkpoints.length){
   S.lapTimes.push(S.time-S.lapStart);S.lapStart=S.time;
   if(S.lap===S.laps){finish();return}
   S.lap++;S.gate=0;notify('FINAL LAP',1.65);tone(950,.4);
  }else{notify('CHECKPOINT  + NITRO',.82);tone(735,.2,.06);S.fuel=Math.min(1,S.fuel+S.rules.gateFuel)}
  S.nextGate=(S.lap-1)*track.length+track.checkpoints[S.gate]
 }
}
function action(text,fn,cls=''){
 const btn=document.createElement('button');btn.className=cls;btn.innerHTML=text;btn.onclick=fn;el('content').appendChild(btn)
}
function show(which){
 beforePanel=panel;panel=which;clearKeys();el('overlay').hidden=false;
 el('content').replaceChildren();el('close').hidden=which==='finish';
 const title=el('title'),body=el('content');
 if(which==='options'){
  title.textContent=S.phase==='ready'?'Race options':'Paused';
  action(S.phase==='ready'?'Back to grid':'Resume',closePanel,'primary');
  if(S.phase!=='ready')action('Restart '+['race','trial','drive'][S.mode],start);
  if(S.phase==='ready'&&S.level)action('Change difficulty',changeLevel);
  action('Change mode',()=>show('modes'));action('Controls',()=>show('help'));
  if(S.phase!=='ready')action('Return to grid',()=>{grid();closePanel()})
 }else if(which==='modes'){
  title.textContent='Choose mode';
  const descriptions=['Two laps against five rivals. First across the line wins.','One lap on an empty road. Beat your personal best.','Cruise the circuit without opponents or a timer.'];
  names.forEach((name,i)=>action('<strong>'+name+(S.mode===i?'  ✓':'')+'</strong><small>'+descriptions[i]+'</small>',()=>{grid(i);closePanel()},'pick'+(i===S.mode?' selected':'')));
  if(S.phase!=='ready'&&S.phase!=='finish')body.insertAdjacentHTML('beforeend','<p>Choosing a mode ends the current run.</p>')
 }else if(which==='help'){
  title.textContent='Controls';
  const rows=[['Accelerate','W','↑'],['Brake','S','↓'],['Steer','A D','← →'],['Drift','Space'],['Nitro','Shift'],['Camera','C'],['Sound','M'],['Pause','P','Esc'],['Restart','R']];
  body.innerHTML=rows.map(([label,...buttons])=>'<div class="line">'+label+'<div>'+buttons.map(v=>'<kbd>'+v+'</kbd>').join(' ')+'</div></div>').join('')+'<p>Choose Easy (1), Medium (2) or Hard (3), then press Enter. Drift or pass checkpoints to refill nitro. In Hard, hitting a barrier briefly cuts engine power. Use the driving buttons on touchscreens.</p>';
  action('Got it',back,'primary')
 }else{
  const ordinal=['','1st','2nd','3rd','4th','5th','6th'][S.place];
  const metGoal=Math.round(S.time*1000)<=S.rules.trialGoal*1000;
  title.textContent=S.mode===1?(metGoal?'Target met!':'Target missed'):S.place===1?'Victory!':ordinal+' place';
  const row=(k,v)=>'<div class="line">'+k+'<span>'+v+'</span></div>';
  body.innerHTML=row('Difficulty',S.rules.name)+row('Total time',clock(S.time))+
    (S.mode===0?S.lapTimes.map((t,i)=>row('Lap '+(i+1),clock(t))).join(''):row('Target',clock(S.rules.trialGoal)))+
    row(S.record?'New personal best':'Personal best',clock(getBest()||S.time));
  action('Race again',start,'primary');action('Change difficulty',changeLevel);
  action('Change mode',()=>show('modes'));action('Back to grid',()=>{grid(S.mode,S.level);closePanel()})
 }
 el('content').querySelector('button')?.focus({preventScroll:true});soundUpdate()
}
function back(){
 if(panel==='finish')return;
 if(S.phase==='finish'){show('finish');return}
 if(beforePanel==='options'&&panel!=='options'){show('options');return}
 closePanel()
}
function pause(){
 if(panel)back();else show('options')
}
el('close').onclick=back;el('help').onclick=()=>show('help');el('audio').onclick=toggleAudio;
el('start').onclick=start;el('cam').onclick=camera;el('menu').onclick=pause;
for(const level of Object.keys(levels))el(level).onclick=()=>chooseLevel(level);
el('changeLevel').onclick=changeLevel;
el('modes').onclick=()=>show('modes');
el('overlay').onclick=e=>{if(e.target===el('overlay'))back()};
for(const btn of document.querySelectorAll('nav button'))btn.addEventListener('click',e=>{if(e.detail)btn.blur()});
const driveCodes=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','Space'];
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 let k=e.code;
 if(k==='Escape'||k==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
 if(panel){
  if(k==='Tab'){
   const btns=[...el('dialog').querySelectorAll('button:not([hidden])')],i=btns.indexOf(document.activeElement);
   e.preventDefault();btns[mod(i+(e.shiftKey?-1:1),btns.length)]?.focus()
  }
  return
 }
 if(S.phase==='ready'&&!e.repeat&&/^(Digit|Numpad)[123]$/.test(k)){
  e.preventDefault();chooseLevel(Object.keys(levels)[Number(k.slice(-1))-1]);return
 }
 if((k==='Enter'||k==='Space')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
 if(driveCodes.includes(k)||k==='Enter')e.preventDefault();
 if(!e.repeat){
  if(k==='KeyM')toggleAudio();
  if(k==='KeyC')camera();
  if(k==='KeyH')show('help');
  if(k==='KeyR'&&S.phase!=='ready')start();
  if((k==='Enter'||k==='KeyW'||k==='ArrowUp')&&S.phase==='ready'){
   if(!S.level){el('easy').focus();return}
   start()
  }
 }
 if(driveCodes.includes(k))keys.add(k)
});
window.addEventListener('keyup',e=>keys.delete(e.code));
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);b.classList.add('down')};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys.delete(b.dataset.key);b.classList.remove('down')};
 b.oncontextmenu=e=>e.preventDefault()
}
window.addEventListener('blur',()=>{clearKeys();if(!panel&&['running','countdown'].includes(S.phase))show('options')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!panel&&['running','countdown'].includes(S.phase))show('options')});
const map=el('map').getContext('2d'),dial=el('dial').getContext('2d');
function mapDraw(){
 const p=map,c=track.at(S.s);
 p.clearRect(0,0,480,480);p.save();p.translate(240,240);
 oval(p,0,0,235,235,'#121729bc');p.strokeStyle='#ffffff9e';p.lineWidth=4;p.stroke();
 p.beginPath();p.arc(0,0,223,0,TAU);p.clip();
 const x0=0,y0=46,sc=.7,theta=c.angle;
 function xy(v,offset=0){
   const dx=v.x-c.x+offset*v.rx,dz=v.z-c.z+offset*v.rz;
   return [x0+(dx*cos(theta)-dz*sin(theta))*sc,y0-(dx*sin(theta)+dz*cos(theta))*sc]
 }
 function path(a,b,offset=0){
   p.beginPath();for(let d=a;d<=b;d+=6){const [x,y]=xy(track.at(S.s+d),offset);p.lineTo(x,y)}
 }
 function stroke(color,width){
   p.lineJoin='round';p.lineWidth=width;p.strokeStyle=color;p.stroke()
 }
 path(-450,520,-42);p.lineTo(-600,-580);p.lineTo(-600,600);p.closePath();p.fillStyle='#4a739064';p.fill();
 stroke('#a6bbc934',3);
 for(let off of [60,110,154,206,255]){
   path(-420,500,off);stroke('#e1dded18',2)
 }
 path(-420,530);stroke('#0c1022',34);stroke('#e5e3edbc',25);
 path(0,530);stroke('#ffdc37',17);
 if(S.mode!==2){
  const [x,y]=xy(track.at(S.nextGate));oval(p,x,y,13,13,'#ffe443');stroke('#151729',4);
 }
 for(const car of S.cars){
  if(car.finished)continue;
  const [x,y]=xy(track.at(car.s),car.x*3.9);
  oval(p,x,y,10,10,'white');stroke('#15172a',3)
 }
 p.translate(x0+S.x*1.3,y0);p.rotate(S.yaw*.26);
 p.shadowColor='#0009';p.shadowBlur=14;
 polygon(p,'#fff',0,-43,32,30,0,17,-32,30);stroke('#121422',7);
 polygon(p,'#fff',0,-43,32,30,0,17,-32,30);polygon(p,'#ffbf16',0,-24,17,15,0,8,-17,15);
 p.restore();
 p.save();p.translate(240,240);
 for(let i=0;i<60;i++){
  const a=i*TAU/60;
  p.fillStyle=i%5?'#ffffff57':'#ffffffbd';p.fillRect(-1,-227,2,i%5?4:9);p.rotate(TAU/60)
 }
 p.fillStyle='white';p.font='32px UI';p.textAlign='center';p.textBaseline='middle';
 let a;
 // Compass marker follows the course orientation.
 a=theta;
 let nx=201*sin(a),ny=-201*cos(a);
 oval(p,nx,ny,23,23,'#1a2032');p.fillStyle='#fff';p.fillText('N',nx,ny+1);p.restore()
}
function drawDial(rpm){
 const p=dial;p.clearRect(0,0,600,490);p.save();p.translate(300,308);
 const arc=(n)=>PI*(.83+1.34*n/8.3);
 const sweep=(r,from,to,color,w)=>{p.beginPath();p.arc(0,0,r,arc(from),arc(to));p.strokeStyle=color;p.lineWidth=w;p.stroke()};
 sweep(277,0,8.3,'#ffffff5c',4);
 sweep(274,6.7,8.3,'#ff5141',8);
 sweep(274,0,rpm,'#ffde28',9);
 for(let i=0;i<=83;i++){
  let n=i*.1,a=arc(n),big=i%10===0;
  p.save();p.rotate(a);
  p.fillStyle=n>6.68?'#ff5747':n<rpm?'#ffdf33':big?'#fff':'#ffffffa6';
  p.fillRect(big?233:247,big?-4:-1.9,big?28:14,big?8:3.8);p.restore();
  if(big){
    p.font='36px Figures';p.textAlign='center';p.textBaseline='middle';p.fillStyle=n>6.68?'#ff6254':'#fff';
    p.fillText(String(i/10),210*cos(a),210*sin(a))
  }
 }
 p.rotate(arc(rpm));polygon(p,'#ffe133',220,0,283,-10,283,10);p.restore();
}
function instruments(){
 const {kmh,gear,rpm}=engine(),text=String(kmh);
 el('pos').textContent=String(S.place);el('lap').textContent=String(S.lap);
 el('timer').textContent=S.mode===2?(S.s/1000).toFixed(2)+' KM':clock(S.time);
 if(el('speed').dataset.v!==text){el('speed').dataset.v=text;el('speed').innerHTML='<span>'+'0'.repeat(Math.max(0,3-text.length))+'</span>'+text}
 el('gear').textContent=gear;el('fuel').style.width=S.fuel*100+'%';mapDraw();drawDial(rpm)
}
const assets=makeAssets(),renderer=createRenderer(el('world'),assets);
let accumulator=0,lastDraw=0,frameAverage=0,frameCount=0;
function frame(now){
 requestAnimationFrame(frame);
 const dt=clamp((now-lastTick)/1000,0,.35);lastTick=now;
 if(panel)return;
 if(S.phase==='ready'&&now-lastDraw<70)return;
 lastDraw=now;fxTime+=dt;
 if(S.phase!=='ready'){
  frameAverage+=dt;frameCount++;
  if(frameAverage>.75){
   const rate=frameCount/frameAverage;
   S.quality=clamp((S.quality||1)+(rate<28?-.15:rate>51?.05:0),.55,1);
   frameAverage=0;frameCount=0
  }
 }
 if(noteTime>0){noteTime-=S.phase==='ready'?.07:dt;if(noteTime<=0)el('note').hidden=true}
 accumulator+=Math.max(0,dt);
 while(accumulator>=1/100&&!panel){step(1/100);accumulator-=1/100}
 renderer.draw(S,fxTime);instruments();soundUpdate()
}
grid();instruments();requestAnimationFrame(frame);
