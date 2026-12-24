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
  var stage = document.querySelector('.stage');
  var panel = document.getElementById('panel');
  var rig = document.getElementById('rig');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal hero immediately (safe even if observer is delayed)
  if (chapters[0]) chapters[0].classList.add('in-view');

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) entry.target.classList.add('in-view');
      });
    }, { threshold: 0.55, rootMargin: '0px 0px -8% 0px' });
    chapters.forEach(function (c) { io.observe(c); });
  } else {
    chapters.forEach(function (c) { c.classList.add('in-view'); });
  }

  var ticking = false;
  function render() {
    ticking = false;
    var vh = window.innerHeight || 1;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    var progress = clamp(y / maxScroll, 0, 1);

    if (progressFill) progressFill.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    if (stage && !reduced) stage.style.transform = 'translate3d(0, ' + (-progress * 46).toFixed(2) + 'px, 0) scale(1.06)';

    var centerIndex = 0;
    var bestDist = Infinity;

    chapters.forEach(function (chapter, i) {
      var rect = chapter.getBoundingClientRect();
      var p;
      if (i === 0) {
        p = clamp(-rect.top / vh, 0, 1);
      } else if (i === chapters.length - 1) {
        p = clamp((vh - rect.top) / (vh * 1.05), 0, 1);
      } else {
        p = clamp((vh - rect.top) / (vh * 2), 0, 1);
      }
      chapter.style.setProperty('--p', p.toFixed(4));

      var dist = Math.abs(rect.top + rect.height / 2 - vh / 2);
      if (dist < bestDist) { bestDist = dist; centerIndex = i; }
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

  // Specular highlight + subtle 3D tilt on hero glass
  if (rig && panel && !reduced) {
    rig.addEventListener('pointermove', function (e) {
      var r = panel.getBoundingClientRect();
      var nx = clamp((e.clientX - r.left) / r.width, 0, 1);
      var ny = clamp((e.clientY - r.top) / r.height, 0, 1);
      panel.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
      panel.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
      panel.style.setProperty('--ry', ((nx - 0.5) * 7).toFixed(2) + 'deg');
      panel.style.setProperty('--rx', ((0.5 - ny) * 5).toFixed(2) + 'deg');
    });
    rig.addEventListener('pointerleave', function () {
      panel.style.setProperty('--mx', '50%');
      panel.style.setProperty('--my', '22%');
      panel.style.setProperty('--rx', '0deg');
      panel.style.setProperty('--ry', '0deg');
    });
  }

  // Pointer-reactive glass highlight across all chapters
  if (!reduced) {
    window.addEventListener('pointermove', function (e) {
      var gx = clamp((e.clientX / (window.innerWidth || 1)) * 100, 0, 100).toFixed(1) + '%';
      var gy = clamp((e.clientY / (window.innerHeight || 1)) * 100, 0, 100).toFixed(1) + '%';
      document.documentElement.style.setProperty('--gx', gx);
      document.documentElement.style.setProperty('--gy', gy);
    }, { passive: true });
  }

  dots.forEach(function (dot) {
    dot.addEventListener('click', function () {
      var target = document.getElementById(dot.getAttribute('data-target'));
      if (target) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    });
  });
})();
