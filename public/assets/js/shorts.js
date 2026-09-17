/* Page Shorts — globe de vidéos.
   Des écrans rectangulaires sont posés, tangents, sur une sphère invisible.
   Le globe tourne lentement tout seul ; on peut le saisir à la souris ou au
   doigt pour l'explorer (avec inertie). Clic sur un écran -> il « vole » au
   centre et lit la vidéo. */
(function () {
  'use strict';

  var stage = document.getElementById('globe-stage');
  var globe = document.getElementById('globe');
  var backdrop = document.getElementById('shorts-backdrop');
  var overlay = document.getElementById('shorts-overlay');
  var overlayScreen = overlay.querySelector('.overlay-screen');
  var closeBtn = document.getElementById('shorts-close');

  var content = null;
  var items = [];          // vidéos affichables (au plus Site.GLOBE_MAX)
  var tiles = [];          // { el, lat, lon, item, cl, sl, cp, sp }
  var ratio = 9 / 16;      // largeur / hauteur d'un écran
  var angH = 0.42;         // hauteur angulaire d'un écran (radians)
  var R = 300;             // rayon du globe en px

  var rot = { x: -14, y: 0 };   // orientation du globe (degrés)
  var vel = { x: 0, y: 0 };     // inertie après relâchement (deg/ms)
  var AUTO = 360 / 75000;       // rotation automatique : un tour en 75 s
  var TILT_MAX = 78;            // on ne bascule jamais le globe cul par-dessus tête
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var drag = null;         // { id, x, y, hist: [{t, rx, ry}] }
  var moved = false;       // le geste en cours est un glisser, pas un clic
  var paused = false;      // lecteur ouvert : le globe s'immobilise
  var lastFrame = 0;

  var sel = null;
  var closing = false;
  var srcNode = null;

  /* ---------- Répartition des écrans sur la sphère ---------- */
  // Anneaux de latitude régulièrement espacés ; chaque anneau reçoit autant
  // d'écrans que sa circonférence le permet, plus une calotte à chaque pôle
  // quand il reste de la place. `a` est la hauteur angulaire d'un écran.
  function rings(a) {
    var aw = a * ratio;
    var step = a * 1.28;             // écart entre deux anneaux
    var latMax = Math.PI / 2 - a * 0.8;
    var m = Math.floor(2 * latMax / step) + 1;
    var out = [];
    for (var k = 0; k < m; k++) {
      var lat = (k - (m - 1) / 2) * step;
      out.push({ lat: lat, n: Math.max(1, Math.floor(2 * Math.PI * Math.cos(lat) / (aw * 1.3))) });
    }
    var top = (m - 1) / 2 * step;
    if (Math.PI / 2 - top > step * 0.75) {
      out.push({ lat: Math.PI / 2, n: 1 });
      out.push({ lat: -Math.PI / 2, n: 1 });
    }
    return out;
  }
  function capacity(list) {
    var s = 0;
    for (var i = 0; i < list.length; i++) s += list[i].n;
    return s;
  }

  // Taille d'écran de référence : une cinquantaine d'écrans en vertical
  // (4 anneaux + 2 calottes, 48 places), une trentaine en horizontal (plus
  // larges : 6 anneaux + 2 calottes, 34 places). Peu de faces, donc une sphère
  // qui se lit bien et des vignettes grandes. Sur un petit écran le globe est
  // petit : des écrans un peu plus grands (× 1.1) restent lisibles et
  // cliquables. Pas davantage : au-delà de 0.5775 rad le globe vertical perd
  // son quatrième anneau et se lit comme un tonneau, et en 16:9 il ne
  // resterait qu'une vingtaine d'écrans clairsemés (40 et 30 places à × 1.1).
  function maxAngle() {
    var a = ratio > 1 ? 0.34 : 0.52;
    return R < 220 ? a * 1.1 : a;
  }

  // Taille d'écran : la plus grande (bornée) telle que le globe compte au
  // moins une place par vidéo. En dessous de cette capacité, les vidéos sont
  // répétées pour que le globe reste plein ; au-delà, les écrans rétrécissent.
  // A_MIN offre plus de 120 places quel que soit le format : Site.GLOBE_MAX
  // vidéos distinctes y tiennent toujours.
  function chooseLayout(count) {
    var A_MAX = maxAngle(), A_MIN = 0.18;
    var list = null;
    for (var a = A_MAX; a >= A_MIN - 1e-9; a -= 0.005) {
      angH = a;
      list = rings(a);
      if (capacity(list) >= count) break;
    }
    return list;
  }

  // Ordre des places : anneau le plus proche de l'équateur d'abord (côté nord
  // à égalité), puis en s'éloignant vers les pôles, chaque anneau parcouru en
  // longitude croissante depuis l'avant. La première vidéo de l'admin est
  // donc face au visiteur à l'ouverture.
  function slots(list) {
    var eq = list.slice().sort(function (p, q) {
      return (Math.abs(p.lat) - Math.abs(q.lat)) || (q.lat - p.lat);
    });
    var out = [];
    eq.forEach(function (ring, k) {
      var offset = (k % 2) * Math.PI / ring.n + k * 0.37;
      for (var j = 0; j < ring.n; j++) {
        var lon = offset + (j / ring.n) * 2 * Math.PI;
        out.push({
          lat: ring.lat, lon: lon,
          x: Math.cos(ring.lat) * Math.sin(lon), y: Math.sin(ring.lat), z: Math.cos(ring.lat) * Math.cos(lon),
        });
      }
    });
    return out;
  }

  // Vidéo posée sur chaque place. Quand il y a moins de vidéos que de places,
  // chacune revient plusieurs fois : on choisit, place après place, la vidéo la
  // moins utilisée qui n'est pas déjà sur une place voisine — deux exemplaires
  // d'une même vidéo ne se retrouvent donc jamais côte à côte (sauf s'il y a
  // trop peu de vidéos pour l'éviter). Déterministe : même globe à chaque visite.
  function assign(places, n) {
    var counts = [], i;
    for (i = 0; i < n; i++) counts.push(0);
    var out = [];
    var wideDot = Math.cos(angH * 1.55);   // voisinage large : une case et demie
    var tightDot = Math.cos(angH * 1.0);   // voisinage strict : la case d'à côté
    places.forEach(function (p, s) {
      var wide = {}, tight = {};
      for (var q = 0; q < s; q++) {
        var o = places[q];
        var dot = o.x * p.x + o.y * p.y + o.z * p.z;
        if (dot > wideDot) wide[out[q]] = 1;
        if (dot > tightDot) tight[out[q]] = 1;
      }
      var order = [];
      for (i = 0; i < n; i++) order.push(i);
      order.sort(function (a, b) {
        return (counts[a] - counts[b]) || (Site.seeded(s * 53 + a) - Site.seeded(s * 53 + b));
      });
      var pick = -1;
      if (s === 0) pick = 0;
      for (i = 0; i < order.length && pick < 0; i++) if (!wide[order[i]]) pick = order[i];
      for (i = 0; i < order.length && pick < 0; i++) if (!tight[order[i]]) pick = order[i];
      if (pick < 0) pick = order[0];
      counts[pick]++;
      out.push(pick);
    });
    return out;
  }

  /* ---------- Construction ---------- */
  function build(json) {
    content = json;
    var shorts = json.shorts || {};
    ratio = shorts.ratio === 'landscape' ? 16 / 9 : 9 / 16;
    items = (shorts.items || []).filter(function (s) { return s.title || s.url; }).slice(0, Site.GLOBE_MAX);
    globe.innerHTML = '';
    tiles = [];
    stage.classList.toggle('empty', !items.length);

    if (!items.length) {
      var empty = document.createElement('p');
      empty.className = 'about-placeholder';
      empty.setAttribute('data-i18n', 'player.soon');
      empty.textContent = Site.t('player.soon');
      stage.appendChild(empty);
      return;
    }

    Site.ensureFonts(items.map(function (s) { return s.font; }), json);

    measure();
    var places = slots(chooseLayout(items.length));
    var picks = assign(places, items.length);
    places.forEach(function (p, s) {
      var idx = picks[s];
      var item = items[idx];
      var el = document.createElement('div');
      el.className = 'tile';
      el.setAttribute('data-item', String(idx));
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '-1');
      el.setAttribute('aria-label', Site.tr(item, 'title'));
      var inner = document.createElement('div');
      inner.className = 'tile-inner';
      var thumb = Site.thumbNode(item, json);
      // Titre révélé au survol quand une image couvre l'écran (sans image, la
      // carte colorée l'affiche déjà en grand : le CSS masque alors l'étiquette).
      var label = document.createElement('div');
      label.className = 'tile-label';
      label.style.fontFamily = Site.fontStack(item.font, json);
      fillLabel(label, item);
      thumb.appendChild(label);
      inner.appendChild(thumb);
      el.appendChild(inner);
      el.addEventListener('click', function () { if (!moved) open(idx, el); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(idx, el); } });
      globe.appendChild(el);
      tiles.push({
        el: el, item: item, lat: p.lat, lon: p.lon,
        cl: Math.cos(p.lon), sl: Math.sin(p.lon), cp: Math.cos(p.lat), sp: Math.sin(p.lat),
      });
    });
    size();
  }

  // Étiquette de survol : titre, puis la fonction sur sa ligne (dans la
  // langue du site). Réécrite en place au changement de langue.
  function fillLabel(label, item) {
    label.textContent = Site.tr(item, 'title');
    var role = Site.tr(item, 'role');
    if (role) {
      var roleLine = document.createElement('span');
      roleLine.className = 'tile-role';
      roleLine.textContent = role;
      label.appendChild(roleLine);
    }
  }

  // Étiquette de fonction à cheval sur le bas du lecteur, inclinée comme sur
  // les autres pages (sens et position tirés au sort, stables par vidéo).
  // Retirée s'il n'y a pas de fonction dans la langue du site.
  function setOverlayRole(item, i) {
    var oldRole = overlay.querySelector('.overlay-role');
    if (oldRole) oldRole.parentNode.removeChild(oldRole);
    var role = Site.tr(item, 'role');
    if (!role) return;
    var roleTag = document.createElement('p');
    roleTag.className = 'overlay-role';
    roleTag.textContent = role;
    roleTag.style.background = item.bg || '#1C2440';
    roleTag.style.color = item.text || '#fff';
    roleTag.style.fontFamily = Site.fontStack(item.font, content);
    var sens = Site.seeded(i * 53 + 11) > 0.5 ? 1 : -1;
    roleTag.style.left = (30 + Site.seeded(i * 97 + 3) * 40).toFixed(1) + '%';
    roleTag.style.transform = 'translate(-50%, 50%) rotate(' + (sens * 10) + 'deg)';
    overlay.appendChild(roleTag);
  }

  // Changement de langue : titres (carte colorée, étiquette de survol,
  // aria-label) de tous les écrans et, si le lecteur est ouvert, son titre et
  // son étiquette de fonction — en place : le globe continue de tourner, la
  // vidéo de jouer.
  function retranslate() {
    for (var k = 0; k < tiles.length; k++) {
      var t = tiles[k];
      var title = Site.tr(t.item, 'title');
      t.el.setAttribute('aria-label', title);
      var card = t.el.querySelector('.thumb-card');
      if (card) {
        card.textContent = title;
        card.style.fontSize = Site.titleSize(title) + 'cqw';
      }
      var label = t.el.querySelector('.tile-label');
      if (label) fillLabel(label, t.item);
    }
    if (sel === null || !items[sel]) return;
    var item = items[sel];
    var big = overlayScreen.querySelector('.overlay-title');
    if (big) {
      big.textContent = Site.tr(item, 'title');
      big.style.fontSize = Site.titleSize(Site.tr(item, 'title')) + 'cqw';
    }
    setOverlayRole(item, sel);
  }
  document.addEventListener('cc:lang', retranslate);

  // Rayon du globe : il occupe la zone sous le header.
  function measure() {
    var r = stage.getBoundingClientRect();
    R = Math.max(90, Math.min(r.width * 0.45, r.height * 0.43));
  }

  // Taille et position des écrans en pixels, recalculées à chaque redimensionnement.
  function size() {
    measure();
    stage.style.perspective = Math.round(R * 3.4) + 'px';
    // 10 % de marge par rapport à la place angulaire : deux écrans voisins,
    // plans tangents à la sphère, se chevauchaient sinon par les coins.
    var h = 2 * R * Math.sin(angH / 2) * 0.9;
    var w = h * ratio;
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      t.el.style.width = w.toFixed(1) + 'px';
      t.el.style.height = h.toFixed(1) + 'px';
      t.el.style.left = (-w / 2).toFixed(1) + 'px';
      t.el.style.top = (-h / 2).toFixed(1) + 'px';
      t.el.style.transform = 'rotateY(' + (t.lon * 180 / Math.PI).toFixed(2) + 'deg) rotateX(' +
        (t.lat * 180 / Math.PI).toFixed(2) + 'deg) translateZ(' + R.toFixed(1) + 'px)';
    }
  }

  /* ---------- Animation ---------- */
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // Marque les écrans tournés vers le visiteur : seuls eux sont cliquables
  // (la face arrière est masquée par le CSS, mais pas pour le pointeur).
  function updateFacing() {
    var rx = rot.x * Math.PI / 180, ry = rot.y * Math.PI / 180;
    var cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      // normale de l'écran dans le repère du globe, puis rotation du globe
      var nx = t.cp * t.sl, ny = -t.sp, nz = t.cp * t.cl;
      var z1 = -nx * sy + nz * cy;
      var z2 = ny * sx + z1 * cx;
      var front = z2 > 0.04;
      if (front !== t.front) {
        t.front = front;
        t.el.classList.toggle('front', front);
        t.el.setAttribute('tabindex', front ? '0' : '-1');
      }
    }
  }

  function apply() {
    rot.x = clamp(rot.x, -TILT_MAX, TILT_MAX);
    globe.style.transform = 'rotateX(' + rot.x.toFixed(3) + 'deg) rotateY(' + rot.y.toFixed(3) + 'deg)';
    updateFacing();
  }

  function frame(now) {
    var dt = lastFrame ? Math.min(now - lastFrame, 60) : 16;
    lastFrame = now;
    if (!drag && !paused) {
      var moving = false;
      if (!reduceMotion) { rot.y += AUTO * dt; moving = true; }
      if (vel.x || vel.y) {
        rot.x += vel.x * dt;
        rot.y += vel.y * dt;
        var decay = Math.exp(-dt / 320);
        vel.x *= decay;
        vel.y *= decay;
        if (Math.abs(vel.x) < 2e-4) vel.x = 0;
        if (Math.abs(vel.y) < 2e-4) vel.y = 0;
        moving = true;
      }
      if (moving) apply();
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Glisser pour explorer ---------- */
  function degPerPx() { return 80 / R; }   // traverser le globe = un demi-tour environ

  stage.addEventListener('pointerdown', function (e) {
    if (sel !== null || closing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY,
      hist: [{ t: performance.now(), rx: rot.x, ry: rot.y }],
    };
    moved = false;
    vel.x = 0;
    vel.y = 0;
    stage.classList.add('grabbing');
  });

  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    var k = degPerPx();
    rot.y += dx * k;
    rot.x -= dy * k;
    apply();
    if (!moved && Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 6) moved = true;
    var now = performance.now();
    drag.hist.push({ t: now, rx: rot.x, ry: rot.y });
    while (drag.hist.length > 2 && now - drag.hist[1].t > 90) drag.hist.shift();
    e.preventDefault();
  });

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var now = performance.now();
    var first = drag.hist[0], last = drag.hist[drag.hist.length - 1];
    var dt = Math.max(1, last.t - first.t);
    if (moved && now - last.t < 80) {
      var MAXV = 0.9;
      vel.x = clamp((last.rx - first.rx) / dt, -MAXV, MAXV);
      vel.y = clamp((last.ry - first.ry) / dt, -MAXV, MAXV);
    }
    drag = null;
    stage.classList.remove('grabbing');
    // Le clic qui suit un glisser ne doit pas ouvrir d'écran.
    if (moved) setTimeout(function () { moved = false; }, 0);
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  /* ---------- Lecteur ---------- */
  // Fin de transition fiable (filet de sécurité inclus) : helper partagé avec
  // l'étagère de la page Brand.
  var afterTransition = Site.afterTransition;

  // Dimensions du lecteur : téléphone 9:19.5 pour les écrans verticaux,
  // rectangle 16:9 pour les horizontaux.
  function playerBox() {
    var vh = window.innerHeight, vw = window.innerWidth;
    var fw, fh;
    if (ratio > 1) {
      fw = Math.min(vw * 0.86, 1100);
      fh = fw * 9 / 16;
      if (fh > vh * 0.78) { fh = vh * 0.78; fw = fh * 16 / 9; }
    } else {
      fh = Math.min(vh * 0.84, 760);
      fw = fh * 9 / 19.5;
      if (fw > vw * 0.92) { fw = vw * 0.92; fh = fw * 19.5 / 9; }
    }
    return { w: fw, h: fh, x: (vw - fw) / 2, y: (vh - fh) / 2 };
  }

  function open(i, tileEl) {
    if (sel !== null || closing) return;
    sel = i;
    srcNode = tileEl;
    paused = true;
    vel.x = 0;
    vel.y = 0;

    var r = tileEl.getBoundingClientRect();
    var vh = window.innerHeight, vw = window.innerWidth;
    var box = playerBox();
    var k = Math.max(0.05, r.height / box.h);
    var dx = (r.left + r.width / 2) - vw / 2;
    var dy = (r.top + r.height / 2) - vh / 2;

    tileEl.style.transition = 'opacity .25s ease';
    tileEl.style.opacity = '0';
    tileEl.style.pointerEvents = 'none';

    var item = items[i];
    Site.track('short:' + (item.title || item.title_en || 'Short ' + (i + 1)));
    overlay.classList.toggle('landscape', ratio > 1);
    overlayScreen.style.background = item.url ? '#000' : (item.bg || '#1C2440');
    overlayScreen.innerHTML = ratio > 1 ? '' : '<div class="phone-notch"></div>';
    if (item.url) {
      overlayScreen.appendChild(Site.playerNode(item.url));
    } else {
      var title = document.createElement('div');
      title.className = 'overlay-title';
      title.textContent = Site.tr(item, 'title');
      title.style.color = item.text || '#fff';
      title.style.fontFamily = Site.fontStack(item.font, content);
      title.style.fontSize = Site.titleSize(Site.tr(item, 'title')) + 'cqw';
      overlayScreen.appendChild(title);
      var soon = document.createElement('div');
      soon.className = 'player-placeholder';
      soon.setAttribute('data-i18n', 'player.soon');
      soon.textContent = Site.t('player.soon');
      soon.style.color = item.text || '#fff';
      overlayScreen.appendChild(soon);
    }

    setOverlayRole(item, i);

    overlay.style.left = box.x + 'px';
    overlay.style.top = box.y + 'px';
    overlay.style.width = box.w + 'px';
    overlay.style.height = box.h + 'px';
    overlay.style.transition = 'none';
    overlay.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')';
    overlay.classList.add('open');

    void overlay.offsetWidth; // force le calcul du style de départ
    overlay.style.transition = 'transform 0.62s cubic-bezier(0.22, 0.9, 0.24, 1)';
    overlay.style.transform = 'none';
    backdrop.classList.add('on');
    closeBtn.classList.add('on');
  }

  function close() {
    // Fermable même pendant l'animation d'ouverture : ignorer le clic donnerait
    // l'impression que le bouton ne répond pas.
    if (sel === null || closing) return;
    closing = true;
    var tileEl = srcNode;
    var r = tileEl.getBoundingClientRect();
    var vh = window.innerHeight, vw = window.innerWidth;
    var fh = parseFloat(overlay.style.height);
    var k = Math.max(0.05, r.height / fh);
    var dx = (r.left + r.width / 2) - vw / 2;
    var dy = (r.top + r.height / 2) - vh / 2;

    overlay.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')';
    backdrop.classList.remove('on');
    closeBtn.classList.remove('on');

    afterTransition(overlay, 'transform', function () {
      overlay.classList.remove('open');
      overlayScreen.innerHTML = ''; // coupe la lecture de la vidéo
      if (tileEl) {
        tileEl.style.opacity = '';
        tileEl.style.pointerEvents = '';
      }
      sel = null;
      srcNode = null;
      closing = false;
      paused = false;
    }, 900);
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (sel !== null || closing || !content) return;
      var before = maxAngle();
      measure();
      // Passage petit écran <-> grand écran : la répartition change, on reconstruit.
      if (maxAngle() !== before) { build(content); apply(); } else size();
    }, 120);
  });

  backdrop.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  window.addEventListener('DOMContentLoaded', function () {
    Site.mountChrome('shorts');
    Site.loadContent().then(function (json) {
      build(json);
      apply();
      requestAnimationFrame(frame);
      var params = new URLSearchParams(location.search);
      if (params.has('open')) {
        var idx = parseInt(params.get('open'), 10);
        var tile = globe.querySelector('.tile[data-item="' + idx + '"]');
        if (!isNaN(idx) && tile) open(idx, tile);
      }
    });
  });
})();
