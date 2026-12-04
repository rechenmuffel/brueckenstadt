// =====================================================================
// start.js – bindet die ganze Brückenstadt mit EINER Zeile in eine Seite ein.
//
//   <script src="https://rechenmuffel.github.io/brueckenstadt/base/js/start.js"></script>
//   <script>
//     stadtFertig(function () {
//       // Zusatzcode, z. B. donut.neuesDing({...})
//     });
//   </script>
//
// Was diese Datei macht:
//   1. Sie findet ihre eigene Adresse heraus und lädt alles andere relativ dazu
//      (funktioniert auch, wenn die Seite auf einer anderen Domain liegt).
//   2. Sie setzt bei Bedarf ein meta viewport und bindet Schriften und css/stadt.css ein.
//   3. Sie baut das HTML-Gerüst der Stadt in den body, falls es noch nicht da ist.
//   4. Sie lädt die Skripte nacheinander: donut → stadt → zeichnen → spiel → dinge.
//   5. Sie startet das Spiel und ruft danach alle stadtFertig-Funktionen auf (in Aufruf-Reihenfolge).
//   6. Fehler im Zusatzcode werden abgefangen und kindgerecht angezeigt; die Stadt läuft weiter.
//   7. Kann eine Datei nicht geladen werden, erscheint eine verständliche Meldung.
// Hinweis: Umlaute in Texten stehen als \u-Code (z. B. \u00fc = ü), damit sie auf jeder Seite richtig erscheinen.
// =====================================================================
(function () {
  'use strict';
  if (window.stadtFertig) return;   // schon einmal eingebunden

  // ---------- 1. Eigene Adresse ----------
  var selbst = document.currentScript && document.currentScript.src;
  if (!selbst) {   // Notl\u00f6sung, falls currentScript fehlt
    var alle = document.getElementsByTagName('script');
    for (var i = alle.length - 1; i >= 0; i--) if (/\/js\/start\.js(\?|#|$)/.test(alle[i].src)) { selbst = alle[i].src; break; }
  }
  var BASIS = new URL('../', selbst || location.href).href;   // Ordner \u00fcber js/
  var adresse = function (pfad) { return new URL(pfad, BASIS).href; };

  var SKRIPTE = ['js/donut.js', 'js/stadt.js', 'js/zeichnen.js', 'js/spiel.js', 'js/dinge.js'];
  var FEHLER_BAUSTEIN = 'Hoppla, in deinem Baustein ist ein Fehler.';

  // ---------- Warteschlange für stadtFertig ----------
  var fertig = false, warteschlange = [];
  function zeigeBausteinFehler(fehler) {
    console.error('[Br\u00fcckenstadt] Fehler im Baustein:', fehler);
    var al = document.getElementById('alert');
    if (!al) return;
    al.dataset.fehler = FEHLER_BAUSTEIN;     // spiel.js l\u00e4sst die Meldung dann stehen
    al.textContent = FEHLER_BAUSTEIN;
    al.title = 'Antippen zum Schlie\u00dfen';
    al.hidden = false;
  }
  function ausfuehren(fn) {
    try { fn(); } catch (e) { zeigeBausteinFehler(e); }
  }
  window.stadtFertig = function (fn) {
    if (typeof fn !== 'function') { zeigeBausteinFehler(new TypeError('stadtFertig braucht eine Funktion.')); return; }
    if (fertig) ausfuehren(fn); else warteschlange.push(fn);
  };

  // Tippfehler im Baustein der Seite selbst (z. B. vergessene Klammer) ebenfalls melden.
  // Fehler aus den Dateien der Stadt (andere Adresse) werden hier nicht als Baustein-Fehler gezählt.
  window.addEventListener('error', function (e) {
    var seite = location.href.split('#')[0];
    if (e.filename && e.filename.split('#')[0] === seite) zeigeBausteinFehler(e.error || e.message);
  });

  // ---------- 7. Lade-Fehler anzeigen (eigenes Kästchen, klappt auch ohne CSS) ----------
  function zeigeLadefehler(datei) {
    var text = 'Die Br\u00fcckenstadt konnte nicht geladen werden (' + datei + ' fehlt). ' +
               'Bitte pr\u00fcft die Internetverbindung und ladet die Seite neu.';
    console.error('[Br\u00fcckenstadt] ' + text + ' Adresse: ' + adresse(datei));
    var box = document.createElement('div');
    box.setAttribute('role', 'alert');
    box.textContent = text;
    box.style.cssText = 'position:fixed;left:50%;top:20px;transform:translateX(-50%);z-index:9999;max-width:min(560px,90vw);' +
      'background:#fff;color:#000;border:3px solid #d4553d;border-radius:14px;padding:12px 16px;' +
      'font:17px/1.4 "Andika","Segoe UI",system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    document.body.appendChild(box);
  }

  // ---------- 2. Kopf: viewport, Schriften, CSS ----------
  function kopf() {
    var h = document.head || document.documentElement;
    if (!document.documentElement.lang) document.documentElement.lang = 'de';
    if (!document.title) document.title = 'Br\u00fcckenstadt';
    if (!document.querySelector('meta[name="viewport"]')) {
      var m = document.createElement('meta');
      m.name = 'viewport'; m.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
      h.appendChild(m);
    }
    function link(rel, href, extra) {
      var l = document.createElement('link'); l.rel = rel; l.href = href;
      if (extra) l.crossOrigin = 'anonymous';
      h.appendChild(l); return l;
    }
    link('preconnect', 'https://fonts.googleapis.com');
    link('preconnect', 'https://fonts.gstatic.com', true);
    link('stylesheet', 'https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Fredoka:wght@500;600;700&display=swap');
    return new Promise(function (fertigCss) {
      var css = link('stylesheet', adresse('css/stadt.css'));
      css.onload = function () { fertigCss(); };
      css.onerror = function () { zeigeLadefehler('css/stadt.css'); fertigCss(); };
    });
  }

  // ---------- 3. HTML-Gerüst ----------
  var GERUEST =
    '<div class="mapwrap" id="mapwrap">' +
      '<canvas id="map" aria-label="Karte von Br\u00fcckenstadt mit Fluss, Stra\u00dfen und fahrenden Autos"></canvas>' +
      '<div id="layer"></div>' +
      '<div class="topbar">' +
        '<div class="left">' +
          '<div class="brand">' +
            '<svg viewBox="0 0 58 36" aria-hidden="true">' +
              '<rect x="0" y="22" width="58" height="14" rx="5" fill="#7cc4ea"/>' +
              '<path d="M3 13 H55 V24 H48 Q41 12 34 24 H24 Q17 12 10 24 H3Z" fill="#d9c29a" stroke="#4b4038" stroke-width="1.6" stroke-linejoin="round"/>' +
              '<rect x="2" y="9" width="54" height="5" rx="2" fill="#b49a70" stroke="#4b4038" stroke-width="1.6"/>' +
              '<circle cx="12" cy="5" r="2.4" fill="#ffc93c" stroke="#4b4038" stroke-width="1.3"/><circle cx="46" cy="5" r="2.4" fill="#ffc93c" stroke="#4b4038" stroke-width="1.3"/>' +
            '</svg>' +
            '<h1>Br\u00fcckenstadt</h1>' +
          '</div>' +
          '<div class="glasses" id="glasses"></div>' +
        '</div>' +
        '<div class="tools">' +
          '<button class="btn" id="pause">Pause</button>' +
          '<button class="btn" id="fast" aria-pressed="false">Schneller</button>' +
          '<button class="btn" id="full" aria-pressed="false" hidden>Vollbild</button>' +
        '</div>' +
      '</div>' +
      '<div class="legend" id="legend" hidden></div>' +
      '<div class="alert" id="alert" hidden></div>' +
    '</div>';
  function geruest() {
    if (document.getElementById('mapwrap')) return;
    var main = document.createElement('main');
    main.className = 'app';
    main.innerHTML = GERUEST;
    document.body.insertBefore(main, document.body.firstChild);
  }

  // ---------- 4. Skripte nacheinander laden ----------
  function ladeSkript(datei) {
    return new Promise(function (ok, nein) {
      var s = document.createElement('script');
      s.src = adresse(datei);
      s.async = false;
      s.charset = 'utf-8';
      s.onload = function () { ok(); };
      s.onerror = function () { nein(datei); };
      document.body.appendChild(s);
    });
  }

  // ---------- Ablauf ----------
  function los() {
    var css = kopf();
    geruest();
    // Meldung im Kasten wegtippen
    var al = document.getElementById('alert');
    if (al) al.addEventListener('click', function () { delete al.dataset.fehler; al.hidden = true; });
    css.then(function () {
      return SKRIPTE.reduce(function (kette, datei) {
        return kette.then(function () { return ladeSkript(datei); });
      }, Promise.resolve());
    }).then(function () {
      window.spielStarten();          // aus spiel.js: Simulation einpendeln, Karte malen, Schleife starten
      fertig = true;
      var liste = warteschlange; warteschlange = [];
      liste.forEach(ausfuehren);
    }, function (datei) {
      zeigeLadefehler(datei);
    });
  }

  if (document.body) los();
  else document.addEventListener('DOMContentLoaded', los);
})();
