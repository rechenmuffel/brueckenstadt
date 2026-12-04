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
