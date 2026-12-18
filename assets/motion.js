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
    window.gsap.fromTo(
      '.home-hero-overlay > *',
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.36, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' }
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
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' }
    );

    var cards = panel.querySelectorAll('.home-stat, .portal-card, .home-new-card, .hero-card, .tier-band, .mode-card, .starter-card, .spec-panel, .slot-card');
    if (cards.length) {
      var list = Array.prototype.slice.call(cards, 0, 20);
      g.killTweensOf(list);
      g.fromTo(
        list,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.26,
          stagger: { each: 0.02, from: 'start' },
          ease: 'power2.out',
          clearProps: 'transform,opacity'
        }
      );
    }
  }

  window.WikiMotion = {
    animateIntro: animateIntro,
    onViewChange: animateView
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      requestAnimationFrame(animateIntro);
    });
  } else {
    requestAnimationFrame(animateIntro);
  }
})();
