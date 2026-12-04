// =====================================================================
// orte.js – benannte Orte und einfache Befehle für Straßen,
// dazu die Felder-Brille (zeigt die Feldnummern).
//
// Für Bausteine:
//   ORTE.grundschule       {name, felder, strassen, mitte:{x,y}, rand:{x1,y1,x2,y2}}
//   ortAn(x, y)            Name des Ortes an einem Feld (oder null)
//   strassenAn('ort')      die Straßenfelder direkt am Ort (Liste von Feldern)
//   tempo30(felder)        Autos fahren dort langsamer (sichtbar als „30“)
//   sperren(felder)        Autos dürfen dort nicht fahren, Räder schon
//   freigeben(felder)      macht tempo30 und sperren wieder rückgängig
//   zebrastreifen(x, y)    malt einen Zebrastreifen auf ein Straßenfeld
// Ein Feld ist eine Zahl: I(x, y).
// =====================================================================

// ---------- Orte ----------
// [Schlüssel, Name, passt das Feld dazu?]
const ORT_REGELN=[
  ['grundschule','Grundschule',(t,x,y)=>ground[t]==='school'],
  ['altstadt','Altstadt',(t,x,y)=>ground[t]==='old'],
  ['wohngebietWest','Wohngebiet West',(t,x,y)=>ground[t]==='res'&&x<RL[y]],
  ['wohngebietOst','Wohngebiet Ost',(t,x,y)=>ground[t]==='res'&&x>RR[y]],
  ['gewerbegebiet','Gewerbegebiet',(t,x,y)=>ground[t]==='ind'],
  ['einkaufszentrum','Einkaufszentrum',(t,x,y)=>ground[t]==='mall'],
  ['krankenhaus','Krankenhaus',(t,x,y)=>ground[t]==='hosp'],
  ['dorf','Dorf',(t,x,y)=>ground[t]==='village'],
  ['parkWest','Park West',(t,x,y)=>ground[t]==='park'&&x<RL[y]],
  ['parkOst','Park Ost',(t,x,y)=>ground[t]==='park'&&x>RR[y]],
  ['auwald','Auwald',(t,x,y)=>ground[t]==='aue'],
  ['wald','Wald',(t,x,y)=>ground[t]==='forest'],
  ['fluss','Fluss',(t,x,y)=>ground[t]==='water'&&!road[t]],
];
const ORTE={};
(function(){
  for(const [key,name,passt] of ORT_REGELN){const felder=[],str=new Set();let sx=0,sy=0,x1=W,y1=H,x2=0,y2=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=I(x,y);if(road[t]||!passt(t,x,y))continue;
      felder.push(t);sx+=x;sy+=y;x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(!inb(nx,ny))continue;const n=I(nx,ny);if(road[n]===1||road[n]===2)str.add(n)}}
    if(!felder.length)continue;
    ORTE[key]={name,felder,strassen:[...str],mitte:{x:Math.round(sx/felder.length),y:Math.round(sy/felder.length)},rand:{x1,y1,x2,y2}}}
  SITES.forEach(s=>{const felder=[];for(let x=s.L;x<=s.R;x++)felder.push(I(x,s.y));
    ORTE['bruecke'+s.id]={name:'Brücke '+s.id,felder,strassen:felder.slice(),mitte:{x:Math.round((s.L+s.R)/2),y:s.y},rand:{x1:s.L,y1:s.y,x2:s.R,y2:s.y}}});
})();

function ortAn(x,y){if(!inb(x,y))return null;const t=I(x,y);
  for(const k in ORTE)if(ORTE[k].felder.includes(t))return k;
  for(const k in ORTE)if(ORTE[k].strassen.includes(t))return k;
  return null}
function strassenAn(ort){const o=ORTE[ort];if(!o){console.warn('[Orte] Diesen Ort gibt es nicht: '+ort+'. Es gibt: '+Object.keys(ORTE).join(', '));return[]}return o.strassen.slice()}

// ---------- Befehle für Straßen ----------
const SLOW_START=slow.slice();          // Tempo 30, das die Stadt von Anfang an hat (an Schule und Altstadt)
const tempo30Felder=new Set(), zebraFelder=new Map();
function nurStrassen(felder){return [].concat(felder).filter(t=>road[t]===1||road[t]===2)}
function nachStrassenAenderung(){rerouteAll();drawBG()}
function tempo30(felder){nurStrassen(felder).forEach(t=>{slow[t]=1;tempo30Felder.add(t)});nachStrassenAenderung()}
function sperren(felder){nurStrassen(felder).forEach(t=>{gesperrt[t]=1});nachStrassenAenderung()}
function freigeben(felder){nurStrassen(felder).forEach(t=>{gesperrt[t]=0;slow[t]=SLOW_START[t];tempo30Felder.delete(t)});nachStrassenAenderung()}
function zebrastreifen(x,y){const t=I(x,y);if(!road[t]||road[t]===3)return false;
  const senkrecht=(inb(x,y-1)&&road[I(x,y-1)])||(inb(x,y+1)&&road[I(x,y+1)]);zebraFelder.set(t,!!senkrecht);drawBG();return true}

// Auf die Karte malen (paintWorld ruft das vor Brücken und Beschriftungen auf)
function zeichneStrassenZeichen(g){
  for(const [t,senkrecht] of zebraFelder)zebra(g,t%W,(t/W)|0,senkrecht);
  for(const t of tempo30Felder){if(gesperrt[t])continue;const x=t%W,y=(t/W)|0;
    g.fillStyle='rgba(214,120,80,.28)';g.fillRect(x*T,y*T,T,T);
    if((x+y)%3===0){g.beginPath();g.arc(x*T+T/2,y*T+T/2,5.2,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=1.6;g.strokeStyle='#d4553d';g.stroke();
      g.fillStyle='#000';g.font='700 6px Fredoka, "Trebuchet MS", sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('30',x*T+T/2,y*T+T/2+0.3)}}
  for(let t=0;t<N;t++){if(!gesperrt[t])continue;const x=t%W,y=(t/W)|0;
    for(let i=0;i<4;i++){g.fillStyle=i%2?'#fff':'#d4553d';g.fillRect(x*T+2+i*3,y*T+5,3,6)}
    g.lineWidth=1;g.strokeStyle=INK;g.strokeRect(x*T+2,y*T+5,12,6)}
}

// ---------- Felder-Brille: Feldnummern sehen ----------
BRILLEN.push(['raster','Felder-Brille']);
const _drawOrte=draw;
draw=function(time){_drawOrte(time);if(VIEW.mode!=='raster')return;
  ctx.save();ctx.lineWidth=0.5;ctx.strokeStyle='rgba(0,0,0,.18)';ctx.beginPath();
  for(let x=0;x<=W;x++){ctx.moveTo(x*T,0);ctx.lineTo(x*T,H*T)}for(let y=0;y<=H;y++){ctx.moveTo(0,y*T);ctx.lineTo(W*T,y*T)}ctx.stroke();
  ctx.lineWidth=1.2;ctx.strokeStyle='rgba(0,0,0,.45)';ctx.beginPath();
  for(let x=0;x<=W;x+=5){ctx.moveTo(x*T,0);ctx.lineTo(x*T,H*T)}for(let y=0;y<=H;y+=5){ctx.moveTo(0,y*T);ctx.lineTo(W*T,y*T)}ctx.stroke();
  ctx.font='600 9px Fredoka, "Trebuchet MS", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const zahl=(txt,x,y)=>{const w=ctx.measureText(txt).width+5;ctx.fillStyle='#fff';ctx.fillRect(x-w/2,y-5.5,w,11);ctx.strokeStyle='#000';ctx.lineWidth=0.8;ctx.strokeRect(x-w/2,y-5.5,w,11);ctx.fillStyle='#000';ctx.fillText(txt,x,y+0.5)};
  for(let x=5;x<W;x+=5)zahl(String(x),x*T+T/2,T*2.6);
  for(let y=5;y<H;y+=5)zahl(String(y),T*0.9,y*T+T/2);
  ctx.restore()};

// Mit der Felder-Brille auf ein Feld tippen: Nummer und Ort erscheinen kurz
const feldInfo=document.createElement('div');feldInfo.className='feldinfo';feldInfo.hidden=true;$('layer').appendChild(feldInfo);
let feldInfoUhr=0;
$('map').addEventListener('click',e=>{if(VIEW.mode!=='raster'||(typeof wohnortWaehlen!=='undefined'&&wohnortWaehlen))return;
  const k=cssW/W,r=$('map').getBoundingClientRect();const x=Math.floor((e.clientX-r.left)/k),y=Math.floor((e.clientY-r.top)/k);if(!inb(x,y))return;
  const o=ortAn(x,y);feldInfo.textContent='x '+x+'  ·  y '+y+(o?'  ·  '+ORTE[o].name:'');
  feldInfo.style.left=((x+0.5)/W*100)+'%';feldInfo.style.top=(y/H*100)+'%';feldInfo.hidden=false;
  clearTimeout(feldInfoUhr);feldInfoUhr=setTimeout(()=>feldInfo.hidden=true,4000)});
