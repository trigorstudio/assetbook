/* ASSET BOOK · Shaders tab UI (animated previews) */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var drawer = null, canvas = null;
  var active = null;
  var seeds = {};
  var values = {};
  var cards = {};
  var time = 0;
  var playing = true;
  var timer = null;
  var last = 0;
  var renderTimer = null;

  function defaults(type) {
    if (!values[type.id]) {
      var v = {};
      (type.params || []).forEach(function (p) { v[p.key] = p.value; });
      values[type.id] = v;
    }
    return values[type.id];
  }

  function seedFor(type) {
    if (seeds[type.id] === undefined) seeds[type.id] = 1337;
    return seeds[type.id];
  }

  function renderTo(cv, type, w, h, t, seed) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    try {
      type.render(ctx, w, h, defaults(type), seed === undefined ? seedFor(type) : seed, t === undefined ? 1.4 : t);
    } catch (err) {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '12px monospace';
      ctx.fillText('shader error: ' + err.message, 12, 22);
    }
  }

  function card(type) {
    var art = document.createElement('article');
    art.className = 'card algo-card shader-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + type.name);
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:#8fd6ff"><i class="dot" style="--c:#8fd6ff"></i>' + type.badge + '</span><span class="badge badge--dur">' + type.kind + '</span></div>' +
      '</div>' +
      '<div class="card__body"><h3 class="card__name">' + type.name + '</h3><p class="card__id">' + type.id + '</p>' +
      '<p class="card__tags">' + type.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</p></div>';
    var cv = art.querySelector('canvas');
    cards[type.id] = cv;
    renderTo(cv, type, 320, 180, 1.4);
    art.addEventListener('click', function () { open(type); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(type); }
    });
    return art;
  }

  function buildGrid() {
    var grid = el('shader-grid');
    if (!grid) return;
    grid.innerHTML = '';
    (window.SHADER ? window.SHADER.types : []).forEach(function (t) { grid.appendChild(card(t)); });
    var count = el('shader-count');
    if (count) count.textContent = (window.SHADER ? window.SHADER.types.length : 0) + ' shaders';
    var rail = el('nav-shaders-count');
    if (rail) rail.textContent = String(window.SHADER ? window.SHADER.types.length : 0);
  }

  function paramsUI(type) {
    var box = el('s-params');
    box.innerHTML = '';
    var v = defaults(type);
    (type.params || []).forEach(function (p) {
      var row = document.createElement('label');
      row.className = 'ctl';
      row.innerHTML = '<span><span>' + p.label + '</span> <b>' + v[p.key] + '</b></span>' +
        '<input type="range" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" value="' + v[p.key] + '">';
      var input = row.querySelector('input');
      var out = row.querySelector('b');
      input.addEventListener('input', function () {
        v[p.key] = Number(input.value);
        out.textContent = input.value;
        if (renderTimer) clearTimeout(renderTimer);
        renderTimer = setTimeout(function () { renderTimer = null; draw(); }, 60);
      });
      box.appendChild(row);
    });
  }

  function draw() {
    if (!active || !canvas) return;
    renderTo(canvas, active, 800, 450, time);
    var hud = el('s-time');
    if (hud) hud.textContent = time.toFixed(2) + ' s';
  }

  function loop() {
    var now = performance.now();
    var dt = Math.min(0.06, (now - last) / 1000 || 0);
    last = now;
    if (!active) return;
    if (playing) time += dt;
    draw();
  }

  function open(type) {
    if (!drawer) return;
    active = type;
    time = 0;
    playing = true;
    var play = el('s-play');
    if (play) { play.textContent = 'Pause'; play.setAttribute('aria-pressed', 'true'); }
    var seedField = el('s-seed-input');
    if (seedField) seedField.value = seedFor(type);

    el('s-name').textContent = type.name;
    el('s-id').textContent = type.id;
    el('s-desc').textContent = type.description;
    el('s-tags').innerHTML = type.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('');
    var openLink = el('s-open');
    var dlLink = el('s-dl');
    if (openLink && type.file) openLink.href = type.file;
    if (dlLink && type.file) dlLink.href = type.file;
    paramsUI(type);

    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('sscrim').hidden = false;
    document.body.classList.add('no-scroll');
    draw();
    if (!timer) { last = performance.now(); timer = setInterval(loop, 33); }
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    var s = el('sscrim');
    if (s) s.hidden = true;
    document.body.classList.remove('no-scroll');
    active = null;
    if (timer) { clearInterval(timer); timer = null; }
  }

  function reroll() {
    if (!active) return;
    var seed = Math.floor(Math.random() * 1e6);
    seeds[active.id] = seed;
    var input = el('s-seed-input');
    if (input) input.value = seed;
    time = 0;
    draw();
    var cv = cards[active.id];
    if (cv) renderTo(cv, active, 320, 180, 1.4);
  }

  function wire() {
    drawer = el('sdrawer');
    canvas = el('s-canvas');
    if (!drawer || !canvas) return;

    el('s-close').addEventListener('click', close);
    el('sscrim').addEventListener('click', close);

    el('s-play').addEventListener('click', function () {
      playing = !playing;
      this.textContent = playing ? 'Pause' : 'Play';
      this.setAttribute('aria-pressed', playing ? 'true' : 'false');
      if (playing) last = performance.now();
    });

    el('s-reset').addEventListener('click', function () {
      if (!active) return;
      var v = values[active.id];
      (active.params || []).forEach(function (p) { v[p.key] = p.value; });
      paramsUI(active);
      time = 0;
      draw();
    });

    el('s-reroll').addEventListener('click', reroll);

    var seedInput = el('s-seed-input');
    if (seedInput) seedInput.addEventListener('change', function () {
      if (!active) return;
      seeds[active.id] = Number(seedInput.value) || 1337;
      time = 0;
      draw();
      var cv = cards[active.id];
      if (cv) renderTo(cv, active, 320, 180, 1.4);
    });

    var full = el('s-full');
    if (full) full.addEventListener('click', function () {
      var prev = document.querySelector('#sdrawer .drawer__preview');
      if (prev.classList.contains('is-fullscreen')) {
        prev.classList.remove('is-fullscreen');
        renderTo(canvas, active, 800, 450, time);
      } else {
        prev.classList.add('is-fullscreen');
        renderTo(canvas, active, 1280, 720, time);
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (!active) return;
      if (ev.key === 'Escape') {
        var prev = document.querySelector('#sdrawer .drawer__preview');
        if (prev && prev.classList.contains('is-fullscreen')) {
          prev.classList.remove('is-fullscreen');
          renderTo(canvas, active, 800, 450, time);
          return;
        }
        close();
      }
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    buildGrid();
    wire();
  }

  function setActive(on) {
    if (on) mount();
    else close();
  }

  window.ShaderLab = { mount: mount, setActive: setActive, open: open };
})();
