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

  // Scroll-linked progress is monotonic: forward scroll advances --sp,
  // upward scroll never rewinds or re-triggers an entrance.
  var maxSp = chapters.map(function (_, i) { return i === 0 ? 1 : 0; });
  if (chapters[0]) chapters[0].style.setProperty('--sp', '1');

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

    // Batch geometry reads before any style writes.
    var rects = chapters.map(function (chapter) { return chapter.getBoundingClientRect(); });
    // Complete the entrance within the first 55% of a viewport after the chapter
    // touches the bottom edge, with an ease-out curve so motion is unmistakable
    // right from the edge instead of being spread thinly across a whole screen.
    var span = vh * 0.55;
    for (var i = 1; i < chapters.length; i++) {
      var t = reduced ? 1 : clamp((vh - rects[i].top) / span, 0, 1);
      var p = 1 - (1 - t) * (1 - t);
      if (p > maxSp[i] + 0.001) {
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

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  render();

  // Specular tilt on the opening glass only
  if (rig && panel && !reduced) {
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
