(function () {
  'use strict';

  var toggle = document.querySelector('[data-nav-toggle]');
  var drawer = document.getElementById('site-nav-drawer');
  function setMenu(open) {
    if (!toggle || !drawer) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    drawer.classList.toggle('is-open', open);
    drawer.hidden = !open;
  }
  if (toggle && drawer) {
    drawer.hidden = true;
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
  }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hero = document.querySelector('.hero-home');
  if (hero && !reduceMotion) hero.classList.add('is-living');

  document.querySelectorAll('[data-compare]').forEach(function (root) {
    var before = root.querySelector('.compare-before');
    var handle = root.querySelector('.compare-handle');
    var slider = root;
    if (!before || !handle) return;

    function syncImageWidth() {
      var width = root.clientWidth + 'px';
      root.querySelectorAll('img').forEach(function (img) {
        img.style.width = width;
      });
    }

    function setValue(next) {
      var value = Math.max(0, Math.min(100, Math.round(next)));
      before.style.width = value + '%';
      handle.style.left = value + '%';
      slider.setAttribute('aria-valuenow', String(value));
    }

    function fromPointer(event) {
      var rect = root.getBoundingClientRect();
      var point = event.touches ? event.touches[0] : event;
      var ratio = ((point.clientX - rect.left) / rect.width) * 100;
      setValue(ratio);
    }

    var dragging = false;
    root.addEventListener('dragstart', function (event) {
      event.preventDefault();
    });
    root.addEventListener('pointerdown', function (event) {
      event.preventDefault();
      dragging = true;
      root.setPointerCapture(event.pointerId);
      fromPointer(event);
    });
    root.addEventListener('pointermove', function (event) {
      if (!dragging) return;
      fromPointer(event);
    });
    root.addEventListener('pointerup', function () { dragging = false; });
    root.addEventListener('pointercancel', function () { dragging = false; });

    slider.addEventListener('keydown', function (event) {
      var current = Number(slider.getAttribute('aria-valuenow') || '50');
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setValue(current - 4);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setValue(current + 4);
      } else if (event.key === 'Home') {
        event.preventDefault();
        setValue(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        setValue(100);
      }
    });

    syncImageWidth();
    window.addEventListener('resize', syncImageWidth);
    setValue(50);
  });
})();
