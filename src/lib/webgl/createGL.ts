import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const VERT = /* glsl */ `
uniform float uVel;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec3 p = position;
  p.z += sin(uv.x * 3.14159) * sin(uv.y * 3.14159) * uVel * 140.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAG = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uSize;
uniform float uRadius, uVA, uZoom, uDark, uOff, uVig;
varying vec2 vUv;
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
void main(){
  vec2 px = (vUv - 0.5) * uSize;
  float a = 1.0 - smoothstep(-1.0, 1.0, sdBox(px, uSize * 0.5, uRadius));
  float pa = uSize.x / uSize.y;
  vec2 uv = vUv - 0.5;
  if (pa > uVA) uv.y *= uVA / pa; else uv.x *= pa / uVA;
  uv /= uZoom; uv.y += uOff; uv += 0.5;
  vec3 c = texture2D(uTex, uv).rgb;
  c *= vec3(1.04, 1.0, 0.94);
  float v = smoothstep(1.15, 0.25, length(vUv - 0.5) * 1.35);
  c *= mix(1.0, v, uVig) * (1.0 - uDark);
  gl_FragColor = vec4(c, a);
}`;

export type PointerState = { x: number; y: number; nx: number; ny: number };

export type GLHandle = {
  resize: () => void;
  render: (scroll: number, vel: number, mouse: PointerState, t: number, dt: number) => void;
  ready: Promise<unknown>;
  dispose: () => void;
};

function latteTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const bg = g.createRadialGradient(256, 256, 20, 256, 256, 256);
  bg.addColorStop(0, "#d9a066");
  bg.addColorStop(0.7, "#b9773f");
  bg.addColorStop(1, "#6b3d1d");
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#f6ead2";
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.ellipse(256, 410 - i * 56, 170 - i * 22, 36, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.arc(226, 100, 42, 0, Math.PI * 2);
  g.arc(286, 100, 42, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#9a5f2e";
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(256, 450);
  g.lineTo(256, 60);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildCup() {
  const g = new THREE.Group();
  const ceramic = new THREE.MeshPhysicalMaterial({
    color: 0x4f9f86,
    roughness: 0.3,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
    side: THREE.DoubleSide,
  });
  const prof = (
    [[0.001, 0], [0.55, 0], [0.65, 0.06], [0.9, 0.4], [1.0, 0.85], [1.05, 1.0], [1.0, 1.04], [0.95, 1.0], [0.88, 0.85], [0.6, 0.3], [0.001, 0.22]] as const
  ).map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), ceramic));
  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 64),
    new THREE.MeshStandardMaterial({ map: latteTexture(), roughness: 0.5 }),
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.89;
  g.add(coffee);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 20, 40, Math.PI), ceramic);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.98, 0.58, 0);
  g.add(handle);
  const sp = (
    [[0.001, -0.1], [0.7, -0.1], [0.95, -0.06], [1.6, 0.1], [1.72, 0.14], [1.68, 0.16], [1.5, 0.12], [0.8, -0.02], [0.001, -0.02]] as const
  ).map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(sp, 64), ceramic));
  return g;
}

type Box = { left: number; width: number; height: number; docTop: number; fit: number };
type Rect = { top: number; bottom: number; left?: number };

export function createGL(canvas: HTMLCanvasElement, mediaEls: HTMLElement[], anchors: HTMLElement[]): GLHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(0x120c08, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pm.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.5;
  const FOV = 40;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 6000);
  let vw = 1;
  let vh = 1;

  const key = new THREE.DirectionalLight(0xffe2bd, 2.4);
  key.position.set(-300, 500, 700);
  scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));

  const observers: IntersectionObserver[] = [];

  /* video planes */
  const medias = mediaEls.map((el, idx) => {
    const v = document.createElement("video");
    v.src = (innerWidth < 800 && el.dataset.videoM) || el.dataset.video || "";
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.autoplay = idx === 0;
    v.crossOrigin = "anonymous";
    v.preload = idx === 0 ? "auto" : "metadata";
    v.setAttribute("playsinline", "");
    const tex = new THREE.VideoTexture(v);
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uTex: { value: tex },
        uSize: { value: new THREE.Vector2(1, 1) },
        uRadius: { value: Number(el.dataset.radius) || 0 },
        uVA: { value: 16 / 9 },
        uZoom: { value: 1.1 },
        uDark: { value: Number(el.dataset.dark) || 0 },
        uOff: { value: 0 },
        uVel: { value: 0 },
        uVig: { value: Number(el.dataset.vig) || 0 },
      },
    });
    const geo = new THREE.PlaneGeometry(1, 1, 32, 32);
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    if (idx === 0) v.play().catch(() => {});
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())),
      { rootMargin: "1200px 0px" },
    );
    io.observe(el);
    observers.push(io);
    // the loader only waits for the hero video, not all three
    const ready =
      idx === 0
        ? new Promise<void>((res) => {
            v.addEventListener("loadeddata", () => res(), { once: true });
            v.addEventListener("error", () => res(), { once: true });
          })
        : Promise.resolve();
    return { el, v, mesh, geo, mat, tex, ready, zoom: Number(el.dataset.zoom) || 1.12, hover: 0 };
  });
  const unlock = () => medias.forEach((m) => m.v.paused && m.v.play().catch(() => {}));
  window.addEventListener("pointerdown", unlock, { once: true });

  /* cup */
  const cup = buildCup();
  const cupRig = new THREE.Group();
  cupRig.add(cup);
  cupRig.scale.setScalar(0.001);
  scene.add(cupRig);
  cup.position.y = -0.5;

  /* beans */
  const BEANS = 64;
  const beanGeo = new THREE.SphereGeometry(1, 20, 14);
  const beanMat = new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.42 });
  const bean = new THREE.InstancedMesh(beanGeo, beanMat, BEANS);
  scene.add(bean);
  const bd = Array.from({ length: BEANS }, () => ({
    x: (Math.random() - 0.5) * 1.2,
    y: Math.random(),
    z: -400 + Math.random() * 700,
    s: 8 + Math.random() * 18,
    r: Math.random() * 6,
    sp: 0.2 + Math.random() * 0.8,
    vis: 0,
  }));
  const dummy = new THREE.Object3D();

  /* Layout is measured once (on resize) in document space, then each frame is just
     top = docTop - scroll. Reading getBoundingClientRect every frame, right after the
     transform changes, forces a layout recalculation per frame and causes micro-stutter. */
  let applied = 0; // scroll value currently baked into #smooth's transform
  const box = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { left: r.left, width: r.width, height: r.height, docTop: r.top + applied, fit: Number((el as HTMLElement).dataset?.fit) || 0.36 };
  };
  // text blocks / cup spots that beans must keep clear of
  const avoidEls = [...document.querySelectorAll(".col,.k-text,.cards,footer,.cup-anchor")];
  let mBoxes: Box[] = [];
  let aBoxes: Box[] = [];
  let xBoxes: Box[] = [];
  let kBoxes: Box[] = [];
  function measure() {
    mBoxes = medias.map((m) => box(m.el));
    aBoxes = anchors.map(box).filter((x) => x.width > 0);
    xBoxes = avoidEls.map(box).filter((x) => x.width > 0);
    kBoxes = [...document.querySelectorAll("#kitchen")].map(box);
  }

  function resize() {
    vw = innerWidth;
    vh = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.position.z = vh / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.updateProjectionMatrix();
    measure();
  }
  resize(); // must run after the layout cache above is declared

  const damp = THREE.MathUtils.damp;
  let cx = 0;
  let cy = 0;
  let cs = 0;

  function render(scroll: number, vel: number, mouse: PointerState, t: number, dt: number) {
    applied = scroll;
    const vrs: Rect[] = [];
    for (let mi = 0; mi < medias.length; mi++) {
      const m = medias[mi];
      const b = mBoxes[mi];
      const top = b.docTop - scroll;
      const r = { left: b.left, right: b.left + b.width, width: b.width, height: b.height, top, bottom: top + b.height };
      vrs.push(r);
      if (r.bottom < -150 || r.top > vh + 150) {
        m.mesh.visible = false;
        continue;
      }
      m.mesh.visible = true;
      m.mesh.scale.set(r.width, r.height, 1);
      m.mesh.position.set(r.left + r.width / 2 - vw / 2, -(r.top + r.height / 2 - vh / 2), 0);
      const inside = mouse.x > r.left && mouse.x < r.right && mouse.y > r.top && mouse.y < r.bottom;
      m.hover = damp(m.hover, inside ? 1 : 0, 4, dt);
      const u = m.mat.uniforms;
      u.uSize.value.set(r.width, r.height);
      if (m.v.videoWidth) u.uVA.value = m.v.videoWidth / m.v.videoHeight;
      u.uZoom.value = m.zoom + m.hover * 0.06;
      u.uOff.value = ((r.top + r.height / 2 - vh / 2) / vh) * 0.03;
      u.uVel.value = damp(u.uVel.value, vel, 8, dt);
    }

    // no beans over the kitchen section
    for (const kb of kBoxes) {
      const kt = kb.docTop - scroll;
      vrs.push({ top: kt, bottom: kt + kb.height });
    }

    // cup follows the closest anchor
    let best: { left: number; width: number; height: number; top: number; fit: number } | null = null;
    let bestD = 1e9;
    for (const ab of aBoxes) {
      const top = ab.docTop - scroll;
      const r = { left: ab.left, width: ab.width, height: ab.height, top, fit: ab.fit };
      const d = Math.abs(r.top + r.height / 2 - vh / 2);
      if (d < bestD && d < vh * 0.85) {
        bestD = d;
        best = r;
      }
    }
    let tx = cx;
    let ty = cy;
    let ts = 0;
    if (best) {
      tx = best.left + best.width / 2 - vw / 2;
      ty = -(best.top + best.height / 2 - vh / 2);
      const phone = innerWidth < 900;
      ts =
        (phone
          ? Math.min(best.width * 0.27, best.height * 0.34, vh * 0.25)
          : Math.min(best.width * best.fit, best.height * 0.4, vh * 0.25)) *
        (1 - Math.min(bestD / (vh * 0.85), 1) * 0.6);
    }
    cx = damp(cx, tx, 6, dt);
    cy = damp(cy, ty, 6, dt);
    cs = damp(cs, ts, 5, dt);
    cupRig.position.set(cx, cy, 80);
    cupRig.scale.setScalar(Math.max(cs, 0.001));
    cupRig.visible = cs > 1;
    cupRig.rotation.set(
      (innerWidth < 900 ? 0.82 : 0.62) + mouse.ny * 0.12,
      t * 0.35 + scroll * 0.0035,
      -0.08 + mouse.nx * 0.08,
    );

    // beans drift with parallax
    const H = vh * 1.4;
    for (let i = 0; i < BEANS; i++) {
      const b = bd[i];
      const y = ((((b.y * H - scroll * (0.25 + b.sp * 0.5) + t * 6 * b.sp) % H) + H) % H) - H / 2;
      dummy.position.set(b.x * vw + Math.sin(t * 0.4 + b.r) * 14, y, b.z);
      dummy.rotation.set(b.r + t * 0.3 * b.sp, b.r * 2 + t * 0.2, b.r);
      const pp = camera.position.z / (camera.position.z - b.z);
      const sy = vh / 2 - y * pp; // projected screen y
      const sx = vw / 2 + (b.x * vw + Math.sin(t * 0.4 + b.r) * 14) * pp; // projected screen x
      const rad = b.s * pp + 18;
      let blocked = vrs.some((r) => sy > r.top - 40 && sy < r.bottom + 40);
      if (!blocked) {
        for (const xb of xBoxes) {
          const xt = xb.docTop - scroll;
          if (sx > xb.left - rad && sx < xb.left + xb.width + rad && sy > xt - rad && sy < xt + xb.height + rad) {
            blocked = true;
            break;
          }
        }
      }
      b.vis += ((blocked ? 0 : 1) - b.vis) * (1 - Math.exp(-dt * 7));
      const k = Math.max(b.vis * b.vis, 0.0001);
      dummy.scale.set(b.s * k, b.s * 0.66 * k, b.s * 0.5 * k);
      dummy.updateMatrix();
      bean.setMatrixAt(i, dummy.matrix);
    }
    bean.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  function dispose() {
    window.removeEventListener("pointerdown", unlock);
    observers.forEach((o) => o.disconnect());
    medias.forEach((m) => {
      m.v.pause();
      m.v.removeAttribute("src");
      m.v.load();
      m.tex.dispose();
      m.geo.dispose();
      m.mat.dispose();
    });
    cup.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mt) => {
          (mt as THREE.MeshStandardMaterial).map?.dispose();
          mt.dispose();
        });
      }
    });
    beanGeo.dispose();
    beanMat.dispose();
    bean.dispose();
    envRT.dispose();
    envScene.dispose();
    pm.dispose();
    renderer.dispose();
  }

  return { resize, render, ready: Promise.all(medias.map((m) => m.ready)), dispose };
}
