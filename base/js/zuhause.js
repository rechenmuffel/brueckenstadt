// =====================================================================
// zuhause.js – „Hier wohne ich“: Das Kind tippt auf den Knopf und dann
// auf die Karte. Dort erscheint sein Zuhause.
//
// Für Bausteine:
//   S.zuhause            null oder {x, y, feld, strasse, ort}
//                        x, y = Feld des Hauses, feld = I(x, y),
//                        strasse = Straßenfeld davor (für route / bikeRoute), ort = Name aus ORTE
//   wohnortGewaehlt(z)   wird nach jeder Wahl aufgerufen (leer, zum Erweitern)
//   setzeZuhause(feld)   setzt das Zuhause selbst (z. B. für einen Start-Ort); auch setzeZuhause(x, y)
// Das Zuhause wird nicht gespeichert: Nach dem Neuladen ist es wieder weg.
// =====================================================================

// Auf diesen Gebieten kann man wohnen. Tippt man daneben, wird das nächste passende Feld genommen.
const WOHNEN_AUF=['res','old','village'];
S.zuhause=null;
let wohnortWaehlen=false;

function wohnortGewaehlt(z){}   // zum Erweitern in Bausteinen

function naechstesFeld(x,y,passt){   // sucht spiralförmig das nächste passende Feld (höchstens 6 Felder weit)
  for(let r=0;r<=6;r++){let best=null,bd=1e9;
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const nx=x+dx,ny=y+dy;if(!inb(nx,ny))continue;
      const d=dx*dx+dy*dy;if(d<bd&&passt(I(nx,ny))){bd=d;best=[nx,ny]}}
    if(best)return best}
  return null}

function setzeZuhause(a,b){   // ein Feld oder x, y
  const p=typeof b==='number'?{x:a,y:b}:xy(a);
  const f=naechstesFeld(p.x,p.y,t=>!road[t]&&WOHNEN_AUF.includes(ground[t]));if(!f)return false;
  const strassen=new Set([].concat(G.resW||[],G.resE||[],G.old||[],G.village||[]));
  const s=naechstesFeld(f[0],f[1],t=>strassen.has(t));
  S.zuhause={x:f[0],y:f[1],feld:I(f[0],f[1]),strasse:s?I(s[0],s[1]):null,ort:ortAn(f[0],f[1])};
  zeigeZuhause();wohnortGewaehlt(S.zuhause);return true}

// Markierung auf der Karte (liegt im #layer, wächst mit der Karte mit)
const zuhauseEl=document.createElement('div');zuhauseEl.className='zuhause';zuhauseEl.hidden=true;
zuhauseEl.innerHTML='<span class="zh-schild">🏠 Ich</span><span class="zh-punkt"></span>';
$('layer').appendChild(zuhauseEl);
function zeigeZuhause(){const z=S.zuhause;zuhauseEl.hidden=!z;if(!z)return;
  zuhauseEl.style.left=((z.x+0.5)/W*100)+'%';zuhauseEl.style.top=((z.y+0.5)/H*100)+'%'}

// Knopf oben rechts
const wohnKnopf=document.createElement('button');wohnKnopf.className='btn';wohnKnopf.id='wohnen';
wohnKnopf.textContent='🏠 Hier wohne ich';wohnKnopf.setAttribute('aria-pressed','false');
document.querySelector('.tools').prepend(wohnKnopf);
function wohnortModus(an){wohnortWaehlen=an;wohnKnopf.setAttribute('aria-pressed',an);$('mapwrap').classList.toggle('waehlen',an)}
wohnKnopf.onclick=e=>{e.stopPropagation();closePop();wohnortModus(!wohnortWaehlen)};

$('map').addEventListener('click',e=>{if(!wohnortWaehlen)return;
  const k=cssW/W,r=$('map').getBoundingClientRect();
  const x=Math.floor((e.clientX-r.left)/k),y=Math.floor((e.clientY-r.top)/k);
  if(inb(x,y)&&setzeZuhause(I(x,y)))wohnortModus(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')wohnortModus(false)});
