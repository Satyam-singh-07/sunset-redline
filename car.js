'use strict';
// Original coupe liveries. Paint the small trim and lighting once, outside the animation loop.
function surface(width,height) {
  const c=document.createElement('canvas'); c.width=width; c.height=height; return c;
}
function gradient(g,x,y,xx,yy,...colors){
  const grad=g.createLinearGradient(x,y,xx,yy);
  colors.forEach((c,i)=>Array.isArray(c)?grad.addColorStop(c[0],c[1]):grad.addColorStop(i/(colors.length-1),c));
  return grad;
}
const paints=[
 ['#ffef9b','#ffae12','#ff6706','#e93b05','#951706','#440e1a'],
 ['#c5fbff','#4ea8ff','#1569ff','#1031af','#071c5b','#0c0f28'],
 ['#ffc8c4','#ff7871','#ff253a','#b90930','#740924','#370f27'],
 ['#ffffff','#e2edff','#becee2','#868caa','#424565','#181c33'],
 ['#fffa9a','#fff351','#ffca12','#f0800c','#8f450d','#40131a'],
 ['#b6ffff','#32f7dc','#00b49d','#008883','#0e474f','#112734']
];
function buildCar(id,brake=false){
 const car=surface(id?540:1080,id?315:630),g=car.getContext('2d');
 if(id)g.scale(.5,.5);
 const [ice,light,paint,mid,dark,low]=paints[id],black='#090a13',steel='#393c51';
 const path=(d,c,edge,width=1)=>{const p=new Path2D(d);if(c){g.fillStyle=c;g.fill(p)}if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p)}};
 const line=(d,c,w)=>path(d,null,c,w);
 const rect=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const v=(y,h,...cs)=>gradient(g,0,y,0,h,...cs),u=(x,w,...cs)=>gradient(g,x,0,w,0,...cs);
 const both=fn=>{g.save();fn();g.translate(1080,0);g.scale(-1,1);fn();g.restore()};
 // Wheels and mirrors
 both(()=>{
  rect(82,363,142,240,u(82,224,'#0a0b12','#201f27','#101119','#080710'),21);
  for(let x=98;x<217;x+=27){rect(x,528,6,73,'#090810',2);rect(x-1,532,1.5,67,'#292532')}
  path('M185 200L120 164 101 171 158 218Z',black);
  path('M133 159Q110 108 42 128Q18 135 23 157L45 179 117 182Z',v(121,175,ice,light,paint,low),low,3);
  path('M118 163Q92 136 30 144L40 167Q83 183 123 176Z',v(143,179,'#202339','#51475a',black),black,4);
  line('M33 138L84 134',ice,3);
 });
 // Swept roofline, glass and reflecting horizon
 path('M111 278L146 176Q229 39 308 28Q537 -2 772 28Q851 39 934 176L969 278Z',v(10,280,ice,light,mid,paint,low),low,4);
 path('M208 220L265 80Q274 51 320 48Q540 21 760 48Q806 51 815 80L872 220Z',v(34,219,'#fdc998','#9c6980','#464156','#131523',black),black,12);
 both(()=>{
  path('M145 187Q247 35 292 46L251 122 222 213Z',u(146,280,black,'#222235','#672f43',black));
  path('M165 170L250 74 212 155Z','#826276');
  path('M151 183Q184 114 265 51L228 98 178 162Z',light);
  path('M180 177L274 60 302 53 245 200Z',u(180,278,mid,light,ice,light,paint));
  path('M272 101L326 53 321 97 345 153 254 159Z','#2f2a4144');
 });
 path('M282 65Q511 19 800 60L814 95Q525 50 268 129Z','#ffe0bb22');
 path('M287 59Q532 23 793 59L801 75Q542 46 278 76Z','#14111e');
 for(let y=87;y<200;y+=14)line('M'+(282-(y-80)*.38)+' '+y+' Q540 '+(y-26)+' '+(798+(y-80)*.38)+' '+y,'#ffdfd236',1.5);
 rect(439,53,202,9,brake?'#fff1b3':'#b82128',4);
 if(brake){g.shadowBlur=26;g.shadowColor='#ff0000';rect(439,54,202,7,'#ff4431');g.shadowBlur=0}
 // Rear quarter panels and trunk lip
 path('M67 364Q49 259 101 198L154 163 232 177 293 226 787 226 848 177 926 163 979 198Q1031 259 1013 364L1008 473 981 539 856 548 806 568 274 568 224 548 99 539 72 473Z',v(164,568,light,paint,mid,paint,dark,low),low,5);
 both(()=>{
  path('M65 330Q41 219 150 165L204 174 289 234 366 263 155 269 76 300Z',u(63,284,mid,light,ice,light,paint,mid));
  path('M74 273L118 216 199 190 255 230 189 222Z','#fff6bf70');
  path('M69 278L97 265 192 239 363 287 81 309Z',v(236,308,light,paint,dark));
  path('M78 291L173 274 395 311 98 319Z',light);
  line('M65 313Q79 271 186 274',ice,4);
 });
 path('M169 225Q535 207 911 225L989 286 838 335 242 335 91 286Z',v(215,335,light,paint,mid,dark,low));
 path('M188 225Q540 210 892 225L868 241 212 241Z',low);
 path('M120 276Q540 253 960 276L867 310H213Z',v(259,313,light,paint,dark));
 line('M125 278Q540 257 955 278',ice,5);
 // Open bumper and sculpted diffuser
 path('M62 346L139 306 941 306 1018 346 1011 458 980 538 830 552 755 528 325 528 250 552 100 538 69 458Z',v(307,550,mid,paint,light,paint,dark));
 path('M65 315L95 282Q539 321 985 282L1015 315 954 384 801 401 745 434 335 434 279 401 126 384Z',v(289,421,'#070813','#191422','#351825','#080910'),low,4);
 both(()=>{
  path('M70 305L95 278 211 288 451 320 404 379 123 364Z','#080a15',low,4);
  path('M85 302L112 297 432 328 400 364 132 350Z',v(301,371,'#555268','#1f192a',black));
  path('M73 365L147 390 296 410 327 443 286 477 239 517 84 488Z',u(71,327,mid,light,paint,mid,dark,mid));
  path('M76 379L107 403 101 459 148 504 92 495Z',low);
  path('M105 407L161 422 172 476 114 465Z','#151222');
  for(let i=0;i<4;i++)path('M111 '+(411+12*i)+'l42 12 7 6-47-10Z',steel);
  path('M87 490L180 475 288 479 350 435 337 506 262 537 100 526Z',v(442,542,mid,paint,dark,low));
  line('M103 489L279 485 331 450',light,4);
  path('M66 341L106 370 280 401 315 428 228 413 111 391Z',dark);
  line('M85 386L288 420',ice,3);
 });
 path('M91 503L272 489 356 429H724L808 489 989 503 969 547 765 571 315 571 111 547Z',v(429,566,black,'#292532','#181922','#080811'),black,5);
 path('M295 547L363 503H717L785 547 737 581H343Z',black);
 rect(328,376,424,135,v(376,511,low,mid,paint,dark,low),21);
 path('M306 423L355 378 725 378 774 423 717 501 363 501Z',v(382,501,black,'#201824',steel),dark,3);
 both(()=>{
  path('M107 504L255 490 328 535 311 552 121 540Z',black);
  path('M158 490L294 476 276 490 148 502Z','#510917',low,4);
  line('M162 494L281 482','#ff3229',5);
  for(let x=305;x<501;x+=67)path('M'+x+' 519l17 8 18 64-28-15Z',u(x,x+26,'#42404c','#131521',black),black,3);
  for(let x of [195,266]){
   g.beginPath();g.ellipse(x,528,37,31,0,0,Math.PI*2);g.fillStyle=v(497,560,'#f9d2b9','#766b7b','#302d3c','#b0b0b4');g.fill();
   g.beginPath();g.ellipse(x,528,30,25,0,0,Math.PI*2);g.fillStyle=v(503,551,black,'#010108','#392a33');g.fill();
  }
 });
 // A small custom registration and emblem
 rect(414,390,252,104,black,10);rect(421,397,238,89,'#e3d8b7',7);rect(425,402,230,79,'#15192b',5);
 g.textAlign='center';g.font='bold 46px Arial';g.fillStyle='#fff4ca';g.fillText('REDLINE',540,465);
 g.fillStyle='#ffbb57';g.font='bold 13px Arial';g.fillText('P A C I F I C',540,418);
 for(let x of [438,642])rect(x,410,5,5,'#b4acb6');
 path('M493 326L540 339 587 326 540 362Z',v(323,362,'#fff5cf',steel,'#ebba9a'));
 path('M510 336L540 344 570 336 540 355Z',black);
 // Edge-lit LED bars
 both(()=>{
  const band=id%2?'M100 311L158 345 356 356 416 330':'M99 304L156 341 360 358 407 332 181 313';
  g.lineJoin='round';g.lineCap='round';g.shadowColor='#ff0015';g.shadowBlur=brake?58:23;
  line(band,'#f00015',brake?23:16);line(band,brake?'#fffcc4':'#ffad91',brake?11:6);
  g.shadowBlur=0;
  if(id%2===0)line('M194 326L358 342','#ff2435',4);
  if(brake)line('M129 318L376 341','#fff6c7',7);
 });
 if(id!==2&&id!==3){
  both(()=>{
   path('M274 251L299 183 342 191 348 253Z',u(274,342,black,'#3b3240',black),black,3);
   path('M297 230L309 199 324 202 333 230Z',dark);
  });
  path('M64 176Q540 140 1016 176L1008 208Q540 180 72 208Z',v(157,219,steel,black,'#201e2b',black),black,4);
  line('M79 175Q540 142 1001 175','#776272',4);
  line('M76 194Q540 170 1004 194','#45404a',3);
  both(()=>path('M54 158L92 168 112 209 53 209Z',v(157,215,'#5a4e53',black),black,3));
 }
 return car;
}
