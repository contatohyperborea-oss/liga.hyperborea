/* Preserve o rótulo em texto sempre que um SVG não estiver disponível. */
(() => {
  const navs = document.querySelectorAll('.mobile-art-nav');
  const mobile = window.matchMedia('(max-width:850px)');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const links = Array.from(navs).flatMap(nav => Array.from(nav.querySelectorAll('a')));
  function loadArt() {
    for (const link of links) {
      for (const image of link.querySelectorAll('[data-art-state]')) {
        const state = image.dataset.artState;
        const stateRequired = link.hasAttribute('aria-current') ? 'hover' : 'normal';
        const success = () => {
          if (image.naturalWidth <= 0) return;
          link.classList.add('is-art-' + state);
          link.classList.remove('is-art-error-' + state);
          if (state === stateRequired) link.classList.remove('is-art-fallback');
        };
        const failure = () => {
          link.classList.remove('is-art-' + state);
          link.classList.add('is-art-error-' + state);
          if (state === stateRequired) link.classList.add('is-art-fallback');
        };
        image.addEventListener('load', success);
        image.addEventListener('error', failure);
        if (image.hasAttribute('src')) {
          if (image.complete) (image.naturalWidth > 0 ? success : failure)();
          continue;
        }
        if (image.dataset.artSrc) {
          const desktop = image.parentElement.querySelector('source[data-desktop-srcset]');
          if (desktop) desktop.srcset = desktop.dataset.desktopSrcset;
          image.src = image.dataset.artSrc;
        }
      }
    }
  }
  for (const link of links) {
    let touch = false;
    link.addEventListener('pointerdown', event => { touch = event.pointerType === 'touch'; });
    link.addEventListener('pointercancel', () => { touch = false; });
    link.addEventListener('click', event => {
      const isTouch = touch && event.detail !== 0;
      touch = false;
      if (!isTouch || !mobile.matches || motion.matches || event.defaultPrevented ||
          event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          link.hasAttribute('aria-current') || !link.classList.contains('is-art-hover')) return;
      event.preventDefault();
      link.classList.add('is-art-pressed');
      window.setTimeout(() => {
        link.classList.remove('is-art-pressed');
        window.location.assign(link.href);
      }, 110);
    });
  }
  loadArt();
})();
