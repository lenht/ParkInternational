/* Animation that needs script: headline words, parallax, petals, scroll-drawn routes, the map and the pause button. */
(function () {
  var $ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var body = document.body;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var paused = false;
  try { paused = localStorage.getItem('motion') === 'off'; } catch (e) {}
  function moving() { return !still && !paused; }

  /* pause button (the choice is remembered) */
  var pause = document.querySelector('.pause');
  function applyPause() {
    body.classList.toggle('paused', paused);
    pause.setAttribute('aria-pressed', String(paused));
  }
  pause.addEventListener('click', function () {
    paused = !paused;
    try { localStorage.setItem('motion', paused ? 'off' : 'on'); } catch (e) {}
    applyPause();
  });
  applyPause();

  /* headlines: one span per word; Thai has no spaces, so use the browser's word breaker */
  function split() {
    if (still) return;
    $('.hero h1, .page-head h1, .banner h1').forEach(function (h) {
      var text = h.textContent, lang = document.documentElement.lang, parts;
      if (lang === 'th' && window.Intl && Intl.Segmenter) {
        parts = Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(text), function (s) { return s.segment; });
      } else parts = text.split(/(\s+)/);
      h.textContent = '';
      h.classList.remove('in', 'd1');
      h.classList.add('words');
      h.setAttribute('aria-label', text);
      var i = 0;
      parts.forEach(function (p) {
        if (!p.trim()) { h.appendChild(document.createTextNode(p)); return; }
        var span = document.createElement('span');
        span.className = 'w';
        span.setAttribute('aria-hidden', 'true');
        span.style.setProperty('--i', i++);
        span.textContent = p;
        h.appendChild(span);
      });
    });
  }
  split();
  document.addEventListener('langchange', split);

  /* scroll progress line and a smaller header */
  var bar = document.createElement('div');
  bar.className = 'progress';
  body.appendChild(bar);
  var header = document.querySelector('header');
  var routes = $('.route, .timeline');
  var hero = document.querySelector('.hero');
  function onScroll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    header.classList.toggle('small', scrollY > 60);
    routes.forEach(function (r) {
      var box = r.getBoundingClientRect();
      var p = still ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.62 - box.top) / box.height));
      r.style.setProperty('--p', p);
      $('.stop, li:not(.line)', r).forEach(function (li) {
        li.classList.toggle('on', still || li.offsetTop + li.offsetHeight * 0.4 <= p * box.height);
      });
    });
    if (hero) depth();
  }

  /* header scene: layers shift with the pointer and with scrolling */
  var layers = hero ? $('.px', hero) : [], px = 0, py = 0;
  function depth() {
    if (!moving() || scrollY > innerHeight * 1.2) return;
    layers.forEach(function (g) {
      var d = +g.dataset.depth;
      g.style.transform = 'translate(' + (-px * d * 9) + 'px,' + (-py * d * 3 + scrollY * (2 - d) * 0.07) + 'px)';
    });
  }
  if (hero && finePointer) hero.addEventListener('pointermove', function (e) {
    px = e.clientX / innerWidth - 0.5;
    py = e.clientY / innerHeight - 0.5;
    depth();
  });

  /* wide screens cut off the top of the header drawing, so keep the cranes below the cut */
  function placeFlock() {
    var flock = hero && hero.querySelector('.flock');
    if (!flock) return;
    var box = hero.querySelector('svg').getBoundingClientRect();
    var cut = 760 - box.height / Math.max(box.width / 1280, box.height / 760);
    flock.parentNode.setAttribute('transform', 'translate(0 ' + Math.max(118, cut + 85) + ')');
  }
  placeFlock();
  addEventListener('resize', placeFlock);
  addEventListener('load', placeFlock);

  /* tap the water and a fish jumps */
  if (hero) hero.addEventListener('click', function (e) {
    if (!moving() || e.target.closest('a,button')) return;
    var svg = hero.querySelector('svg'), pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    var at = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (at.y < 650) return;
    var fish = svg.querySelector('.leap').parentNode.cloneNode(true);
    fish.setAttribute('transform', 'translate(' + at.x + ' ' + at.y + ')');
    fish.setAttribute('class', 'tapped');
    $('[style]', fish).forEach(function (n) { n.removeAttribute('style'); });
    svg.querySelector('.taps').appendChild(fish);
    setTimeout(function () { fish.remove(); }, 2000);
  });

  /* falling blossom petals */
  if (hero && !still) {
    var petals = document.createElement('div');
    petals.className = 'petals amb';
    petals.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < (innerWidth < 700 ? 10 : 22); i++) {
      var s = document.createElement('span'), size = 7 + Math.random() * 9;
      s.style.cssText = 'left:' + (Math.random() * 100) + '%;width:' + size + 'px;height:' + size + 'px;opacity:' + (0.55 + Math.random() * 0.45) +
        ';animation-duration:' + (11 + Math.random() * 12) + 's;animation-delay:-' + (Math.random() * 20) + 's';
      petals.appendChild(s);
    }
    hero.insertBefore(petals, hero.querySelector('.hero-text'));
  }

  /* product cards lean towards the pointer */
  if (finePointer && !still) $('.card').forEach(function (card) {
    var pic = card.querySelector('.pic');
    card.addEventListener('pointermove', function (e) {
      if (paused) return;
      var r = pic.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      pic.style.transform = 'perspective(800px) rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 8) + 'deg) scale(1.03)';
    });
    card.addEventListener('pointerleave', function () { pic.style.transform = ''; });
  });

  /* stagger cards by their place in the row, however many columns the screen fits */
  function stagger() {
    $('.grid, .stats').forEach(function (group) {
      var top = null, col = 0;
      Array.prototype.forEach.call(group.children, function (card) {
        if (card.offsetTop !== top) { top = card.offsetTop; col = 0; }
        card.style.setProperty('--d', (col++ * 0.12) + 's');
      });
    });
  }
  stagger();
  addEventListener('resize', stagger);
  document.addEventListener('langchange', stagger);

  /* photos wipe or rise into view */
  $('.split > .zoom').forEach(function (el) { el.classList.add('wipe'); });
  var reveal = $('.wipe, .gallery a');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = (n++ % 8) * 60 + 'ms';
        e.target.classList.add('seen');
        io.unobserve(e.target);
      });
    }, { threshold: 0.01 });
    /* a fully clipped photo never "intersects", so watch its parent for wipes */
    var wipes = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        $('.wipe', e.target).forEach(function (w) { w.classList.add('seen'); });
        wipes.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    $('.gallery a').forEach(function (a) { io.observe(a); });
    $('.split').forEach(function (s) { wipes.observe(s); });
    /* rest the loops in sections that are off screen */
    var rest = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('off', !e.isIntersecting); });
    });
    $('.hero, .page-head, .ticker, .mapsec').forEach(function (el) { rest.observe(el); });
  } else reveal.forEach(function (el) { el.classList.add('seen'); });

  /* map: draw the routes when seen, send a light along each one */
  var map = document.querySelector('.mapsec');
  if (map) {
    var arcs = $('.arc', map), dots = $('.traveller', map), visible = false, t = 0, last = null;
    var place = function () {
      arcs.forEach(function (arc, i) {
        var q = (t / 3600 + i / arcs.length) % 1, len = arc.getTotalLength(), p = arc.getPointAtLength(len * q);
        dots[i].setAttribute('cx', p.x);
        dots[i].setAttribute('cy', p.y);
      });
    };
    var frame = function (now) {
      if (!visible) { last = null; return; }
      if (moving() && last !== null) { t += now - last; place(); }
      last = now;
      requestAnimationFrame(frame);
    };
    place();
    new IntersectionObserver(function (entries) {
      var was = visible;
      visible = entries[0].isIntersecting;
      if (visible) map.classList.add('drawn');
      if (visible && !was) requestAnimationFrame(frame);
    }, { threshold: 0.2 }).observe(map);
    var focus = function (id) {
      map.classList.toggle('focus', !!id);
      $('.arc, .pin', map).forEach(function (el) { el.classList.toggle('hl', el.dataset.m === id); });
    };
    $('button[data-m]', map).forEach(function (b) {
      ['pointerenter', 'focus', 'click'].forEach(function (ev) { b.addEventListener(ev, function () { focus(b.dataset.m); }); });
      ['pointerleave', 'blur'].forEach(function (ev) { b.addEventListener(ev, function () { focus(null); }); });
    });
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  addEventListener('load', onScroll);
  onScroll();
})();
