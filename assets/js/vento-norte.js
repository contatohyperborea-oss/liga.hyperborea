(() => {
  const desktop = matchMedia('(min-width: 851px) and (prefers-reduced-motion: no-preference)');
  const root = document.documentElement;
  const native = 'input,textarea,select,video,audio,iframe,[contenteditable],:disabled';
  let dispose;

  function sync() {
    dispose?.();
    dispose = null;
    if (!desktop.matches) return;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'hb-vento-rastro');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.display = 'none';
    function shape(tag) {
      const el = document.createElementNS(svg.namespaceURI, tag);
      svg.append(el);
      return el;
    }
    const ribbons = Array.from({length: 14}, () => shape('path'));
    const sparks = Array.from({length: 12}, () => shape('circle'));
    const pulse = shape('circle');
    pulse.setAttribute('class', 'pulso');
    document.body.append(svg);
    // Mesma arte dos cards. Só ocultar o cursor depois do carregamento.
    const star = new Image();
    star.className = 'hb-vento-star';
    star.alt = '';
    star.style.display = 'none';
    document.body.append(star);
    star.src = '/assets/img/elementos/rosa-solar.svg';
    let ready = false;
    star.decode().then(() => {
      ready = getComputedStyle(star).position === 'fixed';
    }).catch(() => { /* Mantém o cursor do sistema. */ });

    let points = [], last, pending, flash, frame = 0, nextSpark = 0;
    function reset() {
      star.style.display = 'none';
      root.classList.remove('hb-vento');
      cancelAnimationFrame(frame);
      frame = 0;
      points = [];
      last = pending = flash = null;
      for (const dot of sparks) dot.birth = null;
      svg.style.display = 'none';
    }

    function sample(p) {
      if (!last || p.t - last.t > 160) points = [];
      else {
        const distance = Math.hypot(p.x - last.x, p.y - last.y);
        const speed = distance / Math.max(1, p.t - last.t);
        // Descarta saltos e prolonga o rastro em movimentos rápidos.
        if (distance > 320) points = [];
        else if (distance > 0) {
          if (!points.length) points.push(last);
          points.push(p);
          if (points.length > 15) points.shift();
          if (distance > 3 && Math.random() < 0.42) {
            const dot = sparks[nextSpark++ % sparks.length];
            dot.birth = p;
            dot.wind = Math.random() * 18 - 9;
            dot.setAttribute('r', 1 + Math.random() * 1.2);
          }
        }
        p.life = 180 + Math.min(180, speed * 60);
      }
      last = p;
    }

    function draw() {
      frame = 0;
      const now = performance.now();
      if (pending) sample(pending);
      pending = null;
      let active = false;
      ribbons.forEach((line, i) => {
        const b = points[points.length - 1 - i];
        const a = points[points.length - 2 - i];
        const f = a && b ? (1 - i / 14) * (1 - (now - b.t) / b.life) : 0;
        line.style.opacity = Math.max(0, f * 0.76);
        if (f <= 0) return;
        active = true;
        const c = points[points.length - 3 - i] || a;
        const x = i ? (a.x + b.x) / 2 : b.x;
        const y = i ? (a.y + b.y) / 2 : b.y;
        line.setAttribute('d', 'M' + (a.x+c.x)/2 + ' ' + (a.y+c.y)/2 +
          ' Q' + a.x + ' ' + a.y + ' ' + x + ' ' + y);
        line.setAttribute('stroke-width', 3 * f);
      });
      for (const dot of sparks) {
        const p = dot.birth;
        const age = p ? (now - p.t) / 390 : 1;
        dot.style.opacity = Math.max(0, 0.9 * (1 - age));
        if (age >= 1) continue;
        active = true;
        dot.setAttribute('cx', p.x + age * dot.wind);
        dot.setAttribute('cy', p.y - age * 14);
      }
      const age = flash ? (now - flash.t) / 260 : 1;
      pulse.style.opacity = Math.max(0, 1 - age);
      if (age < 1) {
        active = true;
        pulse.setAttribute('cx', flash.x);
        pulse.setAttribute('cy', flash.y);
        pulse.setAttribute('r', 5 + 22 * age);
        pulse.setAttribute('stroke-width', 2.5 - 2 * age);
      }
      svg.style.display = active ? 'block' : 'none';
      if (active) frame = requestAnimationFrame(draw);
    }

    function track(e) {
      if (!ready || e.pointerType !== 'mouse' || e.target.closest(native)) return reset();
      star.style.transform = 'translate3d(' + (e.clientX - 17) + 'px,' + (e.clientY - 17) + 'px,0)';
      star.style.display = 'block';
      root.classList.add('hb-vento');
      pending = {x: e.clientX, y: e.clientY, t: performance.now()};
      if (e.type === 'pointerdown' && e.button === 0) flash = pending;
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const controller = new AbortController();
    const options = {signal: controller.signal, passive: true, capture: true};
    for (const type of ['pointermove', 'pointerdown']) document.addEventListener(type, track, options);
    document.addEventListener('pointerout', e => {
      if (!e.relatedTarget || e.relatedTarget.closest?.(native)) reset();
    }, options);
    for (const type of ['visibilitychange', 'pointercancel', 'dragstart', 'fullscreenchange'])
      document.addEventListener(type, reset, options);
    window.addEventListener('blur', reset, {signal: controller.signal});
    dispose = () => {
      reset();
      controller.abort();
      root.classList.remove('hb-vento');
      star.remove();
      svg.remove();
    };
  }

  desktop.addEventListener('change', sync);
  sync();
})();
