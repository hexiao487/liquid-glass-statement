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
  var lastProgress = -1;
  var lastCenter = -1;

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) entry.target.classList.add('in-view');
      });
    }, { threshold: 0.45 });
    chapters.forEach(function (c) { io.observe(c); });
  } else {
    chapters.forEach(function (c) { c.classList.add('in-view'); });
  }
  if (chapters[0]) chapters[0].classList.add('in-view');

  // Pure-math scroll tracking: no getBoundingClientRect, no layout reads.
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

    var center = clamp(Math.round(y / vh), 0, chapters.length - 1);
    if (center !== lastCenter) {
      dots.forEach(function (dot, i) { dot.classList.toggle('active', i === center); });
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
