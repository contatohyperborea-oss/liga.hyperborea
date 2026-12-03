(() => {
  const nav = document.querySelector('.sector-nav');
  if (!nav) return;
  let opening = false;
  nav.addEventListener('click', event => {
    const link = event.target.closest('.sector-nav-art');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const touch = event.pointerType === 'touch' ||
      (!event.pointerType && event.detail > 0 && matchMedia('(hover: none) and (pointer: coarse)').matches);
    if (!touch) return;
    event.preventDefault();
    if (opening) return;
    opening = true;
    link.classList.add('is-touch-pressed');
    window.setTimeout(() => window.location.assign(link.href), 180);
  });
  window.addEventListener('pageshow', () => {
    opening = false;
    nav.querySelectorAll('.is-touch-pressed').forEach(link => link.classList.remove('is-touch-pressed'));
  });
})();
