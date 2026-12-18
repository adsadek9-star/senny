/* سِنّي — صفحة الموقع. مفيش مكتبات، ولا حاجة بتتحمّل من برّه. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var docEl = document.documentElement;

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

  /* ---------- 2. the Senny tooth peeks in, then drifts with the page ---------- */
  var buddy = document.querySelector('.buddy');
  if (buddy) {
    if (reduce) {
      buddy.classList.add('in');
    } else {
      window.setTimeout(function () { buddy.classList.add('in'); }, 380);

      var off = 0, target = 0, rot = 0, rotTarget = 0, running = false, span = 1;

      function measure() {
        span = Math.max(1, docEl.scrollHeight - window.innerHeight);
      }

      function frame() {
        off += (target - off) * 0.14;
        rot += (rotTarget - rot) * 0.2;
        rotTarget *= 0.9;
        buddy.style.transform = 'translate3d(0,' + off.toFixed(2) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
        if (Math.abs(target - off) < 0.2 && Math.abs(rotTarget) < 0.1 && Math.abs(rot) < 0.1) {
          buddy.style.transform = 'translate3d(0,' + target.toFixed(2) + 'px,0) rotate(0deg)';
          running = false;
          return;
        }
        window.requestAnimationFrame(frame);
      }

      var lastScroll = window.pageYOffset || 0;
      window.addEventListener('scroll', function () {
        var y = window.pageYOffset || 0, dy = y - lastScroll;
        lastScroll = y;
        measure();
        var progress = Math.min(1, Math.max(0, y / span));
        rotTarget = Math.max(-7, Math.min(7, dy * 0.32));
        target = (progress - 0.5) * 150 + Math.max(-26, Math.min(26, dy * 0.45));
        if (!running) { running = true; window.requestAnimationFrame(frame); }
      }, { passive: true });

      window.addEventListener('resize', measure, { passive: true });
    }
  }

  /* ---------- 3. content arrives once as it comes into view ---------- */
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
})();
