// =====================================================================
// zeichnen.js – malt die Karte (Canvas): Boden, Häuser, Straßen, Brücken,
// Autos, Tiere. Die Hintergrund-Karte wird nur bei Änderungen neu gemalt
// (drawBG), Autos und Tiere jedes Bild (draw).
// =====================================================================
const $=id=>document.getElementById(id);
const cv=$('map');let ctx=cv.getContext('2d');
const bg=document.createElement('canvas'),bctx=bg.getContext('2d');
let SC=1,cssW=1;
const VIEW={mode:'map',speed:1,paused:false};
function hash(x,y,k){let h=(x*374761393+y*668265263+(k||0)*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function rnd(seed){let s=(Math.floor(seed*4294967295)>>>0)||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
function resize(){const r=$('mapwrap').getBoundingClientRect();cssW=Math.max(200,r.width);const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(cssW*dpr);cv.height=Math.round(cssW*H/W*dpr);bg.width=cv.width;bg.height=cv.height;SC=cv.width/(W*T);
  $('mapwrap').style.setProperty('--u',(cssW/W)+'px');drawBG();if(typeof nachGroesse==='function')nachGroesse()}
const INK='#4b4038';
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function ink(g,w){g.strokeStyle=INK;g.lineWidth=w||0.7;g.stroke()}
function tree(g,x,y,r,c){g.fillStyle='rgba(60,50,30,.18)';g.beginPath();g.ellipse(x+1,y+r*0.9,r*0.9,r*0.4,0,0,7);g.fill();
  g.fillStyle='#8a6a48';g.fillRect(x-0.8,y,1.6,r*0.9);g.fillStyle=c;g.beginPath();g.arc(x,y-r*0.15,r,0,7);g.fill();ink(g,0.6);
  g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(x-r*0.35,y-r*0.5,r*0.35,0,7);g.fill()}
function pine(g,x,y,s,c){g.fillStyle='rgba(60,50,30,.18)';g.beginPath();g.ellipse(x+1,y+1,s*0.6,s*0.25,0,0,7);g.fill();
  g.fillStyle=c;g.beginPath();g.moveTo(x,y-s*1.6);g.lineTo(x+s*0.75,y);g.lineTo(x-s*0.75,y);g.closePath();g.fill();ink(g,0.6)}
function house(g,cx,by,w,h,wall,roofc,rh){
  g.fillStyle='rgba(60,50,30,.2)';g.fillRect(cx-w/2+1.2,by-h+1.2,w,h);
  g.fillStyle=wall;g.beginPath();g.rect(cx-w/2,by-h,w,h);g.fill();ink(g,0.6);
  g.fillStyle=roofc;g.beginPath();g.moveTo(cx-w/2-1.2,by-h+0.5);g.lineTo(cx-w/2+1.5,by-h-rh);g.lineTo(cx+w/2-1.5,by-h-rh);g.lineTo(cx+w/2+1.2,by-h+0.5);g.closePath();g.fill();ink(g,0.6);
  const dw=w>14?3:2,dh=w>14?4.5:3.4;g.fillStyle='#6b4f3a';g.fillRect(cx-dw/2,by-dh,dw,dh);g.fillStyle='#bfe3f5';const ws=w>14?3:2;g.fillRect(cx-w/2+w*0.12,by-h+h*0.25,ws,ws);g.fillRect(cx+w/2-w*0.12-ws,by-h+h*0.25,ws,ws);if(w>14){g.strokeStyle=INK;g.lineWidth=0.4;g.strokeRect(cx-w/2+w*0.12,by-h+h*0.25,ws,ws);g.strokeRect(cx+w/2-w*0.12-ws,by-h+h*0.25,ws,ws)}}
function drawGround(g,x,y){
  const t=I(x,y),px=x*T,py=y*T,r=rnd(hash(x,y)+1e-4);let z=ground[t];if(S.flood&&z==='aue')z='flood';
  const base={grass:'#a9d78a',meadow:'#b2dc8e',park:'#a7da86',res:'#b9de95',old:'#b9de95',school:'#b9de95',ind:'#b9de95',mall:'#b8bec2',hosp:'#c8e6c0',forest:'#86c07a',village:'#b7da93',aue:'#93cfa3',water:'#7cc4ea',flood:'#8ccbec',field:'#e6d283'}[z];
  g.fillStyle=base;g.fillRect(px,py,T,T);
  if(z==='water'||z==='flood'){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=0.8;if(r()<0.6){const yy=py+4+r()*8,xx=px+2+r()*7;g.beginPath();g.moveTo(xx,yy);g.quadraticCurveTo(xx+1.5,yy-1.6,xx+3,yy);g.quadraticCurveTo(xx+4.5,yy+1.6,xx+6,yy);g.stroke()}}
  else if(z==='field'){const bx=x>>2,by=y>>2;const crops=['#d9c063','#b8cf6c','#d7b178','#e9d991'];const c=crops[Math.floor(hash(bx,by,7)*4)];g.fillStyle=c;g.fillRect(px,py,T,T);
    g.fillStyle='rgba(120,100,40,.18)';const vert=hash(bx,by,3)<0.5;for(let i=2;i<T;i+=4){if(vert)g.fillRect(px+i,py,1.3,T);else g.fillRect(px,py+i,T,1.3)}}
  else if(z==='mall'){g.fillStyle='rgba(255,255,255,.8)';for(let i=2;i<T;i+=4)g.fillRect(px+i,py+3,0.8,5)}
  else if(z==='grass'||z==='meadow'||z==='park'||z==='hosp'||z==='res'||z==='old'||z==='school'||z==='ind'||z==='village'){for(let k=0;k<2;k++){g.fillStyle=r()<0.5?'rgba(255,255,255,.7)':'rgba(255,205,80,.8)';g.beginPath();g.arc(px+2+r()*12,py+2+r()*12,0.7,0,7);g.fill()}}
  // Ufer
  if(z!=='water'&&z!=='flood'){g.fillStyle='#ecdca8';const W2=(nx,ny)=>inb(nx,ny)&&ground[I(nx,ny)]==='water';
    if(W2(x+1,y))g.fillRect(px+T-2.5,py,2.5,T);if(W2(x-1,y))g.fillRect(px,py,2.5,T);if(W2(x,y+1))g.fillRect(px,py+T-2.5,T,2.5);if(W2(x,y-1))g.fillRect(px,py,T,2.5)}
}
// ---------- Gebiete: jedes hat seine eigene Zeichen-Routine ----------
// Noch sehen alle gleich aus (ein einfaches Haus pro Feld). Hier bekommt später jedes Gebiet sein eigenes Aussehen.
// g = Zeichenfläche, x/y = Feld auf der Karte (x 0–63, y 0–39), T = 16 Pixel pro Feld,
// r() = Zufallszahl 0–1 (für jedes Feld immer gleich, damit die Karte nicht flackert).
// Hilfen: house(g, mitteX, unterkanteY, breite, hoehe, wandfarbe, dachfarbe, dachhoehe), tree(g, x, y, radius, farbe), rrect(...), ink(g, linienbreite)
function einfachesHaus(g,x,y,r){if(r()<0.6)house(g,x*T+T/2,y*T+14,11,7,'#fff3d6','#d9814d',5);else if(r()<0.5)tree(g,x*T+8,y*T+10,3.6,'#6fb35c')}
function zeichneWohngebiet(g,x,y,r){einfachesHaus(g,x,y,r)}   // Wohngebiet (Gebietsart 'res')
function zeichneAltstadt(g,x,y,r){einfachesHaus(g,x,y,r)}     // Altstadt ('old')
function zeichneGrundschule(g,x,y,r){einfachesHaus(g,x,y,r)}  // Grundschule ('school')
function zeichneGewerbe(g,x,y,r){einfachesHaus(g,x,y,r)}      // Gewerbegebiet ('ind')

function drawObj(g,x,y){
  const t=I(x,y);if(road[t])return;const px=x*T,py=y*T,r=rnd(hash(x,y,5)+1e-4);let z=ground[t];if(S.flood&&z==='aue')z='flood';
  switch(z){
  case 'res':zeichneWohngebiet(g,x,y,r);break;
  case 'old':zeichneAltstadt(g,x,y,r);break;
  case 'school':zeichneGrundschule(g,x,y,r);break;
  case 'ind':zeichneGewerbe(g,x,y,r);break;
  case 'village':{if(r()<0.4)tree(g,px+8,py+11,4,'#6aae58');break}
  case 'park':{if(r()<0.45)tree(g,px+4+r()*8,py+7+r()*6,3.4+r()*1.4,['#6fb35c','#80c066','#5fa653'][(r()*3)|0]);break}
  case 'forest':{for(let k=0;k<2;k++){const xx=px+3+r()*10,yy=py+6+r()*9;if(r()<0.5)pine(g,xx,yy,4+r()*1.5,['#3f8f4f','#4c9c58'][(r()*2)|0]);else tree(g,xx,yy-1,3.6+r()*1.5,['#5aa450','#4b9548','#69b25c'][(r()*3)|0])}break}
  case 'aue':{g.strokeStyle='#4f9a63';g.lineWidth=0.8;for(let k=0;k<3;k++){const xx=px+r()*14+1,yy=py+r()*10+5;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx-0.6,yy-4);g.moveTo(xx+1,yy);g.lineTo(xx+1.8,yy-3.4);g.stroke()}
    if(r()<0.35){const xx=px+4+r()*8,yy=py+10;tree(g,xx,yy,4,'#a2d17f');g.strokeStyle='#6fa557';g.lineWidth=0.7;for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(xx+k*1.5,yy-2);g.lineTo(xx+k*1.8,yy+2.5);g.stroke()}}break}
  case 'flood':{if(r()<0.4)tree(g,px+4+r()*8,py+9,3.4,'#7fbf6a');break}
  case 'field':{if((ground[I(x,y)]==='field')&&hash(x>>2,y>>2,9)<0.18&&r()<0.35){const xx=px+4+r()*8,yy=py+6+r()*6;g.fillStyle='#fff';g.beginPath();g.ellipse(xx,yy,2.8,2,0,0,7);g.fill();ink(g,0.5);g.fillStyle=INK;g.beginPath();g.arc(xx+2.6,yy-0.3,1,0,7);g.fill()}break}
  case 'grass':case 'meadow':{if(r()<0.12)tree(g,px+8,py+10,3.5,'#6fb35c');break}
  }
}
function bigObj(g,x,y,z){const cx=(x+1)*T,by=(y+2)*T-3;   // große Bauernhäuser im Dorf
  house(g,cx-4,by,16,10,'#fff3d6','#9b5a3c',7);g.fillStyle='#c25b45';g.fillRect(cx+6,by-12,10,12);ink(g,0);g.strokeStyle=INK;g.lineWidth=0.6;g.strokeRect(cx+6,by-12,10,12);
  g.fillStyle='#8a3f30';g.beginPath();g.moveTo(cx+5,by-11.5);g.lineTo(cx+11,by-17);g.lineTo(cx+17,by-11.5);g.closePath();g.fill();ink(g,0.6);g.strokeStyle='#fff';g.lineWidth=0.8;g.strokeRect(cx+8.5,by-7,5,7);}
function drawSpecials(g){
  // Einkaufszentrum
  const mx=51.5*T,my=17.4*T;g.fillStyle='rgba(60,50,30,.2)';g.fillRect(mx+2,my+2,8*T,3*T);g.fillStyle='#dfeefa';g.fillRect(mx,my+0.8*T,8*T,2.2*T);ink(g,0);g.strokeStyle=INK;g.lineWidth=0.8;g.strokeRect(mx,my+0.8*T,8*T,2.2*T);
  g.fillStyle='#5b8fd0';g.fillRect(mx-1,my,8*T+2,0.9*T);g.strokeRect(mx-1,my,8*T+2,0.9*T);for(let i=0;i<16;i++){g.fillStyle=i%2?'#fff':'#e2574c';g.fillRect(mx+i*8,my+0.9*T,8,4)}
  g.fillStyle='#bfe3f5';for(let i=0;i<5;i++)g.fillRect(mx+6+i*24,my+1.6*T,14,10);g.fillStyle='#fff';g.font='600 8px Fredoka, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('EINKAUFEN',mx+4*T,my+0.45*T);
  // Krankenhaus
  const hx=41.6*T,hy=27.4*T;g.fillStyle='rgba(60,50,30,.2)';g.fillRect(hx+2,hy+2,7*T,2.6*T);g.fillStyle='#ffffff';g.fillRect(hx,hy+0.5*T,7*T,2.3*T);g.fillRect(hx+2.6*T,hy+2.5*T,2*T,2.3*T);ink(g,0);g.strokeStyle=INK;g.lineWidth=0.8;g.strokeRect(hx,hy+0.5*T,7*T,2.3*T);g.strokeRect(hx+2.6*T,hy+2.8*T,2*T,2*T);
  g.fillStyle='#d6e2ea';g.fillRect(hx-1,hy,7*T+2,0.6*T);g.strokeRect(hx-1,hy,7*T+2,0.6*T);
  for(let i=0;i<9;i++){if(i===4)continue;g.fillStyle='#bfe3f5';g.fillRect(hx+5+i*12,hy+1.2*T,5,5);g.fillRect(hx+5+i*12,hy+2*T,5,4)}
  g.fillStyle='#e2574c';g.fillRect(hx+3.5*T-2.5,hy+1.1*T,5,15);g.fillRect(hx+3.5*T-7.5,hy+1.1*T+5,15,5);
  g.fillStyle='#9aa3a9';g.beginPath();g.arc(48*T,31.6*T,9,0,7);g.fill();ink(g,0.7);g.fillStyle='#fff';g.font='700 11px Fredoka, sans-serif';g.fillText('H',48*T,31.7*T);
  // Biberburg
  const bx=(RR[31]+0.6)*T,by=31.6*T;g.fillStyle='#8a6237';g.beginPath();g.ellipse(bx,by,9,5.5,0,Math.PI,0);g.fill();ink(g,0.7);g.strokeStyle='#5b3f22';g.lineWidth=0.8;for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(bx+k*3-2,by-4+Math.abs(k));g.lineTo(bx+k*3+2,by-1);g.stroke()}
}
function drawRoad(g,t){
  const x=t%W,y=(t/W)|0,px=x*T,py=y*T;
  g.fillStyle=road[t]===2?'#7f828b':'#8d9098';g.fillRect(px,py,T,T);
  g.fillStyle='#e3ddd0';const R=(nx,ny)=>inb(nx,ny)&&road[I(nx,ny)];
  if(!R(x,y-1))g.fillRect(px,py,T,2.2);if(!R(x,y+1))g.fillRect(px,py+T-2.2,T,2.2);if(!R(x-1,y)&&x>0)g.fillRect(px,py,2.2,T);if(!R(x+1,y)&&x<W-1)g.fillRect(px+T-2.2,py,2.2,T);
  g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1;g.setLineDash([3,3]);const cx=px+T/2,cy=py+T/2;
  if(nbr[t].length<=2||road[t]===2)for(const n of nbr[t]){if(road[n]===3&&!passBike(n))continue;const nx=n%W,ny=(n/W)|0;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+(nx-x)*T/2,cy+(ny-y)*T/2);g.stroke()}
  g.setLineDash([]);
  if(S.flood&&onAue[t]){g.fillStyle='rgba(140,203,236,.88)';g.fillRect(px,py,T,T);g.strokeStyle='rgba(255,255,255,.6)';g.beginPath();g.moveTo(px+3,py+8);g.quadraticCurveTo(px+6,py+6,px+9,py+8);g.stroke()}
}
function zebra(g,x,y,vert){g.fillStyle='#fff';for(let i=3;i<T-2;i+=3){if(vert)g.fillRect(x*T+3,y*T+i,T-6,1.7);else g.fillRect(x*T+i,y*T+3,1.7,T-6)}}
function drawBridge(g,s){
  const st=S.cfg[s.id];if(st==='none')return;
  const x0=(s.L-0.45)*T,x1=(s.R+1.45)*T,w=x1-x0,y=s.y*T;
  if(s.id==='B'&&st!=='new'){ // die alte Steinbrücke, groß und mit Bögen
    const top=y-7,deckH=T+12,face=13;
    g.fillStyle='rgba(30,60,90,.25)';g.fillRect(x0+2,top+deckH+face-1,w-2,4);
    g.fillStyle='#cdb48a';g.fillRect(x0,top+deckH-1,w,face);ink(g,0);g.strokeStyle=INK;g.lineWidth=0.8;g.strokeRect(x0,top+deckH-1,w,face);
    const n=s.R-s.L+1;for(let k=0;k<n;k++){const ax=(s.L+k+0.5)*T;g.fillStyle='#3f86b8';g.beginPath();g.moveTo(ax-6.5,top+deckH+face-1);g.lineTo(ax-6.5,top+deckH+6);g.arc(ax,top+deckH+6,6.5,Math.PI,0);g.lineTo(ax+6.5,top+deckH+face-1);g.closePath();g.fill();ink(g,0.8)}
    g.strokeStyle='rgba(120,90,50,.35)';g.lineWidth=0.6;for(let px=x0+3;px<x1;px+=5){g.beginPath();g.moveTo(px,top+deckH);g.lineTo(px,top+deckH+2.5);g.stroke()}
    g.fillStyle='#d9c29a';g.fillRect(x0,top,w,deckH);ink(g,0);g.strokeStyle=INK;g.lineWidth=0.8;g.strokeRect(x0,top,w,deckH);
    g.fillStyle=st==='bike'?'#e8dbbb':'#b2a48f';g.fillRect(x0+2,top+3,w-4,deckH-6);
    g.fillStyle='rgba(255,255,255,.22)';for(let i=top+4;i<top+deckH-3;i+=3)for(let j=x0+3+((i/3)%2)*1.5;j<x1-3;j+=3)g.fillRect(j,i,1.3,1.3);
    g.fillStyle='#bfa57a';for(let px=x0;px<x1-1;px+=4){g.fillRect(px,top-1.5,2.6,2.6);g.fillRect(px,top+deckH-1.2,2.6,2.6)}
    for(const lx of [x0+2,x1-2,(x0+x1)/2]){g.fillStyle='#4b4038';g.fillRect(lx-0.8,top-11,1.6,11);g.fillStyle='#ffd25c';rrect(g,lx-2.6,top-15,5.2,5,1.4);g.fill();ink(g,0.6);g.fillStyle='#4b4038';g.fillRect(lx-3,top-16,6,1.3)}
    if(st==='bike'){g.strokeStyle='#3e9e5a';g.lineWidth=1.3;g.setLineDash([3,2.5]);g.beginPath();g.moveTo(x0+4,y+T/2);g.lineTo(x1-4,y+T/2);g.stroke();g.setLineDash([])}
    if(st==='closed'){for(const bx of [x0-1,x1-4]){for(let i=0;i<5;i++){g.fillStyle=i%2?'#fff':'#e2574c';g.fillRect(bx,top+1+i*4,5,4)}g.strokeStyle=INK;g.lineWidth=0.6;g.strokeRect(bx,top+1,5,20)}}
    return}
  if(st==='car'||st==='new'){const e=st==='new'?4:2,top=y-e,h=T+2*e;
    g.fillStyle='rgba(30,60,90,.25)';g.fillRect(x0+2,top+h+5,w-2,4);
    for(let px=s.L*T+T/2;px<(s.R+1)*T;px+=T){g.fillStyle='#b9bec3';g.fillRect(px-2.5,top+h,5,7);ink(g,0);g.strokeStyle=INK;g.lineWidth=0.6;g.strokeRect(px-2.5,top+h,5,7)}
    g.fillStyle='#c9ced3';g.fillRect(x0,top,w,h);g.strokeStyle=INK;g.lineWidth=0.8;g.strokeRect(x0,top,w,h);g.fillStyle='#8d9098';g.fillRect(x0+1.5,top+2.5,w-3,h-5);
    g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1;g.setLineDash([3,3]);g.beginPath();g.moveTo(x0+2,y+T/2);g.lineTo(x1-2,y+T/2);g.stroke();g.setLineDash([]);
    g.strokeStyle='#5b8fd0';g.lineWidth=1.2;g.beginPath();g.moveTo(x0,top+0.8);g.lineTo(x1,top+0.8);g.moveTo(x0,top+h-0.8);g.lineTo(x1,top+h-0.8);g.stroke();return}
  // Holzbrücke für Rad und Fuß, leicht gewölbt
  const top=y+2.5,h=T-5;g.fillStyle='rgba(30,60,90,.25)';g.fillRect(x0+3,top+h+3,w-4,3);
  g.fillStyle='#8a6237';g.fillRect(x0,top-1,w,h+2);g.fillStyle='#d1a066';g.fillRect(x0+0.8,top,w-1.6,h);
  g.fillStyle='rgba(110,70,30,.45)';for(let px=x0+2.5;px<x1-1;px+=3.2)g.fillRect(px,top,0.8,h);
  g.strokeStyle=INK;g.lineWidth=0.8;g.strokeRect(x0,top-1,w,h+2);
  g.strokeStyle='#8a6237';g.lineWidth=1.2;g.beginPath();g.moveTo(x0,top-1);g.quadraticCurveTo(x0+w/2,top-7,x1,top-1);g.stroke();
  for(let px=x0+4;px<x1-2;px+=6){const yy=top-1-Math.sin((px-x0)/w*Math.PI)*4;g.beginPath();g.moveTo(px,yy);g.lineTo(px,top-1);g.stroke()}
  g.fillStyle='#3e9e5a';g.beginPath();g.arc(x0+w/2,y+T/2,2.6,0,7);g.fill();
}
function label(g,txt,x,y,size){const s=size||11;g.font=`600 ${s}px Fredoka, "Trebuchet MS", sans-serif`;g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(txt).width+8;rrect(g,x*T-w/2,y*T-s*0.75,w,s*1.5,s*0.75);g.fillStyle='#fff';g.fill();g.strokeStyle='#000';g.lineWidth=0.9;g.stroke();g.fillStyle='#000';g.fillText(txt,x*T,y*T+0.4)}
function drawBG(){const g=bctx;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,bg.width,bg.height);g.setTransform(SC,0,0,SC,0,0);paintWorld(g)}
// Beschriftungen auf der Karte: [Text, x, y] in Feldern (Kommazahlen erlaubt). Verändern mit push/splice, danach drawBG().
const BESCHRIFTUNGEN=[['Grundschule',17.8,21.6],['Altstadt',17,11.5],['Gewerbegebiet',51,6.5],['Einkaufszentrum',55.5,21.4],['Krankenhaus',45.2,33.3],
  ['Dorf',9,34.9],['Auwald',33,38.9],['Wald',45.5,37.6]];
function paintWorld(g){
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)drawGround(g,x,y);
  for(const t of roadTiles){if(road[t]===3)continue;   // Felder mit anderen Nutzungen malt zeichneStrassenElement (orte.js)
    if(typeof elementAnders==='function'&&elementAnders(t)){try{zeichneStrassenElement(g,t,strassenElementAn(t))}catch(e){console.error('[Straßen] Fehler beim Malen von Feld '+t,e);drawRoad(g,t)}}else drawRoad(g,t)}
  zebra(g,24,19,true);zebra(g,19,21,false);
  const claim=new Uint8Array(N),big=[];
  for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){const z=ground[I(x,y)];if(z!=='village')continue;let ok=true;
    for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]]){const t=I(x+dx,y+dy);if(ground[t]!==z||road[t]||claim[t]){ok=false;break}}
    if(!ok||hash(x,y,11)<(z==='village'?0.45:0.12))continue;for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]])claim[I(x+dx,y+dy)]=1;big.push([x,y,z])}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!claim[I(x,y)])drawObj(g,x,y);
  for(const [x,y,z] of big)bigObj(g,x,y,z);
  drawSpecials(g);
  if(typeof zeichneStrassenZeichen==='function')zeichneStrassenZeichen(g);   // Tempo 30, Sperren, Zebrastreifen, malAufFeld, Dinge (orte.js)
  SITES.forEach(s=>drawBridge(g,s));
  BESCHRIFTUNGEN.forEach(([txt,x,y])=>label(g,txt,x,y));
}
function agentXY(a){const p=a.path,i=a.i,t0=p[i],t1=p[Math.min(i+1,p.length-1)];
  const x0=(t0%W+.5)*T,y0=(((t0/W)|0)+.5)*T,x1=(t1%W+.5)*T,y1=(((t1/W)|0)+.5)*T;
  let dx=x1-x0,dy=y1-y0;const L=Math.hypot(dx,dy);if(L<1){dx=a.dx||1;dy=a.dy||0}else{dx/=L;dy/=L;a.dx=dx;a.dy=dy}
  const art=FAHRZEUGE[a.type];const off=art&&art.nutzt!=='auto'?5.8:3.9;return[x0+(x1-x0)*a.fr-dy*off,y0+(y1-y0)*a.fr+dx*off,Math.atan2(dy,dx)]}
// Fahrzeuge malen. Das Aussehen kommt aus FAHRZEUGE[art]: zeichne(g, a, x, y, winkel) oder aussehen + farbe/symbol.
function drawAgents(time){const g=ctx;
  for(const a of S.agents){const art=FAHRZEUGE[a.type];if(!art)continue;const [x,y,ang]=agentXY(a);
    if(typeof art.zeichne==='function'){g.save();try{art.zeichne(g,a,x,y,ang)}catch(e){console.warn('[Fahrzeuge] Fehler in zeichne von '+a.type+': '+e.message)}g.restore();continue}
    const aus=art.aussehen;
    if(aus==='symbol'){g.font='9px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#000';g.fillText(art.symbol||'?',x,y);continue}
    if(aus==='rad'){g.fillStyle=art.farbe||'#2f8f7f';g.beginPath();g.ellipse(x,y,3,1.8,ang,0,7);g.fill();ink(g,0.4);g.fillStyle='#ffd8a8';g.beginPath();g.arc(x,y,1.5,0,7);g.fill();continue}
    if(aus==='fuss'){g.fillStyle=art.farbe||'#e07a5f';g.beginPath();g.arc(x,y,1.9,0,7);g.fill();ink(g,0.4);g.fillStyle='#ffd8a8';g.beginPath();g.arc(x,y-0.2,1,0,7);g.fill();continue}
    g.save();g.translate(x,y);g.rotate(ang);g.scale(1.35,1.35);
    if(aus==='lkw'){g.fillStyle='rgba(40,40,40,.25)';g.fillRect(-6,-2,13,5.4);rrect(g,-7,-2.9,9.4,5.8,1.2);g.fillStyle='#f3efe6';g.fill();ink(g,0.5);rrect(g,2.8,-2.7,4,5.4,1.2);g.fillStyle=art.farbe||'#f08a24';g.fill();ink(g,0.5)}
    else if(aus==='liefer'){g.fillStyle='rgba(40,40,40,.22)';g.fillRect(-4.6,-1.8,10,4.8);rrect(g,-5.5,-2.6,7.4,5.2,1);g.fillStyle='#fdfdf8';g.fill();ink(g,0.5);rrect(g,1.9,-2.5,3.4,5,1.4);g.fillStyle=art.farbe||'#3d7cc9';g.fill();ink(g,0.5)}
    else if(aus==='rettung'){rrect(g,-4.5,-2.7,9,5.4,1.8);g.fillStyle='#fff';g.fill();ink(g,0.5);g.fillStyle='#e2574c';g.fillRect(-4,-0.6,8,1.2);g.fillStyle=(Math.floor(time*6)%2)?'#2f6fff':'#ff3b3b';g.fillRect(0.6,-2.6,1.8,5.2)}
    else{g.fillStyle='rgba(40,40,40,.22)';g.fillRect(-3.4,-1.8,8,4.6);rrect(g,-4,-2.6,8,5.2,2);g.fillStyle=a.c||art.farbe||'#e94f37';g.fill();ink(g,0.5);rrect(g,-1.8,-1.7,3.6,3.4,1);g.fillStyle='rgba(255,255,255,.55)';g.fill()}
    g.restore()}}
function drawLife(time){
  const nat=S.K.nature??100;
  // Vögel
  const nb=Math.round(nat/12);ctx.strokeStyle='#33505e';ctx.lineWidth=1;
  const nests=[[26,31],[37,30],[27,37],[38.5,36],[29.5,29],[36,38.4],[25.5,34.5],[38.5,32.5]];
  for(let j=0;j<nb&&j<nests.length;j++){const [cx,cy]=nests[j];const x=cx*T+Math.cos(time*0.6+j*1.7)*14,y=cy*T+Math.sin(time*0.8+j*2.3)*7;const w=Math.sin(time*8+j)*2;ctx.beginPath();ctx.moveTo(x-3.5,y-w);ctx.quadraticCurveTo(x-1.5,y-1,x,y);ctx.quadraticCurveTo(x+1.5,y-1,x+3.5,y-w);ctx.stroke()}
  // Enten im Fluss
  const nd=Math.round(nat/25);for(let j=0;j<nd;j++){const yy=29.5+j*2.1+Math.sin(time*0.2+j)*0.6;const row=Math.round(yy);const x=((RL[row]+RR[row]+1)/2+Math.sin(time*0.3+j*2)*0.8)*T,y=yy*T;
    ctx.fillStyle='#fff8e6';ctx.beginPath();ctx.ellipse(x,y,3,2,0,0,7);ctx.fill();ink(ctx,0.5);ctx.fillStyle='#3f8f5a';ctx.beginPath();ctx.arc(x+2.6,y-1.4,1.4,0,7);ctx.fill();ctx.fillStyle='#f5a623';ctx.fillRect(x+3.8,y-1.6,1.5,0.9)}
  // Eisvogel auf einem Ast
  if(nat>=60){const x=(RL[33]-0.6)*T,y=32.7*T;ctx.strokeStyle='#6b4f3a';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x-5,y+2.5);ctx.lineTo(x+6,y+1.5);ctx.stroke();
    ctx.fillStyle='#1f8fd0';ctx.beginPath();ctx.ellipse(x,y,2.6,1.9,-0.3,0,7);ctx.fill();ctx.beginPath();ctx.arc(x+2.2,y-1.6,1.5,0,7);ctx.fill();ctx.fillStyle='#f08a24';ctx.beginPath();ctx.ellipse(x+0.4,y+0.9,1.5,0.9,0,0,7);ctx.fill();ctx.fillStyle=INK;ctx.fillRect(x+3.4,y-1.8,2.4,0.7)}
  // Biber
  if(nat>=50){const t=(time*0.08)%1;const bx=(RR[31]+0.6-t*2)*T,by=32.3*T;ctx.fillStyle='#8a6237';ctx.beginPath();ctx.ellipse(bx,by,2.8,1.8,0,0,7);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=0.6;ctx.beginPath();ctx.moveTo(bx+3,by-1.5);ctx.lineTo(bx+7,by-2.5);ctx.moveTo(bx+3,by+1.5);ctx.lineTo(bx+7,by+2.5);ctx.stroke()}
}
function drawShimmer(time){ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=0.9;
  for(let y=0;y<H;y+=2){const ph=(time*0.5+y*0.37)%1;const x=RL[y]+((Math.floor(time*0.5+y*0.37))%(RR[y]-RL[y]+1));ctx.globalAlpha=Math.sin(ph*Math.PI);ctx.beginPath();ctx.moveTo(x*T+3,y*T+9);ctx.quadraticCurveTo(x*T+6,y*T+7,x*T+9,y*T+9);ctx.stroke()}ctx.globalAlpha=1}
function drawOverlay(){
  if(VIEW.mode==='traffic'){ctx.fillStyle='rgba(20,30,34,.45)';ctx.fillRect(0,0,W*T,H*T);
    for(const t of roadTiles){if(!passCar(t))continue;const x=(t%W)*T,y=((t/W)|0)*T,r=rEMA[t];
      ctx.fillStyle=flow[t]/TAU<0.02?'rgba(190,195,198,.75)':r<0.5?'#4cc27a':r<0.95?'#f2c230':'#e0352b';ctx.fillRect(x+1,y+1,T-2,T-2)}}
  else if(VIEW.mode==='noise'){for(let t=0;t<N;t++){if(road[t])continue;const v=noise[t];if(v<0.3)continue;const a=clamp((v-0.3)/2.2,0,0.75);ctx.fillStyle=`rgba(${v>NOISE_T?'214,40,40':'240,150,40'},${a})`;ctx.fillRect((t%W)*T,((t/W)|0)*T,T,T)}}
}
function draw(time){ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bg,0,0);ctx.setTransform(SC,0,0,SC,0,0);
  drawShimmer(time);drawOverlay();drawAgents(time);drawLife(time);}
