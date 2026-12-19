'use strict';
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(v,m)=>(v%m+m)%m;
function rng(seed) {return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function polygon(c,color,...v){
 c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();c.fillStyle=color;c.fill()
}
function oval(c,x,y,a,b,color) {
 c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fillStyle=color;c.fill()
}
function glow(c,x,y,r,src,dst){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,src);g.addColorStop(1,dst);
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
// A closed Catmull-Rom centerline, resampled by distance in metres.
function buildCourse(){
 const knots=[[0,0],[10,75],[70,179],[220,280],[375,320],[554,438],[745,460],[867,359],[970,148],[1125,20],[1185,-160],[1076,-265],[846,-235],[668,-310],[582,-477],[435,-559],[247,-518],[148,-390],[182,-268],[104,-166],[13,-91]];
 let raw=[],length=0;
 for(let i=0;i<knots.length;i++)for(let k=0;k<150;k++){
   let t=k/150;
   const interp=j=>{let [a,b,c,d]=[-1,0,1,2].map(z=>knots[mod(i+z,knots.length)][j]);return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d)))};
   let x=interp(0),z=interp(1),last=raw[raw.length-1];
   if(last)length+=Math.hypot(x-last.x,z-last.z);
   raw.push({x,z,length})
 }
 const n=Math.floor(length/2),path=[];let idx=1;
 for(let i=0;i<n;i++){
  const s=i*2;
  while(raw[idx].length<s)idx++;
  let a=raw[idx-1],b=raw[idx],t=(s-a.length)/(b.length-a.length),r=TAU*i/n;
  path.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:5*(1-cos(4*r))-2.5*(1-cos(7*r))+2*sin(6*r)-sin(12*r)})
 }
 for(let i=0;i<n;i++){
   const a=path[mod(i-1,n)],b=path[(i+1)%n],p=path[i];
   p.angle=Math.atan2(b.x-a.x,b.z-a.z);p.rx=cos(p.angle);p.rz=-sin(p.angle)
 }
 const at=s=>path[mod(Math.floor(s/2),n)];
 for(let i=0;i<n;i++){let d=at(i*2+11).angle-at(i*2-11).angle;path[i].turn=Math.atan2(sin(d),cos(d))/22}
 return {path,at,length:n*2,checkpoints:[106,454,810,1192,1570,1960,2330,2680,3020].filter(x=>x<n*2-164).concat(n*2)}
}
const track=buildCourse();
function palm(seed){
 const w=600,h=960,c=surface(w,h),p=c.getContext('2d'),rand=rng(909+seed*69),bend=seed%2?1:-1;
 let top=235+rand()*60,tx=300+bend*(20+rand()*33);
 const X=t=>tx+(300-tx)*t+Math.sin(PI*t)*bend*24;
 for(let i=0;i<100;i++){
   const t=i/100,y=top+(h-top)*t,x=X(t),a=8+t*t*11,b=X(t+.014),col=gradient(p,x-a,0,x+a,0,'#c16d4e','#54303d','#261c32','#151829');
   polygon(p,col,x-a,y,b-a-1,y+12,b+a+1,y+12,x+a,y);
   polygon(p,'#190f2488',x-a,y,x+a,y+3,x+a,y+7,x-a,y+2);
   if(i%2===1)polygon(p,'#ffad6b88',x-a,y,x+1,y+5,x-a,y+4);
 }
 for(let j=0;j<23;j++){
   const d=j%2===0?-1:1,rep=j/23,r=(.65+rand()*.35),ex=d*r*(258-178*rep**4),ey=(183-432*rep)*r,arch=60+rand()*117;
   const x=t=>tx+ex*t,y=t=>top+ey*t-arch*t*(1-t)*2.1,span=24+rand()*21;
   const color=['#15192a','#292333','#302b35','#242638','#121a29','#302b36'][Math.floor(rand()*6)];
   p.strokeStyle=color;p.lineWidth=5;p.beginPath();p.moveTo(tx,top);p.quadraticCurveTo(tx+ex*.5,top+ey/2-arch*1.05,tx+ex,top+ey);p.stroke();
   for(let i=0;i<59;i++){
     const t=i/60,a=x(t),b=y(t),size=span*(.3+sin(PI*t)*.88)*(.54+.62*rand()),slope=(y(t+.01)-b)/(ex*.01);
     const col=rand()>.88?(d<0?'#714737':'#423139'):color;
     const left=d*(9+rand()*14),right=-d*(4+rand()*16);
     polygon(p,col,a,b,a+d*13,b+slope*d*12,a+left+rand()*9,b+size*1.35,a+left*.52,b+size*.46);
     polygon(p,col,a,b,a+d*8,b+slope*d*8,a+right,b+size,a+right*.48,b+size*.45)
   }
 }
 return c
}
function rock(seed){
 const c=surface(640,510),p=c.getContext('2d'),rand=rng(seed+681),layers=9;
 let prev=[];
 for(let i=0;i<=layers;i++){
   const row=[];
   for(let j=0;j<=17;j++){
    let x=j/17,y=i/layers,a=16+x*600+rand()*24,b=466-(1-y)*(200+220*(1-Math.pow(Math.abs(x*2-1),2))+40*rand())+rand()*32;
    row.push([a+(1-y)*(1-x)*123,b])
   }
   for(let j=0;i>0&&j<17;j++){
    const a=prev[j],b=prev[j+1],d=row[j],e=row[j+1],l=rand()*20;
    const shade=clamp((b[1]-a[1])*(-.66)+(d[0]-a[0])*(-.45)+35-i*3,0,65);
    const stone=q=>'rgb('+Math.floor(36+q*2.4)+','+Math.floor(29+q*1.03)+','+Math.floor(47+q*.58)+')';
    p.strokeStyle=stone(shade);p.lineWidth=2;
    polygon(p,stone(shade),...a,...b,...d);p.stroke();polygon(p,stone(shade*.76+l*.83),...e,...b,...d);p.stroke();
   }
   prev=row
 }
 return c
}
function bush(seed) {
 const s=surface(360,260),p=s.getContext('2d'),rand=rng(seed*37+6);
 for(let i=0;i<130;i++){
  let a=rand()*3.1,x=177+Math.cos(a)*rand()*134,y=215-Math.sin(a)*rand()*162,r=24+rand()*30;
  oval(p,x,y,r,r*.75,['#15182a','#211f2a','#31272b'][i%3]);
  for(let j=0;j<44;j++){
   let a=rand()*6.28,t=r*rand(),u=x+t*cos(a),v=y+t*sin(a)*.82;
   let l=Math.floor(8+(260-v)*.08+rand()*14+(x-u)*.46);
   polygon(p,'rgb('+Math.floor(l*1.44)+','+Math.floor(l*1.17)+','+Math.floor(l*.46+24)+')',u,v,u+rand()*11-8,v-12*rand()-3,u+5,v+1);
  }
 }
 return s
}
function banner(){
 const s=surface(160,760),p=s.getContext('2d');
 polygon(p,'#131929',6,760,6,26,145,36,145,641);
 polygon(p,'#ffdf31',7,610,7,0,154,31,154,531);
 for(let j=0;j<4;j++)polygon(p,'#141724',6,58+j*26,155,23+j*26,155,36+j*26,6,71+j*26);
 p.translate(103,531);p.rotate(-PI/2);p.fillStyle='#171925';p.font='italic 900 59px Arial';p.fillText('CHECKPOINT',0,0,388);
 return s
}
function asphalt(){
 const s=surface(768,768),p=s.getContext('2d'),data=p.createImageData(768,768),rand=rng(6);
 for(let y=0;y<768;y++)for(let x=0;x<768;x++){
   let k=(y*768+x)*4,v=(rand()-.5)*33+rand()*5+6*sin(.16*x+.13*sin(y*.12))+4*cos(x*.046);
   if(rand()>.99)v+=rand()*55;
   data.data[k]=54+v;data.data[k+1]=49+v*.92;data.data[k+2]=62+v*.92;data.data[k+3]=255
 }
 p.putImageData(data,0,0);
 for(let i=0;i<800;i++){
   p.fillStyle=i%2?'#19182324':'#ecdabb1d';p.fillRect(rand()*768,rand()*768,1+rand()*1.5,rand()*58);
 }
 return s
}
function mountains(){
 const w=4096,h=470,c=surface(w,h),p=c.getContext('2d'),rand=rng(6);
 for(let j=0;j<4;j++){
  let m=0,y=0,a=0,b=0;
  for(let x=0;x<w;x++){
   let t=x/w*TAU;
   if(x%44===0){a=b;b=rand()*29}
   m=m*.91+(rand()-.5)*8;
   const hill=100*sin(3*t+.5*j)+74*cos(8*t-1.6*j)+41*sin(17*t+j)+28*cos(23*t+j)+10*sin(74*t);
   let cut=clamp((Math.abs(x-2048)-100)/550,0,1);
   y=(120+hill)*(1-j*.105)+m+(a*(44-x%44)+b*(x%44))/44-j*18;
   y=y*(.16+cut*.84)-j*6;
   const c=['#d7737b','#a75872','#704365','#463457'][j];
   p.fillStyle=c;p.fillRect(x,h-y,1,Math.max(0,y));
  }
 }
 return c
}
function waterfront(){
 const c=surface(1280,310),p=c.getContext('2d'),rand=rng(63);
 for(let layer=0;layer<3;layer++){
  for(let x=0;x<1260;){
   const w=20+Math.floor(rand()*46),h=(.12+sin(x/1280*PI)*(.3+.7*rand()))*(237-layer*60),top=310-h;
   p.fillStyle=['#9d6177','#784d6c','#493956'][layer];
   p.fillRect(x,top,w,h);
   p.fillRect(x+w*.2,top-8,w*.6,15);
   if(h>124)p.fillRect(x+w*.5,top-35,2,35);
   p.fillStyle='#ff987847';p.fillRect(x,top,6,h);
   for(let i=x+9;i<x+w-5;i+=8)for(let j=top+6;j<307;j+=10){
    p.fillStyle=rand()>.76?'#ffd092b0':'#391f4247';p.fillRect(i,j,4,4)
   }
   x+=w+rand()*20;
  }
 }
 return c
}
function balloon(){
 const c=surface(190,255),p=c.getContext('2d');
 const reds=['#fbd268','#ea623f','#ad3342','#250f2f'];
 for(let i=0;i<9;i++){
  const x=i*9;
  p.beginPath();p.moveTo(95,8);
  p.bezierCurveTo(2+x,-1,-40+1.7*x,105,77+x*.225,202);
  p.lineTo(113-x*.225,202);p.bezierCurveTo(230-1.7*x,105,188-x,-1,95,8);
  p.fillStyle=i%2?'#ffe3a5':gradient(p,0,0,100,180,...reds);p.fill()
 }
 p.fillStyle='#352234';p.fillRect(77,196,36,10);p.fillRect(82,224,26,21);
 polygon(p,'#352234',78,202,81,202,89,231,86,231);
 polygon(p,'#352234',112,202,109,202,101,231,104,231);
 return c
}
function makeAssets(){
 const sky=new Image();sky.src='sky.webp';
 return {sky,city:waterfront(),balloon:balloon(),trees:Array.from({length:7},(_,i)=>palm(i)),bushes:[1,2,3].map(bush),rocks:[1,2,3,4].map(rock),mountains:mountains(),asphalt:asphalt(),flag:banner(),cars:paints.map((_,i)=>buildCar(i)),brakes:buildCar(0,true)}
}
// Layered, perspective-correct ribbon renderer. The camera follows the track tangent.
function createRenderer(canvas,assets) {
 const g=canvas.getContext('2d',{alpha:false}),pattern=g.createPattern(assets.asphalt,'repeat');
 let quality=1,W,H,F,CX,CY,camY,camX,camZ,cs,sn,sunX,skyW,skyH,ratio,scale,shake;
 const marker=document.getElementById('marker'),meters=document.getElementById('meters'),cap=document.getElementById('cpName');
 function resize(){
  ratio=Math.min(window.devicePixelRatio||1,1.65,1800/innerWidth,1200/innerHeight)*quality;
  W=canvas.width=Math.round(innerWidth*ratio);H=canvas.height=Math.round(innerHeight*ratio);
  scale=Math.min(H,W*1.04);
  skyH=H*.554;skyW=skyH*7.68;
 }
 resize();window.addEventListener('resize',resize);
 function backdrop(angle,time){
  const period=skyW,sunOff=mod(-Math.min(.246*H,.185*W)-angle*period/TAU+period*.5,period)-period*.5;
  sunX=CX+sunOff;
  g.fillStyle='#805e97';g.fillRect(0,0,W,H);
  const drawLoop=(img,width,height,bottom)=>{
    let x=mod(sunX-width*.5,width)-width;
    for(;x<W;x+=width)g.drawImage(img,x,bottom-height,width+.65,height);
  }
  if(assets.sky.naturalWidth)drawLoop(assets.sky,period,skyH,CY+1);
  // Rock formations on the opposite side of the bay
  drawLoop(assets.mountains,period,period*470/4096,CY+2);
  const cityX=mod(sunX+period*.51+H*.7,period)-H*.7;
  if(cityX<W)g.drawImage(assets.city,cityX,CY-H*.165,H*.69,H*.165);
  glow(g,sunX,CY-.12*H,.33*H,'#ffbe6975','#ff905000');
  for(let i=0;i<3;i++){
   const off=[-.225,-.19,-.28][i];
   const x=mod(sunX+period*off+scale*.1,period)-scale*.1,y=CY-scale*(.26+.08*sin(i*12.3+1)+.009*cos(i*4+time*.35)),s=scale*(.035+.018*i);
   if(x<W)g.drawImage(assets.balloon,x,y,s,s*1.34)
  }
  let horizon=CY+1;
  g.fillStyle=gradient(g,0,horizon,0,horizon+.21*H,'#fb887e','#765780','#343559','#22233a');
  g.fillRect(0,horizon,W,H);
  const rand=rng(38);
  for(let i=0;i<260;i++){
   const x=W*rand(),y=rand()**2*.19*H,d=rand()*H*.05;
   g.fillStyle=i%2?'#ffdac159':'#291f5c69';g.fillRect(x,horizon+y,d,1+y*.013)
  }
  for(let i=0;i<150;i++){
   let y=rand()**2*.203*H,x=sunX+(rand()+rand()-1)*(.13*H+y*.28),w=rand()*.042*H;
   g.fillStyle='rgba(255,222,133,'+(.44+.34*sin(time*3+i))+')';g.fillRect(x-w*.5,horizon+y,w,1+rand()*2);
  }
  for(let j=0;j<7;j++){
   let x=sunX+(.13+.05*sin(j*1.5)+.019*j)*scale,y=CY-(.155+.009*j+.022*sin(j*3.5))*scale,w=scale*(.004+.002*cos(j*3));
   g.strokeStyle='#512e46b0';g.lineWidth=Math.max(.8,scale*.0014);
   g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w*.3,y,x,y+w*.42);g.quadraticCurveTo(x+w*.3,y,x+w,y);g.stroke()
  }
 }
 function project(p,offset=0,height=0) {
   const dx=p.x-camX+p.rx*offset,dz=p.z-camZ+p.rz*offset,z=dx*sn+dz*cs,f=F/Math.max(.4,z);
   return {x:CX+(dx*cs-dz*sn)*f,y:CY+(camY-p.y-height)*f,f,z}
 }
 function sprite(img,x,y,w,h,flip) {
   if(x+w/2<0||x-w/2>W||y-h>H)return;
   if(flip){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(img,-w*.5,y-h,w,h);g.restore()}
   else g.drawImage(img,x-w*.5,y-h,w,h)
 }
 function roadside(p,i,turn,dist){
   const n=mod(i,track.length/2),q=project(p,11);
   if(q.z<1)return;
   if(n%5===0){
    const height=7+3.1*sin(n*3)+4.2*(1-cos(n*.032)),edge=project(p,10.3);
    if(edge.z>1&&edge.x<W){
     const h=height*edge.f,w=h*1.7;
     sprite(assets.rocks[n%4],edge.x+w*.49,edge.y+edge.f*.88,w,h)
    }
   }
   if(n%2===0&&dist<136){
    const size=(2.5+1.04*cos(n*4.5))*q.f;
    sprite(assets.bushes[n%3],q.x,q.y+q.f*.3,size*1.6,size,n%4===2)
   }
   if(n%13===0||n%23===3||n===7||n===10){
    const side=n%13===0||n===7?-1:1,loc=project(p,side*(10.5+2*cos(n)*.6)),size=(n===7?7.4:n===10?9.5:12.2+sin(n*12)*3.4)*loc.f;
    if(loc.z>2)sprite(assets.trees[n%7],loc.x,loc.y+loc.f*.6,size*.625,size,side===1)
   }
   if(n%7===0&&dist<118){
    let loc=project(p,-10.2),size=loc.f*(1.85+sin(n)*1.05);
    if(loc.z>2)sprite(assets.bushes[n%3],loc.x,loc.y+loc.f*.45,size*1.5,size)
   }
   if((n%11===0&&Math.abs(turn)>.0039)||[17,25,33].includes(n)){
    const side=turn<0?1:-1,loc=project(p,side*8.75),f=loc.f;
    if(loc.z>1){
     const x=loc.x,y=loc.y-f*2.13,w=f*1.18;
     g.fillStyle='#211f2f';g.fillRect(x-f*.055,y,f*.11,f*2.2);g.fillRect(x-w*.54,y-w*.62,w*1.08,w*1.24);
     for(let j=-1;j<=1;j+=2){
      let a=x+side*j*w*.22;
      polygon(g,'#ffda30',a+side*w*.19,y-w*.5,a-side*w*.025,y-w*.5,a-side*w*.39,y,a-side*w*.025,y+w*.5,a+side*w*.19,y+w*.5,a-side*w*.16,y)
     }
    }
   }
 }
 function road(P,Q,i,eye,dist){
   const a=P.c,b=Q.c,f=a.f,n=mod(i,track.length/2);
   if(a.z<.001||b.z<.5||b.y>H+2)return;
   const lx=P.l.x,rx=P.r.x;
   if(rx<-W||lx>W*2)return;
   // Road shoulders, continuous lane lines and long worn tyre marks
   function band(l,r,color){
     polygon(g,color,a.x+l*f,a.y+1,b.x+l*b.f,b.y,b.x+r*b.f,b.y,a.x+r*f,a.y+1)
   }
   function rail(side){
    const L=side<0?P.l:P.r,R=side<0?Q.l:Q.r;
    if(L.z<.7||R.z<.7)return;
    function ribbon(h,u,c){
     polygon(g,c,L.x,L.y-h*L.f,R.x,R.y-h*R.f,R.x,R.y-u*R.f,L.x,L.y-u*L.f)
    }
    if(n%2===0){g.fillStyle='#272330';g.fillRect(L.x-L.f*.065,L.y-L.f*.77,L.f*.13,L.f*.8)}
    ribbon(.74,.42,side<0?'#645265':'#252131');
    ribbon(.74,.68,side<0?'#ffc4a0':'#ac8390');
    ribbon(.48,.41,'#262032');
    ribbon(.57,.53,side<0?'#a77b86':'#503947');
    if(n%4===0){g.fillStyle=side<0?'#fff7b8':'#ff522c';g.fillRect(L.x-.07*L.f,L.y-.74*L.f,.14*L.f,.18*L.f)}
   }
   // The projected road edges use transverse slices. Guardrails are attached to their physical positions.
   band(-9.9,38,'#463342');
   band(-8.5,8.5,n%2?'#76606a':'#715965');
   band(-7.55,7.55,pattern);
   band(-7.55,7.55,eye);
   for(let d of [-1,1]){
    if(dist<62){
     band(d*6.94,d*7.54,'#1c152640');
     band(d*7.9,d*8.05,'#16121e77');
     for(let k of [.9,3.65,5.49]){
      band(d*(k-.21),d*(k+.21),'#1715242e');
      
     }
    }
    band(d*7.01,d*7.17,'#fff0d6');
    band(d*7.28,d*7.41,'#e8aa3b');
    if(n%6<=1)band(d*2.27,d*2.43,'#fff3de');
    if(Math.abs(P.p.turn)>.0053)band(d*7.55,d*8.1,n%2?'#ffba22':'#292333');
   }
   if(n===3){
    for(let j=0;j<20;j++){
     let l=j*.7-7,r=l+.7,ef=(a.f+b.f)*.5,ex=(a.x+b.x)*.5,ey=(a.y+b.y)*.5;
     for(let k=0;k<2;k++){
      const e=k?a:{x:ex,y:ey,f:ef},o=k?{x:ex,y:ey,f:ef}:b;
      polygon(g,(j+k)%2?'#fae7ce':'#292431',e.x+e.f*l,e.y+.5,e.x+e.f*r,e.y+.5,o.x+o.f*r,o.y,o.x+o.f*l,o.y)
     }
    }
   }
   if(n%13===0&&dist<85){
    const x=a.x-8.5*f,y=a.y;
    polygon(g,'#231d393f',x,y,x+f*.64,y,x+f*13,y+f*1.15,x+12*f,y+f*1.11);
   }
   if(dist>64)band(-8,8,'rgba(244,150,142,'+Math.min(.42,(dist-64)/510)+')');
   roadside(P.p,i,P.p.turn,dist);
   rail(-1);rail(1);
 }
 function gate(p,finish,time){
  for(let d of [-1,1]){
   const a=project(p,d*7.24),f=a.f;
   if(a.z<.8)continue;
   const x=a.x,y=a.y;
   glow(g,x,y-f*3,f*5.7,'#ffdf353b','#ffca1600');
   glow(g,x,y-f*.9,f*3.8,'#ffe731ad','#ffbe1300');
   if(!finish)sprite(assets.flag,x,y,1.89*f,9*f);
   else{
    g.fillStyle='#161928';g.fillRect(x-f*.53,y-7*f,1.06*f,7*f);
    for(let j=0;j<12;j++){
     g.fillStyle='white';g.fillRect(x-(j%2)*f*.53,y-(j+1)*f*.53,f*.53,f*.53);
    }
   }
   g.fillStyle='#fff479';g.fillRect(x-f*.07-d*f*.84,y-f*8,f*.13,f*8);
   for(let j=0;j<12;j++){
    let u=mod(time*.55+j*.27,1);
    g.fillStyle='rgba(255,241,53,'+(1-u)+')';g.fillRect(x+sin(j*444+u)*f*1.1,y-u*f*3,.08*f,.15*f)
   }
  }
  if(finish){
   let a=project(p,-8,7.8),b=project(p,8,7.8);
   if(a.z<1||b.z<1)return;
   polygon(g,'#ffe432',a.x,a.y,b.x,b.y,b.x,b.y+1.7*b.f,a.x,a.y+1.7*a.f);
   g.font='italic 900 '+a.f*1.3+'px Arial';g.textAlign='center';g.fillStyle='#121527';g.fillText('FINISH',(a.x+b.x)/2,(a.y+b.y)/2+1.35*a.f)
  }
 }
 function vehicle(s,x,id,slide,braking,boost,time,state){
  let a=project(track.at(s),x),b=project(track.at(s+2),x),t=mod(s,2)/2;
  if(a.z<=0||b.z<=0)return;
  let f=F/(a.z+(b.z-a.z)*t),px=a.x+(b.x-a.x)*t,py=a.y+(b.y-a.y)*t;
  const width=f*(id?2.58:2.68),height=width*630/1080;
  if(!id){
    px=CX-state.yaw*scale*.055;
    py=CY+(camY-track.at(s).y*(1-t)-track.at(s+2).y*t)*f;
  }
  if(px+width<0||px-width>W||py-height>H)return;
  g.save();g.translate(px,py);
  oval(g,.17*f,-.04*f,1.52*f,.25*f,'#160e1f53');
  oval(g,.06*f,-.063*f,1.31*f,.188*f,'#0d0b16a6');
  oval(g,0,-.078*f,1.15*f,.145*f,'#0a0711cc');
  if(!id){
    if(braking||state.drift){
     for(let d of [-1,1]){
      glow(g,d*.79*f,-.46*f,.61*f,'#ff361a69','#ff193700');
      if(state.speed>5)for(let j=0;j<6;j++){
       let u=mod(time*1.7+j*.28,1);
       glow(g,(d*(.88+u*.3)-slide*u)*f,(u*.25-.08)*f,(.18+.38*u)*f,'rgba(209,201,206,'+(.51-.48*u)+')','#e7dcda00')
      }
     }
    }
    g.rotate(slide*.036);
    g.translate(-slide*f*.23,0)
  }
  if(!id&&state.view===1){g.scale(.87,.87)}
  const img=braking&&!id?assets.brakes:assets.cars[id];
  g.drawImage(img,-width*.5,-height*(603/630),width,height);
  if(boost)for(let d of [-1,1]){
   let x=d*.79*f,y=-.18*f;
   glow(g,x,y+.09*f,.56*f,'#0df5ffcf','#0770ff00');
   for(let e of [-.085,.085]){
    const z=x+e*f;
    polygon(g,gradient(g,0,y,0,y+.61*f,'#fff','#67ffff','#176bff00'),z-.055*f,y,z+.058*f,y,z+d*f*.14,y+f*(.48+.11*sin(time*40+x)));
    glow(g,z,y,.138*f,'#ffffff','#00ffff00')
   }
  }
  g.restore()
 }
 function draw(S,time){
  const target=S.phase==='ready'?1:S.quality||1;
  if(target!==quality){quality=target;resize()}
  const {s,x,speed,view}=S;
  const t=mod(s,2)*.5,here=track.at(s),next=track.at(s+2),ahead=track.at(s+12);
  const mix=k=>here[k]+(next[k]-here[k])*t;
  const tangent=Math.atan2(-mix('rz'),mix('rx'));
  const angle=tangent+Math.atan2(sin(ahead.angle-tangent),cos(ahead.angle-tangent))*.35+S.yaw*.055;
  cs=cos(angle);sn=sin(angle);
  const portrait=W/H<.82;
  shake=S.shake*scale;
  CX=W/2+sin(time*55)*shake;
  CY=H*(portrait?.428:.411)+cos(time*66)*shake;
  F=Math.min(1.05*H,.94*W)*(1-.09*S.boostFx-.038*Math.min(1,speed/65));
  const height=view===2?1.33:view===1?3.86:2.8;
  const down=portrait?.236:view===1?.322:.378;
  const distance=view===2?.1:height*F/(H*down)*(1+.05*S.boostFx);
  camY=mix('y')+height;camX=mix('x')+mix('rx')*x-sn*distance;camZ=mix('z')+mix('rz')*x-cs*distance;
  backdrop(angle,time);
  let stripe=gradient(g,0,CY,0,H,'#ee918081',[.105,'#f3a59249'],[.45,'#58496717'],'#090e252f');
  pattern.setTransform(new DOMMatrix().translate(0,mod(s*16,768)));
  let last=null;
  let cpDist=S.nextGate-s,gatePos=track.at(S.nextGate),finish=S.nextGate===track.length*S.laps;
  const far=Math.floor((s+222)/2),near=Math.floor((s-distance-2)/2);
  const vehicles=[];
  for(const car of S.cars){
    if(car.finished)continue;
    const ds=mod(car.s-s+track.length*.5,track.length)-track.length*.5;
    if(ds> -distance+1&&ds<275)vehicles.push({...car,offset:ds});
  }
  for(let i=far;i>=near;i--){
    const d=i*2-s,p=track.at(i*2);
    const P={p,c:project(p),l:project(p,-8.12),r:project(p,8.12)};
    if(last&&P.c.z<=0&&last.c.y<H&&last.c.z>0){
      // Extend the final visible cross section past the near clipping plane.
      const q=last.c,stretch=(H+3-CY)/Math.max(1,q.y-CY);
      P.c={x:CX+(q.x-CX)*stretch,y:H+3,z:.05,f:q.f*stretch};
    }
    if(last&&P.c.z>0&&last.c.z>P.c.z-.08){
      if(d<105||i%2===0)road(P,last,i,stripe,d);
      if(S.mode!==2&&Math.abs(cpDist-d)<.01&&cpDist<245)gate(gatePos,finish,time);
      for(let car of vehicles)if(car.offset>=d&&car.offset<d+2)vehicle(s+car.offset,car.x,car.id,0,false,false,time,S)
    }
    if(d<105||i%2===0)last=P;
  }
  if(S.boostFx>.02){
    g.save();g.globalAlpha=S.boostFx;const rand=rng(300);
    for(let i=0;i<85;i++){
      let ang=rand()*TAU,rad=mod(time*1.7+rand(),.85)+.35,r=rad*1.19;
      g.strokeStyle='#a7f4ff4d';g.lineWidth=1.2;
      g.beginPath();g.moveTo(CX+W*cos(ang)*rad,CY+H*sin(ang)*rad);g.lineTo(CX+W*cos(ang)*r,CY+H*sin(ang)*r);g.stroke()
    }
    g.restore()
  }
  if(view!==2)vehicle(s,x,0,S.yaw,S.brake,S.boost,time,S);
  const a=project(gatePos||here),show=S.mode!==2&&S.phase!=='countdown'&&S.phase!=='finish'&&cpDist>13;
  marker.hidden=!show;
  if(show){
    const safe=68*ratio;
    let dx=clamp(a.z>0?a.x:CX,safe,W-safe);
    let y=clamp(a.y-Math.max(.09*H,a.f*9.5),H*.27,H*.37);
    if(H/ratio<580)y=Math.max(y,.34*H);
    if(Math.abs(dx-CX)>.32*W&&cpDist>218)dx=CX;
    if(dx<Math.min(455*ratio,.46*W)&&y<.36*H&&cpDist>70)dx=CX;
    if(dx<.27*W&&W<1.15*H)dx=Math.max(.45*W,dx);
    marker.style.left=dx/ratio+'px';marker.style.top=y/ratio+'px';
    const value=Math.ceil(cpDist);
    if(meters.firstChild.nodeValue!==String(value))meters.firstChild.nodeValue=String(value);
    cap.textContent=finish?'FINISH':'CHECKPOINT'
  }
 }
 return {draw,resize}
}
