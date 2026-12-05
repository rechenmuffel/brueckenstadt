// =====================================================================
// dinge.js – die Dinge in der Stadt und ihre Wirkung auf den Donut
//
// Jedes Ding kann auf jedes Donut-Stück wirken. Eine Wirkung ist
//   - eine feste Zahl            (z. B. schulweg: 30)
//   - oder eine Funktion, die die Zahl jedes Mal neu ausrechnet
//     (z. B. laerm: () => S.K.loud)
// Der Donut zählt alle Wirkungen eines Stücks zusammen und vergleicht
// die Summe mit der Grenze des Stücks.
//
// HIER dürfen neue Dinge, neue Stücke und neue Wirkungen dazukommen.
// =====================================================================

// ---------- Kleine Helfer ----------
// Ist an Bauplatz A–E gerade eine Brücke, über die Autos fahren?
function autoBruecke(id){return carOpenSt(S.cfg[id])}
// Steht an Bauplatz A–E irgendeine Brücke?
function gebaut(id){return S.cfg[id]!=='none'}

// ---------- Dinge mit Platz auf der Karte ----------
// dingAnlegen ist wie donut.neuesDing, aber das Ding bekommt zusätzlich Felder:
//   dingAnlegen({id:'park', name:'Stadtpark', wirkung:{laerm:-15}, wo:'wiesenOst', boden:'park', symbol:'🌳'})
//   wo     = Ortsname, Feld oder Liste davon (siehe felderVon in orte.js)
//   boden  = optional: diese Felder bekommen eine neue Gebietsart (z. B. 'park', 'forest'); Straßen bleiben
//   symbol = optional: dann steht „symbol name“ als Beschriftung in der Mitte der Felder
// Rückgabe wie donut.neuesDing: das Ding (mit setzeWirkung) oder ein Fehlertext. dingFelder(id) gibt die Felder zurück.
const DING_FELDER={}, DING_SCHILD={};
function dingAnlegen(d){
  const ding=donut.neuesDing({id:d.id,name:d.name,wirkung:d.wirkung||{}});if(typeof ding==='string')return ding;   // Fehlertext vom Donut
  const f=felderVon(d.wo);DING_FELDER[d.id]=f;
  if(d.boden)f.forEach(t=>{if(!road[t])ground[t]=d.boden});
  if(d.symbol)DING_SCHILD[d.id]=d.symbol+' '+d.name;
  drawBG();return ding}
function dingFelder(id){return (DING_FELDER[id]||[]).slice()}
function zeichneDingOrte(g){   // wird von zeichneStrassenZeichen (orte.js) aufgerufen
  for(const id in DING_SCHILD){const f=DING_FELDER[id];if(!f||!f.length)continue;let sx=0,sy=0;
    f.forEach(t=>{sx+=t%W;sy+=(t/W)|0});const mx=sx/f.length,my=sy/f.length;
    let best=f[0],bd=1e9;f.forEach(t=>{const d=(t%W-mx)**2+(((t/W)|0)-my)**2;if(d<bd){bd=d;best=t}});   // Feld des Dings, das der Mitte am nächsten liegt
    label(g,DING_SCHILD[id],best%W+0.5,((best/W)|0)+0.5)}}

// ---------- Dinge ----------

// Autos und Lastwagen
donut.neuesDing({id:'verkehr',name:'Autoverkehr',wirkung:{
  laerm:()=>S.K.loud,           // so viele Wohn-Felder sind laut
  schulweg:()=>-S.K.school,     // so viele Autos pro Stunde fahren an der Schule vorbei
}});

// Die Grundschule mit Schulweg und Zebrastreifen
donut.neuesDing({id:'schule',name:'Grundschule',wirkung:{schulweg:35}});
donut.neuesDing({id:'zebrastreifen',name:'Zebrastreifen',wirkung:{schulweg:35}});

// Die fünf Bauplätze – noch ohne eigene Wirkung.
// Beispiel für später: donut.ding('bruecke-E').setzeWirkung('natur', ()=>autoBruecke('E')?-40:0)
for(const s of SITES)donut.neuesDing({id:'bruecke-'+s.id,name:s.name,wirkung:{}});

// Wo die vorhandenen Dinge liegen
DING_FELDER.schule=felderVon('grundschule');
DING_FELDER.zebrastreifen=[feld(24,19),feld(19,21)];
for(const s of SITES)DING_FELDER['bruecke-'+s.id]=felderVon('bruecke'+s.id);
