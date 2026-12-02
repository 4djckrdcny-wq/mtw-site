/*
 * MTW Story Map
 * Drop-in, dependency-free map of Maine the Way stories.
 *
 * Usage (Squarespace code block):
 *   <link rel="stylesheet" href="…/story-map.css">
 *   <div id="mtw-story-map"
 *        data-stories="…/stories.json"
 *        data-geo="…/maine-geo.json"></div>
 *   <script src="…/story-map.js" defer></script>
 *
 * Data comes from build/build_stories.py (stories) and data/maine-geo.json
 * (Natural Earth outlines, public domain). Coordinates in maine-geo.json are
 * stored as integers: degrees × 1000, [lon, lat, lon, lat, …].
 */
(function () {
  'use strict';

  var W = 808, H = 760;
  var TYPES = {
    Print: { c: '#283344', b: '#FFFFFF', label: 'Print' },
    Blog: { c: '#4C648E', b: '#FFFFFF', label: 'Blog' },
    Substack: { c: '#D6D6AA', b: '#283344', label: 'Substack' },
    VisitMaine: { c: '#B04A2C', b: '#FFFFFF', label: 'VisitMaine' }
  };
  var SUBJECTS = ['All', 'Adventure', 'Travel', 'Food and Drink', 'Farming', 'Nature', 'History', 'Conservation', 'Art and Craft', 'Photography', 'Community'];
  var VIEWS = [
    ['all', 'All of Maine', [-71.25, 42.95, -66.85, 47.5]],
    ['south', 'Southern Coast', [-71.05, 43.0, -69.75, 44.05]],
    ['mid', 'Midcoast & Islands', [-70.05, 43.65, -68.55, 44.6]],
    ['down', 'Downeast & Acadia', [-68.9, 43.95, -66.9, 45.35]],
    ['west', 'Lakes & Mountains', [-71.15, 43.85, -69.6, 45.45]],
    ['north', 'Highlands & North Woods', [-70.4, 44.75, -67.7, 47.5]]
  ];
  var TOWNS = [['Portland', -70.255, 43.661], ['Augusta', -69.779, 44.311], ['Bangor', -68.772, 44.801], ['Bar Harbor', -68.204, 44.387], ['Millinocket', -68.710, 45.657], ['Greenville', -69.590, 45.459], ['Rangeley', -70.643, 44.966], ['Fort Kent', -68.589, 47.258], ['Presque Isle', -68.016, 46.681], ['Rockland', -69.109, 44.104], ['Bethel', -70.791, 44.404], ['Eastport', -66.990, 44.906]];
  var AREAS = [['NEW\nHAMPSHIRE', -71.3, 43.08], ['QUÉBEC', -70.6, 46.85], ['NEW\nBRUNSWICK', -67.2, 46.55], ['GULF OF MAINE', -68.9, 43.45]];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'style') n.style.cssText = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function fmtDate(s) {
    return s.k.slice(5) === '00' ? s.d : MONTHS[+s.k.slice(5, 7) - 1] + ' ' + s.k.slice(0, 4);
  }

  function StoryMap(root, stories, geo) {
    this.root = root;
    this.geo = geo;
    this.state = { view: 'all', type: 'All', subject: 'All', picked: -1 };
    var seen = {};
    this.stories = stories.map(function (s, i) {
      var key = s.la + ',' + s.lo;
      seen[key] = (seen[key] || 0) + 1;
      var print = s.s === 'Print', vm = s.s === 'VisitMaine';
      var live = print ? !!s.av : !!s.u;
      return Object.assign({}, s, {
        id: i, n: seen[key], date: fmtDate(s), tp: s.tp || [],
        where: print ? s.iss : vm ? 'VisitMaine.com' : 'MTW ' + s.s,
        cta: print ? (s.av ? 'Shop ' + s.short : s.short + ' · Sold Out') : vm ? (s.u ? 'Read on VisitMaine' : 'Not Yet Published') : 'Read the Story',
        btn: !live ? '#5E6470' : print ? '#4C648E' : vm ? '#B04A2C' : '#131316',
        live: live
      });
    });
    this.build();
    this.render();
  }

  StoryMap.prototype.set = function (patch) {
    Object.assign(this.state, patch);
    this.render();
  };

  StoryMap.prototype.build = function () {
    var self = this;
    this.root.classList.add('mtw-map');
    this.root.innerHTML = '';
    this.typeRow = el('div', { class: 'mtw-map__filters', role: 'group', 'aria-label': 'Filter by story type' });
    this.subjectRow = el('div', { class: 'mtw-map__filters', role: 'group', 'aria-label': 'Filter by subject' });
    this.viewRow = el('div', { class: 'mtw-map__filters mtw-map__filters--regions', role: 'group', 'aria-label': 'Zoom to a region' });
    this.svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': 'Map of Maine showing story locations' });
    this.layers = {};
    [['nb', 'mtw-map__neighbors'], ['me', 'mtw-map__maine'], ['lk', 'mtw-map__lakes'], ['rv', 'mtw-map__rivers']].forEach(function (l) {
      self.layers[l[0]] = self.svg.appendChild(svgEl('path', { class: l[1] }));
    });
    this.overlay = el('div', { class: 'mtw-map__overlay' });
    this.stage = el('div', { class: 'mtw-map__stage' }, [this.svg, this.overlay, el('span', { class: 'mtw-map__coords', text: '45.2538° N, 69.4455° W' })]);
    this.card = el('article', { class: 'mtw-map__card' });
    this.count = el('div', { class: 'mtw-map__count' });
    this.list = el('ul', { class: 'mtw-map__list' });
    this.root.appendChild(el('div', { class: 'mtw-map__controls' }, [this.typeRow, this.viewRow, this.subjectRow]));
    this.root.appendChild(el('div', { class: 'mtw-map__body' }, [
      el('div', { class: 'mtw-map__panel' }, [this.stage]),
      el('aside', { class: 'mtw-map__aside' }, [this.card, el('div', {}, [this.count, this.list])])
    ]));
  };

  StoryMap.prototype.render = function () {
    var self = this, st = this.state;
    var vw = VIEWS.filter(function (v) { return v[0] === st.view; })[0] || VIEWS[0], b = vw[2];
    var cLon = (b[0] + b[2]) / 2, cLat = (b[1] + b[3]) / 2, kx = Math.cos(cLat * Math.PI / 180);
    var sc = Math.min(W / ((b[2] - b[0]) * kx), H / (b[3] - b[1]));
    function px(lon) { return (lon - cLon) * kx * sc + W / 2; }
    function py(lat) { return H / 2 - (lat - cLat) * sc; }
    function pc(v, d) { return (v / d * 100).toFixed(3) + '%'; }
    function ring(r, close) {
      var d = '';
      for (var i = 0; i < r.length; i += 2) d += (i ? 'L' : 'M') + px(r[i] / 1000).toFixed(1) + ' ' + py(r[i + 1] / 1000).toFixed(1);
      return d + (close ? 'Z' : '');
    }
    ['nb', 'me', 'lk'].forEach(function (k) { self.layers[k].setAttribute('d', self.geo[k].map(function (r) { return ring(r, 1); }).join('')); });
    this.layers.rv.setAttribute('d', this.geo.rv.map(function (r) { return ring(r, 0); }).join(''));
    function inside(x, y, m) { return x > m && x < W - m && y > m && y < H - m; }

    // filters
    this.typeRow.innerHTML = '';
    ['All', 'Print', 'Blog', 'Substack', 'VisitMaine'].forEach(function (t) {
      var on = st.type === t, sw = TYPES[t];
      self.typeRow.appendChild(el('button', { type: 'button', class: 'mtw-map__chip mtw-map__chip--type' + (on ? ' is-on' : ''), 'aria-pressed': String(on), onclick: function () { self.set({ type: t }); } }, [
        el('span', { class: 'mtw-map__swatch', style: sw ? 'background:' + sw.c + ';border-color:' + (sw.b === '#FFFFFF' ? sw.c : sw.b) : '' }),
        document.createTextNode(t === 'All' ? 'All Types' : t)
      ]));
    });
    this.subjectRow.innerHTML = '';
    SUBJECTS.forEach(function (t) {
      var on = st.subject === t;
      self.subjectRow.appendChild(el('button', { type: 'button', class: 'mtw-map__chip' + (on ? ' is-on' : ''), 'aria-pressed': String(on), text: t, onclick: function () { self.set({ subject: t }); } }));
    });
    this.viewRow.innerHTML = '';
    VIEWS.forEach(function (v) {
      var on = v[0] === vw[0];
      self.viewRow.appendChild(el('button', { type: 'button', class: 'mtw-map__chip mtw-map__chip--region' + (on ? ' is-on' : ''), 'aria-pressed': String(on), text: v[1], onclick: function () { self.set({ view: v[0] }); } }));
    });

    // place stories
    var zoomed = vw[0] !== 'all', spread = zoomed ? 9 : 6;
    var placed = this.stories.filter(function (s) {
      return (st.subject === 'All' || s.tp.indexOf(st.subject) > -1) && (st.type === 'All' || s.s === st.type);
    }).map(function (s) {
      var a = s.n * 2.4, r = s.n > 1 ? spread + s.n * (zoomed ? 1.2 : 0.6) : 0;
      return Object.assign({}, s, { x: px(s.lo) + Math.cos(a) * r, y: py(s.la) + Math.sin(a) * r });
    }).filter(function (s) { return inside(s.x, s.y, 4); });
    var sel = placed.filter(function (s) { return s.id === st.picked; })[0] || placed.filter(function (s) { return s.u; })[0] || placed[0];

    // overlay: labels, pins, callout
    this.overlay.innerHTML = '';
    AREAS.forEach(function (a) {
      var x = px(a[1]), y = py(a[2]);
      if (!inside(x, y, 8)) return;
      var hw = Math.max.apply(null, a[0].split('\n').map(function (l) { return l.length; })) * 5.5 + 8;
      x = Math.min(Math.max(x, hw), W - hw);
      self.overlay.appendChild(el('span', { class: 'mtw-map__area', style: 'left:' + pc(x, W) + ';top:' + pc(y, H), text: a[0] }));
    });
    TOWNS.forEach(function (t) {
      var x = px(t[1]), y = py(t[2]);
      if (!inside(x, y, 8)) return;
      var flip = x + t[0].length * 7 + 14 > W - 6;
      self.overlay.appendChild(el('span', { class: 'mtw-map__town' + (flip ? ' is-flipped' : ''), style: 'left:' + pc(x, W) + ';top:' + pc(y, H) }, [el('i'), el('span', { text: t[0] })]));
    });
    placed.forEach(function (s) {
      var on = sel && s.id === sel.id, t = TYPES[s.s];
      self.overlay.appendChild(el('button', {
        type: 'button', class: 'mtw-map__pin' + (on ? ' is-on' : ''), title: s.t, 'aria-label': s.t,
        style: 'left:' + pc(s.x, W) + ';top:' + pc(s.y, H) + ';background:' + t.c + (on ? '' : ';border-color:' + t.b),
        onclick: function () { self.set({ picked: s.id }); }
      }));
    });
    if (sel) {
      var right = sel.x > W - 250;
      this.overlay.appendChild(el('div', { class: 'mtw-map__callout' + (right ? ' is-left' : ''), style: 'left:' + pc(sel.x, W) + ';top:' + pc(sel.y, H), text: sel.t }));
    }

    // card
    this.card.innerHTML = '';
    if (sel) {
      var t = TYPES[sel.s];
      var photo = el('div', { class: 'mtw-map__photo' + (sel.s === 'Print' && /squarespace/.test(sel.im || '') ? ' is-cover' : '') });
      if (sel.im) {
        var img = el('img', { src: /squarespace-cdn\.com/.test(sel.im) ? sel.im.split('?')[0] + '?format=750w' : sel.im, alt: '', loading: 'lazy', decoding: 'async' });
        img.onerror = function () { this.remove(); };
        photo.appendChild(img);
      }
      this.card.appendChild(sel.live ? el('a', { class: 'mtw-map__photo-link', href: sel.u, target: sel.s === 'Print' ? '_self' : '_blank', rel: 'noopener', 'aria-hidden': 'true', tabindex: '-1' }, [photo]) : photo);
      this.card.appendChild(el('div', { class: 'mtw-map__card-body' }, [
        el('div', { class: 'mtw-map__meta mtw-map__meta--accent' }, [el('span', { class: 'mtw-map__swatch', style: 'background:' + t.c + ';border-color:' + (t.b === '#FFFFFF' ? t.c : t.b) }), el('span', { text: sel.where })]),
        el('h2', { class: 'mtw-map__title', text: sel.t }),
        sel.dk ? el('p', { class: 'mtw-map__dek', text: sel.dk }) : null,
        el('div', { class: 'mtw-map__meta', text: sel.p + (sel.date ? ' · ' + sel.date : '') }),
        el('div', { class: 'mtw-map__meta mtw-map__meta--accent', text: sel.tp.join(' · ') }),
        sel.live
          ? el('a', { class: 'mtw-map__cta', href: sel.u, target: sel.s === 'Print' ? '_self' : '_blank', rel: 'noopener', style: 'background:' + sel.btn, text: sel.cta })
          : el('span', { class: 'mtw-map__cta is-off', text: sel.cta })
      ]));
    }

    // list
    this.count.textContent = placed.length + (placed.length === 1 ? ' story' : ' stories') + ' · ' + vw[1] + (st.type === 'All' ? '' : ' · ' + st.type) + (st.subject === 'All' ? '' : ' · ' + st.subject);
    this.list.innerHTML = '';
    placed.slice().sort(function (a, b) { return b.k.localeCompare(a.k); }).forEach(function (s) {
      var t = TYPES[s.s];
      self.list.appendChild(el('li', {}, [el('button', { type: 'button', class: sel && s.id === sel.id ? 'is-on' : '', onclick: function () { self.set({ picked: s.id }); } }, [
        el('span', { class: 'mtw-map__swatch', style: 'background:' + t.c + ';border-color:' + (t.b === '#FFFFFF' ? t.c : t.b) }),
        el('span', { class: 'mtw-map__list-title', text: s.t }),
        el('span', { class: 'mtw-map__list-place', text: s.p })
      ])]));
    });
  };

  function boot() {
    var roots = document.querySelectorAll('[data-mtw-story-map], #mtw-story-map');
    Array.prototype.forEach.call(roots, function (root) {
      if (root.__mtwMap) return;
      root.__mtwMap = true;
      Promise.all([root.dataset.stories, root.dataset.geo].map(function (u) {
        return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
      })).then(function (d) { new StoryMap(root, d[0], d[1]); })
        .catch(function (e) { root.textContent = 'The story map could not load.'; if (window.console) console.error('MTW story map:', e); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
