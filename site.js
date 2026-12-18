/* سِنّي — صفحة الموقع. مفيش مكتبات، ولا حاجة بتتحمّل من برّه. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. the top bar hides on the way down, returns on the way up ---------- */
  var bar = document.querySelector('.topbar');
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

  /* ---------- 4. the pinned phone: three screens while the page scrolls past ---------- */
  var film = document.querySelector('.film');
  if (film) {
    var phones = film.querySelectorAll('.film-stack .phone');
    var wide = window.matchMedia('(min-width: 701px)');
    var stage = -1, queuedFilm = false;

    function setStage(n) {
      if (n === stage) return;
      stage = n;
      for (var i = 0; i < phones.length; i++) phones[i].classList.toggle('on', i === n);
    }

    function filmUpdate() {
      queuedFilm = false;
      if (!wide.matches || reduce) {
        for (var i = 0; i < phones.length; i++) phones[i].classList.add('on');
        stage = -1;
        return;
      }
      var r = film.getBoundingClientRect();
      var span = r.height - window.innerHeight;
      var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      setStage(p < 0.34 ? 0 : (p < 0.67 ? 1 : 2));
    }

    window.addEventListener('scroll', function () {
      if (!queuedFilm) { queuedFilm = true; window.requestAnimationFrame(filmUpdate); }
    }, { passive: true });
    window.addEventListener('resize', filmUpdate, { passive: true });
    filmUpdate();
  }

  /* ---------- 5. the card that types a task, once ---------- */
  var typer = document.querySelector('.typer');
  if (typer) {
    var textEl = typer.querySelector('.typer-text');
    var full = textEl ? (textEl.getAttribute('data-text') || textEl.textContent) : '';
    if (!textEl || reduce || !('IntersectionObserver' in window)) {
      typer.classList.add('done');
    } else {
      var started = false;
      var run = function () {
        var n = 0;
        textEl.textContent = '';
        var tick = window.setInterval(function () {
          n++;
          textEl.textContent = full.slice(0, n);
          if (n >= full.length) {
            window.clearInterval(tick);
            window.setTimeout(function () { typer.classList.add('done'); }, 260);
          }
        }, 42);
      };
      var tio = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting && !started) {
            started = true;
            tio.disconnect();
            run();
          }
        }
      }, { threshold: 0.45 });
      tio.observe(typer);
    }
  }

  /* ---------- 7. the segmented control ---------- */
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
      (function (n) {
        segBtns[n].addEventListener('click', function () { pick(n); });
      })(b);
    }
    pick(0);
  }

  /* ---------- 8. headlines arrive word by word ---------- */
  if (!reduce) {
    var heads = document.querySelectorAll('.section-head h2, .film-copy h2');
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

  /* ---------- 9. chapter dots ---------- */
  var mainEl = document.querySelector('main');
  if (mainEl) {
    var chapters = mainEl.querySelectorAll('section[id]');
    if (chapters.length && window.matchMedia('(min-width: 900px)').matches) {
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

  /* ---------- 10. Senny's eyes follow the pointer ---------- */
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
})();
