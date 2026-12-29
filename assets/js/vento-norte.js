(() => {
  const desktop = matchMedia('(min-width: 851px) and (any-pointer: fine)');
  const root = document.documentElement;
  const native = 'input,textarea,select,video,audio,iframe,[contenteditable],:disabled';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('vento-toggle');
  let optedIn = false;
  let dispose;
  if (!toggle) return;

  function sync() {
    dispose?.();
    dispose = null;
    if (!desktop.matches) optedIn = false;
    toggle.hidden = !desktop.matches;
    toggle.setAttribute('aria-pressed', String(optedIn));
    toggle.title = optedIn ? 'Desativar estrela e rastro dourado' : 'Ativar estrela e rastro dourado';
    if (!optedIn) return;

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
    const batch = [];
    function reset() {
      batch.length = 0;
      root.classList.remove('hb-vento');
      cancelAnimationFrame(frame);
      frame = 0;
      points = [];
      last = pending = flash = null;
      for (const dot of sparks) dot.birth = null;
      svg.style.display = 'none';
    }

    // Distribui o mesmo orçamento de curvas ao longo da distância percorrida.
    const segments = ribbons.length * 3;
    function sample(p, step) {
      const from = last;
      last = p;
      if (!from || p.t - from.t > 240) {
        points.length = 0;
        return;
      }
      const dx = p.x - from.x, dy = p.y - from.y;
      const distance = Math.hypot(dx, dy);
      if (!distance) return;
      const dt = Math.max(1, p.t - from.t);
      const life = 220 + Math.min(200, distance / dt * 60);
      const count = Math.ceil(distance / step);
      const start = Math.max(0, count - segments);
      if (start) points.length = 0;
      for (let i = start || (points.length ? 1 : 0); i <= count; i++) {
        const ratio = i / count;
        const point = {
          x: Math.round((from.x + dx * ratio) * 4) / 4, y: Math.round((from.y + dy * ratio) * 4) / 4,
          t: from.t + (p.t - from.t) * ratio, life
        };
        points.push(point);
        if (i && distance > 3 && Math.random() < 0.68) {
          const dot = sparks[nextSpark++ % sparks.length];
          dot.birth = point;
          dot.wind = Math.random() * 18 - 9;
          dot.radius = 1.4 + Math.random() * 1.8;
        }
      }
      if (points.length > segments + 1) points.splice(0, points.length - segments - 1);
    }

    function draw() {
      frame = 0;
      const now = performance.now();
      if (pending) {
        // Conserva a curva ou inversão mais pronunciada, sem enfileirar quadros.
        let turn, deviation = 8;
        const direct = Math.hypot(pending.x - last.x, pending.y - last.y);
        for (const p of batch) {
          const extra = Math.hypot(p.x - last.x, p.y - last.y) +
            Math.hypot(pending.x - p.x, pending.y - p.y) - direct;
          if (extra > deviation) { turn = p; deviation = extra; }
        }
        const step = Math.max(32, (direct + (turn ? deviation : 0)) / (segments - (turn ? 1 : 0.5)));
        if (turn) sample(turn, step);
        sample(pending, step);
        batch.length = 0;
      }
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
        // Não repintar partículas distantes em outra região da tela.
        if (last && (Math.abs(last.x - p.x) > 420 || Math.abs(last.y - p.y) > 420)) {
          dot.birth = null;
          continue;
        }
        const age = (now - p.t) / 460;
        if (age >= 1) { dot.birth = null; continue; }
        active = true;
        const x = Math.round(p.x + age * dot.wind);
        const y = Math.round(p.y - age * 19);
        const r = Math.round(dot.radius * (1 - age) * 8) / 8;
        const w = r * 0.3125;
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
        return reset();
      }
      if (!root.classList.contains('hb-vento')) {
        if (getComputedStyle(svg).position !== 'fixed') return;
        root.classList.add('hb-vento');
      }
      // No máximo oito posições intermediárias, inclusive em mouses de alta frequência.
      if (pending && batch.length < 8) batch.push(pending);
      const events = e.getCoalescedEvents?.();
      if (events && events.length > 1) {
        const stride = Math.ceil(events.length / 8);
        for (let i = 0; i < events.length - 1 && batch.length < 8; i += stride) {
          const pos = events[i];
          batch.push({x:pos.clientX, y:pos.clientY, t:performance.now()});
        }
      }
      pending = {x: e.clientX, y: e.clientY, t: performance.now()};
      if (!last || pending.t - last.t > 240) {
        batch.length = 0;
        points.length = 0;
        last = pending;
      }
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

  toggle.addEventListener('click', event => {
    if (event.pointerType === 'touch') return;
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
