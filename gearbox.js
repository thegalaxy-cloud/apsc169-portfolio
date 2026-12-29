// Draws the 15:1 cycloidal gearbox from its real dimensions (millimetres) and turns it.
// Add <div class="gearbox" data-labels></div> to a page and load this file.
{
  const LOBES = 15, ROLLERS = 16, OFFSET = 1.25;   // each motor turn moves the disc back one lobe
  const RING = 36, OUT = 21.75;                    // circle radii of the ring rollers and output rollers
  const ROLLER_R = 4, GAP = 0.3;                   // 8 mm rollers, 0.30 mm printing clearance
  const SVG = 'http://www.w3.org/2000/svg';
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const make = (name, attrs, parent) => {
    const el = document.createElementNS(SVG, name);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    parent.append(el);
    return el;
  };

  // Disc outline: the same parametric curve used in the SolidWorks sketch.
  const outline = () => {
    const c = ROLLER_R + GAP, points = [];
    for (let i = 0; i < 900; i++) {
      const t = i / 900 * 2 * Math.PI, q = Math.sqrt(4.24 - 3.6 * Math.cos(LOBES * t));
      const x = RING * Math.cos(t) - OFFSET * Math.cos(ROLLERS * t) - c * (1.8 * Math.cos(t) - Math.cos(ROLLERS * t)) / q;
      const y = RING * Math.sin(t) - OFFSET * Math.sin(ROLLERS * t) - c * (1.8 * Math.sin(t) - Math.sin(ROLLERS * t)) / q;
      points.push(x.toFixed(2) + ' ' + y.toFixed(2));
    }
    return 'M' + points.join('L') + 'Z';
  };
  const hole = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const around = (n, r, start = 0) => Array.from({length: n}, (_, i) => {
    const a = start + i / n * 2 * Math.PI;
    return [r * Math.cos(a), r * Math.sin(a)];
  });

  for (const box of document.querySelectorAll('.gearbox')) {
    const labels = 'labels' in box.dataset;
    const svg = make('svg', {viewBox: labels ? '-56 -62 112 124' : '-51 -51 102 102', role: 'img',
      'aria-label': 'Working drawing of the gearbox. A red off-centre shaft pushes a yellow 15-lobed disc around 16 grey rollers, and four blue output rollers turn slowly the other way.'}, box);
    const g = make('g', {transform: 'scale(1 -1)'}, svg);

    // Housing and ring rollers: stay still
    make('circle', {r: 48, fill: '#fff', stroke: '#15181a', 'stroke-width': .5}, g);
    make('circle', {r: 41.5, fill: '#dfe3e4', stroke: '#15181a', 'stroke-width': .35}, g);
    for (const [x, y] of around(ROLLERS, RING)) {
      make('circle', {cx: x, cy: y, r: ROLLER_R, fill: '#a9b1b5', stroke: '#15181a', 'stroke-width': .35}, g);
      make('circle', {cx: x, cy: y, r: 1.8, fill: '#fff', stroke: '#15181a', 'stroke-width': .3}, g);
    }

    // Disc
    const disc = make('g', {}, g);
    const holes = around(4, OUT, Math.PI / 4);
    make('path', {d: outline() + hole(0, 0, 13) + holes.map(([x, y]) => hole(x, y, 5.6)).join(''),
      fill: '#f2b705', 'fill-rule': 'evenodd', stroke: '#15181a', 'stroke-width': .45, 'stroke-linejoin': 'round'}, disc);
    make('circle', {cx: 28.6, cy: 0, r: 1.5, fill: '#15181a'}, disc);

    // Output rollers: turn slowly around the centre
    const out = make('g', {}, g);
    for (const [x, y] of holes) {
      make('circle', {cx: x, cy: y, r: ROLLER_R, fill: '#1f66d1', stroke: '#15181a', 'stroke-width': .35}, out);
      make('circle', {cx: x, cy: y, r: 1.8, fill: '#fff', stroke: '#15181a', 'stroke-width': .3}, out);
    }

    // Bearing, off-centre shaft and motor shaft: motor speed
    const cam = make('g', {}, g);
    make('circle', {cx: OFFSET, r: 13, fill: '#c3c9cc', stroke: '#15181a', 'stroke-width': .35}, cam);
    make('circle', {cx: OFFSET, r: 10.8, fill: '#3a4043'}, cam);
    make('circle', {cx: OFFSET, r: 8.5, fill: '#dc3529', stroke: '#15181a', 'stroke-width': .35}, cam);
    make('path', {d: 'M2 -1.5A2.5 2.5 0 1 0 2 1.5Z', fill: '#fff', stroke: '#15181a', 'stroke-width': .35}, cam);
    make('circle', {cx: OFFSET + 5.6, r: 1.2, fill: '#fff'}, cam);

    let pointOut;
    if (labels) {
      const note = (text, x, y, anchor, lx, ly, tx, ty) => {
        const line = make('line', {x1: lx, y1: ly, x2: tx, y2: ty, stroke: '#15181a', 'stroke-width': .35}, svg);
        const end = make('circle', {cx: tx, cy: ty, r: .8, fill: '#15181a'}, svg);
        const t = make('text', {x, y, 'text-anchor': anchor, 'font-size': 4.1, 'font-weight': 500, fill: '#15181a'}, svg);
        t.textContent = text;
        return (x, y) => { line.setAttribute('x2', x); line.setAttribute('y2', y); end.setAttribute('cx', x); end.setAttribute('cy', y); };
      };
      note('Disc, 15 lobes', -55, -56, 'start', -40, -54.5, -11, -26);
      note('16 rollers, fixed in a ring', 55, -56, 'end', 30, -54.5, 13.8, -36.5);
      note('Off-centre shaft', -55, 60, 'start', -40, 55.5, -3.8, 5.4);
      pointOut = note('Output rollers', 55, 60, 'end', 41, 55.5, 16.8, 17.2);
    }

    // Controls
    const panel = document.createElement('div');
    panel.className = 'panel';
    const id = 'turns-' + Math.random().toString(36).slice(2, 7);
    panel.innerHTML = `<button type="button" class="button"></button>
      <label for="${id}">Turn the motor<input id="${id}" type="range" min="0" max="15" step="0.01" value="0"></label>
      <div class="count"><span class="in"><b></b>motor turns</span><span class="out"><b></b>output turns, the other way</span></div>`;
    box.append(panel);
    const [button, slider] = [panel.querySelector('button'), panel.querySelector('input')];
    const [turnsIn, turnsOut] = panel.querySelectorAll('b');
    let turns = 0, playing = !still.matches, seen = true, last = 0;

    const draw = () => {
      const phi = turns * 2 * Math.PI, back = -turns * 360 / LOBES;
      cam.setAttribute('transform', `rotate(${turns * 360})`);
      disc.setAttribute('transform', `translate(${OFFSET * Math.cos(phi)} ${OFFSET * Math.sin(phi)}) rotate(${back})`);
      out.setAttribute('transform', `rotate(${back})`);
      if (pointOut) {   // keep the label on whichever output roller is nearest
        const a = Math.PI / 4 + ((turns / LOBES * 2 * Math.PI + Math.PI / 4) % (Math.PI / 2)) - Math.PI / 4;
        pointOut(OUT * Math.cos(a) + 1.9, OUT * Math.sin(a) + 1.9);
      }
      turnsIn.textContent = turns.toFixed(1);
      turnsOut.textContent = (turns / LOBES).toFixed(2);
      slider.value = turns;
      slider.setAttribute('aria-valuetext', `${turns.toFixed(1)} motor turns, ${(turns / LOBES).toFixed(2)} output turns`);
    };
    const step = (now) => {
      if (!playing || !seen) return;
      turns = (turns + Math.max(0, Math.min(.05, (now - last) / 1000)) * .45) % LOBES;
      last = now;
      draw();
      requestAnimationFrame(step);
    };
    const run = () => { button.textContent = playing ? 'Pause' : 'Play'; if (playing && seen) { last = performance.now(); requestAnimationFrame(step); } };
    button.addEventListener('click', () => { playing = !playing; run(); });
    slider.addEventListener('input', () => { playing = false; turns = +slider.value; button.textContent = 'Play'; draw(); });
    new IntersectionObserver(([entry]) => { const was = seen; seen = entry.isIntersecting; if (seen && !was) run(); }).observe(box);
    draw();
    run();
  }
}
