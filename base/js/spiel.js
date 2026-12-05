// =====================================================================
// spiel.js – Bedienung: Bauschilder A–E, Auswahl-Fenster, Brillen,
// Pause/Schneller und die Spielschleife. Startet auch den Donut.
// =====================================================================

// Welche Möglichkeiten die Kinder an jedem Bauplatz sehen.
// Mögliche Werte: 'none' (keine Brücke), 'car' (Autobrücke), 'bike' (Rad- und Fußbrücke),
// nur bei B: 'old' (so lassen), 'closed' (sperren), 'new' (abreißen, breit neu bauen).
const OPTIONEN={A:['none','car'],B:['old'],C:['none','car'],D:['none','car'],E:['none','car']};

// Brillen oben links auf der Karte. Möglich: 'traffic' (Stau) und 'noise' (Lärm).
const BRILLEN=[['traffic','Stau-Brille']];

const OPT_KID={none:['Keine Brücke',''],car:['Autobrücke','Für alle'],bike:['Rad- und Fußbrücke','Nur für Räder und Fußgänger'],
  old:['So lassen',''],closed:['Sperren',''],new:['Abreißen, neu bauen','Breit und modern']};
const BRILLE_SVG='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="14" r="3.5"/><circle cx="17" cy="14" r="3.5"/><path d="M10.5 14h3M3.5 13l1-5h2M20.5 13l-1-5h-2"/></svg>';

// ---------- Auswahl-Fenster an der Karte ----------
const pop=document.createElement('div');pop.className='pop';pop.hidden=true;$('mapwrap').appendChild(pop);
let popId=-1;
function closePop(){pop.hidden=true;popId=-1;document.querySelectorAll('.sign.open').forEach(s=>s.classList.remove('open'))}
function placePop(xT,yT){const k=cssW/(W*T);const pw=pop.offsetWidth,ph=pop.offsetHeight,hh=$('map').clientHeight;
  const cx=xT*T*k,cy=yT*T*k;let top=cy+14;if(top+ph>hh-8)top=cy-ph-24;pop.style.left=clamp(cx-pw/2,8,cssW-pw-8)+'px';pop.style.top=clamp(top,8,Math.max(8,hh-ph-8))+'px'}
function bridgeSvg(o){const deck={none:'',car:'#9aa0a6',bike:'#c09155',old:'#d9c29a',closed:'#d9c29a',new:'#9aa0a6'}[o];
  if(o==='none')return `<svg viewBox="0 0 46 26"><rect x="0" y="15" width="46" height="11" rx="3" fill="#7cc4ea"/><path d="M4 20q4-3 8 0t8 0 8 0 8 0 8 0" stroke="#fff" fill="none" stroke-width="1.3"/></svg>`;
  const arches=o==='old'||o==='closed'?`<path d="M3 12h40v10h-5q-5-9-10 0h-6q-5-9-10 0H3z" fill="${deck}" stroke="${INK}" stroke-width="1.2"/>`:o==='bike'?`<path d="M3 13 Q23 3 43 13 v3 Q23 6 3 16z" fill="${deck}" stroke="${INK}" stroke-width="1.2"/>`:`<rect x="3" y="10" width="40" height="5" fill="${deck}" stroke="${INK}" stroke-width="1.2"/><rect x="12" y="15" width="4" height="8" fill="${deck}" stroke="${INK}"/><rect x="30" y="15" width="4" height="8" fill="${deck}" stroke="${INK}"/>`;
  const x=o==='closed'?`<path d="M17 4l12 12M29 4L17 16" stroke="#d4553d" stroke-width="3" stroke-linecap="round"/>`:'';
  const w=o==='new'?`<rect x="1" y="8" width="44" height="8" fill="${deck}" stroke="${INK}" stroke-width="1.2"/>`:'';
  return `<svg viewBox="0 0 46 26"><rect x="0" y="17" width="46" height="9" rx="3" fill="#7cc4ea"/>${w}${arches}${x}</svg>`}
function openSite(i){const s=SITES[i];popId=i;const opts=OPTIONEN[s.id]||[];
  pop.innerHTML=`<button class="x" aria-label="Schließen">×</button><h3>${s.id} · ${s.name}</h3><p>${s.text}</p><div class="note" style="margin:-4px 0 8px">Fluss: ${s.width} m breit</div><div class="choices">`+
    opts.map(o=>`<button data-site="${s.id}" data-opt="${o}" aria-pressed="${S.cfg[s.id]===o}">${bridgeSvg(o)}<span>${OPT_KID[o][0]}${OPT_KID[o][1]?`<small>${OPT_KID[o][1]}</small>`:''}</span></button>`).join('')+'</div>';
  pop.hidden=false;placePop((s.L+s.R+1)/2,s.y+0.6);
  document.querySelectorAll('.sign').forEach(e=>e.classList.toggle('open',e.dataset.i==i))}
pop.addEventListener('click',e=>{if(e.target.closest('.x'))closePop()});
$('map').addEventListener('click',()=>closePop());
document.addEventListener('click',e=>{const b=e.target.closest('[data-site][data-opt]');if(b)setOpt(b.dataset.site,b.dataset.opt)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePop()});
function nachGroesse(){if(popId>=0)openSite(popId)}   // wird von resize() aufgerufen

// Bauen: Wege neu suchen, Zeit 2 Stunden vorspulen, damit sich der Verkehr sofort einpendelt
function setOpt(id,o){
  if(S.cfg[id]!==o){S.cfg[id]=o;rerouteAll();simulate(240);drawBG();computeMetrics();takt.springen(240)}
  closePop();renderSigns();renderAlert()}

function renderSigns(){const L=$('layer');
  SITES.forEach((s,i)=>{let el=$('sign-'+s.id);const st=S.cfg[s.id];
    if(!el){el=document.createElement('button');el.className='sign';el.id='sign-'+s.id;el.dataset.i=i;el.innerHTML='<span class="board"></span><span class="post"></span>';L.appendChild(el);
      el.addEventListener('click',ev=>{ev.stopPropagation();if(popId===i)closePop();else openSite(i)})}
    const built=st!=='none';el.classList.toggle('built',built);el.classList.toggle('new',!built);
    el.style.left=((s.L+s.R+1)/2/W*100)+'%';el.style.top=((s.y-(built?(s.id==='B'&&st!=='new'?1.6:0.6):0.15))/H*100)+'%';
    el.querySelector('.board').textContent=s.id;el.setAttribute('aria-label',`Bauplatz ${s.id}, ${s.name}: ${built?OPT_KID[st][0]:'noch keine Brücke'}`)})}

// Meldung oben auf der Karte. Ein Fehler im Baustein der Kinder (gesetzt von start.js) bleibt stehen, bis man ihn antippt.
// Hinweis aus einem Baustein (z. B. „Diese Art gibt es nicht: lkw“). Bleibt stehen, bis man ihn antippt.
function zeigeHinweis(text){const al=$('alert');al.dataset.hinweis='⚠️ '+text;renderAlert()}
$('alert').addEventListener('click',()=>{delete $('alert').dataset.hinweis});
function renderAlert(){const al=$('alert');if(al.dataset.fehler){al.hidden=false;al.textContent=al.dataset.fehler;return}
  if(al.dataset.hinweis){al.hidden=false;al.textContent=al.dataset.hinweis;return}if(S.K.unreach>3){al.hidden=false;al.textContent='Achtung: Viele kommen nicht mehr über den Fluss!'}else al.hidden=true}

// ---------- Brillen ----------
function renderGlasses(){
  $('glasses').innerHTML=BRILLEN.map(([v,l])=>`<button class="btn" data-view="${v}" aria-pressed="${VIEW.mode===v}">${BRILLE_SVG}${l}</button>`).join('');updateLegend()}
$('glasses').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(!b)return;VIEW.mode=VIEW.mode===b.dataset.view?'map':b.dataset.view;renderGlasses()});
function updateLegend(){const l=$('legend');
  if(VIEW.mode==='traffic'){l.hidden=false;l.innerHTML='<span><i style="background:#4cc27a"></i>frei</span><span><i style="background:#f2c230"></i>voll</span><span><i style="background:#e0352b"></i>Stau</span>'}
  else if(VIEW.mode==='noise'){l.hidden=false;l.innerHTML='<span><i style="background:rgba(240,150,40,.7)"></i>etwas laut</span><span><i style="background:rgba(214,40,40,.8)"></i>sehr laut</span>'}
  else l.hidden=true}

// ---------- Knöpfe oben ----------
$('pause').onclick=()=>{VIEW.paused=!VIEW.paused;$('pause').textContent=VIEW.paused?'Weiter':'Pause'};
$('fast').onclick=()=>{VIEW.speed=VIEW.speed===1?3:1;$('fast').setAttribute('aria-pressed',VIEW.speed>1)};
// Vollbild (nur wenn der Browser es erlaubt)
const mw=$('mapwrap');
if(mw.requestFullscreen&&document.fullscreenEnabled!==false){$('full').hidden=false;
  $('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else mw.requestFullscreen().catch(()=>{})};
  document.addEventListener('fullscreenchange',()=>$('full').setAttribute('aria-pressed',!!document.fullscreenElement))}

// ---------- Donut ----------
const takt=donutStarten($('mapwrap'));   // schritt(dt) nach jedem Simulationsschritt, springen(sek) nach Zeitsprüngen

// ---------- Spielschleife ----------
let lastT=performance.now(),acc=0,lastUI=0;
function frame(now){const dt=Math.min(0.1,(now-lastT)/1000);lastT=now;
  if(!VIEW.paused){acc+=dt*VIEW.speed;let n=0;while(acc>=DT&&n<12){step(DT);acc-=DT;n++}if(n>=12)acc=0;
    if(n)takt.schritt(n*DT)}
  draw(now/1000);
  if(now-lastUI>500){renderAlert();lastUI=now}
  requestAnimationFrame(frame)}

// Start: wird von js/start.js aufgerufen, wenn alle Dateien (auch dinge.js) geladen sind
function spielStarten(){
  simulate(300);computeMetrics();takt.springen(300);
  new ResizeObserver(()=>resize()).observe($('mapwrap'));
  resize();renderGlasses();renderSigns();renderAlert();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>drawBG());
  requestAnimationFrame(frame);
}
