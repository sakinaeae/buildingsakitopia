/* Page Brand content — étagère de livres.
   Un client = un livre debout sur une planche : son nom est composé
   verticalement sur la tranche (police, couleurs et matière du client). Au
   clic, le livre sort de l'étagère, pivote d'un quart de tour autour de son
   arête et vient se poser, couverture face au visiteur, au centre de la même
   planche ; la couverture porte le média du projet : une vidéo 16:9, une
   vidéo verticale 9:16 dans un cadre de téléphone, ou une galerie de photos.
   Ses voisins s'écartent, sa place reste visible en fantôme. Même mécanique
   de vol que le globe de la page Shorts : FLIP dans un calque fixe, fin de
   transition fiable via Site.afterTransition.
   Sur téléphone en portrait, les livres se répartissent sur plusieurs
   étagères superposées (mode « étages ») ; ailleurs une seule rangée, qui
   défile horizontalement quand elle déborde. */
(function () {
  'use strict';

  var ROLE_ANGLE = 10;     // inclinaison de l'étiquette de rôle (comme dividers.js)
  var GAP = 4;             // espace entre deux livres (gap du flex)
  var PERSPECTIVE = 1600;  // profondeur du vol 3D (px)
  var FADE_MEDIA = 120;    // fermeture : le média s'efface avant que la couverture ne pivote (ms)
  var EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
  var FINISHES = ['cuir', 'vernis', 'mat'];
  var MAX_PHOTOS = 30;
  // Étages (téléphone en portrait), mêmes valeurs que shelf.css : marge
  // latérale de la rangée, air au-dessus (soulèvement au survol) et au-dessous
  // (ombres) des livres, épaisseur de la planche, pied de page (dernière
  // planche → bas de l'écran, aide-mémoire compris).
  var TIER_PAD_X = 16, TIER_PAD_TOP = 16, TIER_PAD_BOTTOM = 22, BOARD_H = 8, TIER_FOOT = 64;
  // Étages : exactement PER_TIER livres par étage (le dernier peut en avoir
  // moins), épaisseurs mises à l'échelle pour remplir la largeur, bornées.
  var PER_TIER = 5, TIER_W_MIN = 40, TIER_W_MAX = 62;
  // Téléphones côte à côte : largeur minimale d'un téléphone (au-dessous la
  // rangée défile) et hauteur de la légende (16 px + 6 px d'écart, cf. shelf.css).
  var PHONE_MIN = 180, PHONE_CAP = 22;   // jamais plus épais que sur ordinateur
  // Taille d'un livre ← longueur du nom : ≤ LEN_SHORT caractères → bas et
  // épais, ≥ LEN_LONG → haut et fin, linéaire entre les deux. JITTER : part
  // de l'échelle (±3 %) laissée à un grain seedé pour éviter les jumeaux
  // parfaits ; deux longueurs voisines restent distantes de 0,94/14 > 2 × 0,03,
  // l'ordre (plus long → plus haut et plus fin) n'est donc jamais inversé.
  var LEN_SHORT = 6, LEN_LONG = 20, JITTER = 0.03;
  // Défilement fluide du texte : le temps que la position visée fasse foi.
  var TEXT_SETTLE = 500;
  // Même filtre que safeUrl côté serveur : un content.json retouché à la main
  // ne fait pas charger n'importe quoi dans une balise <img>.
  var PHOTO_URL = /^(https?:\/\/|\/?api\/cover\?|assets\/)/i;
  // Aide-mémoire du bas de page quand une galerie est affichée : les flèches
  // changent de photo (et font défiler le texte), plus de livre (common.js
  // n'a pas cette clé : le texte vit ici et suit la langue via cc:lang).
  var HINT_GALLERY = {
    en: '← → PHOTOS & TEXT · CLICK THE PHOTO FOR THE NEXT · ESC TO CLOSE',
    fr: '← → PHOTOS & TEXTE · CLIC SUR LA PHOTO POUR LA SUIVANTE · ÉCHAP POUR FERMER',
  };

  var page = document.body.getAttribute('data-shelf-page') || 'brand';
  var stage = document.getElementById('shelf-stage');
  var scroll = document.getElementById('shelf-scroll');
  var row = document.getElementById('shelf-row');
  var stageBoard = stage.querySelector('.shelf-board');   // planche unique du mode rangée
  var layer = document.getElementById('shelf-open');
  var closeBtn = document.getElementById('shelf-close');
  var hint = document.querySelector('.shorts-hint[data-i18n="shelf.hint"]');
  var main = stage.parentNode;   // <main class="shelf-page"> : porte .landscape et .tiers

  var content = null;
  var clients = [];
  var nodes = [];            // { el, body, title, client, t (échelle 0 court → 1 long), ideal, w, h, fs, lean (0 | 1 droite | -1 gauche), deg, tier }
  var tiers = [];            // étages : { el (null en mode rangée), row, board }
  var opened = null;         // index du livre ouvert
  var selectedProject = {};  // index client -> index projet
  var flying = false;        // vol d'ouverture ou de fermeture en cours
  var closing = false;
  var overflow = false;      // la rangée déborde : défilement horizontal
  var cur = null;            // livre ouvert : { i, client, projects, el, cover, player, wrap, tabs, text, desc, textNav, textUp, textDown, textAt, box, mode, gallery }
  var geo = null;            // géométrie de la scène (measure())
  var gen = 0;               // compteur de vols : une fin de vol périmée est ignorée
  var openedAt = 0;          // instant du dernier open() : garde contre le double-clic
  var lockedScroll = null;   // scrollLeft de la rangée, gelé tant qu'un livre est ouvert
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var mq = null;
  try { mq = window.matchMedia('(max-width: 860px)'); } catch (e) {}

  function isMobile() { return !!(mq && mq.matches); }
  function ms(d) { return (reduceMotion ? 1 : d) + 'ms'; }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function projectsOf(client) {
    var list = (client.projects || []).filter(function (p) { return p.title || p.url || p.role || photosOf(p).length; });
    return list.length ? list : [{ title: '', url: '', role: '' }];
  }
  // Matière du livre : celle de l'admin, sinon tirée au sort de façon stable
  // (même client, même matière à chaque visite) pour varier sur l'étagère.
  function finishOf(client, i) {
    if (FINISHES.indexOf(client.finish) !== -1) return client.finish;
    return FINISHES[Math.floor(Site.seeded(i * 19 + 7) * 3) % 3];
  }

  /* ---------- Média d'un projet ---------- */
  function photosOf(p) {
    return ((p && p.photos) || []).filter(function (u) { return typeof u === 'string' && PHOTO_URL.test(u.trim()); })
      .map(function (u) { return u.trim(); }).slice(0, MAX_PHOTOS);
  }
  // Vidéo verticale par nature : TikTok, Instagram, YouTube Shorts.
  function isPortraitUrl(url) {
    var info = Site.parseVideo(url);
    if (!info) return false;
    if (info.type === 'tiktok' || info.type === 'instagram') return true;
    return info.type === 'youtube' && /youtube\.com\/shorts\//i.test(url);
  }
  // Des photos → galerie ; sinon la vidéo, 9:16 si forcée ou reconnue, 16:9 sinon.
  function mediaMode(p) {
    if (photosOf(p).length) return 'gallery';
    if (p.format === 'portrait' || p.format === 'landscape') return p.format;
    return isPortraitUrl(p.url) ? 'portrait' : 'landscape';
  }
  // Éléments de la couverture : un onglet par projet, sauf les vidéos 9:16
  // d'un même client (au moins deux) qui sont réunies en un seul élément
  // « phones » — téléphones côte à côte, à la place de la première.
  // { p } pour un projet seul, { phones: [p, …] } pour le groupe.
  function groupProjects(list) {
    var items = [], group = null;
    list.forEach(function (p) {
      if (mediaMode(p) !== 'portrait') { items.push({ p: p }); return; }
      if (!group) { group = { phones: [p] }; items.push(group); } else group.phones.push(p);
    });
    if (group && group.phones.length === 1) items[items.indexOf(group)] = { p: group.phones[0] };
    return items;
  }
  function itemList(item) { return item.phones || [item.p || {}]; }
  function itemMode(item) { return item.phones ? 'phones' : mediaMode(item.p || {}); }
  // Premier projet du groupe ayant le champ (dans la langue du site), sinon le premier.
  function itemWith(item, key) {
    var list = itemList(item);
    for (var k = 0; k < list.length; k++) if (Site.tr(list[k], key)) return list[k];
    return null;
  }
  function itemText(item, key) { var p = itemWith(item, key); return p ? Site.tr(p, key) : ''; }
  function itemFirst(item) { return itemList(item)[0]; }
  // Titre de l'onglet : celui du projet ; pour un groupe, le début commun des
  // titres (« BEFORE THE FIGHT/1 », « …/2 » → « BEFORE THE FIGHT »), sinon le
  // premier titre. '' quand il n'y a pas de titre.
  function commonPrefix(titles) {
    var pre = titles[0] || '';
    for (var k = 1; k < titles.length && pre; k++) {
      var t = titles[k] || '', n = 0;
      while (n < pre.length && n < t.length && pre.charAt(n) === t.charAt(n)) n++;
      pre = pre.slice(0, n);
    }
    return pre;
  }
  var SEP_END = /[\s\/\-–—:·#.,|]+$/, SEP_START = /^[\s\/\-–—:·#.,|]+/;
  function itemTitle(item) {
    if (!item.phones) return Site.tr(item.p || {}, 'title');
    var titles = item.phones.map(function (p) { return Site.tr(p, 'title'); });
    var pre = commonPrefix(titles).replace(SEP_END, '');
    return pre.length >= 3 ? pre : (titles[0] || '');
  }
  // Légende au-dessus de chaque téléphone : ce qui reste du titre une fois
  // le début commun retiré (« 1 », « 2 », « 3 »), le titre entier s'il ne
  // reste rien ; aucune légende quand tous les titres sont identiques.
  function phoneCaptions(item) {
    var titles = item.phones.map(function (p) { return Site.tr(p, 'title'); });
    var same = titles.every(function (t) { return t === titles[0]; });
    if (same) return titles.map(function () { return ''; });
    var pre = commonPrefix(titles).replace(SEP_END, '');
    return titles.map(function (t) { return t.slice(pre.length).replace(SEP_START, '') || t; });
  }

  /* ---------- Géométrie ---------- */
  // Tout dépend de la fenêtre et de Site.seeded : aucune mesure de texte
  // n'entre dans la géométrie, le swap de police ne provoque aucun saut.
  function measure() {
    var mobile = isMobile();
    var chrome = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chrome-h')) || 96;
    var stageH = Math.max(120, window.innerHeight - chrome);
    var floorH = mobile ? 64 : 78;
    var landscape = mobile && stageH < 300;   // téléphone en paysage
    // Paysage : 0,40 × 258 px ne laisserait que 103 px aux tranches (noms
    // réduits à une lettre) ; on prend toute la hauteur libre au-dessus de la planche.
    // Bureau : le plus haut livre prend 82 % de la scène (659 px à 1440×900) ;
    // téléphone : 50 % (375 px au plus) — des livres hauts et élancés plutôt
    // qu'épais et compacts.
    var hmax = landscape ? stageH - floorH - 12
      : mobile ? Math.min(375, Math.round(0.50 * stageH)) : Math.min(700, Math.round(0.82 * stageH));
    hmax = Math.max(60, hmax);
    return {
      mobile: mobile, chrome: chrome, stageH: stageH, stageW: window.innerWidth, floorH: floorH,
      shelfY: chrome + stageH - floorH,        // ligne d'étagère (bord bas des livres)
      hmax: hmax, hmin: Math.round(0.66 * hmax),
      landscape: landscape,
      tiered: mobile && !landscape,            // téléphone en portrait : étages superposés
    };
  }

  // Boîte de la couverture. Bureau : posée sur la planche, 28 px d'air sous
  // le header, un peu plus large que haute (ratio 1,12) pour que le média
  // profite de la hauteur, au moins ~3 tranches visibles de chaque côté.
  // Téléphone : pleine largeur moins 12 px, hauteur mesurée sur le contenu
  // (sizeCover) et plafonnée ; en mode étages, centrée dans la fenêtre visible
  // sous le header (le livre peut venir de n'importe quel étage, la page a pu défiler).
  function coverBox(g) {
    if (g.mobile) {
      var cap = g.tiered || g.landscape ? g.stageH : g.shelfY - g.chrome;
      return { Wc: g.stageW - 24, left: 12, Hc: 0, top: 0, cap: cap - 16 };
    }
    var Hc = g.shelfY - g.chrome - 28;
    var Wc = Math.max(Math.round(1.12 * Hc), Math.min(600, Math.round(0.46 * g.stageW)));
    Wc = Math.max(280, Math.min(Wc, g.stageW - 240, Math.round(0.6 * g.stageW)));
    return { Wc: Wc, Hc: Hc, left: Math.round((g.stageW - Wc) / 2), top: g.shelfY - Hc, cap: Hc };
  }

  // Translation horizontale courante d'un élément (matrice calculée).
  function txOf(el) {
    var t = getComputedStyle(el).transform;
    var m = t && t !== 'none' ? t.match(/matrix(3d)?\(([^)]+)\)/) : null;
    if (!m) return 0;
    var v = m[2].split(',');
    return parseFloat(m[1] ? v[12] : v[4]) || 0;
  }
  // Bord gauche d'un logement au repos, sans recentrage de sa rangée ni
  // écartement : valable même au milieu d'une transition.
  function restLeft(node) {
    return node.el.getBoundingClientRect().left - txOf(tiers[node.tier].row) - txOf(node.el);
  }

  // Transform du livre en vol. La perspective est dans la liste, et non sur
  // le calque : son point de fuite est alors l'origine du transform, c'est-
  // à-dire l'arête (bas gauche) du livre. Rien de ce qui tourne autour de
  // cette arête ne peut donc se projeter à sa gauche — la face tranche, qui
  // pointe vers le visiteur, ne « dépasse » plus à gauche de la couverture
  // — et le bas de la couverture reste collé à la planche.
  function bookTransform(dx, dy, k, deg) {
    return 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) scale(' + k.toFixed(5) + ') perspective(' + PERSPECTIVE + 'px) rotateY(' + deg + 'deg)';
  }

  /* ---------- Construction ---------- */
  function build(json) {
    content = json;
    clients = ((json[page] || {}).clients || []).filter(function (c) { return c.name; });
    row.innerHTML = '';
    nodes = [];
    opened = null;
    var old = stage.querySelector('.about-placeholder');
    if (old) old.parentNode.removeChild(old);
    stage.classList.toggle('empty', !clients.length);

    if (!clients.length) {
      mountTiers(0);
      var empty = document.createElement('p');
      empty.className = 'about-placeholder';
      empty.setAttribute('data-i18n', 'player.soon');
      empty.textContent = Site.t('player.soon');
      stage.appendChild(empty);
      return;
    }

    var fonts = ['IBM Plex Mono'];
    clients.forEach(function (c) {
      fonts.push(c.font);
      (c.projects || []).forEach(function (p) { if (p.font) fonts.push(p.font); });
    });
    Site.ensureFonts(fonts, json);

    clients.forEach(function (client, i) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'book';
      el.setAttribute('data-index', String(i));
      el.setAttribute('aria-expanded', 'false');
      el.title = client.name;

      var body = document.createElement('span');
      body.className = 'spine-body fin-' + finishOf(client, i);
      var bg = client.bg || '#B4BCAC';
      body.style.setProperty('--book-bg', bg);
      body.style.setProperty('--book-text', client.text || Site.contrast(bg));
      body.style.fontFamily = Site.fontStack(client.font, json);

      var title = document.createElement('span');
      title.className = 'spine-title';
      title.textContent = client.name;

      // Numéro d'ordre (celui de l'admin), suivi du nombre de projets s'il y en a plusieurs.
      var foot = document.createElement('span');
      foot.className = 'spine-foot';
      var np = projectsOf(client).length;
      foot.textContent = pad2(i + 1) + (np > 1 ? '·' + np : '');

      body.appendChild(title);
      body.appendChild(foot);
      el.appendChild(body);
      el.addEventListener('click', function () {
        if (opened === null) open(i);
        // Un double-clic pressé ouvrirait puis refermerait le livre : le second
        // clic, sur le fantôme, est ignoré dans les 350 ms qui suivent
        // l'ouverture (Échap et la croix restent immédiats).
        else if (opened === i) { if (!(flying && !closing && Date.now() - openedAt < 350)) close(); }
        else switchTo(i);
      });
      nodes.push({ el: el, body: body, title: title, client: client, t: 0, ideal: 0, w: 0, h: 0, fs: 13, lean: 0, deg: 0, tier: 0 });
    });
    layout();
  }

  // Structure du DOM selon le mode. Rangée unique (bureau, téléphone en
  // paysage, étagère vide) : #shelf-row seul dans #shelf-scroll, planche de la
  // scène. Étages (téléphone en portrait) : T blocs .shelf-tier dans
  // #shelf-scroll, chacun avec sa rangée (#shelf-row pour le premier) et sa
  // planche ; la planche de la scène est masquée par shelf.css. Les livres
  // sont ensuite déposés dans les rangées par layout().
  function mountTiers(T) {
    while (scroll.firstChild) scroll.removeChild(scroll.firstChild);
    tiers = [];
    if (T < 1) {
      scroll.appendChild(row);
      tiers.push({ el: null, row: row, board: stageBoard });
    }
    for (var t = 0; t < T; t++) {
      var tier = document.createElement('div');
      tier.className = 'shelf-tier';
      var r = t ? document.createElement('div') : row;
      r.className = 'shelf-row';
      var board = document.createElement('div');
      board.className = 'shelf-board';
      board.setAttribute('aria-hidden', 'true');
      tier.appendChild(r);
      tier.appendChild(board);
      scroll.appendChild(tier);
      tiers.push({ el: tier, row: r, board: board });
    }
    main.classList.toggle('tiers', T >= 1);
    // shelf.css fixe l'en-tête (sur fond opaque) quand la page défile :
    // l'en-tête n'est pas dans <main>, la classe va sur <body>.
    document.body.classList.toggle('shelf-tiers', T >= 1);
  }

  // Livres penchés : environ un sur quatre (au moins un dès trois livres),
  // jamais deux voisins, en alternant droite / gauche. Un penché s'appuie sur
  // son voisin du côté de l'inclinaison : jamais le premier vers la gauche ni
  // le dernier vers la droite. Deux livres : le premier s'appuie sur le second.
  // Tirages Site.seeded : même étagère à chaque visite. Appelé par étage : un
  // penché s'appuie toujours sur un voisin du même étage, jamais seul.
  function pickLeans(n) {
    var out = {};
    if (n < 2) return out;
    if (n === 2) { out[0] = 1; return out; }
    var want = Math.max(1, Math.round(n / 4));
    var dir = Site.seeded(n * 7 + 1) > 0.5 ? 1 : -1;
    var i = 1 + Math.floor(Site.seeded(n * 13 + 5) * Math.min(3, n - 2));
    var count = 0;
    while (i <= n - 2 && count < want) {
      out[i] = dir;
      dir = -dir;
      count++;
      i += 3 + Math.floor(Site.seeded(i * 5 + n) * 3);   // pas de 3 à 5 : jamais adjacents
    }
    return out;
  }

  // Répartition en étages (téléphone en portrait) : listes d'indices, PER_TIER
  // livres par étage dans l'ordre de l'admin, le reste sur le dernier
  // (6 → 5 + 1, 10 → 5 + 5, 12 → 5 + 5 + 2). Plus d'équilibrage 3 + 3 : la
  // cliente veut « 10 projets → 2 étages » de 5.
  function packTiers() {
    var groups = [];
    for (var i = 0; i < nodes.length; i += PER_TIER) {
      var list = [];
      for (var j = i; j < Math.min(nodes.length, i + PER_TIER); j++) list.push(j);
      groups.push(list);
    }
    return groups;
  }

  // Place d'un livre sur l'échelle « nom court → nom long » : 0 pour
  // ≤ LEN_SHORT caractères (espaces compris), 1 pour ≥ LEN_LONG, linéaire
  // entre, plus le grain seedé — deux noms de même longueur donnent le même
  // livre à ±3 % près, jamais deux jumeaux parfaits.
  function sizeRatio(node, i) {
    var len = String(node.client.name || '').length;
    var t = Math.max(0, Math.min(1, (len - LEN_SHORT) / (LEN_LONG - LEN_SHORT)));
    return JITTER + (1 - 2 * JITTER) * t + JITTER * (2 * Site.seeded(i * 7 + 2) - 1);
  }

  // Hauteurs, épaisseurs, penchés et corps des titres : fonction de la
  // longueur du nom (un nom long → livre haut et fin, un nom court → bas et
  // épais), même étagère à chaque visite, même ordre que l'admin,
  // indépendante des couleurs et des polices.
  function layout() {
    geo = measure();
    var g = geo, n = nodes.length;
    main.classList.toggle('landscape', g.landscape);
    // Échelle de chaque livre (elle ne pilote plus que la hauteur : la longueur
    // du nom allonge le livre) et épaisseur « idéale » : la même pour tous,
    // 62 px sur bureau, 56 px en paysage téléphone. En étages l'idéale n'est
    // qu'un poids : les épaisseurs réelles se déduisent de la largeur de
    // l'écran plus bas, une fois les penchés connus.
    nodes.forEach(function (node, i) {
      node.t = sizeRatio(node, i);
      node.ideal = g.mobile && !g.tiered ? 56 : 62;
      node.w = node.ideal;
      node.tier = 0;
    });
    var groups = g.tiered && n ? packTiers() : [nodes.map(function (_, i) { return i; })];
    var T = groups.length;
    mountTiers(g.tiered && n ? T : 0);
    // Plusieurs étages : la hauteur maximale est rabotée (de 10 % au plus)
    // quand cela suffit à loger tous les étages dans l'écran — une page qui
    // défilerait de quelques pixels serait pire. Au-delà, la page défile.
    if (g.tiered && T >= 2) {
      var fit = Math.floor((g.stageH - TIER_FOOT - T * (TIER_PAD_TOP + BOARD_H + TIER_PAD_BOTTOM)) / T);
      if (fit < g.hmax && fit >= Math.round(0.9 * g.hmax)) { g.hmax = fit; g.hmin = Math.round(0.66 * fit); }
    }
    stage.style.setProperty('--hmax', g.hmax + 'px');
    stage.style.setProperty('--floor-h', g.floorH + 'px');
    groups.forEach(function (list, t) {
      var leans = pickLeans(list.length);
      list.forEach(function (i, j) {
        nodes[i].tier = t;
        nodes[i].lean = leans[j] || 0;
        tiers[t].row.appendChild(nodes[i].el);
      });
    });
    // Hauteur ← longueur du nom : hmin pour un nom court, hmax pour un nom
    // long. Penché : 6 à 10°, il garde sa hauteur ; son voisin d'appui (même
    // étage, garanti par pickLeans) doit dépasser le point de contact (le
    // sommet du penché, à h·cos θ) d'au moins 24 px, sinon le sommet serait
    // dans le vide. Dans l'ordre : le penché s'appuie plutôt sur l'autre
    // voisin s'il est plus haut (le sens tiré est gardé quand il convient),
    // sinon le voisin est rehaussé (jusqu'à hmax), sinon — penché lui-même
    // à hmax — c'est lui qui est raccourci de quelques pixels. Tout reste
    // dans les bornes hmin / hmax.
    function heights() {
      nodes.forEach(function (node) {
        node.h = Math.round(g.hmin + (g.hmax - g.hmin) * node.t);
        node.deg = 0;
      });
      nodes.forEach(function (node, i) {
        if (!node.lean) return;
        node.deg = 6 + Math.round(4 * Site.seeded(i * 17 + 3));
        var cos = Math.cos(node.deg * Math.PI / 180);
        var need = Math.round(node.h * cos) + 24;
        var support = nodes[i + node.lean], other = nodes[i - node.lean];
        if (support && support.h < need && other && other.tier === node.tier && other.h > support.h) {
          node.lean = -node.lean;
          support = other;
        }
        if (!support) return;
        if (support.h < need) support.h = Math.min(g.hmax, need);
        if (support.h < need) node.h = Math.floor((support.h - 24) / cos);
      });
    }
    // Projection horizontale du sommet d'un penché ; sa marge vaut --lean
    // moins le gap du flex (le sommet touche la voisine sans la recouvrir).
    function leanOf(node) { return node.lean ? Math.round(node.h * Math.sin(node.deg * Math.PI / 180)) : 0; }
    function widthOf(list) {
      var s = 0;
      list.forEach(function (i, j) { s += nodes[i].w + (j ? GAP : 0) + (nodes[i].lean ? leanOf(nodes[i]) - GAP : 0); });
      return s;
    }
    heights();
    // Étages : les PER_TIER livres d'un étage plein remplissent la largeur
    // (marges, espaces et marge du penché déduits) au prorata de leurs
    // épaisseurs idéales, bornées 40 à 90 px. Un étage incomplet reprend
    // l'échelle de l'étage plein qui le précède (pas de livres géants) et
    // shelf.css le centre ; s'il est seul (moins de 5 livres), l'échelle est
    // celle qu'auraient 5 livres de ce poids moyen. Jamais de défilement
    // horizontal : si les bornes ont fait déborder l'étage, les plus épais
    // sont rabotés, puis au besoin le penché se redresse.
    if (g.tiered) {
      var inner = g.stageW - 2 * TIER_PAD_X, k = 0;
      groups.forEach(function (list) {
        var sum = 0, lean = 0;
        list.forEach(function (i) { sum += nodes[i].ideal; if (nodes[i].lean) lean += leanOf(nodes[i]) - GAP; });
        if (list.length === PER_TIER) k = (inner - GAP * (PER_TIER - 1) - lean) / sum;
        else if (!k) k = (inner - GAP * (PER_TIER - 1)) * list.length / (PER_TIER * sum);
        list.forEach(function (i) { nodes[i].w = Math.max(TIER_W_MIN, Math.min(TIER_W_MAX, Math.round(nodes[i].ideal * k))); });
        while (widthOf(list) > inner) {
          var widest = -1, last = -1;
          list.forEach(function (i) {
            if (nodes[i].w > TIER_W_MIN && (widest < 0 || nodes[i].w > nodes[widest].w)) widest = i;
            if (nodes[i].lean) last = i;
          });
          if (widest >= 0) { nodes[widest].w--; continue; }
          if (last < 0) break;
          nodes[last].lean = 0;
          heights();
        }
      });
    }
    var natural = 0;
    nodes.forEach(function (node, i) {
      var w = node.w, h = node.h;
      node.el.style.setProperty('--w', w + 'px');
      node.el.style.setProperty('--h', h + 'px');
      node.el.classList.toggle('lean', !!node.lean);
      node.el.classList.toggle('lean-r', node.lean === 1);
      node.el.classList.toggle('lean-l', node.lean === -1);
      node.el.classList.toggle('thin', w < 44);
      natural += w + (i ? GAP : 0);
      if (node.lean) {
        var lean = leanOf(node);
        node.el.style.setProperty('--lean', lean + 'px');
        node.el.style.setProperty('--deg', node.deg + 'deg');
        natural += lean - GAP;
      } else {
        node.el.style.removeProperty('--lean');
        node.el.style.removeProperty('--deg');
      }
      // Le corps du titre remplit la tranche, estimé à 0,62 em par lettre
      // (18 px en haut, 48 px en bas ; 12 + 12 en paysage, sans pied ni
      // filets) : un nom de 3 lettres sur un livre bas et épais monte à
      // 30 px, un nom de 30 caractères sur une tranche fine et haute descend
      // à 11 px sur téléphone. Ajusté ensuite sur mesure par fitTitles.
      var len = Math.max(1, node.client.name.length);
      var fs = Math.min(0.42 * w, (h - (g.landscape ? 24 : 66)) / (0.62 * len));
      node.fs = Math.max(g.mobile ? 11 : 13, Math.min(g.mobile ? 20 : 30, fs));
    });
    fitTitles();
    // Débordement calculé plutôt que mesuré : les transforms d'un livre ouvert
    // fausseraient scrollWidth. Jamais en mode étages.
    overflow = !g.tiered && natural + (g.mobile ? 32 : 96) > scroll.clientWidth + 1;
    scroll.classList.toggle('is-overflow', overflow);
  }

  // Corps des titres : l'estimation est posée, puis chaque nom est mesuré
  // dans sa tranche (scrollHeight en écriture verticale) ; s'il déborde — nom
  // long en capitales larges, police fantaisie — il est réduit d'autant
  // (10 px au moins) pour rester entier, jamais tronqué. Rejoué quand une
  // police arrive (document.fonts) : seule la taille du texte bouge, la
  // géométrie des livres (w, h, étages) n'en dépend pas, rien ne saute.
  function fitTitles() {
    nodes.forEach(function (node) {
      var el = node.title;
      el.style.fontSize = node.fs.toFixed(1) + 'px';
      var over = el.scrollHeight - el.clientHeight;
      if (over > 0 && el.clientHeight > 0) {
        el.style.fontSize = Math.max(10, Math.floor(node.fs * el.clientHeight / el.scrollHeight * 10) / 10) + 'px';
      }
    });
  }
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener('loadingdone', function () { if (nodes.length) fitTitles(); });
  }

  /* ---------- Couverture ---------- */
  function buildBook3d(i) {
    var node = nodes[i], client = node.client, g = geo;
    var fin = 'fin-' + finishOf(client, i);
    var el = document.createElement('div');
    el.className = 'book3d';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', client.name);
    el.tabIndex = -1;
    el.style.setProperty('--book-bg', node.body.style.getPropertyValue('--book-bg'));
    el.style.setProperty('--book-text', node.body.style.getPropertyValue('--book-text'));

    // Face tranche : copie de la tranche (le nom y a été posé par textContent).
    var spine = document.createElement('div');
    spine.className = 'book3d-spine ' + fin;
    spine.setAttribute('aria-hidden', 'true');
    spine.innerHTML = node.body.innerHTML;
    spine.style.cssText = node.body.style.cssText;
    spine.classList.toggle('thin', node.w < 44);   // même pied masqué que sur l'étagère
    el.appendChild(spine);

    // Même matière sur la couverture que sur la tranche.
    var cover = document.createElement('div');
    cover.className = 'book3d-cover ' + fin;

    var head = document.createElement('div');
    head.className = 'cover-head';
    var h2 = document.createElement('h2');
    h2.className = 'cover-title';
    h2.textContent = client.name;
    h2.title = client.name;
    h2.style.fontFamily = Site.fontStack(client.font, content);
    var len = client.name.length;
    h2.style.fontSize = (g.mobile ? (len <= 14 ? 24 : len <= 22 ? 20 : 17) : (len <= 14 ? 34 : len <= 22 ? 28 : 22)) + 'px';
    var num = document.createElement('span');
    num.className = 'cover-num';
    num.textContent = pad2(i + 1);
    head.appendChild(h2);
    head.appendChild(num);
    cover.appendChild(head);

    var projects = projectsOf(client);
    var items = groupProjects(projects);
    if (selectedProject[i] == null || selectedProject[i] >= items.length) selectedProject[i] = 0;
    var tabs = null;
    if (items.length > 1) {
      tabs = document.createElement('div');
      tabs.className = 'cover-tabs';
      tabs.setAttribute('role', 'tablist');
      // Une seule rangée qui défile : la molette verticale la fait glisser.
      tabs.addEventListener('wheel', function (e) {
        if (tabs.scrollWidth <= tabs.clientWidth + 1) return;
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tabs.scrollLeft += e.deltaY; e.preventDefault(); }
      }, { passive: false });
      items.forEach(function (item, j) {
        var p = itemFirst(item);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cover-tab';
        b.setAttribute('role', 'tab');
        b.textContent = itemTitle(item) || 'Projet ' + (j + 1);
        b.style.fontFamily = Site.fontStack(p.font || client.font, content);
        if (p.bg) b.style.setProperty('--book-bg', p.bg);
        if (p.text) b.style.setProperty('--book-text', p.text);
        // Pas pendant le vol : sizeCover mesure la couverture en pixels écran,
        // faux tant qu'elle est en 3D.
        b.addEventListener('click', function () { if (!flying) renderProject(i, j, false); });
        tabs.appendChild(b);
      });
      cover.appendChild(tabs);
    }

    var wrap = document.createElement('div');
    wrap.className = 'cover-player-wrap';
    var player = document.createElement('div');
    player.className = 'cover-player divider-player';
    wrap.appendChild(player);
    cover.appendChild(wrap);

    // Texte sous le média (rempli par renderProject : texte du projet, sinon
    // description du client ; masqué quand il n'y a rien à dire) : le texte
    // entier est dans le DOM, dans une zone de hauteur bornée (3 lignes au
    // bureau, 4 au téléphone) qui défile — molette, doigt, flèches. À sa
    // droite, deux petites flèches ▲ ▼ pour les projets sans galerie quand il
    // déborde (avec une galerie, ce sont les flèches des photos qui le font défiler).
    var text = document.createElement('div');
    text.className = 'cover-text';
    text.hidden = true;
    var desc = document.createElement('p');
    desc.className = 'cover-desc';
    desc.addEventListener('scroll', updateNav);
    var textNav = document.createElement('div');
    textNav.className = 'desc-nav';
    textNav.hidden = true;
    var textUp = descArrow('desc-up', '▲', -1), textDown = descArrow('desc-down', '▼', 1);
    textNav.appendChild(textUp);
    textNav.appendChild(textDown);
    text.appendChild(desc);
    text.appendChild(textNav);
    cover.appendChild(text);
    var foot = null;
    if (items.length === 1 && itemTitle(items[0])) {
      foot = document.createElement('p');
      foot.className = 'cover-foot';
      foot.textContent = itemTitle(items[0]);
      cover.appendChild(foot);
    }
    el.appendChild(cover);
    return { i: i, client: client, projects: projects, items: items, el: el, cover: cover, player: player, wrap: wrap, tabs: tabs, foot: foot,
      text: text, desc: desc, textNav: textNav, textUp: textUp, textDown: textDown, textAt: null, textTimer: null,
      box: null, mode: 'landscape', gallery: null };
  }

  // Texte sous le média : celui du projet, sinon la description du client,
  // dans la langue du site. Ramené en haut : c'est un autre texte.
  function renderText(item) {
    var text = itemText(item, 'desc') || Site.tr(cur.client, 'desc') || '';
    cur.desc.textContent = text;
    cur.desc.scrollTop = 0;
    cur.textAt = null;
    cur.text.hidden = !text;
  }

  // Étiquette de rôle du projet j (retirée s'il n'en a pas dans cette langue).
  function renderRole(item, i, j) {
    var old = cur.wrap.querySelector('.player-role');
    if (old) old.parentNode.removeChild(old);
    var text = itemText(item, 'role');
    cur.wrap.classList.toggle('has-role', !!text);
    if (!text) return;
    var p = itemWith(item, 'role') || itemFirst(item);
    var role = document.createElement('p');
    role.className = 'player-role';
    role.textContent = text;
    role.style.fontFamily = Site.fontStack(p.font || cur.client.font, content);
    if (p.bg) role.style.setProperty('--book-bg', p.bg);
    if (p.text) role.style.setProperty('--book-text', p.text);
    // Inclinaison constante ; sens et position tirés au sort, stables pour
    // un projet donné (mêmes tirages que dividers.js).
    var sens = Site.seeded(i * 53 + j * 29 + 11) > 0.5 ? 1 : -1;
    var left = 26 + Site.seeded(i * 97 + j * 17 + 3) * 48;
    cur.roleLeft = Math.min(78, Math.max(22, left));
    role.style.transform = 'translate(-50%, 50%) rotate(' + (sens * ROLE_ANGLE) + 'deg)';
    cur.wrap.appendChild(role);
    placeRole();
  }

  // Changement de langue, livre ouvert : onglets, titre de pied, texte et
  // étiquette de rôle sont remplacés en place — le média (vidéo, galerie)
  // reste. La couverture est remesurée si le bloc texte apparaît ou disparaît
  // (jamais en vol : sizeCover mesure en pixels écran).
  function retranslate() {
    if (!cur) return;
    var j = selectedProject[cur.i] || 0;
    var item = cur.items[j] || { p: {} };
    if (cur.tabs) {
      for (var k = 0; k < cur.tabs.children.length && k < cur.items.length; k++) {
        cur.tabs.children[k].textContent = itemTitle(cur.items[k]) || 'Projet ' + (k + 1);
      }
    }
    if (cur.foot) cur.foot.textContent = itemTitle(cur.items[0]);
    if (cur.mode === 'phones') {
      var caps = phoneCaptions(item), capEls = cur.player.querySelectorAll('.phone-cap');
      for (var m = 0; m < capEls.length && m < caps.length; m++) capEls[m].textContent = caps[m];
    }
    var wasHidden = cur.text.hidden;
    renderText(item);
    renderRole(item, cur.i, j);
    if (!flying && wasHidden !== cur.text.hidden) sizeCover();
    updateNav();
  }
  document.addEventListener('cc:lang', retranslate);

  function descArrow(cls, glyph, d) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'desc-arrow ' + cls;
    b.textContent = glyph;
    b.setAttribute('aria-label', d > 0 ? 'Text down' : 'Text up');
    b.addEventListener('click', function () { if (!flying && pageText(d)) updateNav(); });
    return b;
  }

  // Onglet actif, étiquette de rôle, forme du cadre et média du projet j.
  // Pendant le vol, le cadre reste noir et vide (noPlayer), déjà à la forme
  // du média (16:9, téléphone 9:16 ou galerie) : le contenu n'arrive qu'une fois posé.
  function renderProject(i, j, noPlayer) {
    if (!cur || cur.i !== i) return;
    selectedProject[i] = j;
    var item = cur.items[j] || { p: {} };
    renderText(item);
    if (cur.tabs) {
      for (var k = 0; k < cur.tabs.children.length; k++) {
        cur.tabs.children[k].classList.toggle('active', k === j);
        cur.tabs.children[k].setAttribute('aria-selected', k === j ? 'true' : 'false');
      }
    }
    renderRole(item, i, j);
    if (cur.tabs) centerTab(j);
    cur.mode = itemMode(item);
    cur.gallery = null;
    cur.player.className = 'cover-player divider-player' + (cur.mode === 'portrait' ? ' portrait' : cur.mode === 'gallery' ? ' gallery' : cur.mode === 'phones' ? ' phones' : '');
    cur.player.innerHTML = '';
    if (!noPlayer) {
      lightPlayer(item);
      sizeCover();
    }
    updateNav();
    setHint();
  }

  // « L'écran s'allume » : le média apparaît en fondu dans le cadre noir.
  function lightPlayer(item) {
    item = item || { p: {} };
    cur.player.innerHTML = '';
    cur.player.classList.remove('lit');
    cur.gallery = null;
    if (cur.mode === 'gallery') cur.player.appendChild(buildGallery(photosOf(item.p)));
    else if (cur.mode === 'phones') buildPhones(item).forEach(function (ph) { cur.player.appendChild(ph); });
    else cur.player.appendChild(Site.playerNode((item.p || {}).url));
    void cur.player.offsetWidth;
    cur.player.classList.add('lit');
    updateNav();
    setHint();
  }

  // Téléphones côte à côte : un bloc par vidéo 9:16 du groupe, légende courte
  // au-dessus (ce que le titre a de propre), cadre de téléphone dessous.
  function buildPhones(item) {
    var caps = phoneCaptions(item);
    return item.phones.map(function (p, k) {
      var ph = document.createElement('div');
      ph.className = 'phone';
      var cap = document.createElement('p');
      cap.className = 'phone-cap';
      cap.textContent = caps[k];
      cap.title = Site.tr(p, 'title');
      cap.style.fontFamily = Site.fontStack(p.font || cur.client.font, content);
      ph.appendChild(cap);
      var frame = document.createElement('div');
      frame.className = 'phone-frame';
      frame.appendChild(Site.playerNode(p.url));
      ph.appendChild(frame);
      return ph;
    });
  }

  // Galerie : une photo à la fois, flèches posées dessus, points et compteur
  // en haut (le bas est réservé à l'étiquette de rôle), clic sur la photo =
  // suivante, balayage au doigt, photo suivante préchargée, fondu court.
  // Flèches, clic et balayage passent par navigate() : photos et texte ensemble.
  function buildGallery(list) {
    var box = document.createElement('div');
    box.className = 'cover-gallery';
    var img = document.createElement('img');
    img.className = 'gal-img';
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';
    box.appendChild(img);
    var gal = { list: list, at: 0, img: img, timer: null, dots: [], prev: null, next: null };

    function arrow(cls, glyph, d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gal-arrow ' + cls;
      b.textContent = glyph;
      b.setAttribute('aria-label', d > 0 ? 'Next' : 'Previous');
      b.addEventListener('click', function (e) { e.stopPropagation(); navigate(d); });
      return b;
    }
    var foot = document.createElement('div');
    foot.className = 'gal-foot';
    var dots = document.createElement('span');
    dots.className = 'gal-dots';
    list.forEach(function () {
      var d = document.createElement('span');
      d.className = 'gal-dot';
      dots.appendChild(d);
      gal.dots.push(d);
    });
    var count = document.createElement('span');
    count.className = 'gal-count';
    foot.appendChild(dots);
    foot.appendChild(count);
    // Toujours construites (elles servent aussi au texte) ; updateNav les
    // masque quand ni photos ni texte ne peuvent bouger.
    gal.prev = arrow('gal-prev', '‹', -1);
    gal.next = arrow('gal-next', '›', 1);
    box.appendChild(gal.prev);
    box.appendChild(gal.next);
    box.appendChild(foot);

    gal.show = function (k, fade) {
      if (gal.timer) clearTimeout(gal.timer);
      gal.at = k;
      gal.dots.forEach(function (d, m) { d.classList.toggle('active', m === k); });
      count.textContent = (k + 1) + ' / ' + list.length;
      if (k + 1 < list.length) { var pre = new Image(); pre.src = list[k + 1]; }
      if (!fade) { img.src = list[k]; return; }
      img.classList.add('fading');
      gal.timer = setTimeout(function () {
        img.src = list[k];
        img.classList.remove('fading');
        gal.timer = null;
      }, 150);
    };
    gal.show(0, false);
    img.addEventListener('click', function () { navigate(1); });
    // Balayage au doigt : 40 px suffisent, le geste vertical (défilement) est ignoré.
    var x0 = null, y0 = 0;
    box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) navigate(dx < 0 ? 1 : -1);
    });
    cur.gallery = gal;
    return box;
  }

  /* ---------- Texte défilant et navigation unifiée ---------- */
  // Position logique du texte : celle visée par le dernier défilement
  // programmé tant que le défilement fluide court, sinon la position réelle
  // (deux appuis rapides ne repartent pas d'une position intermédiaire).
  function textPos() { return cur.textAt != null ? cur.textAt : cur.desc.scrollTop; }
  // Ce que le texte peut encore faire : déborde-t-il, reste-t-il du texte
  // au-dessus (up) ou au-dessous (down) de la position logique.
  function textState() {
    if (!cur || cur.text.hidden) return { over: false, up: false, down: false };
    var el = cur.desc, max = el.scrollHeight - el.clientHeight, pos = textPos();
    return { over: max > 1, up: pos > 1, down: pos < max - 1 };
  }
  // Fait défiler le texte d'une page (sa hauteur visible) vers le bas (d > 0)
  // ou le haut ; renvoie vrai s'il a bougé.
  function pageText(d) {
    var st = textState();
    if (d > 0 ? !st.down : !st.up) return false;
    var el = cur.desc, max = el.scrollHeight - el.clientHeight;
    var target = Math.max(0, Math.min(max, textPos() + d * el.clientHeight));
    cur.textAt = target;
    if (el.scrollTo) el.scrollTo({ top: target, behavior: reduceMotion ? 'auto' : 'smooth' });
    else el.scrollTop = target;
    clearTimeout(cur.textTimer);
    cur.textTimer = setTimeout(function () { if (cur) { cur.textAt = null; updateNav(); } }, TEXT_SETTLE);
    return true;
  }
  // Navigation unifiée (flèches ‹ ›, clic sur la photo, ← →, balayage) :
  // « suivant » passe à la photo suivante s'il y en a une ET fait défiler le
  // texte d'une page s'il en reste ; sur la dernière photo seul le texte
  // défile encore ; « précédent » est le miroir. Pas de bouclage.
  function navigate(d) {
    if (!cur || flying) return;
    var gal = cur.gallery;
    if (gal) {
      var k = gal.at + d;
      if (k >= 0 && k < gal.list.length) gal.show(k, true);
    }
    pageText(d);
    updateNav();
  }
  // Fondus du texte et état des flèches d'après ce qui peut encore bouger :
  // une flèche que ni les photos ni le texte ne peuvent suivre est grisée
  // (aria-disabled). ▲ ▼ : projets sans galerie, texte débordant seulement.
  function updateNav() {
    if (!cur) return;
    var st = textState();
    cur.desc.classList.toggle('fade-t', st.up);
    cur.desc.classList.toggle('fade-b', st.down);
    var gal = cur.gallery;
    cur.textNav.hidden = !!gal || !st.over;
    setArrow(cur.textUp, st.up);
    setArrow(cur.textDown, st.down);
    if (gal) {
      var last = gal.list.length - 1;
      setArrow(gal.prev, gal.at > 0 || st.up);
      setArrow(gal.next, gal.at < last || st.down);
      gal.prev.hidden = gal.next.hidden = !(last > 0 || st.over);
    }
  }
  function setArrow(b, on) {
    b.classList.toggle('off', !on);
    b.setAttribute('aria-disabled', on ? 'false' : 'true');
  }

  function setHint() {
    if (!hint) return;
    var gal = !!(cur && cur.gallery && !closing);
    hint.textContent = gal ? (HINT_GALLERY[Site.lang()] || HINT_GALLERY.en) : Site.t('shelf.hint');
  }
  document.addEventListener('cc:lang', setHint);

  // Étiquette de rôle : le tirage horizontal est ramené dans la zone média
  // selon la largeur réelle de l'étiquette projetée à 10° (même logique que
  // placeRole de dividers.js) — sinon un rôle long sort de la couverture.
  // offsetWidth est une mesure de mise en page : juste même pendant le vol.
  function placeRole() {
    var role = cur && cur.wrap.querySelector('.player-role');
    var pw = cur && cur.wrap.offsetWidth;
    if (!role || !pw) return;
    var rad = ROLE_ANGLE * Math.PI / 180;
    var large = role.offsetWidth * Math.cos(rad) + role.offsetHeight * Math.sin(rad);
    var margePct = ((large / 2 + 4) / pw) * 100;
    var pct = margePct * 2 >= 100 ? 50 : Math.min(100 - margePct, Math.max(margePct, cur.roleLeft));
    role.style.left = pct.toFixed(1) + '%';
  }

  // Rangée d'onglets défilante : l'onglet actif est amené au centre.
  function centerTab(j) {
    var tab = cur.tabs.children[j];
    if (!tab) return;
    cur.tabs.scrollLeft = tab.offsetLeft + tab.offsetWidth / 2 - cur.tabs.clientWidth / 2;
  }

  // Hauteur occupée par tout ce qui n'est pas le média (mesuré : le titre a
  // sa police, le bloc texte sa hauteur bornée), marges basses et gaps compris.
  // Les marges hautes sont ignorées : celle du bloc texte est « auto » (elle
  // absorbe l'espace libre) et getComputedStyle en rendrait la valeur
  // utilisée, c'est-à-dire tout l'air de la couverture.
  function fixedHeight() {
    var cs = getComputedStyle(cur.cover);
    var gap = parseFloat(cs.rowGap) || 12;
    var sum = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    var kids = cur.cover.children, count = 0;
    for (var k = 0; k < kids.length; k++) {
      var s = getComputedStyle(kids[k]);
      if (s.display === 'none') continue;
      count++;
      sum += parseFloat(s.marginBottom) || 0;
      if (kids[k] !== cur.wrap) sum += kids[k].getBoundingClientRect().height;
    }
    return sum + gap * Math.max(0, count - 1);
  }

  // Zone média en pixels, selon le mode :
  //  - 16:9 : toute la largeur intérieure tant que la hauteur le permet, sinon
  //    le cadre rétrécit (le texte, lui, garde sa place) ;
  //  - 9:16 : toute la hauteur disponible, largeur déduite, cadre centré ;
  //  - galerie : toute la place (bureau) ou au plus 1,25 × la largeur (téléphone).
  // Sur téléphone la couverture prend la hauteur de son contenu.
  // À appeler quand .book3d n'a pas de transform (les mesures sont en px écran).
  function sizeCover() {
    var box = cur.box, g = geo, cover = cur.cover, mode = cur.mode || 'landscape';
    var cs = getComputedStyle(cover);
    var innerW = box.Wc - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
    var pw = Math.round(innerW), ph;
    var limit = box.cap;
    if (g.landscape) cover.classList.add('tight');
    // Le texte sous le média a toujours sa place (sa hauteur est bornée à 3-4
    // lignes, le défilement absorbe le reste) : quand la hauteur manque, c'est
    // le média qui rétrécit (jusqu'à minH), jamais le texte qui tombe — sauf
    // en paysage téléphone (.tight), où il n'y a la place pour rien.
    var fixed = fixedHeight();
    var avail = Math.floor(limit - fixed);
    var minH = g.landscape ? 120 : 160;
    if (mode === 'landscape') {
      ph = Math.round(pw * 9 / 16);
      if (ph > avail) {
        ph = Math.max(minH, avail);
        pw = Math.round(ph * 16 / 9);
      }
    } else if (mode === 'portrait') {
      ph = Math.max(minH, avail);
      pw = Math.round(ph * 9 / 16);
      if (pw > innerW) { pw = Math.round(innerW); ph = Math.round(pw * 16 / 9); }
    } else if (mode === 'phones') {
      // n téléphones côte à côte dans la largeur, jamais plus hauts que la
      // place ; jamais plus étroits que PHONE_MIN : au besoin la rangée défile.
      var grp = cur.items[selectedProject[cur.i]] || { phones: [] };
      var n = grp.phones.length || 1;
      var capH = grp.phones.length && phoneCaptions(grp).some(function (c) { return !!c; }) ? PHONE_CAP : 0;
      var gapP = g.mobile ? 8 : 12;
      var w = Math.min(Math.floor((innerW - gapP * (n - 1)) / n), Math.floor(Math.max(minH, avail - capH) * 9 / 16));
      w = Math.max(Math.min(PHONE_MIN, Math.floor(Math.max(minH, avail - capH) * 9 / 16)), w);
      ph = Math.round(w * 16 / 9) + capH;
      pw = Math.round(innerW);
      cur.player.style.setProperty('--phone-w', w + 'px');
      cur.player.style.setProperty('--phone-gap', gapP + 'px');
    } else {
      ph = Math.max(minH, g.mobile ? Math.min(avail, Math.round(pw * 1.25)) : avail);
    }
    cur.player.style.width = pw + 'px';
    cur.player.style.height = ph + 'px';
    // Le cadre 9:16 est centré dans une zone pleine largeur : l'étiquette de
    // rôle dispose ainsi de toute la couverture, pas du seul téléphone.
    cur.wrap.style.width = (mode === 'portrait' ? Math.round(innerW) : pw) + 'px';
    if (cur.tabs) {
      // Les onglets courent sur toute la zone média (pas sur le seul téléphone 9:16).
      cur.tabs.style.width = cur.wrap.style.width;
      cur.tabs.classList.toggle('scrolls', cur.tabs.scrollWidth > cur.tabs.clientWidth + 1);
      centerTab(selectedProject[cur.i]);
    }
    if (g.mobile) {
      // Rangée unique : une couverture n'est jamais plus courte que sa tranche,
      // sinon le haut du fantôme dépasserait au-dessus du livre ouvert (jusqu'à
      // 26 px mesurés). En étages la couverture est centrée dans l'écran, le
      // fantôme reste visible à sa place, quel que soit son étage.
      var minHc = g.landscape || g.tiered ? 0 : Math.min(limit, nodes[cur.i].h + 8);
      box.Hc = Math.max(Math.round(fixed + ph), minHc);
      if (g.landscape) {
        // Paysage : la jaquette se resserre sur le média (sinon 820 px de
        // large pour un player de 300) et se centre dans la scène.
        var needW = Math.round(pw + box.Wc - innerW);
        if (needW < box.Wc) {
          box.Wc = needW;
          box.left = Math.round((g.stageW - box.Wc) / 2);
          cur.el.style.left = box.left + 'px';
          cur.el.style.width = box.Wc + 'px';
        }
        box.top = Math.round(g.chrome + (g.stageH - box.Hc) / 2);
      } else if (g.tiered) {
        box.top = Math.round(g.chrome + (g.stageH - box.Hc) / 2);
      } else {
        box.top = g.shelfY - box.Hc;
      }
      cur.el.style.top = box.top + 'px';
      cur.el.style.height = box.Hc + 'px';
    }
    placeRole();
  }

  function placeCover(box) {
    cur.box = box;
    cur.el.style.left = box.left + 'px';
    cur.el.style.top = box.top + 'px';
    cur.el.style.width = box.Wc + 'px';
    cur.el.style.height = box.Hc + 'px';
    sizeCover();
  }

  // Face tranche de l'objet 3D : la tranche à sa taille réelle, agrandie par
  // 1/k pour remplir Hc — à scale(k) elle mesure donc exactement w × h.
  // Le translate3d(-1px, 0, 1px) décolle la face tranche du plan de la
  // couverture (les deux plans ne se touchent plus sur l'arête) : sans lui,
  // le tri de profondeur de Chrome peignait la couverture par-dessus la
  // tranche pendant le vol (le cadre noir du player recouvrait le nom).
  function setSpine3d(node, k) {
    var sp = cur.el.querySelector('.book3d-spine');
    sp.style.width = node.w + 'px';
    sp.style.height = node.h + 'px';
    sp.style.transform = 'translate3d(-1px, 0, 1px) rotateY(-90deg) scale(' + (1 / k).toFixed(5) + ')';
    cur.el.style.setProperty('--w', node.w + 'px');
    cur.el.style.setProperty('--t', (node.w / k).toFixed(2) + 'px');
    return sp;
  }

  // Recentrage de la rangée du livre i sur lui et écartement de ses voisins
  // (ceux de son étage ; les autres étages ne bougent pas).
  function spread(i, box) {
    var node = nodes[i];
    var delta = geo.stageW / 2 - (restLeft(node) + node.w / 2);
    tiers.forEach(function (t, k) { t.row.style.setProperty('--delta', k === node.tier ? delta.toFixed(2) + 'px' : '0px'); });
    stage.style.setProperty('--split', ((box.Wc + 64 - node.w) / 2).toFixed(2) + 'px');
    nodes.forEach(function (n, j) {
      if (n.tier !== node.tier || j === i) n.el.removeAttribute('data-side');
      else n.el.setAttribute('data-side', j < i ? 'l' : 'r');
    });
    stage.classList.add('is-open');
  }
  function resetRows() {
    tiers.forEach(function (t) { t.row.style.setProperty('--delta', '0px'); });
  }

  /* ---------- Ouverture / fermeture ---------- */
  function open(i) {
    if (flying || opened !== null || !nodes[i]) return;
    var node = nodes[i];
    opened = i;
    flying = true;
    openedAt = Date.now();
    Site.track('book:' + node.client.name);
    var myGen = ++gen;
    geo = measure();
    // Rangée gelée et tranches hors du parcours clavier : un Tab vers une
    // tranche hors champ ferait défiler .shelf-scroll (overflow hidden reste
    // défilable par le focus) sous la couverture.
    lockedScroll = scroll.scrollLeft;
    nodes.forEach(function (n) { n.el.tabIndex = -1; });
    var g = geo, box = coverBox(g);

    // 1. L'objet 3D à sa place finale, cadre noir vide (le média attend la fin du vol).
    cur = buildBook3d(i);
    layer.appendChild(cur.el);
    renderProject(i, selectedProject[i], true);
    placeCover(box);

    // 2. Départ : le rect non incliné du logement (même pour le penché), là où
    // il est réellement à l'écran (la page a pu défiler).
    var r = node.el.getBoundingClientRect();
    var k = Math.max(0.05, r.height / box.Hc);
    var dx = r.left - box.left, dy = r.bottom - (box.top + box.Hc);
    var sp = setSpine3d(node, k);
    var el = cur.el;
    el.style.transition = 'none';
    el.style.transform = bookTransform(dx, dy, k, 90);
    sp.style.transition = 'none';
    sp.style.opacity = '1';
    void el.offsetWidth; // force le calcul du style de départ (FLIP)
    // Courbe en S : avec celle de la spec (.22,.9,.24,1) 89 % du quart de
    // tour était fait en 220 ms, le volume ne se voyait pas.
    el.style.transition = 'transform ' + ms(700) + ' ' + EASE;
    el.style.transform = bookTransform(0, 0, 1, 0);
    // La face tranche s'efface sur la fin (de ~30° à ~12°) : presque de
    // profil, elle ne serait plus qu'un fil qui, pointant vers le visiteur,
    // se projetterait au-dessus de la couverture.
    sp.style.transition = 'opacity ' + ms(120) + ' linear ' + ms(380);
    sp.style.opacity = '0';

    // 3. Au même instant : fantôme, écartement, croix.
    node.el.classList.add('ghost');
    node.el.setAttribute('aria-expanded', 'true');
    spread(i, box);
    closeBtn.classList.add('on');

    Site.afterTransition(el, 'transform', function () {
      if (myGen !== gen || opened !== i || !cur) return;
      // Posé : plus aucune matrice (texte 2D net), plus rien de composité en
      // 3D, l'écran s'allume.
      cur.el.style.transition = 'none';
      cur.el.style.transform = 'none';
      cur.el.classList.add('settled');
      lightPlayer(cur.items[selectedProject[i]] || { p: {} });
      flying = false;
      try { cur.el.focus({ preventScroll: true }); } catch (e) { cur.el.focus(); }
    }, 900);
  }

  // Acceptée même pendant l'ouverture. Premier geste : couper la vidéo ;
  // deuxième : effacer la zone média (fondu de 120 ms, couverture immobile) ;
  // alors seulement la couverture pivote et le livre rejoint sa place.
  function close() {
    if (opened === null || !cur || closing) return;
    cur.player.innerHTML = '';
    cur.gallery = null;
    var i = opened, node = nodes[i], el = cur.el, box = cur.box;
    var myGen = ++gen;
    flying = true;
    closing = true;
    el.classList.remove('settled');
    el.classList.add('closing');
    setHint();

    // Cible : la place fermée du fantôme (la rangée revient à --delta 0),
    // mesurée maintenant : la page a pu défiler depuis l'ouverture.
    var r = node.el.getBoundingClientRect();
    var k = Math.max(0.05, r.height / box.Hc);
    var dx = restLeft(node) - box.left, dy = r.bottom - (box.top + box.Hc);
    var sp = setSpine3d(node, k);
    // Départ explicite (et non « none ») : les deux bouts de la transition
    // ont la même liste de fonctions, la perspective est constante en vol.
    el.style.transition = 'none';
    el.style.transform = bookTransform(0, 0, 1, 0);
    sp.style.transition = 'none';
    sp.style.opacity = '0';
    void el.offsetWidth;
    el.style.transition = 'transform ' + ms(600) + ' ' + EASE + ' ' + ms(FADE_MEDIA);
    el.style.transform = bookTransform(dx, dy, k, 90);
    // Miroir de l'ouverture : la face tranche n'apparaît qu'une fois le
    // livre tourné d'une vingtaine de degrés (jamais de fil au-dessus du livre).
    sp.style.transition = 'opacity ' + ms(120) + ' linear ' + ms(FADE_MEDIA + 140);
    sp.style.opacity = '1';
    resetRows();
    stage.classList.remove('is-open');
    closeBtn.classList.remove('on');

    Site.afterTransition(el, 'transform', function () {
      if (myGen !== gen) return;
      finishClose(i, true);
    }, 1100);
  }

  function finishClose(i, refocus) {
    if (cur) clearTimeout(cur.textTimer);
    layer.innerHTML = '';
    cur = null;
    var node = nodes[i];
    if (node) {
      node.el.classList.remove('ghost');
      node.el.setAttribute('aria-expanded', 'false');
    }
    nodes.forEach(function (n) { n.el.removeAttribute('data-side'); n.el.removeAttribute('tabindex'); });
    lockedScroll = null;
    stage.classList.remove('is-open');
    resetRows();
    closeBtn.classList.remove('on');
    opened = null;
    flying = false;
    closing = false;
    setHint();
    if (node && refocus) { try { node.el.focus({ preventScroll: true }); } catch (e) {} }
  }

  // Autre tranche cliquée pendant qu'un livre est ouvert : la couverture
  // s'efface sans vol de retour, la suivante part de sa place ; l'écartement
  // repart de l'état courant (un seul mouvement de rangée).
  function switchTo(j) {
    if (flying || opened === null || !cur || !nodes[j] || j === opened) return;
    var i = opened, old = cur.el;
    cur.player.innerHTML = '';
    cur.gallery = null;
    clearTimeout(cur.textTimer);
    ++gen;
    old.style.transition = 'opacity ' + ms(200) + ' ease';
    old.style.opacity = '0';
    old.style.pointerEvents = 'none';
    Site.afterTransition(old, 'opacity', function () {
      if (old.parentNode) old.parentNode.removeChild(old);
    }, 400);
    nodes[i].el.classList.remove('ghost');
    nodes[i].el.setAttribute('aria-expanded', 'false');
    opened = null;
    cur = null;
    open(j);
  }

  /* ---------- Redimensionnement ---------- */
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(onResize, 120);
  });
  function onResize() {
    if (!content || !nodes.length) return;
    if (flying) { resizeTimer = setTimeout(onResize, 300); return; }
    var now = measure();
    // Franchissement du breakpoint, ou changement de mode (rangée ↔ étages)
    // ou de largeur en étages (la répartition des livres changerait) :
    // fermeture instantanée, puis reconstruction. Une hauteur seule qui varie
    // (barre d'adresse du téléphone) ne ferme rien : tout se replace.
    if (opened !== null && (geo.mobile !== now.mobile || geo.tiered !== now.tiered || (now.tiered && geo.stageW !== now.stageW))) {
      ++gen;
      finishClose(opened, false);
      build(content);
      return;
    }
    if (opened === null) { layout(); return; }
    // Livre ouvert : tout se replace sans animation, le média est conservé.
    stage.classList.add('no-anim');
    cur.el.classList.add('no-anim');
    lockedScroll = null;
    layout();
    lockedScroll = scroll.scrollLeft;
    placeCover(coverBox(geo));
    spread(opened, cur.box);
    updateNav();
    void stage.offsetWidth;
    requestAnimationFrame(function () {
      stage.classList.remove('no-anim');
      if (cur) cur.el.classList.remove('no-anim');
    });
  }

  /* ---------- Interactions ---------- */
  // Clic dans le fond de la scène, sur une planche ou entre les livres d'un
  // étage : referme. Un clic sur la couverture ne ferme pas (on y regarde une
  // vidéo ou des photos).
  stage.addEventListener('click', function (e) {
    var t = e.target, c = t.classList;
    if (t === stage || t === scroll || (c && (c.contains('shelf-row') || c.contains('shelf-tier') || c.contains('shelf-board')))) close();
  });
  closeBtn.addEventListener('click', close);

  // Rangée débordante : la molette verticale fait défiler horizontalement.
  scroll.addEventListener('wheel', function (e) {
    if (!overflow || opened !== null) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      scroll.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }, { passive: false });

  // Livre ouvert : la rangée ne bouge plus (focus, recherche dans la page…).
  scroll.addEventListener('scroll', function () {
    if (lockedScroll !== null && scroll.scrollLeft !== lockedScroll) scroll.scrollLeft = lockedScroll;
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(); return; }
    // Livre ouvert : ↑ ↓ font défiler le texte d'une page quand il en reste.
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (cur && !flying && pageText(e.key === 'ArrowDown' ? 1 : -1)) { e.preventDefault(); updateNav(); }
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var dir = e.key === 'ArrowRight' ? 1 : -1;
    // Galerie affichée : les flèches feuillettent photos et texte, pas les livres.
    if (cur && cur.gallery && !flying) { e.preventDefault(); navigate(dir); return; }
    if (opened !== null) {
      var j = opened + dir;
      if (nodes[j]) { e.preventDefault(); switchTo(j); }
      return;
    }
    var a = document.activeElement;
    if (a && a.classList && a.classList.contains('book')) {
      var k = parseInt(a.getAttribute('data-index'), 10) + dir;
      if (nodes[k]) { e.preventDefault(); nodes[k].el.focus(); }
    }
  });

  window.addEventListener('DOMContentLoaded', function () {
    Site.mountChrome();
    Site.loadContent().then(function (json) {
      build(json);
      var params = new URLSearchParams(location.search);
      if (params.has('open')) {
        var idx = parseInt(params.get('open'), 10);
        if (!isNaN(idx) && idx >= 0 && idx < clients.length) open(idx);
      }
    });
  });
})();
