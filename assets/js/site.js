/* Language switching, menu, scroll effects, photo viewer and contact form. */
(function () {
  var $ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var LANGS = ['en', 'ko', 'vi', 'th'];

  /* language: ?lang= in the address, then the last choice, then English */
  function stored(v) {
    try { if (v) localStorage.setItem('lang', v); return localStorage.getItem('lang'); } catch (e) { return null; }
  }
  function setLang(lang) {
    if (LANGS.indexOf(lang) < 0) lang = 'en';
    var dict = (window.I18N || {})[lang] || {};
    $('[data-i18n]').forEach(function (el) {
      if (el.dataset.en === undefined) el.dataset.en = el.textContent;
      el.textContent = dict[el.dataset.i18n] || el.dataset.en;
    });
    document.documentElement.lang = lang;
    $('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    /* carry the language to the next page, even where storage is blocked */
    $('a[href]').forEach(function (a) {
      var m = a.getAttribute('href').match(/^([\w-]+\.html)(\?lang=\w+)?(#.*)?$/);
      if (m) a.setAttribute('href', m[1] + (lang === 'en' ? '' : '?lang=' + lang) + (m[3] || ''));
    });
    document.dispatchEvent(new CustomEvent('langchange'));
  }
  var asked = new URLSearchParams(location.search).get('lang');
  setLang(asked || stored() || 'en');
  $('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      stored(b.dataset.lang);
      setLang(b.dataset.lang);
      try {
        var u = new URL(location.href);
        if (b.dataset.lang === 'en') u.searchParams.delete('lang'); else u.searchParams.set('lang', b.dataset.lang);
        history.replaceState(null, '', u);
      } catch (e) {}
    });
  });
  $('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* phone menu */
  var menu = document.querySelector('.menu'), panel = document.getElementById('menu');
  menu.addEventListener('click', function () {
    menu.setAttribute('aria-expanded', String(panel.classList.toggle('open')));
  });

  /* rise into view, and count up the figures */
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function count(el) {
    var end = +el.dataset.count, start = null;
    requestAnimationFrame(function step(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / 1400);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('seen');
        if (!still) $('[data-count]', e.target).forEach(count);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    $('.rv').forEach(function (el) { io.observe(el); });
  } else {
    $('.rv').forEach(function (el) { el.classList.add('seen'); });
  }

  /* photo viewer */
  var photos = $('[data-lightbox]');
  if (photos.length && window.HTMLDialogElement) {
    var box = document.createElement('dialog');
    box.innerHTML = '<img alt=""><div class="bar"><button type="button" aria-label="Previous photo">‹</button><button type="button" aria-label="Close">×</button><button type="button" aria-label="Next photo">›</button></div>';
    document.body.appendChild(box);
    var img = box.querySelector('img'), at = 0, buttons = $('button', box);
    var show = function (i) {
      at = (i + photos.length) % photos.length;
      img.src = photos[at].getAttribute('href');
      img.alt = photos[at].querySelector('img').alt;
    };
    photos.forEach(function (a, i) {
      a.addEventListener('click', function (e) { e.preventDefault(); show(i); box.showModal(); });
    });
    buttons[0].onclick = function () { show(at - 1); };
    buttons[1].onclick = function () { box.close(); };
    buttons[2].onclick = function () { show(at + 1); };
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
  }

  /* contact form: send in place; if the service refuses, fall back to its own page */
  var form = document.getElementById('form');
  if (form && window.fetch) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = form.querySelector('.ok'), err = form.querySelector('.err'), send = form.querySelector('[type=submit]');
    ok.hidden = err.hidden = true;
    send.disabled = true;
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (r.ok) { form.reset(); ok.hidden = false; } else { form.submit(); }
      })
      .catch(function () { err.hidden = false; })
      .then(function () { send.disabled = false; });
  });
})();
