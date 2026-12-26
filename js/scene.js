/* Все 3D-модели построены из примитивов и профилей прямо здесь. */
(function () {
  const canvas = document.getElementById("scene");
  const small = matchMedia("(max-width:800px)").matches;
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const T = window.THREE;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch (e) {
    document.documentElement.classList.add("no-webgl");
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
  const sun = new T.DirectionalLight(0xfff1d6, 1.6);
  sun.position.set(4, 6, 8);
  scene.add(sun);
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 100);
  camera.position.z = 20;

  const SEG = small ? 24 : 48;
  const metal = (color, rough) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough });
  const matte = (color, rough = 0.6) => new T.MeshStandardMaterial({ color, roughness: rough });
  const brass = metal(0xd9a94e, 0.24);
  const brassDark = metal(0x9a7232, 0.38);
  const gold = metal(0xf0c66a, 0.16);
  const silver = metal(0xd7dbe8, 0.18);
  const stone = matte(0xc9bfae, 0.7);
  const ink = matte(0x1c2670, 0.4);
  const seal = matte(0xc8372d, 0.35);

  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    return m;
  };
  const lathe = (pts, mat) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), SEG), mat);
  const cyl = (r1, r2, h, mat, x, y, z) => mesh(new T.CylinderGeometry(r1, r2, h, SEG), mat, x, y, z);
  const torus = (R, r, mat) => mesh(new T.TorusGeometry(R, r, 20, SEG * 2), mat);

  function rod(a, b, r, mat) {
    const d = new T.Vector3().subVectors(b, a);
    const m = cyl(r, r, d.length(), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return m;
  }

  function scales() {
    const g = new T.Group();
    g.add(lathe([[0, -2.3], [1.25, -2.3], [1.25, -2.12], [1.02, -2.06], [1.0, -1.93], [0.55, -1.82], [0.24, -1.62], [0.15, -1.3], [0.11, 0.2], [0.17, 0.35], [0.1, 0.5], [0.09, 1.55], [0.2, 1.68], [0, 1.72]], brass));
    g.add(mesh(new T.SphereGeometry(0.2, SEG, SEG / 2), gold, 0, 1.9, 0));
    const beam = new T.Group();
    beam.position.y = 1.55;
    beam.add(rod(new T.Vector3(-2.1, 0, 0), new T.Vector3(2.1, 0, 0), 0.065, brass));
    beam.add(mesh(new T.SphereGeometry(0.17, SEG, SEG / 2), brassDark, 0, 0, 0.06));
    const pans = [-1, 1].map(side => {
      beam.add(mesh(new T.SphereGeometry(0.11, 20, 12), gold, side * 2.1, 0, 0));
      const pan = new T.Group();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        pan.add(rod(new T.Vector3(), new T.Vector3(Math.cos(a) * 0.72, -1.75, Math.sin(a) * 0.72), 0.014, brassDark));
      }
      const dish = lathe([[0, -0.2], [0.4, -0.17], [0.68, -0.09], [0.8, 0.02], [0.75, 0.03], [0.62, -0.05], [0.36, -0.12], [0, -0.14]], gold);
      dish.position.y = -1.75;
      pan.add(dish);
      g.add(pan);
      return { side, pan };
    });
    g.add(beam);
    g.userData.tilt = angle => {
      beam.rotation.z = angle;
      pans.forEach(({ side, pan }) => pan.position.set(side * 2.1 * Math.cos(angle), 1.55 + side * 2.1 * Math.sin(angle), 0));
    };
    g.userData.tilt(0);
    return g;
  }

  function rings() {
    const g = new T.Group();
    const a = torus(1.15, 0.2, gold);
    const b = torus(1.0, 0.17, silver);
    g.add(a, b);
    g.userData.part = p => {
      a.position.x = -0.55 - p * 0.75;
      b.position.x = 0.55 + p * 0.75;
      b.position.y = -p * 0.5;
      a.rotation.y = 0.5 + p;
      b.rotation.set(0.9 - p * 0.6, -0.5 - p, 0);
    };
    g.userData.part(0);
    return g;
  }

  function gavel() {
    const g = new T.Group();
    const wood = new T.MeshStandardMaterial({ map: woodTexture(), roughness: 0.3, metalness: 0.1 });
    const arm = new T.Group();
    const head = lathe([[0, -1.05], [0.5, -1.05], [0.58, -0.95], [0.58, -0.72], [0.45, -0.62], [0.5, -0.4], [0.55, 0], [0.5, 0.4], [0.45, 0.62], [0.58, 0.72], [0.58, 0.95], [0.5, 1.05], [0, 1.05]], wood);
    const band = cyl(0.565, 0.565, 0.3, brass);
    const handle = lathe([[0, 0], [0.16, 0], [0.13, 0.5], [0.12, 2.2], [0.2, 2.8], [0.22, 3.1], [0, 3.18]], wood);
    handle.rotation.z = -Math.PI / 2;
    head.position.set(0, 0, 0);
    band.position.set(0, 0, 0);
    arm.add(head, band, handle);
    const pivot = new T.Group();
    pivot.position.set(2.6, -0.2, 0);
    arm.position.set(-2.6, 0, 0);
    pivot.add(arm);
    const block = new T.Group();
    block.add(cyl(1.05, 1.15, 0.32, wood, 0, -1.55, 0), cyl(0.8, 0.8, 0.14, brass, 0, -1.34, 0));
    block.position.x = 0;
    g.add(pivot, block);
    g.userData.strike = lift => { pivot.rotation.z = -lift * 0.75; };
    return g;
  }

  function canvasTexture(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function woodTexture() {
    return canvasTexture(256, 256, (x, w, h) => {
      x.fillStyle = "#6b3318"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const px = (i * 47) % w;
        x.strokeStyle = i % 3 ? "rgba(40,14,4,.35)" : "rgba(190,110,55,.28)";
        x.lineWidth = 1 + (i % 4);
        x.beginPath(); x.moveTo(px, 0);
        x.bezierCurveTo(px + 8, h * 0.3, px - 8, h * 0.7, px, h); x.stroke();
      }
    });
  }

  function docs() {
    const g = new T.Group();
    const page = canvasTexture(384, 512, (x, w, h) => {
      x.fillStyle = "#fffdf7"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#10163a";
      x.font = "600 30px Georgia, serif"; x.fillText("ИСКОВОЕ", 40, 70); x.fillText("ЗАЯВЛЕНИЕ", 40, 106);
      x.fillStyle = "#b9bdd0";
      for (let i = 0; i < 13; i++) x.fillRect(40, 150 + i * 22, i % 4 === 3 ? 170 : 300, 7);
      x.strokeStyle = "#c8372d"; x.lineWidth = 7;
      x.beginPath(); x.arc(272, 425, 52, 0, 7); x.stroke();
      x.fillStyle = "#c8372d"; x.font = "700 24px sans-serif"; x.textAlign = "center"; x.fillText("ДЕМО", 272, 434);
    });
    const face = new T.MeshStandardMaterial({ map: page, roughness: 0.85 });
    const side = matte(0xf4f1ea, 0.85);
    g.add(mesh(new T.RoundedBoxGeometry(2.9, 3.7, 0.14, 3, 0.06), ink, -0.15, -0.05, -0.3));
    [[-0.14, -0.14], [0.06, 0.02]].forEach(([rz, z]) => {
      const sheet = mesh(new T.BoxGeometry(2.55, 3.4, 0.03), [side, side, side, side, face, side], 0, 0, z);
      sheet.rotation.z = rz;
      g.add(sheet);
    });
    g.add(cyl(0.34, 0.34, 0.12, seal, 0.95, -1.35, 0.3).rotateX(Math.PI / 2));
    return g;
  }

  function column(height) {
    const c = new T.Group();
    const shaft = new T.CylinderGeometry(0.36, 0.43, height, 96, 1);
    const p = shaft.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (Math.hypot(x, z) < 0.05) continue;
      const k = 1 - 0.07 * Math.abs(Math.sin(Math.atan2(z, x) * 10));
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    shaft.computeVertexNormals();
    c.add(mesh(shaft, stone));
    c.add(cyl(0.55, 0.55, 0.16, stone, 0, -height / 2 - 0.08, 0), cyl(0.5, 0.38, 0.22, stone, 0, height / 2 + 0.1, 0));
    c.add(mesh(new T.BoxGeometry(1.1, 0.16, 1.1), stone, 0, height / 2 + 0.28, 0));
    return c;
  }
  function columns() {
    const g = new T.Group();
    [-1.3, 0, 1.3].forEach(x => { const c = column(3); c.position.x = x; g.add(c); });
    g.add(mesh(new T.BoxGeometry(4.1, 0.3, 1.4), stone, 0, -1.8, 0));
    g.add(mesh(new T.BoxGeometry(4.0, 0.32, 1.3), stone, 0, 2.02, 0));
    const tri = new T.Shape();
    tri.moveTo(-2.1, 0); tri.lineTo(2.1, 0); tri.lineTo(0, 0.9); tri.closePath();
    g.add(mesh(new T.ExtrudeGeometry(tri, { depth: 1.2, bevelEnabled: false }), stone, 0, 2.18, -0.6));
    return g;
  }

  const builders = { scales, rings, gavel, docs, columns, balance: scales };
  const items = [...document.querySelectorAll("[data-model]")].map(slot => {
    const model = builders[slot.dataset.model]();
    const box = new T.Box3().setFromObject(model);
    const size = box.getSize(new T.Vector3());
    model.position.copy(box.getCenter(new T.Vector3())).negate();
    const holder = new T.Group();
    holder.add(model);
    scene.add(holder);
    return { slot, name: slot.dataset.model, model, holder, fit: Math.max(size.x, size.y) };
  });

  let W = 0, H = 0;
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();

  let mx = 0, my = 0;
  addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  const clamp = v => Math.min(1, Math.max(0, v));
  let cleared = false;
  function frame(ms) {
    const t = still ? 0 : ms / 1000;
    const unit = (2 * camera.position.z * Math.tan(T.MathUtils.degToRad(camera.fov / 2))) / H;
    let any = false;
    for (const it of items) {
      const r = it.slot.getBoundingClientRect();
      const on = r.width > 0 && r.bottom > 0 && r.top < H;
      it.holder.visible = on;
      if (!on) continue;
      any = true;
      const enter = clamp((H - r.top) / (H * 0.6));
      const e = still ? 1 : 1 - Math.pow(1 - enter, 3);
      const s = (r.width * unit / it.fit) * (0.7 + 0.3 * e) * 0.95;
      it.holder.scale.setScalar(s);
      it.holder.position.set((r.left + r.width / 2 - W / 2) * unit, (H / 2 - r.top - r.height / 2) * unit, 0);
      const scroll = still ? 0 : (r.top + r.height / 2 - H / 2) / H;
      it.holder.rotation.set(0.08 + my * 0.12, Math.sin(t * 0.45) * 0.22 + mx * 0.3 + (1 - e) * 1.6 - scroll * 0.5, 0);
      const u = it.model.userData;
      if (it.name === "scales") u.tilt(Math.sin(t * 0.9) * 0.07 + clamp(scrollY / H) * 0.22);
      if (it.name === "balance") u.tilt((1 - e) * 0.3 + Math.sin(t * 1.4) * 0.025);
      if (it.name === "rings") u.part(still ? 0.3 : clamp(0.55 - scroll));
      if (it.name === "gavel") {
        const c = (t % 2.8) / 2.8;
        u.strike(still ? 0.6 : c < 0.6 ? Math.sin((c / 0.6) * Math.PI / 2) : c < 0.7 ? 1 - Math.pow((c - 0.6) / 0.1, 2) : 0);
      }
      if (it.name === "gavel") it.holder.rotation.y = -0.35 + mx * 0.3 + (1 - e) * 1.2;
    }
    if (any) { renderer.render(scene, camera); cleared = false; }
    else if (!cleared) { renderer.clear(); cleared = true; }
  }
  renderer.setAnimationLoop(frame);
})();
