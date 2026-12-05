// =====================================================================
// stadt.js – Karte und Verkehrs-Simulation (reines JavaScript, kein HTML)
// Hier steht, WO was liegt (Gebiete, Straßen, Bauplätze A–E) und wie die
// Autos fahren. Messwerte landen in S.K (siehe CLAUDE.md).
// =====================================================================
// ---------- Karte ----------
const W=64,H=40,N=W*H,T=16;
const I=(x,y)=>y*W+x;
const RL=new Int16Array(H),RR=new Int16Array(H);
for(let y=0;y<H;y++){const cx=31+Math.round(2*Math.sin(y/5+0.5));let L,R;
  if(y<=9){L=cx-2;R=cx+1}else if(y>=19&&y<=23){L=cx-1;R=cx}else{L=cx-1;R=cx+1}RL[y]=L;RR[y]=R;}
const ground=new Array(N).fill('grass');
const road=new Uint8Array(N);      // 0 keine, 1 Straße, 2 Landstraße, 3 Brücke, 4 gebauter Weg (strassenElement)
const site=new Int8Array(N).fill(-1);
const slow=new Uint8Array(N);      // Tempo 30
const gesperrt=new Uint8Array(N);  // 1 = für Autos gesperrt (nur zum Nachschauen; die Regeln stehen in REGELN)
const onAue=new Uint8Array(N);
const nearSchool=new Uint8Array(N), nearOld=new Uint8Array(N);
function inb(x,y){return x>=0&&y>=0&&x<W&&y<H}
function fill(x0,y0,x1,y1,z){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(!inb(x,y))continue;const t=I(x,y);if(ground[t]!=='water')ground[t]=z;}}
function fillW(x0,y0,y1,z){for(let y=y0;y<=y1;y++)fill(x0,y,RL[y]-1,y,z)}
function fillE(y0,y1,x1,z){for(let y=y0;y<=y1;y++)fill(RR[y]+1,y,x1,y,z)}
for(let y=0;y<H;y++)for(let x=RL[y];x<=RR[y];x++)ground[I(x,y)]='water';
// Westufer
fill(0,0,3,39,'field');
fill(5,0,13,5,'res');fill(15,0,23,5,'park');fillW(25,0,5,'res');
fill(5,7,13,10,'res');fill(15,7,23,10,'res');fillW(25,7,10,'res');
fill(5,12,13,15,'res');fill(15,12,23,15,'old');fillW(25,12,20,'old');
fill(5,17,13,20,'res');fill(15,17,23,17,'res');fill(15,18,23,20,'school');
fill(5,22,13,25,'res');fill(15,22,23,25,'res');fillW(25,22,25,'res');
fillW(0,27,39,'field');fill(5,28,13,33,'village');
// Ostufer
fillE(0,15,39,'res');fillE(17,25,39,'park');fillE(27,39,39,'meadow');
fill(41,0,63,10,'ind');
fill(41,12,49,15,'res');fill(51,12,59,15,'res');fill(61,12,63,25,'res');fill(41,17,49,25,'res');fill(51,17,59,25,'mall');
fill(41,27,49,32,'hosp');fill(50,27,63,39,'forest');fill(41,33,49,39,'forest');
// Auwald (Naturschutzgebiet)
for(let y=28;y<H;y++)for(let x=RL[y]-4;x<=RR[y]+4;x++){if(!inb(x,y))continue;const t=I(x,y);if(ground[t]!=='water')ground[t]='aue';}
// Straßen
function h(y,x0,x1,k){for(let x=x0;x<=x1;x++){const t=I(x,y);road[t]=Math.max(road[t],k)}}
function v(x,y0,y1,k){for(let y=y0;y<=y1;y++){const t=I(x,y);road[t]=Math.max(road[t],k)}}
h(6,4,RL[6]-1,1);h(11,4,24,1);h(16,4,RL[16]-1,1);h(21,14,RL[21]-1,1);h(26,0,RL[26]-1,2);h(34,4,RL[34]-1,1);
v(4,6,34,1);v(14,6,34,1);v(24,6,26,1);
h(2,40,60,1);h(6,RR[6]+1,63,2);h(11,40,60,1);h(16,RR[16]+1,60,1);h(21,RR[21]+1,40,1);h(26,RR[26]+1,60,2);h(34,RR[34]+1,40,1);
v(40,2,34,1);v(50,2,26,1);v(60,2,26,1);
const EW=I(0,26), EE=I(63,6);

// ---------- Bauplätze ----------
const SITES=[
  {id:'A',y:6,name:'Nordbrücke',opts:['none','car','bike'],init:'none',
   cost:{none:0,car:7,bike:3},nat:{car:8,bike:3},
   text:'Hier ist der Fluss am breitesten. Drüben liegt das Gewerbegebiet.'},
  {id:'B',y:16,name:'Alte Steinbrücke',opts:['old','bike','closed','new'],init:'old',
   cost:{old:0,bike:0.5,closed:0,new:6},nat:{new:4},
   text:'Gebaut 1850. Schmal und zu schwach für so viel Verkehr.'},
  {id:'C',y:21,name:'Schulbrücke',opts:['none','car','bike'],init:'none',
   cost:{none:0,car:3,bike:1},nat:{car:5,bike:2},
   text:'Hier ist der Fluss am schmalsten. Daneben liegt die Grundschule.'},
  {id:'D',y:26,name:'Südbrücke',opts:['none','car','bike'],init:'none',
   cost:{none:0,car:5,bike:2},nat:{car:10,bike:4},
   text:'Die Landstraße endet hier. Drüben liegt das Krankenhaus.'},
  {id:'E',y:34,name:'Auwaldbrücke',opts:['none','car','bike'],init:'none',
   cost:{none:0,car:4,bike:1.5},nat:{car:40,bike:15},
   text:'Der Weg führt durch den Auwald, ein Naturschutzgebiet.'},
];
const OPT_LABEL={none:'Keine Brücke',car:'Autobrücke',bike:'Rad- und Fußbrücke',old:'Offen für alle',closed:'Sperren',new:'Abreißen, breit neu bauen'};
const BUDGET=12;
SITES.forEach((s,i)=>{s.L=RL[s.y];s.R=RR[s.y];s.width=(s.R-s.L+1)*50;for(let x=s.L;x<=s.R;x++){const t=I(x,s.y);road[t]=3;site[t]=i}});

// Hilfsdaten
const roadTiles=[];const nbr=[];
for(let t=0;t<N;t++){nbr[t]=[];}
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=I(x,y);if(!road[t])continue;roadTiles.push(t);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(!inb(nx,ny))continue;const n=I(nx,ny);
    if(road[n])nbr[t].push(n);else{const z=ground[n];if(z==='old'){slow[t]=1;nearOld[t]=1}if(z==='school'){slow[t]=1;nearSchool[t]=1}}}
  if(ground[t]==='aue')onAue[t]=1;}
// Ziele (Straßenkacheln neben Gebieten)
const G={};
for(const t of roadTiles){if(road[t]===3)continue;const x=t%W,y=(t/W)|0;const side=x<RL[y]?'W':'E';
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(!inb(nx,ny))continue;const n=I(nx,ny);if(road[n])continue;
    let z=ground[n];if(!['res','old','school','ind','mall','hosp','village'].includes(z))continue;if(z==='res')z='res'+side;(G[z]||(G[z]=[])).push(t);}}

// ---------- Zustand ----------
const S={};
const occ=new Float32Array(N), rEMA=new Float32Array(N), flow=new Float32Array(N), truckFlow=new Float32Array(N), noise=new Float32Array(N);
const TAU=20, DT=1/30;
const LEVEL_RATE=[1.6,3.0,3.5];
function resetSim(){
  S.cfg={};SITES.forEach(s=>S.cfg[s.id]=s.init);
  S.flood=false;S.level=1;S.time=0;S.agents=[];S.spawnAcc=0;S.ambAcc=6;S.noiseAcc=0;S.metAcc=0;S.uid=0;
  occ.fill(0);rEMA.fill(0);flow.fill(0);truckFlow.fill(0);noise.fill(0);
  S.M={trip:6,truck:8,amb:6,bike:15,unreach:0,co2:0,co2acc:0};
  S.K={};S.bikeCache=new Map();
}
const pick=a=>a[(Math.random()*a.length)|0];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function stOf(t){return S.cfg[SITES[site[t]].id]}
function carOpenSt(st){return st==='car'||st==='old'||st==='new'}
function bikeOpenSt(st){return st!=='none'&&st!=='closed'}

// ---------- Fahrzeugarten ----------
// Jede Art hat:  name, nutzt ('auto' = Straße, 'rad' = Radnetz, 'fuss' = Fußnetz), tempo (Höchsttempo in km/h),
//   platz, laerm, co2 (im Vergleich zum Auto: Auto = 1), faktor (nur 'auto': Tempo im Vergleich zum Auto),
//   mindestens (nur 'auto': so schnell auch im Stau), schwer (zählt als Lastwagen auf der Steinbrücke),
//   misst ('fahrzeit' | 'rettung' | 'lkw': welcher Messwert die Fahrzeit bekommt),
//   aussehen ('auto' | 'lkw' | 'rettung' | 'rad' | 'fuss' | 'symbol'), farbe, symbol, zeichne(g, a, x, y, winkel).
// Neue Arten: fahrzeugArt(id, werte) – weiter unten. Löschen: fahrzeugArtLoeschen(id).
const KMH=2.2/30;                       // Felder pro Sekunde je km/h: Tempo 30 = 2,2 Felder/s
const NUTZUNGEN=['auto','rad','fuss'];
const FAHRZEUGE={
  car:{name:'Auto',nutzt:'auto',tempo:100,faktor:1,platz:1,laerm:1,co2:1,misst:'fahrzeit',aussehen:'auto',symbol:'🚗'},
  truck:{name:'Lastwagen',nutzt:'auto',tempo:100,faktor:0.85,platz:2,laerm:2,co2:3,schwer:true,misst:'lkw',aussehen:'lkw',symbol:'🚚'},
  lieferwagen:{name:'Lieferwagen',nutzt:'auto',tempo:100,faktor:0.85,platz:2,laerm:2,co2:3,schwer:true,aussehen:'liefer',symbol:'🚐'},
  amb:{name:'Krankenwagen',nutzt:'auto',tempo:100,faktor:1.25,mindestens:0.45,platz:1,laerm:1,co2:1,misst:'rettung',aussehen:'rettung',symbol:'🚑'},
  bike:{name:'Fahrrad',nutzt:'rad',tempo:15,platz:0,laerm:0,co2:0,aussehen:'rad',farbe:'#2f8f7f',symbol:'🚲'},
  fussgaenger:{name:'Fußgänger',nutzt:'fuss',tempo:5,platz:0,laerm:0,co2:0,aussehen:'fuss',farbe:'#e07a5f',symbol:'🚶',geschuetzt:true},
};
const ART_STANDARD={
  auto:{tempo:50,faktor:1,platz:1,laerm:1,co2:1,aussehen:'auto'},
  rad:{tempo:15,platz:0,laerm:0,co2:0,aussehen:'rad'},
  fuss:{tempo:5,platz:0,laerm:0,co2:0,aussehen:'fuss'},
};
// Fehler: als Text zurückgeben, in der Konsole und als Hinweis auf der Karte zeigen (zeigeHinweis in spiel.js)
function artFehler(t){console.warn('[Fahrzeuge] '+t);if(typeof zeigeHinweis==='function')zeigeHinweis(t);return t}
// Deutsche Namen und Kinderwörter für Arten: artId('LKW') → 'truck'
const ART_NAMEN={lkw:'truck',lastwagen:'truck',laster:'truck',lastkraftwagen:'truck',auto:'car',autos:'car',pkw:'car',
  rad:'bike',fahrrad:'bike',raeder:'bike',fahrraeder:'bike',krankenwagen:'amb',rettungswagen:'amb',notarzt:'amb',
  fussgaenger:'fussgaenger',lieferwagen:'lieferwagen',transporter:'lieferwagen'};
function artId(x){if(typeof x!=='string'||FAHRZEUGE[x])return x;
  const k=x.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9_-]/g,'');
  if(FAHRZEUGE[k])return k;if(ART_NAMEN[k]&&FAHRZEUGE[ART_NAMEN[k]])return ART_NAMEN[k];return x}
function artenText(){return Object.keys(FAHRZEUGE).join(', ')}
function fahrzeugArt(id,werte){
  id=artId(id);if(werte&&typeof werte==='object'&&werte.wie!==undefined)werte=Object.assign({},werte,{wie:artId(werte.wie)});
  if(typeof id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]*$/.test(id))return artFehler("Die Art braucht einen kurzen Namen aus Buchstaben, z. B. 'eroller'.");
  if(!werte||typeof werte!=='object'||Array.isArray(werte))return artFehler("Die Werte gehören in { … }, z. B. { name: 'E-Roller', wie: 'bike' }.");
  if(werte.wie!==undefined&&!FAHRZEUGE[werte.wie])return artFehler('Diese Vorlage gibt es nicht: '+werte.wie+'. Es gibt: '+artenText());
  if(werte.nutzt!==undefined&&!NUTZUNGEN.includes(werte.nutzt))return artFehler('nutzt geht nur mit: '+NUTZUNGEN.join(', '));
  for(const k of ['tempo','faktor','platz','laerm','co2','mindestens'])
    if(werte[k]!==undefined&&!(typeof werte[k]==='number'&&isFinite(werte[k])&&werte[k]>=0&&(k!=='tempo'||werte[k]>0)))
      return artFehler(k+' muss eine Zahl ab 0 sein'+(k==='tempo'?' (größer als 0)':'')+'.');
  if(werte.zeichne!==undefined&&typeof werte.zeichne!=='function')return artFehler('zeichne muss eine Funktion sein.');
  let art=FAHRZEUGE[id];const alt=art?art.nutzt:null;
  if(!art){const vorlage=werte.wie?FAHRZEUGE[werte.wie]:ART_STANDARD[werte.nutzt||'auto'];art={};
    for(const k in vorlage)if(k!=='geschuetzt'&&k!=='zeichne')art[k]=vorlage[k];
    if(!werte.wie)art.nutzt=werte.nutzt||'auto';
    art.name=id;FAHRZEUGE[id]=art;
    if(werte.symbol!==undefined&&werte.aussehen===undefined)art.aussehen='symbol'}
  for(const k in werte)if(k!=='wie')art[k]=werte[k];
  S.bikeCache.clear();if(alt&&alt!==art.nutzt)rerouteAll();
  return art}
function fahrzeugArtLoeschen(id){
  id=artId(id);
  if(typeof id!=='string'||!FAHRZEUGE[id])return artFehler('Diese Art gibt es nicht: '+id+'. Es gibt: '+artenText());
  if(FAHRZEUGE[id].geschuetzt)return artFehler(FAHRZEUGE[id].name+' kann man nicht löschen.');
  delete FAHRZEUGE[id];
  S.agents=S.agents.filter(a=>a.type!==id);
  TRIPS.forEach(t=>{if(t.art===id)delete t.art});     // diese Fahrten wählen wieder selbst (Auto oder Rad)
  for(const [t,r] of REGELN){delete r.arten[id];if(!Object.keys(r.arten).length&&!Object.keys(r.gruppen).length)REGELN.delete(t)}
  S.bikeCache.clear();return true}

// ---------- Straßenregeln ----------
// REGELN: Feld -> {arten: {art: kmh}, gruppen: {auto: kmh}}. 0 = gesperrt. Eine Regel für eine Art geht vor der Gruppe.
// Die Befehle dazu (strassenRegel, sperren, tempo30, freigeben) stehen in orte.js.
const REGELN=new Map();
function regelKmh(t,art){const r=REGELN.get(t);if(!r)return Infinity;if(art in r.arten)return r.arten[art];
  const a=FAHRZEUGE[art];if(a&&a.nutzt in r.gruppen)return r.gruppen[a.nutzt];return Infinity}
// ---------- Straßenelemente: wer kann ein Feld überhaupt nutzen? ----------
// Bits: auto 1, rad 2, fuss 4. Normale Straßen haben alle drei, Brücken je nach Wahl am Bauplatz.
// ELEMENTE: Feld -> Bits, nur wo es anders ist (strassenElement in orte.js). Auf Brücken kann es nur einschränken.
const NUTZ_BIT={auto:1,rad:2,fuss:4};
const ELEMENTE=new Map();
function elementBits(t){if(!road[t])return 0;
  let b=7;if(road[t]===3){const st=stOf(t);b=(carOpenSt(st)?1:0)|(bikeOpenSt(st)?6:0)}
  if(ELEMENTE.has(t))b=road[t]===3?b&ELEMENTE.get(t):ELEMENTE.get(t);return b}
// Ist das Feld für diese Nutzung da? (Element erlaubt es, kein Hochwasser)
function netzOffen(t,nutzt){if(!road[t])return false;if(S.flood&&onAue[t])return false;return (elementBits(t)&NUTZ_BIT[nutzt])>0}
// Neuen Weg auf einem Feld ohne Straße anlegen bzw. wieder wegnehmen (Boden bleibt, wie er war)
function wegAnlegen(t){if(road[t])return;road[t]=4;roadTiles.push(t);onAue[t]=ground[t]==='aue'?1:0;
  const x=t%W,y=(t/W)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){if(!inb(x+dx,y+dy))continue;const n=I(x+dx,y+dy);if(road[n]){nbr[t].push(n);nbr[n].push(t)}}}
function wegEntfernen(t){if(road[t]!==4)return;road[t]=0;ELEMENTE.delete(t);REGELN.delete(t);
  const i=roadTiles.indexOf(t);if(i>=0)roadTiles.splice(i,1);for(const n of nbr[t])nbr[n]=nbr[n].filter(m=>m!==t);nbr[t]=[];
  occ[t]=rEMA[t]=flow[t]=truckFlow[t]=0}
function darfFahren(art,t){const a=FAHRZEUGE[art];return !!a&&netzOffen(t,a.nutzt)&&regelKmh(t,art)!==0}
function autoKmh(t){if(FAHRZEUGE.car)return regelKmh(t,'car');const r=REGELN.get(t);return r&&('auto' in r.gruppen)?r.gruppen.auto:Infinity}
function passCar(t){return netzOffen(t,'auto')&&autoKmh(t)!==0}
function passBike(t){return FAHRZEUGE.bike?darfFahren('bike',t):netzOffen(t,'rad')}
function baseSpeed(t){if(road[t]===3){const st=stOf(t);return st==='old'?2.2:3.4}if(road[t]===2)return 4;if(slow[t])return 2.2;return 3}
// Tempo (Felder/s) einer Art auf einem Feld, ohne Stau
function tempoAuf(t,art){const a=FAHRZEUGE[art];let v=Math.min(a.tempo,regelKmh(t,art))*KMH;if(a.nutzt==='auto')v=Math.min(v,baseSpeed(t));return v}
function capOf(t){if(road[t]===3){const st=stOf(t);return st==='old'?1.3:st==='new'?3.4:2.6}if(road[t]===2)return 3.2;
  if(slow[t])return 1.8;const k=REGELN.size?autoKmh(t):Infinity;if(k>0&&k<=30)return 1.8;return 2.6}
function fOf(r){return r<0.7?1:Math.max(0.2,1-(r-0.7)*0.85)}

// Wegsuche (Dijkstra)
const dist=new Float64Array(N),prev=new Int32Array(N);
let hk=new Float64Array(4096),hv=new Int32Array(4096),hn=0;
function hpush(k,v){if(hn>=hk.length){const a=new Float64Array(hk.length*2);a.set(hk);hk=a;const b=new Int32Array(hv.length*2);b.set(hv);hv=b}
  let i=hn++;while(i>0){const p=(i-1)>>1;if(hk[p]<=k)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v}
function hpop(){const v=hv[0];hn--;if(hn>0){const k=hk[hn],x=hv[hn];let i=0;for(;;){let c=2*i+1;if(c>=hn)break;if(c+1<hn&&hk[c+1]<hk[c])c++;if(hk[c]>=k)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=k;hv[i]=x}return v}
// route(von, nach, art): Weg für diese Fahrzeugart. Wie früher geht auch true (= Rad) und false (= Auto).
function artVon(w){return w===true?'bike':(w===false||w===undefined||w===null)?'car':artId(w)}
function route(src,dst,wer){
  const art=artVon(wer),a=FAHRZEUGE[art];
  if(src===dst||!a)return null;
  if(!darfFahren(art,src)||!darfFahren(art,dst))return null;
  const auto=a.nutzt==='auto';
  dist.fill(Infinity);prev.fill(-1);hn=0;dist[src]=0;hpush(0,src);
  while(hn){const u=hpop();if(u===dst)break;const du=dist[u];
    for(const n of nbr[u]){if(!darfFahren(art,n))continue;const c=auto?1/(tempoAuf(n,art)*fOf(rEMA[n])):(road[n]===3&&carOpenSt(stOf(n))?2.5:1);const nd=du+c;if(nd<dist[n]){dist[n]=nd;prev[n]=u;hpush(nd,n)}}}
  if(dist[dst]===Infinity)return null;
  const p=[];for(let u=dst;u!==-1;u=prev[u])p.push(u);p.reverse();return p;
}
function bikeRoute(o,d){const key=o*N+d;if(S.bikeCache.has(key))return S.bikeCache.get(key);const p=route(o,d,'bike');S.bikeCache.set(key,p);return p}

// Fahrten. p = Anteil, to = Ziel (G), bike = wie gern mit dem Rad. art = feste Fahrzeugart (sonst wählen die Menschen Auto oder Rad).
const TRIPS=[
  {k:'pendel',p:0.25,to:'ind',bike:0.25},
  {k:'mall',p:0.15,to:'mall',bike:0.3},
  {k:'altstadt',p:0.11,to:'old',bike:0.5},
  {k:'schule',p:0.17,to:'school',bike:0.85},
  {k:'kh',p:0.06,to:'hosp',bike:0.15},
  {k:'transit',p:0.14,art:'truck'},
  {k:'liefer',p:0.12,art:'lieferwagen'},
];
function home(){const r=Math.random();return r<0.5?pick(G.resW):r<0.88?pick(G.resE):pick(G.village)}
function ema(o,v,a){return o+(v-o)*a}
// Schickt ein Fahrzeug los. Gibt das Fahrzeug zurück, oder null (keine Art, kein Weg).
function spawnAgent(path,type,kind){
  type=artId(type);const art=FAHRZEUGE[type];if(!art||!path||!path.length)return null;
  const a={id:S.uid++,path,i:0,fr:0,type,kind,t0:S.time,c:art.farbe||(art.aussehen==='auto'?pick(CAR_COLORS):null),lane:Math.random()};
  S.agents.push(a);if(art.laerm){flow[path[0]]+=art.laerm}
  return a;
}
const CAR_COLORS=['#e94f37','#f6bd60','#3d5a80','#f7f7f2','#2a9d8f','#8f5fd6','#f28482','#2b2d33','#4d9de0','#e2c044'];
function spawnTrip(){
  let r=Math.random(),tp=TRIPS[TRIPS.length-1];
  for(const x of TRIPS){if(r<x.p){tp=x;break}r-=x.p}
  let o,d;
  if(tp.k==='transit'){o=EW;d=EE}
  else if(tp.k==='liefer'){o=Math.random()<0.5?EW:EE;d=pick(G[pick(['ind','ind','mall','old'])])}
  else{o=home();d=pick(G[tp.to])}
  if(Math.random()<0.5){const x=o;o=d;d=x}
  if(o===d)return;
  if(tp.art&&FAHRZEUGE[tp.art]){const p=route(o,d,tp.art);S.M.unreach=ema(S.M.unreach,p?0:1,0.03);if(p)spawnAgent(p,tp.art,tp.k);return}
  const gern=tp.bike||0;
  const bp=bikeRoute(o,d);const bd=bp?bp.length-1:Infinity;
  const cp=route(o,d,false);
  S.M.unreach=ema(S.M.unreach,(cp||(bp&&bd<55))?0:1,0.03);
  // Radwege über Autobrücken sind unsicher: dann fahren weniger Menschen Rad
  let mixed=false;if(bp)for(const t of bp)if(road[t]===3&&carOpenSt(stOf(t))){mixed=true;break}
  let pb=bp?gern*clamp((50-bd)/26,0,1)*(mixed?0.3:1):0;
  if(bp&&cp)pb+=0.35*clamp((cp.length-1-bd)/12,0,1)*Math.min(1,gern*2);
  if(!cp)pb=bp&&bd<55?0.6:0;
  if(bp&&Math.random()<pb){spawnAgent(bp,'bike',tp.k);S.M.bike=ema(S.M.bike,100,0.02);return}
  if(cp){spawnAgent(cp,'car',tp.k);S.M.bike=ema(S.M.bike,0,0.02)}
}
function spawnAmb(){if(!FAHRZEUGE.amb)return;const o=Math.random()<0.75?pick(G.resW.concat(G.village)):pick(G.resE);const d=pick(G.hosp);const p=route(o,d,'amb');if(p)spawnAgent(p,'amb','amb');else S.M.amb=ema(S.M.amb,25,0.4)}

function curTile(a){return a.fr<0.5?a.path[a.i]:a.path[Math.min(a.i+1,a.path.length-1)]}
function rerouteAll(){
  S.bikeCache.clear();
  const keep=[];
  for(const a of S.agents){
    const art=FAHRZEUGE[a.type];if(!art)continue;
    let ok=true;for(let j=a.i;j<a.path.length;j++)if(!darfFahren(a.type,a.path[j])){ok=false;break}
    if(ok&&art.nutzt!=='auto'){keep.push(a);continue}
    const from=a.path[a.i],to=a.path[a.path.length-1];
    if(!darfFahren(a.type,from))continue;
    const p=route(from,to,a.type);if(!p)continue;
    a.path=p;a.i=0;if(p.length<2)continue;keep.push(a);
  }
  S.agents=keep;
}

function step(dt){
  S.time+=dt;
  // Belegung
  occ.fill(0);
  for(const a of S.agents){const art=FAHRZEUGE[a.type];if(art&&art.platz)occ[curTile(a)]+=art.platz}
  const k=dt/3,dec=Math.exp(-dt/TAU);
  for(const t of roadTiles){rEMA[t]+=(occ[t]/capOf(t)-rEMA[t])*k;flow[t]*=dec;truckFlow[t]*=dec}
  // Erzeugen
  S.spawnAcc+=LEVEL_RATE[S.level]*dt;
  while(S.spawnAcc>=1){S.spawnAcc-=1;if(S.agents.length<320)spawnTrip()}
  S.ambAcc+=dt;if(S.ambAcc>=14){S.ambAcc=0;spawnAmb()}
  // Bewegen
  let moved=0;const keep=[];
  for(const a of S.agents){
    const art=FAHRZEUGE[a.type];if(!art)continue;
    let spd;const t=a.path[a.i];
    if(art.nutzt!=='auto')spd=tempoAuf(t,a.type);
    else{const tn=a.path[Math.min(a.i+1,a.path.length-1)];
      const r=Math.max(occ[t]/capOf(t),occ[tn]/capOf(tn));let f=fOf(r);
      if(art.mindestens)f=Math.max(f,art.mindestens);
      spd=tempoAuf(t,a.type)*f*(art.faktor||1);}
    if(art.co2)moved+=(0.8+0.35*spd)*art.co2;
    a.fr+=spd*dt;
    while(a.fr>=1&&a.i<a.path.length-1){a.fr-=1;a.i++;const t2=a.path[a.i];
      if(art.laerm)flow[t2]+=art.laerm;if(art.schwer)truckFlow[t2]+=1}
    if(a.i>=a.path.length-1){
      const dtm=(S.time-a.t0)*0.5;
      if(art.misst==='fahrzeit')S.M.trip=ema(S.M.trip,dtm,0.03);
      else if(art.misst==='rettung')S.M.amb=ema(S.M.amb,dtm,0.4);
      else if(art.misst==='lkw')S.M.truck=ema(S.M.truck,dtm,0.12);
      continue;}
    keep.push(a);
  }
  S.agents=keep;
  S.M.co2=ema(S.M.co2,moved,dt/6);
  S.noiseAcc+=dt;if(S.noiseAcc>=1){S.noiseAcc=0;computeNoise()}
  S.metAcc+=dt;if(S.metAcc>=0.5){S.metAcc=0;computeMetrics()}
}
const NOISE_T=1.2;
function computeNoise(){
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=I(x,y);if(road[t]){noise[t]=0;continue}let s=0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const nx=x+dx,ny=y+dy;if(!inb(nx,ny))continue;const n=I(nx,ny);if(!road[n])continue;
      const d=Math.max(Math.abs(dx),Math.abs(dy));s+=flow[n]/TAU*(d===1?1:0.45)}
    noise[t]=s}
}
function natureScore(){
  let n=100;SITES.forEach(s=>{const st=S.cfg[s.id];n-=(s.nat[st]||0)});
  let af=0;for(const t of roadTiles)if(onAue[t])af+=flow[t]/TAU;
  n-=Math.min(25,af*6);return clamp(n,0,100)
}
function totalCost(){let c=0;SITES.forEach(s=>c+=s.cost[S.cfg[s.id]]||0);return c}
function computeMetrics(){
  const K=S.K;
  K.trip=S.M.trip;K.amb=S.M.amb;K.truck=S.M.truck;K.bike=S.M.bike;K.unreach=S.M.unreach*100;
  let jam=0,sch=0,schN=0,old=0,oldN=0,btr=0;
  for(const t of roadTiles){if(rEMA[t]>1&&passCar(t))jam++;
    if(nearSchool[t]){sch+=flow[t]/TAU;schN++}
    if(nearOld[t]){old+=flow[t]/TAU;oldN++}
    if(site[t]===1)btr+=truckFlow[t]/TAU;}
  K.jam=jam; // Fahrzeuge pro Minute: Spielsekunde = 0,5 min
  K.school=sch/schN*120;K.old=old/oldN*120;K.btruck=btr/3*120;
  let loud=0;for(let t=0;t<N;t++){const z=ground[t];if((z==='res'||z==='old'||z==='village')&&!road[t]&&noise[t]>NOISE_T)loud++}
  K.loud=loud;K.noise=loud*25;K.co2=S.M.co2*0.9;K.nature=natureScore();K.cost=totalCost();
  K.cars=S.agents.filter(a=>FAHRZEUGE[a.type]&&FAHRZEUGE[a.type].nutzt==='auto').length;K.bikes=S.agents.length-K.cars;
}
function simulate(sec){const n=Math.round(sec/DT);for(let i=0;i<n;i++)step(DT)}
resetSim();
