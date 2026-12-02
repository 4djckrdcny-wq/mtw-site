/*
 * Maine the Way — homepage map teaser.
 * A simplified, non-interactive version of the story map: Maine's outline
 * with one dot per story, a story count, and a link to the full map.
 *
 * Mount: <div id="mtw-map-teaser" data-stories="…/stories.json"
 *             data-geo="…/maine-geo.json" data-href="/map"></div>
 */
(function () {
  var TYPES = {
    Print: '#283344',
    Blog: '#4C648E',
    Substack: '#D6D6AA',
    VisitMaine: '#B04A2C'
  };
  var B = [-71.15, 42.95, -66.9, 47.5];
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function build(root, stories, geo) {
    var cLon = (B[0] + B[2]) / 2, cLat = (B[1] + B[3]) / 2, kx = Math.cos(cLat * Math.PI / 180);
    var W = 600, H = Math.round(W * (B[3] - B[1]) / ((B[2] - B[0]) * kx));
    var sc = W / ((B[2] - B[0]) * kx);
    function px(lon) { return (lon - cLon) * kx * sc + W / 2; }
    function py(lat) { return H / 2 - (lat - cLat) * sc; }
    function ring(r, close) {
      var d = '';
      for (var i = 0; i < r.length; i += 2) d += (i ? 'L' : 'M') + px(r[i] / 1000).toFixed(1) + ' ' + py(r[i + 1] / 1000).toFixed(1);
      return d + (close ? 'Z' : '');
    }

    var href = root.getAttribute('data-href') || '/map';
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', class: 'mtw-teaser__svg' });
    var meD = geo.me.map(function (r) { return ring(r, 1); }).join('');
    var clipId = 'mtw-teaser-clip';
    var defs = svgEl('defs', {}), clip = svgEl('clipPath', { id: clipId });
    clip.appendChild(svgEl('path', { d: meD }));
    defs.appendChild(clip);
    svg.appendChild(defs);
    svg.appendChild(svgEl('path', { class: 'mtw-teaser__maine', d: meD }));
    svg.appendChild(svgEl('path', { class: 'mtw-teaser__lakes', 'clip-path': 'url(#' + clipId + ')', d: geo.lk.map(function (r) { return ring(r, 1); }).join('') }));

    var counts = { Print: 0, Blog: 0, Substack: 0, VisitMaine: 0 };
    // Draw lighter types first so print dots sit on top.
    var order = ['Substack', 'VisitMaine', 'Blog', 'Print'];
    stories.slice().sort(function (a, b) { return order.indexOf(a.s) - order.indexOf(b.s); }).forEach(function (s) {
      if (s.la == null || s.lo == null || !TYPES[s.s]) return;
      counts[s.s]++;
      svg.appendChild(svgEl('circle', {
        cx: px(s.lo).toFixed(1), cy: py(s.la).toFixed(1), r: 6.5,
        fill: TYPES[s.s], class: 'mtw-teaser__dot' + (s.s === 'Substack' ? ' mtw-teaser__dot--light' : '')
      }));
    });

    var legend = el('ul', { class: 'mtw-teaser__legend' }, ['Print', 'Blog', 'Substack', 'VisitMaine'].map(function (t) {
      return el('li', {}, [el('span', { class: 'mtw-teaser__swatch', style: 'background:' + TYPES[t] }), el('span', { text: t })]);
    }));

    root.innerHTML = '';
    root.classList.add('mtw-teaser');
    root.appendChild(el('div', { class: 'mtw-teaser__copy' }, [
      el('p', { class: 'mtw-teaser__kicker', text: 'The Map' }),
      el('h2', { class: 'mtw-teaser__title', text: 'Every Story Has a Place.' }),
      el('p', { class: 'mtw-teaser__body', text: root.getAttribute('data-body') || 'From Kennebec whitewater to the lights of Penobscot Bay, find our stories by where they happened, and filter by what you love to do.' }),
      el('div', { class: 'mtw-teaser__stats' }, [
        el('div', {}, [el('div', { class: 'mtw-teaser__num', text: String(stories.length) }), el('div', { class: 'mtw-teaser__label', text: 'Stories Mapped' })]),
        el('div', {}, [el('div', { class: 'mtw-teaser__num', text: '13' }), el('div', { class: 'mtw-teaser__label', text: 'Print Issues' })])
      ]),
      el('a', { class: 'mtw-teaser__btn', href: href, text: 'Open the Full Map' })
    ]));
    root.appendChild(el('a', { class: 'mtw-teaser__map', href: href, 'aria-label': 'Open the story map' }, [svg, legend]));
  }

  function init() {
    var root = document.getElementById('mtw-map-teaser');
    if (!root || root.getAttribute('data-ready')) return;
    root.setAttribute('data-ready', '1');
    Promise.all([
      fetch(root.getAttribute('data-stories')).then(function (r) { return r.json(); }),
      fetch(root.getAttribute('data-geo')).then(function (r) { return r.json(); })
    ]).then(function (d) { build(root, d[0], d[1]); })
      .catch(function () { root.textContent = ''; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('mercury:load', init);
})();
