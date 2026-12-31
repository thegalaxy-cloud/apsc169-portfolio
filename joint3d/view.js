// Spinning exploded view of the robot joint.
// Shows a still picture first, then loads three.js and the shapes and swaps in the live view.
{
  const box = document.querySelector('.joint3d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLOUR = {red: 0xdc3529, yellow: 0xf2b705, blue: 0x1f66d1, grey: 0xc6cdd0, steel: 0x9aa2a6, black: 0x34383b, seal: 0x3a3f43, cap: 0xc3c8ca};
  // [height in mm when pulled apart, how it moves, label, [shape, colour]...]
  const PARTS = [
    [0, 'still', 'Motor', ['motor_black', 'black'], ['motor_caps', 'cap'], ['motor_plug', 'cap']],
    [0, 'motor', '', ['shaft', 'red']],
    [34, 'still', 'Ring screws', ['ring_screws', 'steel']],
    [72, 'still', 'Housing', ['housing', 'grey']],
    [102, 'still', '', ['m3', 'steel']],
    [108, 'motor', '', ['set_nut', 'steel']],
    [122, 'motor', 'Off-centre shaft', ['cam', 'red'], ['set_screw', 'steel']],
    [139, 'motor', 'Small bearing', ['brg_disc', 'steel'], ['brg_disc_seal', 'seal']],
    [154, 'still', 'Ring rollers', ['ring_rollers', 'grey']],
    [172, 'disc', 'Cycloidal disc', ['disc', 'yellow']],
    [188, 'output', 'Output rollers', ['out_rollers', 'blue']],
    [195, 'output', '', ['out_nuts', 'steel']],
    [207, 'output', 'Output carrier', ['carrier', 'blue']],
    [239, 'output', '', ['out_screws', 'steel']],
    [246, 'still', 'Large bearing', ['brg_out', 'steel'], ['brg_out_seal', 'seal']],
    [282, 'still', 'Cover', ['cover', 'grey']],
    [305, 'still', '', ['nuts', 'steel']],
    [311, 'output', '', ['arm_nuts', 'steel']],
    [324, 'output', 'Output plate', ['output', 'blue']],
    [355, 'output', '', ['m3_out', 'steel']]
  ];
  // Parts that aren't printed yet go here and are drawn see-through. All are printed now.
  const TODO = new Set();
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
    const solid = ([name, colour]) => {
      const [points, faces] = window.JOINT_SHAPES[name], g = new T.BufferGeometry(), metal = colour === 'steel' || colour === 'cap', todo = TODO.has(name);
      g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(points)), v => v / 200), 3));
      g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(faces)), 1));
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, new T.MeshStandardMaterial({color: new T.Color(COLOUR[colour]).convertSRGBToLinear(), roughness: metal ? .38 : .62, metalness: metal ? .25 : 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: todo, opacity: todo ? .2 : 1}));
      mesh.add(new T.LineSegments(new T.EdgesGeometry(g, 28), new T.LineBasicMaterial({color: 0x101214, transparent: true, opacity: todo ? .22 : .45})));
      return mesh;
    };
    const labels = document.createElement('div');
    labels.className = 'labels';
    labels.setAttribute('aria-hidden', 'true');
    labels.innerHTML = '<svg></svg>';
    const parts = PARTS.map(([lift, moves, label, ...shapes]) => {
      const group = new T.Group();
      shapes.forEach(s => group.add(solid(s)));
      const size = new T.Box3().setFromObject(group), part = {lift, moves, group, mid: (size.min.z + size.max.z) / 2, r: (size.max.x - size.min.x) / 2};
      scene.add(group);
      if (label) {
        part.text = document.createElement('span');
        part.text.textContent = label;
        if (shapes.every(([n]) => TODO.has(n))) part.text.className = 'todo';
        part.line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        labels.append(part.text);
        labels.firstChild.append(part.line);
      }
      return part;
    });
    view.replaceChildren(canvas, labels);

    const [button, slider] = [box.querySelector('button'), box.querySelector('input')];
    let W, H, apart = 1, angle = -1.15, turns = 0, playing = !still, seen = true, held = null, last = 0, queued = false;
    const right = new T.Vector3(), at = new T.Vector3();

    const draw = () => {
      const phi = turns * 2 * Math.PI, low = -60, top = 45.6 + apart * 348, mid = (top + low) / 2, space = Math.min(130, W * .34) * apart;
      for (const p of parts) {
        p.group.position.set(0, 0, p.lift * apart);
        if (p.moves === 'motor') p.group.rotation.z = phi;
        if (p.moves === 'disc') { p.group.position.x = 1.25 * Math.cos(phi); p.group.position.y = 1.25 * Math.sin(phi); }
        if (p.moves === 'disc' || p.moves === 'output') p.group.rotation.z = -phi / 15;
      }
      const slope = Math.tan(camera.fov * Math.PI / 360), tilt = .4;
      const far = Math.max(((top - low) * .94 + 50) / 2 / slope, 140 / 2 / slope / ((W - space) / H)) * 1.06;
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
      const named = parts.filter(p => p.text).map(p => {
        at.set(0, 0, p.mid + p.group.position.z).addScaledVector(right, Math.min(p.r, 48) * .97).project(camera);
        return {p, x: (at.x + 1) / 2 * W, y: (1 - at.y) / 2 * H};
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
      if (playing && held === null) { angle += dt * .35; turns += dt * .3; }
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
  if (box) load('joint3d/three.min.js').then(() => load('joint3d/shapes.js')).then(start).catch(() => {});
}
