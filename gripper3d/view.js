// Spinning exploded view of the planned gripper. It works like joint3d/view.js and shares its copy of three.js.
// Shows a still picture first, then loads three.js and the shapes and swaps in the live view.
{
  const box = document.querySelector('.joint3d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLOUR = {red: 0xe2382c, blue: 0x1f66d1, yellow: 0xf2b705, green: 0x23a566, grey: 0xc6cdd0, steel: 0x9aa2a6, dark: 0x50575c};
  // [label, [shape, how it moves, colour, sideways and upward shift in mm when pulled apart]...]
  // right and left follow the jaws, turn follows the gear
  const PARTS = [
    ['Servo', ['servo', 'still', 'dark', 0, 95]],
    ['Frame', ['frame', 'still', 'grey', 0, 0]],
    ['Servo arm', ['horn', 'turn', 'red', 0, -44]],
    ['Gear', ['pinion', 'turn', 'red', 0, -68]],
    ['Guide rods', ['rods', 'still', 'steel', 0, -88]],
    ['Jaws', ['jaw_r', 'right', 'blue', 30, -118], ['jaw_l', 'left', 'blue', -30, -118]],
    ['Sensor screws', ['s_cell_top', 'right', 'steel', 62, -158]],
    ['Force sensor', ['cell', 'right', 'yellow', 30, -158]],
    ['Spacer', ['spacer', 'left', 'blue', -30, -158]],
    ['Spacer screws', ['s_sp_top', 'left', 'steel', -68, -158], ['n_sp_top', 'left', 'steel', -18, -158]],
    ['Soft fingers', ['finger_r', 'right', 'green', 30, -203], ['finger_l', 'left', 'green', -30, -203]],
    ['Finger screws', ['s_cell_low', 'right', 'steel', 2, -203], ['s_sp_low', 'left', 'steel', 2, -203], ['n_sp_low', 'left', 'steel', -42, -203]]
  ];
  // Shapes still to be bought, delivered or printed are drawn see-through. Take a name out once the part is here.
  const TODO = new Set(['frame', 'pinion', 'rods', 'jaw_r', 'jaw_l', 'spacer', 'finger_r', 'finger_l', 's_sp_top', 's_cell_low', 's_sp_low']);
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });

  const start = () => {
    const T = window.THREE, view = box.querySelector('.view');
    const renderer = new T.WebGLRenderer({antialias: true, alpha: true}), canvas = renderer.domElement;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', view.querySelector('img').alt);

    const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 50, 5000), sun = new T.DirectionalLight(0xffffff, .65);
    camera.up.set(0, 0, 1);
    sun.position.set(-1, 1.4, 1.6);
    camera.add(sun);
    scene.add(camera, new T.HemisphereLight(0xffffff, 0x8a8f92, .75));

    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
    const solid = ([name, moves, colour, side, lift]) => {
      const [points, faces] = window.SHAPES[name], g = new T.BufferGeometry(), metal = colour === 'steel', todo = TODO.has(name);
      g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(points)), v => v / 150), 3));
      g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(faces)), 1));
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, new T.MeshStandardMaterial({color: new T.Color(COLOUR[colour]).convertSRGBToLinear(), roughness: metal ? .38 : .62, metalness: metal ? .25 : 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: todo, opacity: todo ? .2 : 1}));
      mesh.add(new T.LineSegments(new T.EdgesGeometry(g, 28), new T.LineBasicMaterial({color: 0x101214, transparent: true, opacity: todo ? .22 : .45})));
      g.computeBoundingBox();
      const mid = g.boundingBox.getCenter(new T.Vector3()), half = g.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5);
      if (name === 'frame') mid.z = -28;
      scene.add(mesh);
      return {mesh, moves, side, lift, mid, half};
    };
    const labels = document.createElement('div');
    labels.className = 'labels';
    labels.setAttribute('aria-hidden', 'true');
    labels.innerHTML = '<svg></svg>';
    const parts = PARTS.map(([label, ...shapes]) => {
      const part = {shapes: shapes.map(solid), text: document.createElement('span'), line: document.createElementNS('http://www.w3.org/2000/svg', 'line')};
      part.text.textContent = label;
      if (TODO.has(shapes[0][0])) part.text.className = 'todo';
      labels.append(part.text);
      labels.firstChild.append(part.line);
      return part;
    });
    view.replaceChildren(canvas, labels);

    const [button, slider] = [box.querySelector('button'), box.querySelector('input')];
    let W, H, apart = 1, angle = 1.2, time = 0, playing = !still, seen = true, held = null, last = 0, queued = false;
    const right = new T.Vector3(), at = new T.Vector3();

    const draw = () => {
      const open = 30.5 + 10.5 * Math.cos(time), top = 72 + apart * 45, low = -174 - apart * 200, mid = (top + low) / 2, space = Math.min(130, W * .34) * apart;
      const slide = {right: open, left: -open};
      for (const {shapes} of parts) for (const p of shapes) {
        p.mesh.position.set(p.side * apart + (slide[p.moves] || 0), 0, p.lift * apart);
        if (p.moves === 'turn') p.mesh.rotation.z = -((open - 20) / 10 + .0855);
      }
      const slope = Math.tan(camera.fov * Math.PI / 360), tilt = .22;
      const far = Math.max((top - low + 40) / 2 / slope, (158 + apart * 78) / 2 / slope / ((W - space) / H)) * 1.05;
      camera.position.set(far * Math.cos(tilt) * Math.cos(angle), far * Math.cos(tilt) * Math.sin(angle), mid + far * Math.sin(tilt));
      camera.lookAt(0, 0, mid);
      camera.aspect = W / H;
      camera.setViewOffset(W, H, space / 2, 0, W, H);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      renderer.render(scene, camera);

      const fade = Math.max(0, (apart - .6) / .4);
      labels.style.opacity = fade;
      if (!fade) return;
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      const named = parts.map(p => {
        // The line starts at whichever of the part's shapes is furthest right on screen.
        const ends = p.shapes.map(({mesh, mid, half}) => {
          at.copy(mid).applyMatrix4(mesh.matrixWorld).addScaledVector(right, (Math.abs(right.x) * half.x + Math.abs(right.y) * half.y) * .6).project(camera);
          return {p, x: (at.x + 1) / 2 * W, y: (1 - at.y) / 2 * H};
        });
        return ends.reduce((a, b) => b.x > a.x ? b : a);
      }).sort((a, b) => a.y - b.y);
      const x = Math.min(W - Math.min(130, W * .34), Math.max(...named.map(n => n.x)) + 26);
      let y = -99;
      for (const n of named) { n.to = y = Math.max(n.y, y + 21, 12); }
      y = H - 12 + 21;
      for (const n of named.reverse()) {
        n.to = y = Math.min(n.to, y - 21);
        n.p.text.style.transform = `translate(${x + 5}px, ${n.to}px) translateY(-50%)`;
        for (const [k, v] of Object.entries({x1: n.x, y1: n.y, x2: x, y2: n.to})) n.p.line.setAttribute(k, v);
      }
    };
    const frame = now => {
      queued = false;
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      if (playing && held === null) { angle += dt * .35; time += dt * .9; }
      draw();
      if (playing && seen) next();
    };
    const next = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
    const name = () => { button.textContent = playing ? 'Pause' : 'Play'; };

    button.addEventListener('click', () => { playing = !playing; name(); next(); });
    slider.addEventListener('input', () => { apart = slider.value / 100; next(); });
    canvas.addEventListener('pointerdown', e => { held = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (held !== null) { angle -= (e.clientX - held) * .01; held = e.clientX; next(); } });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { held = null; });
    new ResizeObserver(() => { W = view.clientWidth; H = view.clientHeight; if (W && H) { renderer.setSize(W, H, false); draw(); } }).observe(view);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) next(); }).observe(view);
    name();
    for (const hint of box.querySelectorAll('.panel, .note span')) hint.hidden = false;
  };

  // If anything fails, such as a browser without WebGL, the still picture stays.
  if (box) load('joint3d/three.min.js').then(() => load('gripper3d/shapes.js')).then(start).catch(() => {});
}
