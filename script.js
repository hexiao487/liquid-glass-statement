(function () {
  'use strict';

  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));
  var dotsWrap = document.getElementById('dots');
  chapters.forEach(function (c, i) {
    var btn = document.createElement('button');
    btn.className = 'dot';
    btn.type = 'button';
    btn.setAttribute('data-target', c.id);
    btn.setAttribute('aria-label', String(i + 1));
    dotsWrap.appendChild(btn);
  });
  var dots = Array.prototype.slice.call(document.querySelectorAll('.dot'));
  var progressFill = document.getElementById('progressFill');
  var panel = document.getElementById('panel');
  var rig = document.getElementById('rig');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lastP = chapters.map(function () { return -1; });
  var lastProgress = -1;

  function playOnce(chapter) {
    if (chapter.classList.contains('in-view')) return;
    chapter.classList.add('in-view');
    // Freeze the parallax at its neutral center for intermediate chapters.
    if (chapter !== chapters[0] && chapter !== chapters[chapters.length - 1]) {
      chapter.style.setProperty('--p', '0.5');
    }
    if (reduced) return;
    chapter.classList.add('animating');
    window.setTimeout(function () {
      chapter.classList.remove('animating');
    }, 1780);
  }

  // Reveal hero immediately (safe even if observer is delayed)
  if (chapters[0]) playOnce(chapters[0]);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) playOnce(entry.target);
      });
    }, { threshold: 0.55, rootMargin: '0px 0px -8% 0px' });
    chapters.forEach(function (c) { io.observe(c); });
  } else {
    chapters.forEach(playOnce);
  }

  var ticking = false;
  function render() {
    ticking = false;
    var vh = window.innerHeight || 1;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    var progress = clamp(y / maxScroll, 0, 1);

    if (progressFill && Math.abs(progress - lastProgress) > 0.0005) {
      progressFill.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
      lastProgress = progress;
    }

    // Read all geometry first, then write — avoids forced synchronous layout.
    var rects = chapters.map(function (chapter) { return chapter.getBoundingClientRect(); });
    var centerIndex = 0;
    var bestDist = Infinity;
    var edge = {};

    for (var i = 0; i < chapters.length; i++) {
      var rect = rects[i];
      if (i === 0) edge[0] = clamp(-rect.top / vh, 0, 1);
      else if (i === chapters.length - 1) {
        edge[i] = clamp((vh - rect.top) / (vh * 1.05), 0, 1);
      }
      var dist = Math.abs(rect.top + rect.height / 2 - vh / 2);
      if (dist < bestDist) { bestDist = dist; centerIndex = i; }
    }

    // Only the opening and closing screens react to scroll; middle screens
    // rely on their one-shot entrance so scrolling stays perfectly smooth.
    Object.keys(edge).forEach(function (k) {
      var idx = Number(k);
      if (Math.abs(edge[idx] - lastP[idx]) > 0.01) {
        chapters[idx].style.setProperty('--p', edge[idx].toFixed(3));
        lastP[idx] = edge[idx];
      }
    });

    dots.forEach(function (dot, i) {
      dot.classList.toggle('active', i === centerIndex);
    });
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(render);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  render();

  // Specular highlight + subtle 3D tilt on hero glass only (no global repaint)
  if (rig && panel && !reduced) {
    rig.addEventListener('pointermove', function (e) {
      if (chapters[0] && chapters[0].classList.contains('animating')) return;
      var r = panel.getBoundingClientRect();
      var nx = clamp((e.clientX - r.left) / r.width, 0, 1);
      var ny = clamp((e.clientY - r.top) / r.height, 0, 1);
      panel.style.setProperty('--rx', ((0.5 - ny) * 4).toFixed(2) + 'deg');
      panel.style.setProperty('--ry', ((nx - 0.5) * 5).toFixed(2) + 'deg');
    });
    rig.addEventListener('pointerleave', function () {
      panel.style.setProperty('--rx', '0deg');
      panel.style.setProperty('--ry', '0deg');
    });
  }

  dots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      var target = document.getElementById(dot.getAttribute('data-target'));
      if (target) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    });
  });
})();
