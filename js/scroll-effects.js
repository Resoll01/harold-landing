/**
 * Harold landing — smooth scroll + drag/parallax effects
 * Lenis smooth scroll with layered parallax and section reveals
 */
(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var parallaxItems = [];
  var sectionDragItems = [];
  var lenis = null;

  function parseSpeed(value, fallback) {
    var n = parseFloat(value);
    return isNaN(n) ? fallback : n;
  }

  function collectElements() {
    parallaxItems = Array.prototype.slice.call(
      document.querySelectorAll('[data-parallax]')
    ).map(function (el) {
      return {
        el: el,
        speed: parseSpeed(el.getAttribute('data-parallax'), 0.1),
        mode: el.getAttribute('data-parallax-mode') || 'viewport'
      };
    });

    sectionDragItems = Array.prototype.slice.call(
      document.querySelectorAll('.scroll-section')
    ).map(function (section) {
      var inner = section.querySelector('.scroll-section-inner');
      if (!inner) return null;
      return {
        section: section,
        inner: inner,
        drag: parseSpeed(section.getAttribute('data-section-drag'), 0.12)
      };
    }).filter(Boolean);
  }

  function getScrollY() {
    if (lenis && typeof lenis.scroll === 'number') {
      return lenis.scroll;
    }
    return window.scrollY || document.documentElement.scrollTop || 0;
  }

  function updateNavbar(scroll) {
    var navbar = document.getElementById('navbar');
    if (!navbar) return;
    if (scroll >= 50) {
      navbar.classList.add('nav-sticky');
    } else {
      navbar.classList.remove('nav-sticky');
    }
  }

  function applyParallax(scrollY) {
    if (prefersReducedMotion) return;

    var viewportHeight = window.innerHeight || 1;

    parallaxItems.forEach(function (item) {
      var rect = item.el.getBoundingClientRect();
      var progress = (viewportHeight - rect.top) / (viewportHeight + rect.height);
      var centered = progress - 0.5;
      var offset = centered * item.speed * viewportHeight;

      if (item.mode === 'scale') {
        var scale = 1 + centered * item.speed * 0.08;
        item.el.style.transform =
          'translate3d(0, ' + (offset * 0.6) + 'px, 0) scale(' + Math.max(0.92, Math.min(1.08, scale)) + ')';
      } else {
        item.el.style.transform = 'translate3d(0, ' + offset + 'px, 0)';
      }
    });

    sectionDragItems.forEach(function (item) {
      var rect = item.section.getBoundingClientRect();
      var sectionProgress = (viewportHeight - rect.top) / (viewportHeight + rect.height);
      var dragOffset = (sectionProgress - 0.5) * item.drag * viewportHeight;
      item.inner.style.transform = 'translate3d(0, ' + dragOffset + 'px, 0)';
    });
  }

  function onScroll(scrollY) {
    updateNavbar(scrollY);
    applyParallax(scrollY);
  }

  function initScrollReveal() {
    var reveals = document.querySelectorAll('.scroll-reveal');
    if (!reveals.length) return;

    if (prefersReducedMotion) {
      reveals.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
    );

    reveals.forEach(function (el) {
      observer.observe(el);
    });
  }

  function initLenis() {
    if (prefersReducedMotion || typeof Lenis === 'undefined') {
      return null;
    }

    var instance = new Lenis({
      lerp: 0.08,
      duration: 1.35,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
      infinite: false
    });

    instance.on('scroll', function (e) {
      onScroll(e.scroll);
    });

    function raf(time) {
      instance.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        var href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        var target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        instance.scrollTo(target, { offset: -71, duration: 1.2 });
      });
    });

    return instance;
  }

  function initNativeScrollFallback() {
    var ticking = false;

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        onScroll(getScrollY());
        ticking = false;
      });
    }, { passive: true });

    onScroll(getScrollY());
  }

  function init() {
    collectElements();
    initScrollReveal();
    lenis = initLenis();

    if (!lenis) {
      initNativeScrollFallback();
    } else {
      onScroll(0);
    }

    document.body.classList.add('scroll-effects-ready');

    window.addEventListener('resize', function () {
      applyParallax(getScrollY());
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
