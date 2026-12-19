/* سِنّي — صفحة الموقع. مفيش مكتبات، ولا حاجة بتتحمّل من برّه. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rootEl = document.documentElement;
  var isEn = (rootEl.lang || 'ar').indexOf('en') === 0;

  /* ---------- 0a. keep anchor targets clear of the sticky bar ---------- */
  var barEl = document.querySelector('.bar');

  function measureBar() {
    if (!barEl) return;
    var h = Math.round(barEl.getBoundingClientRect().height) || 64;
    rootEl.style.setProperty('--barh', h + 'px');
  }

  measureBar();
  window.addEventListener('resize', measureBar);
  window.addEventListener('load', measureBar);

  /* ---------- 0. light / dark ---------- */
  var themeBtn = document.querySelector('.theme-toggle');

  function setTheme(t, save) {
    rootEl.setAttribute('data-theme', t);
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      themeBtn.setAttribute('aria-label', t === 'dark'
        ? (isEn ? 'Switch to light mode' : 'الوضع النهاري')
        : (isEn ? 'Switch to dark mode' : 'الوضع الليلي'));
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#06201d' : '#f7f4ee');
    if (save) { try { localStorage.setItem('senny-theme', t); } catch (e) {} }
  }

  if (themeBtn) {
    setTheme(rootEl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', false);
    themeBtn.addEventListener('click', function () {
      setTheme(rootEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  /* a visitor who never picked a theme keeps following their system setting */
  var mqDark = window.matchMedia('(prefers-color-scheme: dark)');
  var onSystemTheme = function (e) {
    var stored = null;
    try { stored = localStorage.getItem('senny-theme'); } catch (err) {}
    if (stored === 'dark' || stored === 'light') return;
    setTheme(e.matches ? 'dark' : 'light', false);
  };
  if (mqDark.addEventListener) mqDark.addEventListener('change', onSystemTheme);
  else if (mqDark.addListener) mqDark.addListener(onSystemTheme);

  /* ---------- 1. the top bar hides on the way down, returns on the way up ---------- */
  var bar = document.querySelector('.bar');
  if (bar) {
    var lastY = window.pageYOffset || 0, queued = false, hidden = false;

    function setHidden(v) {
      if (v === hidden) return;
      hidden = v;
      if (v) bar.classList.add('is-hidden'); else bar.classList.remove('is-hidden');
    }

    function update() {
      queued = false;
      var y = window.pageYOffset || 0;
      var dy = y - lastY;
      if (Math.abs(dy) > 400) { lastY = y; return; }   /* anchor jump: resync, no flicker */
      if (y <= 80) { setHidden(false); lastY = y; return; }
      if (dy > 6) setHidden(true);
      else if (dy < -6) setHidden(false);
      if (Math.abs(dy) > 6) lastY = y;
    }

    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; window.requestAnimationFrame(update); }
    }, { passive: true });

    bar.addEventListener('focusin', function () { setHidden(false); });
  }

  /* ---------- 2. content arrives once as it comes into view ---------- */
  var items = document.querySelectorAll('.reveal');
  if (items.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      for (var i = 0; i < items.length; i++) items[i].classList.add('in');
    } else {
      var io = new IntersectionObserver(function (entries) {
        for (var n = 0; n < entries.length; n++) {
          if (entries[n].isIntersecting) {
            entries[n].target.classList.add('in');
            io.unobserve(entries[n].target);
          }
        }
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
      for (var j = 0; j < items.length; j++) io.observe(items[j]);
    }
  }

  /* ---------- 3. the nine card scenes run only while the card is on screen ---------- */
  var scenes = document.querySelectorAll('.viz');
  if (scenes.length && !reduce && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      for (var n = 0; n < entries.length; n++) {
        if (entries[n].isIntersecting) entries[n].target.classList.add('in');
        else entries[n].target.classList.remove('in');
      }
    }, { threshold: 0.2 });
    for (var k = 0; k < scenes.length; k++) vio.observe(scenes[k]);
  }

  /* ---------- 4. the quick view: a scripted walkthrough of the app ---------- */
  var film = document.querySelector('.film');
  if (film) {
    var caps = film.querySelectorAll('.cap');
    var replay = film.querySelector('.qv-replay');
    var beats = [2400, 2600, 3400, 2000, 4300, 4800, 3400, 2400, 3000];
    var act = 1, timer = null, done = false;

    /* the focus session's clock: real seconds ticking, and a ring that fills as the beat runs */
    var ring = film.querySelector('.qv-ring');
    var clock = film.querySelector('.qv-timer');
    var SESSION = 25 * 60;
    var left = SESSION, raf = 0, startedAt = 0;

    function paintClock() {
      if (!clock) return;
      var m = Math.floor(left / 60), sec = left % 60;
      clock.textContent = (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
    }

    function paintRing(p) {
      if (ring) ring.style.setProperty('--p', p.toFixed(1));
    }

    function frame(now) {
      var t = (now - startedAt) / 1000;
      var l = Math.max(0, SESSION - Math.floor(t));
      if (l !== left) { left = l; paintClock(); }
      paintRing(6 + Math.min(t, 5) * 8);
      raf = window.requestAnimationFrame(frame);
    }

    function clockStart() {
      clockStop();
      if (!clock) return;
      if (reduce) { left = 18 * 60 + 40; paintClock(); paintRing(26); return; }
      left = SESSION;
      paintClock();
      paintRing(6);
      startedAt = window.performance.now();
      raf = window.requestAnimationFrame(frame);
    }

    function clockStop() {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    }

    function setAct(n) {
      act = n;
      film.setAttribute('data-act', n);
      for (var i = 0; i < caps.length; i++) caps[i].classList.toggle('on', i === n - 1);
      if (n === 6) clockStart(); else clockStop();
    }

    function stop() {
      if (timer) { window.clearTimeout(timer); timer = null; }
    }

    function next() {
      if (act >= 9) {
        stop();
        done = true;
        if (replay) replay.hidden = false;
        timer = window.setTimeout(function () { if (replay) replay.hidden = true; setAct(1); next(); }, 2600);
        return;
      }
      setAct(act + 1);
      timer = window.setTimeout(next, beats[act - 1]);
    }

    function play() {
      stop();
      if (replay) replay.hidden = true;
      done = false;
      setAct(1);
      timer = window.setTimeout(next, beats[0]);
    }

    setAct(1);

    /* the walkthrough runs for reduced-motion visitors too: the scenes hard-cut instead of
       moving, so stepping them is not motion, and nobody loses the tour */
    if (replay) replay.addEventListener('click', play);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            if (!timer) {
              if (act >= 9 || done) { setAct(1); }
              timer = window.setTimeout(next, beats[act - 1]);
            }
          } else {
            stop();
          }
        }
      }, { threshold: 0.25 }).observe(film);
    } else {
      play();
    }
  }

  /* ---------- 6. a light that follows the pointer across the cards (desktop pointers only) ---------- */
  var cards = document.querySelector('.cards');
  if (cards && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var frame = 0, spot = null;
    cards.addEventListener('pointermove', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.card') : null;
      if (!card) return;
      spot = { card: card, x: e.clientX, y: e.clientY };
      if (!frame) {
        frame = window.requestAnimationFrame(function () {
          frame = 0;
          if (!spot) return;
          var r = spot.card.getBoundingClientRect();
          spot.card.style.setProperty('--mx', (spot.x - r.left) + 'px');
          spot.card.style.setProperty('--my', (spot.y - r.top) + 'px');
        });
      }
    }, { passive: true });
  }

  /* ---------- 5. the segmented control ---------- */
  var seg = document.querySelector('.seg');
  if (seg) {
    var thumb = seg.querySelector('.seg-thumb');
    var segBtns = seg.querySelectorAll('.seg-btn');
    var panels = document.querySelectorAll('.seg-panel');
    var pick = function (n) {
      for (var i = 0; i < segBtns.length; i++) {
        segBtns[i].classList.toggle('on', i === n);
        segBtns[i].setAttribute('aria-selected', i === n ? 'true' : 'false');
        if (panels[i]) panels[i].classList.toggle('on', i === n);
      }
      if (thumb) thumb.style.setProperty('--i', n);
    };
    for (var b = 0; b < segBtns.length; b++) {
      (function (n) { segBtns[n].addEventListener('click', function () { pick(n); }); })(b);
    }
    pick(0);
  }

  /* ---------- 7. headlines arrive word by word ---------- */
  if (!reduce) {
    var heads = document.querySelectorAll('.sec-head h2');
    var split = [];
    for (var h = 0; h < heads.length; h++) {
      var el = heads[h];
      if (el.querySelector('span')) continue;
      var words = el.textContent.trim().split(/\s+/);
      if (words.length < 2) continue;
      el.textContent = '';
      for (var w = 0; w < words.length; w++) {
        var sp = document.createElement('span');
        sp.textContent = words[w];
        sp.style.setProperty('--w', w);
        el.appendChild(sp);
        if (w < words.length - 1) el.appendChild(document.createTextNode(' '));
      }
      el.classList.add('split');
      split.push(el);
    }
    if (split.length && 'IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (entries) {
        for (var n = 0; n < entries.length; n++) {
          if (entries[n].isIntersecting) {
            entries[n].target.classList.add('in');
            sio.unobserve(entries[n].target);
          }
        }
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.2 });
      for (var q = 0; q < split.length; q++) sio.observe(split[q]);
    } else {
      for (var q2 = 0; q2 < split.length; q2++) split[q2].classList.add('in');
    }
  }

  /* ---------- 8. chapter dots ---------- */
  var mainEl = document.querySelector('main');
  if (mainEl && window.matchMedia('(min-width: 900px)').matches) {
    var chapters = mainEl.querySelectorAll('section[id]');
    if (chapters.length) {
      var nav = document.createElement('nav');
      nav.className = 'dots';
      nav.setAttribute('aria-label', 'Page sections');
      var links = [];
      for (var c = 0; c < chapters.length; c++) {
        var a = document.createElement('a');
        a.href = '#' + chapters[c].id;
        a.setAttribute('aria-label', chapters[c].id);
        nav.appendChild(a);
        links.push(a);
      }
      document.body.appendChild(nav);
      var dio = new IntersectionObserver(function (entries) {
        for (var n = 0; n < entries.length; n++) {
          if (entries[n].isIntersecting) {
            for (var m = 0; m < chapters.length; m++) {
              links[m].classList.toggle('on', chapters[m] === entries[n].target);
            }
          }
        }
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      for (var d = 0; d < chapters.length; d++) dio.observe(chapters[d]);
    }
  }

  /* ---------- 9. Senny's eyes follow the pointer ---------- */
  var face = document.querySelector('.face');
  if (face && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var pupils = face.querySelectorAll('.pupil');
    var eyesFrame = 0, eyes = null;
    var setEyes = function (x, y) {
      for (var i = 0; i < pupils.length; i++) {
        pupils[i].style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
      }
    };
    window.addEventListener('pointermove', function (e) {
      eyes = e;
      if (!eyesFrame) {
        eyesFrame = window.requestAnimationFrame(function () {
          eyesFrame = 0;
          if (!eyes) return;
          var r = face.getBoundingClientRect();
          var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          var dx = (eyes.clientX - cx) / Math.max(180, r.width * 2);
          var dy = (eyes.clientY - cy) / Math.max(180, r.width * 2);
          var len = Math.sqrt(dx * dx + dy * dy) || 1;
          if (len > 1) { dx /= len; dy /= len; }
          setEyes(dx * 11, dy * 11);
        });
      }
    }, { passive: true });
    window.addEventListener('blur', function () { setEyes(0, 0); });
    document.addEventListener('pointerleave', function () { setEyes(0, 0); });
  }
})();
