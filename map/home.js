/*
 * Maine the Way — homepage sections.
 * Mount: <div id="mtw-home" data-stories="…/stories.json" data-map="/map-test"
 *             data-hero="https://images.squarespace-cdn.com/…jpg"></div>
 * Builds: hero, Latest Stories (newest Substack and blog posts from stories.json), In Print and From the Shop
 * (both live from the Squarespace shop, so prices and stock stay current).
 * The map teaser is its own component (teaser.js) and sits between hero and stories.
 */
(function () {
  var TYPE_LABEL = { Blog: 'MTW Blog', Substack: 'MTW Substack', VisitMaine: 'VisitMaine.com', Print: 'In Print' };
  var PRINT = ['series-three', 'year-two-issues-05-through-08', 'year-one-issues-01-through-04', 'guidebook-01-outdoor-recreation'];
  var SKIP_SHOP = /gift-card|^issue-|series|year-one|year-two|guidebook|bicentennial/i;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (attrs[k] == null) continue;
      if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function fmtDate(d) {
    if (!d) return '';
    var p = d.split('-');
    return MONTHS[+p[1] - 1] + ' ' + p[0];
  }
  function money(v) {
    var n = parseFloat(v);
    if (!n) return '';
    return '$' + (n % 1 ? n.toFixed(2) : n.toFixed(0));
  }
  function sized(u, w) {
    if (!u) return '';
    if (/images\.squarespace-cdn\.com/.test(u)) return u.split('?')[0] + '?format=' + w + 'w';
    return u;
  }
  function head(kicker, title, link, linkText) {
    return el('div', { class: 'mtw-home__head' }, [
      el('div', {}, [el('p', { class: 'mtw-home__kicker', text: kicker }), el('h2', { class: 'mtw-home__h2', text: title })]),
      link ? el('a', { class: 'mtw-home__more', href: link, text: linkText }) : null
    ]);
  }

  function hero(root) {
    var img = root.getAttribute('data-hero');
    var map = root.getAttribute('data-map') || '/map';
    return el('section', { class: 'mtw-home__hero' }, [
      img ? el('img', { class: 'mtw-home__hero-img', src: sized(img, 2500), alt: '', fetchpriority: 'high', style: 'object-position:' + (root.getAttribute('data-hero-focus') || 'center 22%') }) : null,
      el('div', { class: 'mtw-home__hero-shade' }),
      el('div', { class: 'mtw-home__hero-copy' }, [
        el('p', { class: 'mtw-home__kicker mtw-home__kicker--light', text: 'Stories and Photography From Across Maine' }),
        el('h1', { class: 'mtw-home__h1', text: 'Make Maine Yours.' }),
        el('p', { class: 'mtw-home__lede', text: root.getAttribute('data-lede') || 'Maine the Way is an independent guide to the coast and the woods — stories, guides, and goods made by people who live here, for people who want to know this place, not just pass through it.' }),
        el('div', { class: 'mtw-home__btns' }, [
          el('a', { class: 'mtw-home__btn mtw-home__btn--sky', href: map, text: 'Explore the Map' }),
          el('a', { class: 'mtw-home__btn mtw-home__btn--ghost', href: '/shop', text: 'Visit the Shop' })
        ])
      ])
    ]);
  }

  function stories(list, map) {
    var per = {}, picks = [];
    list.filter(function (s) { return (s.s === 'Substack' || s.s === 'Blog') && s.u && s.im; })
      .sort(function (a, b) { return (b.d || '').localeCompare(a.d || ''); })
      .forEach(function (s) {
        if (picks.length < 3) { per[s.s] = (per[s.s] || 0) + 1; picks.push(s); }
      });
    return el('section', { class: 'mtw-home__section mtw-home__section--white' }, [
      el('div', { class: 'mtw-home__wrap' }, [
        head('Latest', 'Latest Stories', map, 'All Stories on the Map →'),
        el('div', { class: 'mtw-home__grid mtw-home__grid--3' }, picks.map(function (s) {
          var ext = !/mainetheway\.com/.test(s.u);
          return el('a', { class: 'mtw-home__story', href: s.u, target: ext ? '_blank' : null, rel: ext ? 'noopener' : null }, [
            el('div', { class: 'mtw-home__story-img' }, [el('img', { src: sized(s.im, 1000), alt: '', loading: 'lazy' })]),
            el('p', { class: 'mtw-home__meta' }, [el('span', { class: 'mtw-home__meta-type', text: TYPE_LABEL[s.s] }), ' · ' + fmtDate(s.d)]),
            el('h3', { class: 'mtw-home__h3', text: s.t }),
            el('p', { class: 'mtw-home__place', text: s.p })
          ]);
        }))
      ])
    ]);
  }

  function product(i) {
    var sc = i.structuredContent || {};
    var v = (sc.variants || i.variants || [])[0] || {};
    var price = money((v.priceMoney || {}).value), sale = v.onSale ? money((v.salePriceMoney || {}).value) : '';
    return el('a', { class: 'mtw-home__product', href: i.fullUrl }, [
      el('div', { class: 'mtw-home__product-img' }, [el('img', { src: sized(i.assetUrl, 750), alt: '', loading: 'lazy' })]),
      el('h3', { class: 'mtw-home__h4', text: i.title }),
      el('p', { class: 'mtw-home__price' }, sale ? [el('span', { text: sale }), el('s', { text: price })] : [price])
    ]);
  }

  function shopSections(items) {
    var bySlug = {};
    items.forEach(function (i) { bySlug[i.urlId || i.fullUrl.split('/').pop()] = i; });
    var print = PRINT.map(function (s) { return bySlug[s]; }).filter(Boolean);
    var goods = items.filter(function (i) { return !SKIP_SHOP.test(i.urlId || i.fullUrl); }).slice(0, 4);
    var out = document.createDocumentFragment();
    if (print.length) out.appendChild(el('section', { class: 'mtw-home__section mtw-home__section--white mtw-home__section--print' }, [
      el('div', { class: 'mtw-home__wrap' }, [
        head('In Print', 'The Print Archive', '/shop', 'Shop All Issues →'),
        el('div', { class: 'mtw-home__grid mtw-home__grid--4' }, print.map(product))
      ])
    ]));
    if (goods.length) out.appendChild(el('section', { class: 'mtw-home__section mtw-home__section--white' }, [
      el('div', { class: 'mtw-home__wrap' }, [
        head('Goods', 'From the Shop', '/shop', 'Visit the Shop →'),
        el('div', { class: 'mtw-home__grid mtw-home__grid--4' }, goods.map(product))
      ])
    ]));
    return out;
  }

  function init() {
    var root = document.getElementById('mtw-home');
    if (!root || root.getAttribute('data-ready')) return;
    root.setAttribute('data-ready', '1');
    root.classList.add('mtw-home');
    var map = root.getAttribute('data-map') || '/map';
    var top = el('div', {}), mid = el('div', {}), bottom = el('div', {});
    top.appendChild(hero(root));
    // Anything already inside the mount (e.g. the map teaser) stays between hero and stories.
    while (root.firstChild) mid.appendChild(root.firstChild);
    root.appendChild(top); root.appendChild(mid); root.appendChild(bottom);
    var st = el('div', {}), sh = el('div', {});
    bottom.appendChild(st); bottom.appendChild(sh);
    fetch(root.getAttribute('data-stories')).then(function (r) { return r.json(); })
      .then(function (list) { st.appendChild(stories(list, map)); }).catch(function () {});
    fetch('/shop?format=json').then(function (r) { return r.json(); })
      .then(function (j) { sh.appendChild(shopSections(j.items || [])); }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('mercury:load', init);
})();
