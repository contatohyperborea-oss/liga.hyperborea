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
    // Quatro faixas compartilham as curvas de até 12 amostras.
    const ribbons = Array.from({length: 4}, (_, i) => {
      const path = shape('path');
      path.setAttribute('stroke-width', 3.6 - i * 0.9);
      return path;
    });
    ribbons[0].id = 'vento-frente';

    const sparks = Array.from({length: 12}, () => ({}));
    const dust = shape('path');
    dust.setAttribute('class', 'poeira');
    const pulse = shape('circle');
    pulse.setAttribute('class', 'pulso');
    document.body.append(svg);
    // O navegador move o cursor SVG. O JavaScript só anima o rastro.
    let points = [], last, pending, flash, frame = 0, nextSpark = 0;
    function reset() {
      root.classList.remove('hb-vento');
      cancelAnimationFrame(frame);
      frame = 0;
      points = [];
      last = pending = flash = null;
      for (const dot of sparks) dot.birth = null;
      svg.style.display = 'none';
    }

    function sample(p) {
      if (!last || p.t - last.t > 240) points = [];
      else {
        const distance = Math.hypot(p.x - last.x, p.y - last.y);
        const speed = distance / Math.max(1, p.t - last.t);
        // Descarta saltos e prolonga o rastro em movimentos rápidos.
        if (distance > 540) points = [];
        else if (distance > 0) {
          if (!points.length) points.push(last);
          points.push(p);
          if (points.length > 13) points.shift();
          if (distance > 3 && Math.random() < 0.68) {
            const dot = sparks[nextSpark++ % sparks.length];
            dot.birth = p;
            dot.wind = Math.random() * 18 - 9;
            dot.radius = 1.4 + Math.random() * 1.8;
          }
        }
        p.life = 220 + Math.min(200, speed * 60);
      }
      last = p;
    }

    function draw() {
      frame = 0;
      const now = performance.now();
      if (pending) sample(pending);
      pending = null;
      let active = false;
      // Agrupa os trechos por espessura; não redesenha a geometria em repouso.
      const head = points.length - 1;
      ribbons.forEach((line, group) => {
        const end = head - 3 * group;
        const tip = points[end];
        const fade = end > 0 ? Math.max(0, 1 - (now - tip.t) / tip.life) : 0;
        line.style.opacity = fade * (0.96 - group * 0.19);
        if (!fade) return;
        active = true;
        if (line.tip === tip) return;
        line.tip = tip;
        let d = '';
        for (let k = Math.max(1, end - 2); k <= end; k++) {
          const a = points[k - 1], b = points[k], c = points[k - 2] || a;
          if (!d) d = 'M' + (a.x+c.x)/2 + ' ' + (a.y+c.y)/2;
          const x = k === head ? b.x : (a.x+b.x)/2;
          const y = k === head ? b.y : (a.y+b.y)/2;
          d += 'Q' + a.x + ' ' + a.y + ' ' + x + ' ' + y;
        }
        line.setAttribute('d', d);
      });
      // Todas as faíscas em um único caminho vetorial.
      let stars = '';
      for (const dot of sparks) {
        const p = dot.birth;
        if (!p) continue;
        const age = (now - p.t) / 460;
        if (age >= 1) { dot.birth = null; continue; }
        active = true;
        const x = Math.round(p.x + age * dot.wind);
        const y = Math.round(p.y - age * 19);
        const r = Math.round(dot.radius * (1 - age) * 10) / 10;
        const w = r * 0.32;
        stars += 'M' + x + ' ' + (y-r) + 'l' + w + ' ' + (r-w) +
          ' ' + (r-w) + ' ' + w + ' ' + (w-r) + ' ' + w + ' ' + (-w) + ' ' + (r-w) +
          ' ' + (-w) + ' ' + (w-r) + ' ' + (w-r) + ' ' + (-w) + ' ' + (r-w) + ' ' + (-w) + 'Z';
      }
      dust.setAttribute('d', stars);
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
      if (!root.classList.contains('hb-vento')) {
        if (getComputedStyle(svg).position !== 'fixed') return;
        report('Estrela ativa com o mouse.');
        root.classList.add('hb-vento');
      }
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
