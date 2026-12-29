(() => {
  const desktop = matchMedia('(min-width: 851px)');
  const root = document.documentElement;
  const native = 'input,textarea,select,video,audio,iframe,[contenteditable],:disabled';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('vento-toggle');
  let optedIn = false;
  let dispose;
  // Diagnóstico opcional, local e sem coleta de dados.
  const status = document.getElementById('vento-message') || document.getElementById('vento') ||
    (new URLSearchParams(location.search).get('diagnostico') === 'vento'
      ? document.body.appendChild(document.createElement('output')) : null);
  if (status && !status.id) status.style.cssText = 'position:fixed;bottom:12px;left:12px;background:black;color:white;z-index:2147483647';
  function report(message) {
    if (status && status.textContent !== message) status.textContent = message;
  }
  function diagnose() {
    if (innerWidth < 851) report('Janela com ' + innerWidth + ' px. Amplie para 851 px ou mais.');
    else if (reduced.matches && !optedIn)
      report('Efeito pausado pela preferência de movimento reduzido do sistema.');
    else report('Mova o mouse sobre um card.');
  }
  if (status) window.addEventListener('resize', diagnose);

  function sync() {
    dispose?.();
    dispose = null;
    diagnose();
    if (toggle) {
      toggle.hidden = !desktop.matches || !reduced.matches;
      toggle.textContent = optedIn ? 'Pausar estrela' : 'Ativar estrela nesta página';
    }
    if (!desktop.matches || (reduced.matches && !optedIn)) return;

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
    // Geometria original de assets/img/elementos/rosa-solar.svg.
    // O SVG local dispensa requisição, decode() e sincronização com a imagem dos cards.
    const star = document.createElementNS(svg.namespaceURI, 'svg');
    star.setAttribute('viewBox', '0 0 800 800');
    star.setAttribute('class', 'hb-vento-star');
    star.setAttribute('aria-hidden', 'true');
    star.style.display = 'none';
    const art = document.createElementNS(svg.namespaceURI, 'path');
    art.setAttribute('fill-rule', 'evenodd');
    art.setAttribute('fill', '#C6A069');
    art.setAttribute('d', 'M400 22 453 305 590 210 495 347 778 400 495 453 590 590 453 495 400 778 347 495 210 590 305 453 22 400 305 347 210 210 347 305Z M400 335 465 400 400 465 335 400Z');
    star.append(art);
    document.body.append(star);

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
      if (e.pointerType !== 'mouse' || e.target.closest(native)) {
        report(e.pointerType === 'mouse' ? 'Cursor do sistema nesta área.' : 'Toque ou caneta. Use o mouse.');
        return reset();
      }
      if (star.style.display === 'none') {
        // Reavaliar a cada tentativa se a folha de estilos chegar atrasada.
        if (getComputedStyle(star).position !== 'fixed') {
          report('Aguardando o estilo da estrela.');
          return;
        }
        report('Estrela ativa com o mouse.');
        star.style.display = 'block';
        root.classList.add('hb-vento');
      }
      star.style.transform = 'translate3d(' + (e.clientX - 17) + 'px,' + (e.clientY - 17) + 'px,0)';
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

  toggle?.addEventListener('click', () => {
    optedIn = !optedIn;
    sync();
  });
  reduced.addEventListener('change', () => {
    optedIn = false;
    sync();
  });
  desktop.addEventListener('change', sync);
  sync();
})();
