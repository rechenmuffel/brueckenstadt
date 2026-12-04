// =====================================================================
// donut.js – der BNE-Donut
//
//   !!! GESCHÜTZTE DATEI – NICHT ÄNDERN !!!
//   Diese Datei ist vorgegeben. Neue Stücke und Wirkungen werden NUR über
//   die Schnittstelle angelegt (window.donut, siehe CLAUDE.md), z. B. in
//   js/dinge.js. Grenzen, Berechnung und Darstellung sind hier festgelegt.
//
// Schnittstelle (window.donut):
//   neuesStueck({id,name,symbol,art:'aussen'|'innen',grenze,modus:'aktuell'|'summe',satz})
//       → true oder Fehlertext
//   neuesDing({id,name,wirkung:{stueckId: Zahl oder Funktion}})  → Ding oder Fehlertext
//   ding(id) → Ding oder null        dinge() → [{id,name}]
//   Ding.setzeWirkung(stueckId, Zahl oder Funktion) → true oder Fehlertext
//   status(id) → 'gut' | 'zu viel' | 'zu wenig'
//   staerke(id) → 0 … 1             trend(id) → 'besser' | 'gleich' | 'schlechter'
//   stuecke() → [{id,name,art}]      freiePlaetze() → Zahl
// =====================================================================
(function(){
'use strict';

const MAX=8;            // höchstens 8 Stücke im Ring
const JAHR=30;          // Simulations-Sekunden pro Spieljahr
const GLAETTEN=6;       // Sekunden: "aktuell"-Werte werden sanft geglättet
const TREND_JAHRE=3;    // Trend: jetzt gegenüber den letzten 3 Spieljahren

// Vorgegebene Stücke – Grenzen eingefroren
const VORGABE=Object.freeze([
  Object.freeze({id:'laerm',name:'Lärm',symbol:'🔊',art:'aussen',grenze:200,modus:'aktuell',
    satz:'In den Wohnvierteln soll es nicht zu laut sein.'}),
  Object.freeze({id:'schulweg',name:'Sicherer Schulweg',symbol:'🚸',art:'innen',grenze:35,modus:'aktuell',
    satz:'Die Kinder sollen sicher zur Schule kommen.'}),
]);

const stuecke=[];        // {cfg, slot, glatt, summe, jahrZeit, jahrGuete, verlauf, neuSeit}
const dinge=new Map();   // id → {id, name, wirkung:Map, warn:Set, handle}
const warnt=(t)=>{console.warn('[Donut] '+t);return t};

function istText(v){return typeof v==='string'&&v.trim().length>0}
function istWirkung(v){return (typeof v==='number'&&Number.isFinite(v))||typeof v==='function'}
function finde(id){return stuecke.find(s=>s.cfg.id===id)}
function freierSlot(){for(let i=0;i<MAX;i++)if(!stuecke.some(s=>s.slot===i))return i;return -1}

// ---------- Stücke anlegen ----------
function anlegen(o,animiert){
  if(!o||typeof o!=='object')return warnt('neuesStueck braucht ein Objekt.');
  const {id,name,symbol,art,grenze,modus,satz}=o;
  if(!istText(id)||id.length>24)return warnt('id fehlt oder ist zu lang.');
  if(finde(id))return warnt(`Das Stück „${id}“ gibt es schon.`);
  if(freierSlot()<0)return warnt(`Kein Platz mehr im Donut (höchstens ${MAX} Stücke).`);
  if(!istText(name))return warnt('name fehlt.');
  if(!istText(symbol))return warnt('symbol fehlt (z. B. ein Emoji).');
  if(art!=='aussen'&&art!=='innen')return warnt('art muss "aussen" oder "innen" sein.');
  if(typeof grenze!=='number'||!Number.isFinite(grenze))return warnt('grenze muss eine Zahl sein.');
  if(modus!=='aktuell'&&modus!=='summe')return warnt('modus muss "aktuell" oder "summe" sein.');
  if(!istText(satz))return warnt('satz fehlt.');
  const cfg=Object.freeze({id,name,symbol,art,grenze,modus,satz});
  stuecke.push({cfg,slot:freierSlot(),glatt:null,summe:0,jahrZeit:0,jahrGuete:0,verlauf:[],neuSeit:animiert?performance.now():-1e9});
  zeichne();
  return true;
}

// ---------- Dinge ----------
function dingHandle(d){
  return Object.freeze({
    id:d.id,name:d.name,
    setzeWirkung(stueckId,wert){
      if(!finde(stueckId))return warnt(`Das Stück „${stueckId}“ gibt es nicht.`);
      if(d.wirkung.has(stueckId))return warnt(`${d.name} hat für „${stueckId}“ schon eine Wirkung.`);
      if(!istWirkung(wert))return warnt('Wirkung muss eine Zahl oder eine Funktion sein.');
      d.wirkung.set(stueckId,wert);return true;
    }
  });
}
function neuesDing(o){
  if(!o||typeof o!=='object')return warnt('neuesDing braucht ein Objekt.');
  if(!istText(o.id))return warnt('Ding braucht eine id.');
  if(dinge.has(o.id))return warnt(`Das Ding „${o.id}“ gibt es schon.`);
  const w=o.wirkung||{};
  for(const k of Object.keys(w)){
    if(!finde(k))return warnt(`Das Stück „${k}“ gibt es nicht.`);
    if(!istWirkung(w[k]))return warnt(`Wirkung für „${k}“ muss eine Zahl oder eine Funktion sein.`);
  }
  const d={id:o.id,name:istText(o.name)?o.name:o.id,wirkung:new Map(Object.entries(w)),warn:new Set()};
  d.handle=dingHandle(d);dinge.set(d.id,d);return d.handle;
}

// ---------- Berechnung ----------
function roh(st){
  let s=0;
  for(const d of dinge.values()){
    if(!d.wirkung.has(st.cfg.id))continue;
    let v=d.wirkung.get(st.cfg.id);
    if(typeof v==='function'){
      try{v=v()}catch(e){if(!d.warn.has(st.cfg.id)){d.warn.add(st.cfg.id);warnt(`Fehler in der Wirkung von ${d.name} auf ${st.cfg.id}: ${e.message}`)}v=0}
    }
    v=Number(v);if(Number.isFinite(v))s+=v;
  }
  return s;
}
function wert(st){return st.cfg.modus==='summe'?st.summe:(st.glatt??roh(st))}
function guete(st,w){return st.cfg.art==='aussen'?st.cfg.grenze-w:w-st.cfg.grenze}
function massstab(st){return Math.max(Math.abs(st.cfg.grenze),1)*0.5}
function statusVon(st){const w=wert(st);if(st.cfg.art==='aussen')return w>st.cfg.grenze?'zu viel':'gut';return w<st.cfg.grenze?'zu wenig':'gut'}
function staerkeVon(st){if(statusVon(st)==='gut')return 0;return Math.min(1,Math.abs(wert(st)-st.cfg.grenze)/massstab(st))}
function trendVon(st){
  const v=st.verlauf;if(!v.length)return 'gleich';
  const n=Math.min(TREND_JAHRE,v.length);let ref=0;for(let i=v.length-n;i<v.length;i++)ref+=v[i];ref/=n;
  const d=guete(st,wert(st))-ref,schwelle=Math.max(Math.abs(st.cfg.grenze),1)*0.03;
  return d>schwelle?'besser':d<-schwelle?'schlechter':'gleich';
}

function schritt(dt){
  if(!(dt>0))return;
  const k=1-Math.exp(-dt/GLAETTEN);
  for(const st of stuecke){
    const r=roh(st);
    if(st.cfg.modus==='summe')st.summe+=r*dt/JAHR;
    else st.glatt=st.glatt==null?r:st.glatt+(r-st.glatt)*k;
    st.jahrZeit+=dt;st.jahrGuete+=guete(st,wert(st))*dt;
    if(st.jahrZeit>=JAHR){st.verlauf.push(st.jahrGuete/st.jahrZeit);if(st.verlauf.length>10)st.verlauf.shift();st.jahrZeit=0;st.jahrGuete=0}
  }
  zeichneBald();
}
// Zeitsprung (z. B. nach dem Bauen): Werte springen sofort auf den neuen Stand.
function springen(sek){
  if(!(sek>0))return;
  for(const st of stuecke){const r=roh(st);if(st.cfg.modus==='summe')st.summe+=r*sek/JAHR;else st.glatt=r}
  zeichne();
}

// ---------- Darstellung ----------
const NS='http://www.w3.org/2000/svg';
const R_IN=46,R_OUT=82,BEULE=30,LUECKE=26,LUECKE_RAND=1.4,R_SCHILD=R_OUT+BEULE+8;
const VB=[-215,-165,430,330];   // Zeichenfläche um die Donut-Mitte (0,0)
const FARBE={gut:'#6cc683',rot:'#f07a62',leer:'#d9dfdd',tinte:'#4b4038'};
let box=null,svg=null,blase=null,blaseTimer=0,letztes=0,rafAn=false;

function pol(r,a){return [r*Math.cos(a),r*Math.sin(a)]}
function sektor(r0,r1,a0,a1){
  const g=(a1-a0)>Math.PI?1:0,[x0,y0]=pol(r1,a0),[x1,y1]=pol(r1,a1),[x2,y2]=pol(r0,a1),[x3,y3]=pol(r0,a0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r1} ${r1} 0 ${g} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${r0} ${r0} 0 ${g} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}
function winkel(slot){const s=2*Math.PI/MAX,gap=LUECKE_RAND*Math.PI/180;const a0=-Math.PI/2-s/2+slot*s+gap;return [a0,a0+s-2*gap]}
function el(tag,attr,txt){const e=document.createElementNS(NS,tag);for(const k in attr)e.setAttribute(k,attr[k]);if(txt!=null)e.textContent=txt;return e}
const PFEIL={besser:['M0 -5L4.5 1H1.6V5H-1.6V1H-4.5Z','#3e9e5a'],schlechter:['M0 5L4.5 -1H1.6V-5H-1.6V-1H-4.5Z','#d4553d'],gleich:['M5 0L-1 -4.5V-1.6H-5V1.6H-1V4.5Z','#9aa3a3']};
const STATUS_TXT={'gut':'gut','zu viel':'zu viel','zu wenig':'zu wenig'};

// Beschriftung: schwarzer Text in weißer, schwarz umrahmter Box außen am Ring
function zeilen(t){if(t.length<=13)return [t];const w=t.split(' ');let best=[t],diff=1e9;
  for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' ');const d=Math.abs(a.length-b.length);if(d<diff){diff=d;best=[a,b]}}return best}
function schild(g,name,am,deckkraft){
  const [ax,ay]=pol(R_SCHILD,am),c=Math.cos(am),sn=Math.sin(am),z=zeilen(name),FS=15,LH=17,PAD=5;
  const anker=c>0.3?'start':c<-0.3?'end':'middle';
  const h=z.length*LH+PAD*1.2,y0=sn<-0.3?ay-h:sn>0.3?ay:ay-h/2;
  const t=el('text',{'text-anchor':anker,'font-size':FS,'font-weight':'600',fill:'#000','font-family':'Fredoka, "Trebuchet MS", sans-serif'});
  z.forEach((zl,i)=>t.append(el('tspan',{x:ax.toFixed(1),y:(y0+PAD*0.6+LH*(i+0.78)).toFixed(1)},zl)));
  const sg=el('g',{opacity:deckkraft.toFixed(2)});sg.append(t);g.append(sg);
  let w=0;try{w=t.getBBox().width}catch(e){w=z.reduce((m,s)=>Math.max(m,s.length),0)*FS*0.55}
  const x0=anker==='start'?ax-PAD:anker==='end'?ax-w-PAD:ax-w/2-PAD;
  sg.insertBefore(el('rect',{x:x0.toFixed(1),y:y0.toFixed(1),width:(w+2*PAD).toFixed(1),height:h.toFixed(1),rx:'4',fill:'#fff',stroke:'#000','stroke-width':'1.6'}),t);
}

function zeichneBald(){const t=performance.now();if(t-letztes>250)zeichne()}
function zeichne(){
  if(!svg)return;letztes=performance.now();
  svg.replaceChildren();
  svg.append(el('circle',{cx:0,cy:0,r:R_OUT+3,fill:'rgba(255,255,255,.85)','pointer-events':'none'}));
  // Freie Plätze
  for(let i=0;i<MAX;i++){
    if(stuecke.some(s=>s.slot===i&&letztes-s.neuSeit>=800))continue;
    const [a0,a1]=winkel(i),am=(a0+a1)/2,[tx,ty]=pol((R_IN+R_OUT)/2,am);
    const g=el('g',{class:'dn-st',tabindex:'0',role:'button','aria-label':'Noch zu entdecken','data-slot':i});
    g.append(el('path',{d:sektor(R_IN,R_OUT,a0,a1),fill:FARBE.leer,stroke:'#b9c2bf','stroke-width':'1'}));
    g.append(el('text',{x:tx,y:ty,'text-anchor':'middle','dominant-baseline':'central','font-size':'24','font-weight':'700',fill:'#97a3a0'},'?'));
    svg.append(g);
  }
  // Stücke
  let animiert=false;
  for(const st of stuecke){
    const [a0,a1]=winkel(st.slot),p=Math.min(1,(letztes-st.neuSeit)/800);
    const ein=1-Math.pow(1-p,3);if(p<1)animiert=true;
    const b1=a0+(a1-a0)*ein,am=(a0+a1)/2;
    const status=statusVon(st),s=staerkeVon(st),c=st.cfg;
    const g=el('g',{class:'dn-st',tabindex:'0',role:'button','aria-label':`${c.name}: ${STATUS_TXT[status]}`,'data-id':c.id});
    svg.append(g);   // gleich einhängen, damit die Beschriftung gemessen werden kann
    let r0=R_IN,r1=R_OUT,farbe=FARBE.gut;
    if(status==='zu viel'){r1=R_OUT+BEULE*s;farbe=FARBE.rot}
    if(status==='zu wenig'){r0=R_IN+LUECKE*s;farbe=FARBE.rot;
      g.append(el('path',{d:sektor(R_IN,r0,a0,a1),fill:'none',stroke:FARBE.rot,'stroke-width':'1.2','stroke-dasharray':'3 2.5'}))}
    g.append(el('path',{d:sektor(r0,r1,a0,b1),fill:farbe,stroke:FARBE.tinte,'stroke-width':'1.3','stroke-linejoin':'round'}));
    if(ein>0.6){
      const [tx,ty]=pol((Math.max(r0,R_IN)+R_OUT)/2,am);
      g.append(el('text',{x:tx,y:ty,'text-anchor':'middle','dominant-baseline':'central','font-size':'27',opacity:((ein-0.6)/0.4).toFixed(2)},c.symbol));
      const tr=trendVon(st),[px,py]=pol(R_IN-12,am),[d,f]=PFEIL[tr];
      schild(g,c.name,am,(ein-0.6)/0.4);
      g.append(el('path',{d,fill:f,stroke:'#fff','stroke-width':'.8',transform:`translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(1.6)`,'aria-hidden':'true'}));
    }
  }
  // Grenzlinien über dem Ring
  svg.append(el('circle',{cx:0,cy:0,r:R_OUT,fill:'none',stroke:'rgba(75,64,56,.45)','stroke-width':'1','stroke-dasharray':'2 3','pointer-events':'none'}));
  svg.append(el('circle',{cx:0,cy:0,r:R_IN,fill:'none',stroke:'rgba(75,64,56,.45)','stroke-width':'1','stroke-dasharray':'2 3','pointer-events':'none'}));
  if(animiert&&!rafAn){rafAn=true;requestAnimationFrame(()=>{rafAn=false;zeichne()})}
}

function zeigeSatz(g){
  const id=g.getAttribute('data-id'),st=id?finde(id):null;
  blase.textContent='';
  if(st){const b=document.createElement('span');b.className='dn-sym';b.textContent=st.cfg.symbol;blase.append(b,document.createTextNode(' '+st.cfg.satz))}
  else blase.textContent='Noch zu entdecken …';
  blase.hidden=false;clearTimeout(blaseTimer);blaseTimer=setTimeout(()=>blase.hidden=true,5000);
}

function einbauen(wohin){
  const css=document.createElement('style');
  css.textContent=`.dn-box{position:absolute;right:0;bottom:0;z-index:4;width:34%;aspect-ratio:430/330;pointer-events:none}
.dn-box svg{width:100%;height:100%;overflow:visible;display:block;filter:drop-shadow(0 2px 4px rgba(0,0,0,.25))}
.dn-st{cursor:pointer;pointer-events:auto;outline:none}
.dn-st:hover path:first-of-type,.dn-st:focus-visible path:first-of-type{filter:brightness(1.08)}
.dn-st:focus-visible path{stroke:#2b86c5;stroke-width:2.5}
.dn-blase{position:absolute;left:50%;bottom:86%;transform:translateX(-50%);width:max-content;max-width:min(18em,90vw);background:#fff;color:#2d3639;border:3px solid #ffc93c;border-radius:14px;padding:8px 12px;font-family:"Andika","Segoe UI",system-ui,sans-serif;font-size:1.05em;line-height:1.35;box-shadow:0 8px 22px rgba(0,0,0,.25);pointer-events:auto}
.dn-sym{font-size:1.3em;vertical-align:-2px}`;
  document.head.append(css);
  box=document.createElement('div');box.className='dn-box';
  svg=el('svg',{viewBox:VB.join(' '),role:'group','aria-label':'Donut: Was ist gut für Mensch und Umwelt?'});
  blase=document.createElement('div');blase.className='dn-blase';blase.hidden=true;blase.setAttribute('role','status');
  box.append(svg,blase);wohin.append(box);
  const tippen=e=>{const g=e.target.closest('.dn-st');if(g)zeigeSatz(g)};
  svg.addEventListener('click',e=>{e.stopPropagation();tippen(e)});
  svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tippen(e)}});
  blase.addEventListener('click',()=>blase.hidden=true);
  document.addEventListener('click',e=>{if(!box.contains(e.target))blase.hidden=true});
  zeichne();
}

VORGABE.forEach(c=>anlegen(c,false));

// ---------- Öffentliche Schnittstelle ----------
const lesen=(f)=>(id)=>{const st=finde(id);if(!st){warnt(`Das Stück „${id}“ gibt es nicht.`);return null}return f(st)};
const api=Object.freeze({
  neuesStueck:(o)=>anlegen(o,true),
  neuesDing,
  ding:(id)=>dinge.has(id)?dinge.get(id).handle:null,
  dinge:()=>[...dinge.values()].map(d=>Object.freeze({id:d.id,name:d.name})),
  status:lesen(statusVon),
  staerke:lesen(staerkeVon),
  trend:lesen(trendVon),
  stuecke:()=>stuecke.slice().sort((a,b)=>a.slot-b.slot).map(s=>Object.freeze({id:s.cfg.id,name:s.cfg.name,art:s.cfg.art})),
  freiePlaetze:()=>MAX-stuecke.length,
});
Object.defineProperty(window,'donut',{value:api,writable:false,configurable:false,enumerable:true});

// Nur einmal aufrufbar (macht spiel.js): baut den Donut ein und gibt den Takt zurück.
Object.defineProperty(window,'donutStarten',{configurable:true,writable:false,value:function(wohin){
  delete window.donutStarten;
  einbauen(wohin);
  return Object.freeze({schritt,springen});
}});
})();
