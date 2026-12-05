/* Preserve o rótulo em texto sempre que um SVG não estiver disponível. */
(() => {
  const navs = document.querySelectorAll('.mobile-art-nav');
  const mobile = window.matchMedia('(max-width:850px)');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const links = Array.from(navs).flatMap(nav => Array.from(nav.querySelectorAll('a')));
  function loadArt() {
    for (const link of links) {
      for (const image of link.querySelectorAll('[data-art-src]')) {
        if (image.hasAttribute('src')) continue;
        const ready = 'is-art-' + image.dataset.artState;
        image.addEventListener('load', () => {
          if (image.naturalWidth > 0) link.classList.add(ready);
        });
        image.addEventListener('error', () => link.classList.remove(ready));
        const desktop = image.parentElement.querySelector('source[data-desktop-srcset]');
        if (desktop) desktop.srcset = desktop.dataset.desktopSrcset;
        image.src = image.dataset.artSrc;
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
