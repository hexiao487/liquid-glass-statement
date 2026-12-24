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
  var mobileMQ = window.matchMedia('(max-width: 720px), (pointer: coarse)');
  var isMobile = mobileMQ.matches;

  // Scroll-linked progress is monotonic: forward scroll advances --sp,
  // upward scroll never rewinds or re-triggers an entrance.
  var maxSp = chapters.map(function (_, i) { return i === 0 ? 1 : 0; });
  if (chapters[0]) chapters[0].style.setProperty('--sp', '1');

  // Cache each chapter's document top and height once per layout change.
  // Reading geometry on every scroll frame is the main cause of jank on phones.
  var tops = [];
  var heights = [];
  function measure() {
    tops = chapters.map(function (c) { return c.offsetTop; });
    heights = chapters.map(function (c) { return c.offsetHeight; });
  }
  measure();

  var ticking = false;
  var lastProgress = -1;
  var lastCenter = -1;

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

    // On touch devices the entrance spans 90% of a screen so momentum scrolling
    // cannot skip it in one frame; on desktop 65% keeps it crisp.
    var spanFactor = isMobile ? 0.9 : 0.65;
    var step = isMobile ? 0.012 : 0.001;
    for (var i = 1; i < chapters.length; i++) {
      if (maxSp[i] >= 1) continue;
      var rectTop = tops[i] - y;
      if (rectTop > vh + heights[i] * 0.4) continue;
      var h = heights[i] || vh;
      var t = reduced ? 1 : clamp((vh - rectTop) / (h * spanFactor), 0, 1);
      // Ease-out that starts decisively but keeps moving through the screen,
      // so the motion is visible all the way into place.
      var p = reduced ? 1 : (isMobile ? 0.25 * t + 0.75 * (1 - (1 - t) * (1 - t)) : 1 - (1 - t) * (1 - t));
      if (t >= 0.995) p = 1;
      if (p > maxSp[i] + step || (p === 1 && maxSp[i] < 1)) {
        maxSp[i] = p;
        chapters[i].style.setProperty('--sp', p.toFixed(3));
      }
    }

    var center = clamp(Math.round(y / vh), 0, chapters.length - 1);
    if (center !== lastCenter) {
      dots.forEach(function (dot, j) { dot.classList.toggle('active', j === center); });
      lastCenter = center;
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(render);
    }
  }

  function onLayoutChange() {
    isMobile = mobileMQ.matches;
    measure();
    onScroll();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onLayoutChange, { passive: true });
  window.addEventListener('orientationchange', onLayoutChange, { passive: true });
  window.addEventListener('load', onLayoutChange, { once: true });
  render();

  // Specular tilt on desktop only — touch pointers have no hover.
  if (rig && panel && !reduced && !isMobile) {
    rig.addEventListener('pointermove', function (e) {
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
