// =====================================================================
// orte.js – Felder und Orte. Die ganze Stadt ist ein Raster aus 64 × 40 Feldern.
// Jedes Feld hat eine Nummer (feld(x, y)) und gehört zu genau EINEM Ort.
//
// Für Bausteine:
//   feld(x, y)              Nummer eines Feldes (oder null außerhalb der Karte)
//   xy(feld)                {x, y} eines Feldes
//   pixel(feld)             {x, y} der Feldmitte in Pixeln (zum Malen in draw)
//   ORTE.grundschule        {name, art, felder, strassen, mitte, rand}
//   ortAn(feld)             Schlüssel des Ortes an diesem Feld
//   felderVon(wo)           Liste von Feldern; wo = Ortsname, Feld oder Liste
//   strassenAn(ort, seite)  Straßenfelder am Ort; seite = 'nord' | 'sued' | 'west' | 'ost' (optional)
//   strassenRegel(wo, arten, kmh)  Regel für Fahrzeugarten: kmh = Höchsttempo, 0 = gesperrt. arten = 'truck' oder ['car', 'truck']
//   strassenRegelAn(feld)   {truck: 0, car: 30} – welche Regeln dort gelten
//   sperren(wo)             für alles gesperrt, was die Straße nutzt (Autos, Lastwagen …); Räder und Fußgänger dürfen
//   tempo30(wo)             30 km/h für alles, was die Straße nutzt
//   freigeben(wo, art)      Regeln weg; mit art nur die für diese Art
//   zebrastreifen(wo)
//   strassenElement(wo, nutzungen)  wer ein Feld nutzen kann: ['auto', 'rad', 'fuss'] in jeder Kombination.
//                           Auf einem Feld ohne Straße entsteht ein neuer Weg; [] nimmt ihn wieder weg.
//   strassenElementAn(feld) z. B. ['auto', 'rad', 'fuss']; ohne Straße []
//   querWeg(ort, richtung)  Felder quer durch die Mitte eines Ortes ('nord-sued' oder 'west-ost'), von Straße zu Straße
//   linie(a, b)             Felder von Feld a nach Feld b (erst waagrecht, dann senkrecht)
//   malAufFeld(wo, was)     malt dauerhaft auf Felder; was = Text/Emoji oder function (g, px, py, feld)
//   wegVonFeld(wo)          löscht, was malAufFeld dort gemalt hat
//   freiesFeld(wo)          ein noch freies Feld im Ort (zuerst an einer Straße), z. B. für einen Laden
//   bauplatzAn(feld), baue(platz, wahl)
// „wo“ darf überall sein: ein Ortsname ('grundschule'), ein Feld (feld(20, 5)) oder eine Liste davon.
// =====================================================================

// ---------- Felder ----------
function feld(x,y){if(typeof x!=='number'||typeof y!=='number')return null;x=Math.floor(x);y=Math.floor(y);return inb(x,y)?I(x,y):null}
function xy(f){return {x:f%W,y:Math.floor(f/W)}}
function pixel(f){return {x:(f%W+0.5)*T,y:(Math.floor(f/W)+0.5)*T}}
function istFeld(f){return typeof f==='number'&&f>=0&&f<N&&f===Math.floor(f)}

// ---------- Orte ----------
// Flächen: [Schlüssel, Name, Art, passt das Feld dazu?]. Straßen und Brücken bekommen ihre Namen weiter unten.
const west=(x,y)=>x<RL[y];
const ORT_REGELN=[
  ['grundschule','Grundschule','gebiet',(t,x,y)=>ground[t]==='school'],
  ['altstadt','Altstadt','gebiet',(t,x,y)=>ground[t]==='old'],
  ['wohngebietWest','Wohngebiet West','gebiet',(t,x,y)=>ground[t]==='res'&&west(x,y)],
  ['wohngebietOst','Wohngebiet Ost','gebiet',(t,x,y)=>ground[t]==='res'&&!west(x,y)],
  ['gewerbegebiet','Gewerbegebiet','gebiet',(t,x,y)=>ground[t]==='ind'],
  ['einkaufszentrum','Einkaufszentrum','gebiet',(t,x,y)=>ground[t]==='mall'],
  ['krankenhaus','Krankenhaus','gebiet',(t,x,y)=>ground[t]==='hosp'],
  ['dorf','Dorf','gebiet',(t,x,y)=>ground[t]==='village'],
  ['parkWest','Park West','natur',(t,x,y)=>ground[t]==='park'&&west(x,y)],
  ['parkOst','Park Ost','natur',(t,x,y)=>ground[t]==='park'&&!west(x,y)],
  ['auwald','Auwald','natur',(t,x,y)=>ground[t]==='aue'],
  ['wald','Wald','natur',(t,x,y)=>ground[t]==='forest'],
  ['fluss','Fluss','wasser',(t,x,y)=>ground[t]==='water'],
  ['aeckerWest','Äcker West','land',(t,x,y)=>ground[t]==='field'&&west(x,y)],
  ['aeckerOst','Äcker Ost','land',(t,x,y)=>ground[t]==='field'&&!west(x,y)],
  ['wiesenWest','Wiesen West','land',(t,x,y)=>(ground[t]==='meadow'||ground[t]==='grass')&&west(x,y)],
  ['wiesenOst','Wiesen Ost','land',(t,x,y)=>(ground[t]==='meadow'||ground[t]==='grass')&&!west(x,y)],
];
const ORTE={};
const ORT_VON=new Array(N).fill(null);    // für jedes Feld der Schlüssel seines Ortes
(function(){
  const neu=(key,name,art)=>ORTE[key]||(ORTE[key]={name,art,felder:[]});
  // Brücken
  SITES.forEach(s=>{const o=neu('bruecke'+s.id,'Brücke '+s.id,'bruecke');o.bauplatz=s.id;
    for(let x=s.L;x<=s.R;x++){const t=I(x,s.y);o.felder.push(t);ORT_VON[t]='bruecke'+s.id}});
  // Straßen: Ost-West-Straßen heißen nach ihrer Zeile (strasse21West), Nord-Süd-Straßen nach ihrer Spalte (strasse14).
  // Kreuzungen gehören zur Ost-West-Straße. Landstraßen heißen landstrasse26West usw.
  const r=(x,y)=>inb(x,y)&&road[I(x,y)]>0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=I(x,y);if(!road[t]||ORT_VON[t])continue;
    const seite=west(x,y)?'West':'Ost';let key,name;
    if(road[t]===2){key='landstrasse'+y+seite;name='Landstraße '+y+' '+seite}
    else if(r(x-1,y)||r(x+1,y)){key='strasse'+y+seite;name='Straße '+y+' '+seite}
    else{key='strasse'+x;name='Straße '+x}
    neu(key,name,'strasse').felder.push(t);ORT_VON[t]=key}
  // Flächen
  for(const [key,name,art,passt] of ORT_REGELN)for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=I(x,y);
    if(ORT_VON[t]||road[t]||!passt(t,x,y))continue;neu(key,name,art).felder.push(t);ORT_VON[t]=key}
  for(let t=0;t<N;t++)if(!ORT_VON[t]){const s=west(t%W,(t/W)|0)?'West':'Ost';neu('rest'+s,'Rest '+s,'land').felder.push(t);ORT_VON[t]='rest'+s}
  // mitte, rand und anliegende Straßen
  for(const key in ORTE){const o=ORTE[key];let sx=0,sy=0,x1=W,y1=H,x2=0,y2=0;const str=new Set();
    for(const t of o.felder){const x=t%W,y=(t/W)|0;sx+=x;sy+=y;x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);
      if(o.art==='strasse'||o.art==='bruecke')continue;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(inb(x+dx,y+dy)){const n=I(x+dx,y+dy);if(road[n]===1||road[n]===2)str.add(n)}}
    o.mitte={x:Math.round(sx/o.felder.length),y:Math.round(sy/o.felder.length)};o.rand={x1,y1,x2,y2};
    o.strassen=(o.art==='strasse'||o.art==='bruecke')?o.felder.slice():[...str]}
})();

function ortAn(a,b){const f=typeof b==='number'?feld(a,b):a;return istFeld(f)?ORT_VON[f]:null}
function felderVon(wo){const out=[];
  (function add(w){if(w===null||w===undefined)return;if(Array.isArray(w)){w.forEach(add);return}
    if(typeof w==='string'){const o=ORTE[w];if(o)out.push(...o.felder);else console.warn('[Orte] Diesen Ort gibt es nicht: '+w+'. Es gibt: '+Object.keys(ORTE).join(', '));return}
    if(istFeld(w))out.push(w);else if(w&&typeof w.x==='number'){const f=feld(w.x,w.y);if(f!==null)out.push(f)}})(wo);
  return [...new Set(out)]}
function strassenAn(ort,seite){const o=ORTE[ort];if(!o){console.warn('[Orte] Diesen Ort gibt es nicht: '+ort+'. Es gibt: '+Object.keys(ORTE).join(', '));return[]}
  let s=o.strassen.slice();if(!seite)return s;const R=o.rand;
  const test={nord:t=>((t/W)|0)<R.y1,sued:t=>((t/W)|0)>R.y2,west:t=>t%W<R.x1,ost:t=>t%W>R.x2}[seite];
  if(!test){console.warn('[Orte] Seite gibt es nicht: '+seite+'. Es gibt: nord, sued, west, ost');return s}
  return s.filter(test)}

// ---------- Bauplätze ----------
function bauplatzAn(f){const k=ortAn(f);return k&&ORTE[k].bauplatz||null}
function baue(platz,wahl){if(typeof platz==='string'&&ORTE[platz]&&ORTE[platz].bauplatz)platz=ORTE[platz].bauplatz;
  const s=SITES.find(s=>s.id===platz);if(!s){console.warn('[Orte] Bauplatz gibt es nicht: '+platz);return false}
  if(!s.opts.includes(wahl)){console.warn('[Orte] An '+platz+' geht nur: '+s.opts.join(', '));return false}
  setOpt(platz,wahl);return true}

// ---------- Befehle für Straßen ----------
// Die Regeln selbst stehen in REGELN (stadt.js). An Schule und Altstadt gilt Tempo 30 von Anfang an (slow), das ist keine Regel.
const zebraFelder=new Map();
function nurStrassen(wo){return strassenFelder(wo).filter(t=>road[t]===1||road[t]===2)}
// Felder für Straßenbefehle: Ein Gebiet ('altstadt', 'grundschule' …) bedeutet die Straßen drumherum.
function strassenFelder(wo){const out=[];
  (function add(w){if(Array.isArray(w)){w.forEach(add);return}
    if(typeof w==='string'&&ORTE[w]&&ORTE[w].art!=='strasse'&&ORTE[w].art!=='bruecke'){out.push(...ORTE[w].strassen);return}
    out.push(...felderVon(w))})(wo);
  return [...new Set(out)]}
function regelFelder(wo){return strassenFelder(wo).filter(t=>road[t]>0)}   // Straßen und Brücken
function regelVon(t){let r=REGELN.get(t);if(!r){r={arten:{},gruppen:{}};REGELN.set(t,r)}return r}
function regelAufraeumen(t){const r=REGELN.get(t);if(r&&!Object.keys(r.arten).length&&!Object.keys(r.gruppen).length)REGELN.delete(t)}
function nachStrassenAenderung(felder){if(felder)felder.forEach(t=>{gesperrt[t]=autoKmh(t)===0?1:0});rerouteAll();drawBG()}
function regelFehler(t){console.warn('[Straßen] '+t);if(typeof zeigeHinweis==='function')zeigeHinweis(t);return t}
function strassenRegel(wo,arten,kmh){
  let liste=typeof arten==='string'?[arten]:Array.isArray(arten)?arten:null;if(liste)liste=liste.map(artId);
  if(!liste||!liste.length)return regelFehler("Für welche Arten? z. B. 'truck' oder ['car', 'truck']. Es gibt: "+artenText());
  for(const a of liste)if(!FAHRZEUGE[a])return regelFehler('Diese Art gibt es nicht: '+a+'. Es gibt: '+artenText());
  if(typeof kmh!=='number'||!isFinite(kmh)||kmh<0)return regelFehler('km/h muss eine Zahl ab 0 sein (0 = gesperrt).');
  const f=regelFelder(wo);if(!f.length)return regelFehler('Dort gibt es keine Straße.');
  f.forEach(t=>{const r=regelVon(t);liste.forEach(a=>{r.arten[a]=kmh})});
  nachStrassenAenderung(f);return f.length}
// Regel für alle Arten, die eine Nutzung haben (auch für später angelegte Arten)
function gruppenRegel(wo,nutzt,kmh){const f=regelFelder(wo);f.forEach(t=>{regelVon(t).gruppen[nutzt]=kmh});nachStrassenAenderung(f);return f.length}
function sperren(wo){return gruppenRegel(wo,'auto',0)}
function tempo30(wo){return gruppenRegel(wo,'auto',30)}
function freigeben(wo,art){const f=regelFelder(wo);
  if(art===undefined)f.forEach(t=>REGELN.delete(t));
  else{art=artId(art);if(!FAHRZEUGE[art])return regelFehler('Diese Art gibt es nicht: '+art+'. Es gibt: '+artenText());
    const g=FAHRZEUGE[art].nutzt;
    f.forEach(t=>{const r=REGELN.get(t);if(!r)return;
      if(g in r.gruppen){for(const k in FAHRZEUGE)if(k!==art&&FAHRZEUGE[k].nutzt===g&&!(k in r.arten))r.arten[k]=r.gruppen[g];delete r.gruppen[g]}
      delete r.arten[art];regelAufraeumen(t)})}
  nachStrassenAenderung(f);return f.length}
// ---------- Straßenelemente (auto, rad, fuss) ----------
function strassenElement(wo,nutzungen){
  if(!Array.isArray(nutzungen))return regelFehler("Nutzungen bitte als Liste, z. B. ['rad', 'fuss']. Es gibt: "+NUTZUNGEN.join(', '));
  for(const n of nutzungen)if(!NUTZUNGEN.includes(n))return regelFehler('Diese Nutzung gibt es nicht: '+n+'. Es gibt: '+NUTZUNGEN.join(', '));
  const f=strassenFelder(wo);if(!f.length)return regelFehler('Dort gibt es keine Felder.');
  if(f.some(t=>!road[t]&&ground[t]==='water'))return regelFehler('Auf dem Fluss geht kein Weg. Brücken gibt es nur an den Bauplätzen A–E.');
  let bits=0;nutzungen.forEach(n=>{bits|=NUTZ_BIT[n]});
  for(const t of f){
    if(!road[t]){if(bits){wegAnlegen(t);ELEMENTE.set(t,bits)}continue}
    if(road[t]===4&&!bits){wegEntfernen(t);continue}
    if(road[t]!==3&&bits===7)ELEMENTE.delete(t);else ELEMENTE.set(t,bits)}
  S.agents=S.agents.filter(a=>road[a.path[a.i]]);   // wer auf einem weggenommenen Weg stand, ist weg
  nachStrassenAenderung(f);return f.length}
function strassenElementAn(t){const b=elementBits(t);return NUTZUNGEN.filter(n=>b&NUTZ_BIT[n])}
// Aussehen eines Feldes, dessen Nutzungen anders sind als bei einer normalen Straße. Darf von außen ersetzt werden.
//   mit Autos: Straße, dazu ein kleines Schild mit den erlaubten Symbolen; ohne Autos: heller Weg (Rad: grüne Linie, Fuß: Punkte)
function zeichneStrassenElement(g,t,n){const x=t%W,y=(t/W)|0,px=x*T,py=y*T;
  if(n.includes('auto')){drawRoad(g,t);
    if(n.length<3&&(x+y)%3===0){const sym=n.map(k=>({auto:'🚗',rad:'🚲',fuss:'🚶'})[k]).join('');
      g.fillStyle='#2f6fbf';rrect(g,px+1.5,py+4,T-3,8,2);g.fill();ink(g,0.6);
      g.font='5px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(sym,px+T/2,py+8.3)}
    return}
  if(!n.length){drawRoad(g,t);g.fillStyle='rgba(120,120,120,.55)';g.fillRect(px,py,T,T);return}
  const R=(xx,yy)=>inb(xx,yy)&&road[I(xx,yy)]>0;
  g.fillStyle=n.includes('rad')?'#e8dbbb':'#efe6cf';
  const m=3.5;g.fillRect(px+m,py+m,T-2*m,T-2*m);
  if(R(x,y-1))g.fillRect(px+m,py,T-2*m,m);if(R(x,y+1))g.fillRect(px+m,py+T-m,T-2*m,m);
  if(R(x-1,y))g.fillRect(px,py+m,m,T-2*m);if(R(x+1,y))g.fillRect(px+T-m,py+m,m,T-2*m);
  const cx=px+T/2,cy=py+T/2;
  if(n.includes('rad')){g.strokeStyle='#3e9e5a';g.lineWidth=1.2;g.setLineDash([2.5,2]);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(R(x+dx,y+dy)){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+dx*T/2,cy+dy*T/2);g.stroke()}
    g.setLineDash([])}
  if(n.includes('fuss')&&!n.includes('rad')){g.fillStyle='#b59b72';g.beginPath();g.arc(cx-2,cy-1.5,0.9,0,7);g.arc(cx+2,cy+1.5,0.9,0,7);g.fill()}}
// Felder für neue Wege
function linie(a,b){if(!istFeld(a)||!istFeld(b)){regelFehler('linie braucht zwei Felder, z. B. linie(feld(3, 4), feld(9, 4)).');return[]}
  const p=xy(a),q=xy(b),out=[];const sx=Math.sign(q.x-p.x),sy=Math.sign(q.y-p.y);
  for(let x=p.x;;x+=sx){out.push(I(x,p.y));if(x===q.x)break}
  if(sy)for(let y=p.y+sy;;y+=sy){out.push(I(q.x,y));if(y===q.y)break}
  return out}
function querWeg(ort,richtung){const o=ORTE[ort];if(!o){regelFehler('Diesen Ort gibt es nicht: '+ort+'. Es gibt: '+Object.keys(ORTE).join(', '));return[]}
  const ns=richtung!=='west-ost',R=o.rand,out=[];
  if(ns){for(let y=R.y1;y<=R.y2;y++){const t=I(o.mitte.x,y);if(ORT_VON[t]===ort)out.push(t)}}
  else{for(let x=R.x1;x<=R.x2;x++){const t=I(x,o.mitte.y);if(ORT_VON[t]===ort)out.push(t)}}
  return out}
function elementAnders(t){return road[t]===4||ELEMENTE.has(t)}

function strassenRegelAn(t){const out={};if(!REGELN.has(t))return out;
  for(const a in FAHRZEUGE){const k=regelKmh(t,a);if(k!==Infinity)out[a]=k}return out}
function zebrastreifen(a,b){const liste=typeof b==='number'?[feld(a,b)]:nurStrassen(a);let n=0;
  for(const t of liste){if(t===null||!road[t]||road[t]===3)continue;const {x,y}=xy(t);
    zebraFelder.set(t,!!((inb(x,y-1)&&road[I(x,y-1)])||(inb(x,y+1)&&road[I(x,y+1)])));n++}
  drawBG();return n>0}

// ---------- Malen auf Feldern ----------
const GEMALT=new Map();   // feld -> Liste von Text oder Funktion
function malAufFeld(wo,was){const f=felderVon(wo);f.forEach(t=>{if(!GEMALT.has(t))GEMALT.set(t,[]);GEMALT.get(t).push(was)});drawBG();return f.length}
function wegVonFeld(wo){felderVon(wo).forEach(t=>GEMALT.delete(t));drawBG()}
// Ein freies Feld in einem Ort: keine Straße, noch nicht bemalt, kein Ding, nicht das Zuhause.
// Felder direkt an einer Straße kommen zuerst (ein Laden braucht eine Straße). Gibt null, wenn keins frei ist.
function freiesFeld(wo){const belegt=new Set(GEMALT.keys());
  if(typeof DING_FELDER==='object')for(const id in DING_FELDER)DING_FELDER[id].forEach(t=>belegt.add(t));
  if(S.zuhause)belegt.add(S.zuhause.feld);
  const frei=felderVon(wo).filter(t=>!road[t]&&ground[t]!=='water'&&!belegt.has(t));if(!frei.length)return null;
  const anStrasse=frei.filter(t=>{const x=t%W,y=(t/W)|0;return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>inb(x+dx,y+dy)&&road[I(x+dx,y+dy)]===1)});
  const l=anStrasse.length?anStrasse:frei;return l[Math.floor(Math.random()*l.length)]}

// Schild für die Regeln auf einem Feld. r = strassenRegelAn(t). Darf von außen ersetzt werden.
//   alles mit Straße gesperrt → rot-weiße Schranke; eine Art gesperrt → ihr Symbol, durchgestrichen; Tempo → Zahl im roten Kreis
function zeichneStrassenRegel(g,t,r){const x=t%W,y=(t/W)|0,px=x*T,py=y*T;
  const auto=Object.keys(FAHRZEUGE).filter(a=>FAHRZEUGE[a].nutzt==='auto');
  if(auto.length&&auto.every(a=>r[a]===0)){
    for(let i=0;i<4;i++){g.fillStyle=i%2?'#fff':'#d4553d';g.fillRect(px+2+i*3,py+5,3,6)}
    g.lineWidth=1;g.strokeStyle=INK;g.strokeRect(px+2,py+5,12,6);return}
  const zu=Object.keys(r).filter(a=>r[a]===0),tempo=Object.keys(r).filter(a=>r[a]>0).map(a=>r[a]);
  if(tempo.length){g.fillStyle='rgba(214,120,80,.28)';g.fillRect(px,py,T,T)}
  if((x+y)%3!==0)return;
  const cx=px+T/2,cy=py+T/2;
  g.beginPath();g.arc(cx,cy,5.4,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=1.6;g.strokeStyle='#d4553d';g.stroke();
  g.textAlign='center';g.textBaseline='middle';
  if(zu.length){const a=FAHRZEUGE[zu[0]];g.font='6px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.fillStyle='#000';g.fillText(a.symbol||'?',cx,cy+0.4);
    g.beginPath();g.moveTo(cx-3.8,cy-3.8);g.lineTo(cx+3.8,cy+3.8);g.lineWidth=1.3;g.strokeStyle='#d4553d';g.stroke()}
  else{g.fillStyle='#000';g.font='700 6px Fredoka, "Trebuchet MS", sans-serif';g.fillText(String(Math.round(Math.min(...tempo))),cx,cy+0.3)}}

// Wird von paintWorld nach den großen Gebäuden, aber vor Brücken und Beschriftungen aufgerufen
function zeichneStrassenZeichen(g){
  for(const [t,senkrecht] of zebraFelder)zebra(g,t%W,(t/W)|0,senkrecht);
  for(const t of REGELN.keys()){const r=strassenRegelAn(t);if(!Object.keys(r).length)continue;
    g.save();try{zeichneStrassenRegel(g,t,r)}catch(e){console.error('[Straßen] Fehler beim Malen des Schildes auf Feld '+t,e)}g.restore()}
  for(const [t,liste] of GEMALT){const x=t%W,y=(t/W)|0;
    for(const was of liste){g.save();
      try{if(typeof was==='function')was(g,x*T,y*T,t);
        else{g.font=`${T*0.8}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#000';g.fillText(String(was),x*T+T/2,y*T+T/2+1)}}
      catch(e){console.error('[Orte] Fehler beim Malen auf Feld '+t,e)}
      g.restore()}}
  if(typeof zeichneDingOrte==='function')zeichneDingOrte(g);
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
  const k=cssW/W,r=$('map').getBoundingClientRect();const f=feld((e.clientX-r.left)/k,(e.clientY-r.top)/k);if(f===null)return;
  const {x,y}=xy(f),o=ORT_VON[f];feldInfo.textContent='x '+x+'  ·  y '+y+'  ·  '+ORTE[o].name;
  feldInfo.style.left=((x+0.5)/W*100)+'%';feldInfo.style.top=(y/H*100)+'%';feldInfo.hidden=false;
  clearTimeout(feldInfoUhr);feldInfoUhr=setTimeout(()=>feldInfo.hidden=true,4000)});
