(function () {
  'use strict';

  var reduced = false;
  try {
    reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  function hasGsap() {
    return !reduced && typeof window.gsap !== 'undefined' && window.gsap;
  }

  function animateIntro() {
    if (!hasGsap()) return;
    var g = window.gsap;
    g.fromTo(
      '.sidebar-head, .sidebar-lang-wrap, #side-nav .nav-link, .sidebar-foot',
      { opacity: 0, x: -12 },
      { opacity: 1, x: 0, duration: 0.34, stagger: 0.035, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
    animateView('home');
  }

  function animateView(viewName) {
    if (!hasGsap()) return;
    var g = window.gsap;
    var panel = document.getElementById('view-' + viewName);
    if (!panel || panel.hidden) return;

    g.killTweensOf(panel);
    g.fromTo(
      panel,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out', clearProps: 'transform,opacity' }
    );

    var cards = panel.querySelectorAll('.home-stat, .portal-card, .home-new-card, .hero-card, .tier-band, .mode-card, .starter-card, .spec-panel, .slot-card');
    if (cards.length) {
      var list = Array.prototype.slice.call(cards, 0, 24);
      g.killTweensOf(list);
      g.fromTo(
        list,
        { opacity: 0, y: 14, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.32,
          stagger: { each: 0.025, from: 'start' },
          ease: 'power2.out',
          clearProps: 'transform,opacity'
        }
      );
    }
  }

  function pulseTap(el) {
    if (!hasGsap() || !el) return;
    window.gsap.fromTo(el, { scale: 0.95 }, { scale: 1, duration: 0.22, ease: 'back.out(2.2)', clearProps: 'transform' });
  }

  window.WikiMotion = {
    animateIntro: animateIntro,
    onViewChange: animateView,
    pulseTap: pulseTap
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      requestAnimationFrame(animateIntro);
    });
  } else {
    requestAnimationFrame(animateIntro);
  }
})();
