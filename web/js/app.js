/* ============================================================================
   ASSET BOOK — catalog UI
   Vanilla JS, one rAF for every preview canvas.
   ========================================================================== */
(function () {
  'use strict';

  var MANIFEST = window.EFFECT_MANIFEST || { effects: [], categories: [], stats: {} };
  var EFFECTS = MANIFEST.effects || [];
  var CATS = MANIFEST.categories || [];

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(str) {
    return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (err) { /* storage blocked — previews still work */ }
    return null;
  }
  function readJSON(key, fallback) {
    try { return JSON.parse(store(key) || 'null') || fallback; } catch (err) { return fallback; }
  }

  var catMap = new Map(CATS.map(function (c) { return [c.key, c]; }));
  var effectMap = new Map(EFFECTS.map(function (e) { return [e.id, e]; }));

  var prefersStill = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var state = {
    q: '',
    cat: 'all',
    favOnly: false,
    sort: store('assetbook:sort') || 'curated',
    motion: store('assetbook:motion') !== '0' && !prefersStill,
    favs: new Set(readJSON('assetbook:favs', [])),
    bg: store('assetbook:bg') || 'night',
    damage: store('assetbook:damage') !== '0',
    sound: store('assetbook:sound') === '1'
  };

  var view = { list: EFFECTS.slice() };
  var players = new Map();      // id -> Player
  var inView = new Set();
  var cards = new Map();        // id -> article
  var rendered = new Set();
  var drawer = { open: false, effect: null, player: null, lastFocus: null };

  var grid = $('#grid');
  var emptyEl = $('#empty');
  var chipsEl = $('#cats');
  var searchEl = $('#search');
  var motionBtn = $('#motion');
  var sortEl = $('#sort');
  var dEl = $('#drawer');
  var scrim = $('#scrim');
  var canvasD = $('#d-canvas');
  var toastEl = $('#toast');

  /* ------------------------------------------------------------- chips ---- */
  function chipHTML(item, isOn, isFav) {
    return '<button type="button" class="chip' + (isOn ? ' is-on' : '') + '" data-key="' + item.key + '"' +
      (isOn ? ' aria-pressed="true"' : ' aria-pressed="false"') +
      ' style="--c:' + item.color + '">' +
      (isFav ? '<span aria-hidden="true" style="color:var(--gold);font-size:10px">★</span>'
             : '<i class="dot" style="--c:' + item.color + '"></i>') +
      '<span>' + esc(item.label) + '</span><span class="n">' + item.n + '</span></button>';
  }

  function buildChips() {
    var items = [{ key: 'all', label: 'Tout', color: '#e7c37d', n: EFFECTS.length }];
    CATS.forEach(function (c) {
      var n = EFFECTS.filter(function (e) { return e.category === c.key; }).length;
      if (n) items.push({ key: c.key, label: c.label, color: c.color, n: n });
    });
    var html = items.map(function (item) {
      return chipHTML(item, state.cat === item.key && !state.favOnly, false);
    }).join('');
    html += chipHTML({ key: 'fav', label: 'Favoris', color: '#e7c37d', n: state.favs.size }, state.favOnly, true);
    chipsEl.innerHTML = html;

    $$('.chip', chipsEl).forEach(function (chip) {
      chip.addEventListener('click', function () {
        var key = chip.dataset.key;
        if (key === 'fav') {
          state.favOnly = !state.favOnly;
        } else {
          state.favOnly = false;
          state.cat = key;
        }
        buildChips();
        applyFilter();
      });
    });
  }

  /* ------------------------------------------------------------- cards ---- */
  function cardHTML(e) {
    var cat = catMap.get(e.category) || { label: e.category, color: '#888' };
    var tags = (e.tags || []).slice(0, 3).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    return '' +
      '<button class="card__open" type="button" aria-label="Inspecter ' + esc(e.name) + '"></button>' +
      '<div class="card__stage">' +
        '<canvas width="640" height="360" aria-hidden="true"></canvas>' +
        '<div class="card__badges">' +
          '<span class="badge badge--cat" style="--c:' + cat.color + '">' +
            '<i class="dot" style="--c:' + cat.color + '"></i>' + esc(cat.label) +
          '</span>' +
          '<span class="card__right">' +
            '<span class="badge badge--dur">' + e.duration.toFixed(2).replace('.', ',') + ' s</span>' +
            '<button class="card__fav" type="button" aria-label="Favori" aria-pressed="false" title="Favori">★</button>' +
          '</span>' +
        '</div>' +
        '<button class="card__replay" type="button" aria-label="Rejouer" title="Rejouer">↻</button>' +
      '</div>' +
      '<div class="card__body">' +
        '<h3 class="card__name">' + esc(e.name) + '</h3>' +
        '<p class="card__id">' + esc(e.id) + '</p>' +
        '<p class="card__tags">' + tags + '</p>' +
      '</div>';
  }

  function buildCards() {
    var frag = document.createDocumentFragment();
    EFFECTS.forEach(function (e) {
      var card = document.createElement('article');
      card.className = 'card';
      card.dataset.id = e.id;
      card.innerHTML = cardHTML(e);
      cards.set(e.id, card);
      frag.appendChild(card);

      $('.card__open', card).addEventListener('click', function () { openEffect(e.id); });
      $('.card__fav', card).addEventListener('click', function (ev) {
        ev.stopPropagation();
        toggleFav(e.id);
      });
      $('.card__replay', card).addEventListener('click', function (ev) {
        ev.stopPropagation();
        var p = ensurePlayer(e);
        if (p) { p.play(); p.render(); }
      });
      card.addEventListener('mouseenter', function () {
        if (!state.motion || drawer.open) return;
        var p = ensurePlayer(e);
        if (p && !inView.has(e.id)) { /* never played off-screen */ }
        if (p) p.play();
      });
      card.addEventListener('focusin', function () {
        if (!state.motion || drawer.open) return;
        var p = ensurePlayer(e);
        if (p) p.play();
      });
    });
    grid.appendChild(frag);
    syncFavUI();
  }

  function ensurePlayer(e) {
    if (players.has(e.id)) return players.get(e.id);
    var card = cards.get(e.id);
    if (!card) return null;
    var canvas = $('canvas', card);
    if (!canvas) return null;
    var p = window.EffectLab.player(canvas, e, { loop: true, bg: 'night', gap: 0.22, speed: 1 });
    players.set(e.id, p);
    p.render();
    rendered.add(e.id);
    return p;
  }

  function syncFavUI() {
    cards.forEach(function (card, id) {
      var on = state.favs.has(id);
      var btn = $('.card__fav', card);
      if (btn) {
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
        btn.innerHTML = on ? '★' : '☆';
      }
    });
    var dfav = $('#d-fav');
    if (dfav) {
      var on = drawer.effect ? state.favs.has(drawer.effect.id) : false;
      dfav.classList.toggle('is-on', on);
      dfav.setAttribute('aria-pressed', String(on));
    }
  }

  function toggleFav(id) {
    if (state.favs.has(id)) state.favs.delete(id); else state.favs.add(id);
    store('assetbook:favs', JSON.stringify(Array.from(state.favs)));
    syncFavUI();
    buildChips();
    if (state.favOnly) applyFilter();
    showToast(state.favs.has(id) ? 'Ajouté aux favoris' : 'Retiré des favoris');
  }

  /* ----------------------------------------------------------- filtering -- */
  function matches(e, q) {
    if (!q) return true;
    var hay = norm([e.name, e.id, e.description, (e.tags || []).join(' '), e.category].join(' '));
    return q.split(/\s+/).every(function (word) { return hay.indexOf(word) !== -1; });
  }

  function applyFilter() {
    var q = norm(state.q.trim());
    var list = EFFECTS.filter(function (e) {
      if (state.cat !== 'all' && e.category !== state.cat) return false;
      if (state.favOnly && !state.favs.has(e.id)) return false;
      return matches(e, q);
    });
    if (state.sort === 'name') {
      list.sort(function (a, b) { return a.name.localeCompare(b.name, 'fr'); });
    } else if (state.sort === 'duration') {
      list.sort(function (a, b) { return a.duration - b.duration || a.name.localeCompare(b.name, 'fr'); });
    }
    view.list = list;

    var shown = new Set(list.map(function (e) { return e.id; }));
    cards.forEach(function (card, id) {
      card.classList.toggle('is-hidden', !shown.has(id));
    });

    players.forEach(function (p, id) {
      if (!shown.has(id)) { p.pause(); }
      else if (state.motion && inView.has(id) && !drawer.open) { p.play(); }
    });

    var count = $('#result-count');
    var label = list.length === EFFECTS.length
      ? '<b>' + list.length + '</b> effets'
      : '<b>' + list.length + '</b> effet' + (list.length > 1 ? 's' : '') + ' sur ' + EFFECTS.length;
    if (state.cat !== 'all') {
      var c = catMap.get(state.cat);
      label += ' · ' + (c ? c.label : state.cat);
    }
    if (state.favOnly) label += ' · favoris';
    if (q) label += ' · « ' + esc(state.q.trim()) + ' »';
    count.innerHTML = label;

    emptyEl.hidden = list.length > 0;
  }

  /* ------------------------------------------------------------ observer -- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var id = entry.target.dataset.id;
      var e = effectMap.get(id);
      if (!e) return;
      if (entry.isIntersecting) {
        inView.add(id);
        var p = ensurePlayer(e);
        if (p && state.motion && !drawer.open) p.play();
      } else {
        inView.delete(id);
        var pl = players.get(id);
        if (pl) pl.pause();
      }
    });
  }, { rootMargin: '180px 0px' });

  /* -------------------------------------------------------------- ticker -- */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    players.forEach(function (p) {
      if (p.playing) { p.update(dt); p.render(); }
    });
    if (drawer.player && drawer.open) {
      drawer.player.update(dt);
      drawer.player.render();
      var hud = $('#d-time');
      if (hud) hud.textContent = (drawer.player.t * drawer.player.meta.duration).toFixed(2) + ' s';
    }
    requestAnimationFrame(frame);
  }

  /* -------------------------------------------------------------- drawer -- */
  function snippet(e) {
    var c = e.colors || { primary: '#ffb35c', secondary: '#ffe9c4' };
    var baseHits = (e.impact && e.impact.count) || 1;
    var baseSpread = (e.impact && e.impact.spread) || 0;
    var times = (e.impact && e.impact.times) || [];
    return [
      '<!-- ASSET BOOK · ' + e.name + ' -->',
      '<script src="web/js/core.js"><\/script>',
      '<script src="' + e.file + '"><\/script>',
      '',
      '<canvas id="fx" width="320" height="180"></canvas>',
      '<script>',
      '  const meta = {',
      '    id: "' + e.id + '", duration: ' + e.duration + ', blend: "' + e.blend + '",',
      '    impact: { times: [' + times.join(', ') + '] }',
      '  };',
      '  const fx = EffectLab.player(document.getElementById("fx"), meta, {',
      '    colors: ["' + c.primary + '", "' + c.secondary + '"],',
      '    hits: ' + baseHits + ',        // 1..12 coups',
      '    spread: ' + baseSpread + ',      // dispersion en px',
      '    damage: false          // le damage text est géré par ton moteur',
      '  });',
      '  fx.onImpact(({ index, time, x, y }) => {',
      '    // spawn damage text, jouer le sfx, appliquer le hitstop…',
      '    console.log("impact", index, time, x, y);',
      '  });',
      '  fx.play();',
      '  fx.impacts(); // -> [{ index, time, x, y, value }]',
      '<\/script>'
    ].join('\n');
  }

  function updateImpactPanel() {
    if (!drawer.player) return;
    var list = drawer.player.impacts();
    var hint = $('#d-impact-hint');
    var wrap = $('#d-impact-list');
    if (!list.length) {
      hint.innerHTML = 'Fx d’ambiance : aucun impact — le damage text et le son ne se déclenchent pas.';
      wrap.innerHTML = '';
      return;
    }
    hint.innerHTML = '<b>' + list.length + '</b> impact' + (list.length > 1 ? 's' : '') +
      ' sur ' + drawer.player.meta.duration.toFixed(2).replace('.', ',') +
      ' s · chaque impact est un event pour le moteur.';
    wrap.innerHTML = list.slice(0, 9).map(function (h, i) {
      return '<span' + (i === 0 ? ' class="hot"' : '') + '>#' + (h.index + 1) + ' ' +
        h.time.toFixed(2).replace('.', ',') + 's</span>';
    }).join('') + (list.length > 9 ? '<span>+' + (list.length - 9) + '</span>' : '');
  }

  function openEffect(id, opts) {
    opts = opts || {};
    var e = effectMap.get(id);
    if (!e) return;
    if (!drawer.open) drawer.lastFocus = document.activeElement;

    drawer.open = true;
    drawer.effect = e;

    var cat = catMap.get(e.category) || { label: e.category, color: '#888' };
    $('#d-cat').textContent = cat.label.toUpperCase();
    $('#d-cat').style.color = cat.color;
    $('#d-name').textContent = e.name;
    $('#d-id').textContent = e.id;
    $('#d-desc').textContent = e.description;
    $('#d-dur').textContent = e.duration.toFixed(2).replace('.', ',') + ' s';
    $('#d-blend').textContent = e.blend;
    $('#d-stage').textContent = '320 × 180';
    $('#d-tags').textContent = (e.tags || []).join(' · ');
    $('#d-open').href = '../' + e.file;
    $('#d-dl').href = '../' + e.file;
    $('#d-dl').download = e.id + '.js';
    $('#d-code').textContent = snippet(e);
    $('#d-path').textContent = e.path + '/';

    var speed = $('#d-speed');
    speed.value = String(Number(store('assetbook:speed') || 1));
    $('#v-speed').textContent = speed.value + '×';

    var base = e.colors || { primary: '#ffb35c', secondary: '#ffe9c4' };
    var saved = (store('assetbook:col:' + e.id) || '').split(',');
    var colA = /^#[0-9a-f]{6}$/i.test(saved[0] || '') ? saved[0] : base.primary;
    var colB = /^#[0-9a-f]{6}$/i.test(saved[1] || '') ? saved[1] : base.secondary;
    $('#d-color-a').value = colA;
    $('#d-color-b').value = colB;
    $('#d-hex-a').textContent = colA;
    $('#d-hex-b').textContent = colB;
    $('#v-colors').textContent = (colA === base.primary && colB === base.secondary) ? 'défaut' : 'perso';

    var baseHits = (e.impact && e.impact.count) || 1;
    var baseSpread = (e.impact && e.impact.spread) || 0;
    $('#d-hits').value = String(baseHits);
    $('#d-spread').value = String(baseSpread);
    $('#v-hits').textContent = String(baseHits);
    $('#v-spread').textContent = baseSpread + ' px';
    $('#d-damage').setAttribute('aria-checked', String(state.damage));
    $('#d-sound').setAttribute('aria-pressed', String(state.sound));

    $$('#d-bg button').forEach(function (b) {
      b.classList.toggle('is-on', b.dataset.bg === state.bg);
    });

    drawer.player = window.EffectLab.player(canvasD, e, {
      loop: !(e.loopable === false),
      bg: state.bg,
      gap: 0.55,
      speed: Number(speed.value),
      colors: [colA, colB],
      hits: baseHits,
      spread: baseSpread,
      damage: state.damage
    });
    drawer.player.onImpact(function () {
      if (state.sound && window.EffectLabSFX) window.EffectLabSFX.play(e.sfx || 'impact');
    });
    drawer.player.play();
    drawer.player.render();
    updateImpactPanel();

    $('#d-loop').setAttribute('aria-pressed', String(drawer.player.opts.loop));
    dEl.classList.add('is-open');
    dEl.setAttribute('aria-hidden', 'false');
    scrim.hidden = false;
    document.body.classList.add('no-scroll');
    syncFavUI();

    // pause the wall while inspecting
    players.forEach(function (p) { p.pause(); });

    dEl.focus({ preventScroll: true });
    if (opts.push !== false) {
      history.pushState({ fx: id }, '', '#/fx/' + id);
    }
  }

  function closeDrawer(opts) {
    opts = opts || {};
    if (!drawer.open) return;
    drawer.open = false;
    dEl.classList.remove('is-open');
    dEl.setAttribute('aria-hidden', 'true');
    scrim.hidden = true;
    document.body.classList.remove('no-scroll');
    if (drawer.player) { drawer.player.pause(); drawer.player = null; }
    players.forEach(function (p, id) {
      if (state.motion && inView.has(id)) p.play();
    });
    if (opts.push !== false && location.hash.indexOf('#/fx/') === 0) {
      history.pushState({}, '', '#/');
    }
    if (drawer.lastFocus && drawer.lastFocus.isConnected) {
      try { drawer.lastFocus.focus({ preventScroll: true }); } catch (err) { /* noop */ }
    }
  }

  function stepDrawer(dir) {
    if (!drawer.open || !view.list.length) return;
    var idx = view.list.findIndex(function (e) { return e.id === drawer.effect.id; });
    if (idx === -1) idx = 0;
    var next = view.list[(idx + dir + view.list.length) % view.list.length];
    openEffect(next.id);
  }

  function updateHashFromURL() {
    var m = /^#\/fx\/([a-z0-9-]+)$/.exec(location.hash || '');
    if (m && effectMap.has(m[1])) openEffect(m[1], { push: false });
    else if (drawer.open) closeDrawer({ push: false });
  }

  /* --------------------------------------------------------------- misc --- */
  var toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 1800);
  }

  function copy(text, okMsg) {
    function done() { showToast(okMsg); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (err) { showToast('Copie impossible'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  function applyMotion() {
    motionBtn.setAttribute('aria-checked', String(state.motion));
    store('assetbook:motion', state.motion ? '1' : '0');
    players.forEach(function (p, id) {
      if (state.motion) {
        if (inView.has(id) && !drawer.open) p.play();
      } else {
        p.pause();
        p.seek(0.42);
      }
    });
    if (!state.motion) rendered.forEach(function () {});
  }

  /* --------------------------------------------------------------- wiring -- */
  searchEl.addEventListener('input', function () {
    state.q = searchEl.value;
    applyFilter();
  });

  motionBtn.addEventListener('click', function () {
    state.motion = !state.motion;
    applyMotion();
    showToast(state.motion ? 'Aperçus animés' : 'Aperçus figés');
  });

  sortEl.value = state.sort;
  sortEl.addEventListener('change', function () {
    state.sort = sortEl.value;
    store('assetbook:sort', state.sort);
    applyFilter();
  });

  $('#empty-reset').addEventListener('click', function () {
    state.q = '';
    state.cat = 'all';
    state.favOnly = false;
    searchEl.value = '';
    buildChips();
    applyFilter();
  });

  scrim.addEventListener('click', function () { closeDrawer(); });
  $('#d-close').addEventListener('click', function () { closeDrawer(); });
  $('#d-prev').addEventListener('click', function () { stepDrawer(-1); });
  $('#d-next').addEventListener('click', function () { stepDrawer(1); });

  $('#d-replay').addEventListener('click', function () {
    if (drawer.player) { drawer.player.play(); drawer.player.render(); }
  });

  $('#d-loop').addEventListener('click', function () {
    if (!drawer.player) return;
    var next = !drawer.player.opts.loop;
    drawer.player.opts.loop = next;
    this.setAttribute('aria-pressed', String(next));
    if (next) drawer.player.play();
    else drawer.player.play();
  });

  $('#d-speed').addEventListener('input', function () {
    var v = Number(this.value);
    $('#v-speed').textContent = v + '×';
    store('assetbook:speed', String(v));
    if (drawer.player) drawer.player.opts.speed = v;
  });

  function readColors() {
    var a = $('#d-color-a').value;
    var b = $('#d-color-b').value;
    $('#d-hex-a').textContent = a;
    $('#d-hex-b').textContent = b;
    $('#v-colors').textContent = 'perso';
    if (drawer.effect) store('assetbook:col:' + drawer.effect.id, a + ',' + b);
    if (drawer.player) drawer.player.setColors(a, b);
  }

  $('#d-color-a').addEventListener('input', readColors);
  $('#d-color-b').addEventListener('input', readColors);

  $('#d-color-reset').addEventListener('click', function () {
    if (!drawer.effect) return;
    var base = drawer.effect.colors || { primary: '#ffb35c', secondary: '#ffe9c4' };
    $('#d-color-a').value = base.primary;
    $('#d-color-b').value = base.secondary;
    $('#d-hex-a').textContent = base.primary;
    $('#d-hex-b').textContent = base.secondary;
    $('#v-colors').textContent = 'défaut';
    store('assetbook:col:' + drawer.effect.id, null);
    if (drawer.player) drawer.player.setColors(base.primary, base.secondary);
  });

  $('#d-hits').addEventListener('input', function () {
    var v = Math.round(Number(this.value));
    $('#v-hits').textContent = String(v);
    if (drawer.player) drawer.player.setHits(v);
    updateImpactPanel();
  });

  $('#d-spread').addEventListener('input', function () {
    var v = Number(this.value);
    $('#v-spread').textContent = v + ' px';
    if (drawer.player) drawer.player.setSpread(v);
    updateImpactPanel();
  });

  $('#d-damage').addEventListener('click', function () {
    state.damage = !state.damage;
    this.setAttribute('aria-checked', String(state.damage));
    store('assetbook:damage', state.damage ? '1' : '0');
    if (drawer.player) {
      drawer.player.opts.damage = state.damage;
      drawer.player.render();
    }
    showToast(state.damage ? 'Damage text activé' : 'Damage text masqué');
  });

  $('#d-sound').addEventListener('click', function () {
    state.sound = !state.sound;
    this.setAttribute('aria-pressed', String(state.sound));
    store('assetbook:sound', state.sound ? '1' : '0');
    if (state.sound && window.EffectLabSFX) {
      window.EffectLabSFX.unlock();
      if (drawer.effect) window.EffectLabSFX.play(drawer.effect.sfx || 'impact');
    }
    showToast(state.sound ? 'Bruitage activé' : 'Bruitage coupé');
  });

  $$('#d-bg button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.bg = b.dataset.bg;
      store('assetbook:bg', state.bg);
      $$('#d-bg button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      if (drawer.player) { drawer.player.opts.bg = state.bg; drawer.player.render(); }
    });
  });

  $('#d-fav').addEventListener('click', function () {
    if (drawer.effect) toggleFav(drawer.effect.id);
  });

  $('#d-copy').addEventListener('click', function () {
    if (!drawer.effect) return;
    copy(drawer.effect.file, 'Chemin copié');
  });

  $('#d-copy-code').addEventListener('click', function () {
    if (!drawer.effect) return;
    copy($('#d-code').textContent, 'Snippet copié');
  });

  window.addEventListener('keydown', function (ev) {
    var tag = (ev.target && ev.target.tagName) || '';
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag);
    if (ev.key === '/' && !typing) {
      ev.preventDefault();
      searchEl.focus();
      searchEl.select();
      return;
    }
    if (ev.key === 'Escape') {
      if (drawer.open) { closeDrawer(); }
      else if (document.activeElement === searchEl) {
        searchEl.value = '';
        state.q = '';
        searchEl.blur();
        applyFilter();
      }
      return;
    }
    if (!drawer.open || typing) return;
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); stepDrawer(-1); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); stepDrawer(1); }
  });

  window.addEventListener('popstate', updateHashFromURL);

  var topbar = $('.topbar');
  var main = $('#main');
  window.addEventListener('scroll', function () {
    topbar.classList.toggle('is-stuck', main.getBoundingClientRect().top < 0 || window.scrollY > 8);
  }, { passive: true });

  /* ----------------------------------------------------------------- boot -- */
  function boot() {
    $('#nav-count').textContent = String(EFFECTS.length);
    $('#rail-note').textContent = EFFECTS.length + ' effets · ' + CATS.length + ' catégories\nstage 320×180 · canvas 2d';
    var gen = MANIFEST.generatedAt ? new Date(MANIFEST.generatedAt) : null;
    $('#foot-stats').textContent = 'ASSET BOOK v1.0 · ' + EFFECTS.length + ' effets · ' +
      (gen ? 'build ' + gen.toLocaleDateString('fr-FR') : 'manifest local');
    $('#sort').value = state.sort;

    buildCards();
    buildChips();
    applyFilter();

    cards.forEach(function (card) { io.observe(card); });
    motionBtn.setAttribute('aria-checked', String(state.motion));
    if (!state.motion) {
      // static frame for every card once it is built
      EFFECTS.forEach(function (e) { var p = ensurePlayer(e); if (p) p.seek(0.42); });
    } else {
      // static first paint until the observer kicks in
      requestAnimationFrame(function () {
        players.forEach(function (p) { if (!inView.has(p.meta.id)) p.render(); });
      });
    }

    if (!EFFECTS.length) {
      emptyEl.hidden = false;
      $('.empty__title').textContent = 'Catalogue vide.';
      $('.empty__text').textContent = 'Lance `node tools/build.mjs` après avoir ajouté des effets.';
    }

    updateHashFromURL();
    requestAnimationFrame(frame);

    // small debug surface used by the QA pass and by curious agents
    window.ASSETBOOK = {
      state: state,
      effects: EFFECTS,
      categories: CATS,
      players: players,
      view: view,
      open: openEffect,
      close: closeDrawer
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
