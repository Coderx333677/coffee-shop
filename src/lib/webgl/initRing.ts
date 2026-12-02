import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const SRC = [1, 9, 2, 10, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15, 8, 16].map((n) => `/assets/kitchen/k${n}.jpg`);

/** Real gallery photos → thick, glossy 3D cards on a rotating ring. Returns a cleanup function. */
export function initRing(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const sec = canvas.closest("section");
  if (!sec) return () => {};

  let r: THREE.WebGLRenderer;
  try {
    r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return () => {};
  }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  const envScene = new RoomEnvironment();
  const envRT = pm.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  const key = new THREE.DirectionalLight(0xffe0b5, 2.4);
  key.position.set(3, 5, 6);
  scene.add(key);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const group = new THREE.Group();
  scene.add(group);

  const W = 1.5, H = 1.9, D = 0.07, q = 0.14, N = 16, R = 4.6;
  const s = new THREE.Shape();
  s.moveTo(-W / 2 + q, -H / 2);
  s.lineTo(W / 2 - q, -H / 2);
  s.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + q);
  s.lineTo(W / 2, H / 2 - q);
  s.quadraticCurveTo(W / 2, H / 2, W / 2 - q, H / 2);
  s.lineTo(-W / 2 + q, H / 2);
  s.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - q);
  s.lineTo(-W / 2, -H / 2 + q);
  s.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + q, -H / 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: D,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -D / 2);
  const edge = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, metalness: 0.85, roughness: 0.28 });
  const loader = new THREE.TextureLoader();
  const cards: THREE.Mesh[] = [];
  const faces: THREE.MeshBasicMaterial[] = [];
  const textures: THREE.Texture[] = [];
  for (let i = 0; i < N; i++) {
    const t = loader.load(SRC[i]);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.repeat.set(1 / W, 1 / H);
    t.offset.set(0.5, 0.5);
    textures.push(t);
    // true photo colours: no env reflection, no tone-mapping wash-out
    const face = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
    faces.push(face);
    const m = new THREE.Mesh(geo, [face, edge]);
    const a = (i / N) * Math.PI * 2;
    m.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    m.rotation.y = a;
    m.userData.a = a;
    m.userData.face = face;
    group.add(m);
    cards.push(m);
  }

  function resize() {
    const w = canvas!.clientWidth, h = canvas!.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    const z = (cam.aspect < 0.8 ? 12.5 : cam.aspect < 1.4 ? 12 : 9.2 * 1.32) + (R - 3.2);
    cam.position.set(0, cam.aspect < 0.8 ? 0.2 : 1.9, z);
    cam.lookAt(0, cam.aspect < 0.8 ? 0.9 : 0.8, 0);
    cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let rot = 0, vel = 0, drag = false, lx = 0, vis = false, last = performance.now(), mx = 0;
  canvas.style.touchAction = "pan-y";
  const onDown = (e: PointerEvent) => {
    drag = true;
    lx = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  const onUp = () => (drag = false);
  const onMove = (e: PointerEvent) => {
    mx = (e.clientX / innerWidth) * 2 - 1;
    if (drag) {
      vel = ((e.clientX - lx) / innerWidth) * 7;
      lx = e.clientX;
    }
  };
  canvas.addEventListener("pointerdown", onDown);
  addEventListener("pointerup", onUp);
  addEventListener("pointermove", onMove);
  const io = new IntersectionObserver(([e]) => (vis = e.isIntersecting), { threshold: 0.05 });
  io.observe(sec);

  let raf = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (!vis) {
      last = now;
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!drag) vel += (0 - vel) * (1 - Math.exp(-dt * 2.5));
    rot += drag ? vel : vel + 0.16 * dt;
    if (drag) vel *= 0.9;
    group.rotation.y += (rot + mx * 0.15 - group.rotation.y) * (1 - Math.exp(-dt * 6));
    cards.forEach((c, i) => {
      c.position.y = Math.sin((now / 1000) * 0.9 + i * 1.3) * 0.07;
      // depth shading: cards facing you show the photo at full brightness, far ones fall back softly
      const front = (Math.cos(group.rotation.y + c.userData.a) + 1) / 2;
      (c.userData.face as THREE.MeshBasicMaterial).color.setScalar(0.5 + 0.5 * front);
    });
    r.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    canvas.removeEventListener("pointerdown", onDown);
    removeEventListener("pointerup", onUp);
    removeEventListener("pointermove", onMove);
    textures.forEach((t) => t.dispose());
    faces.forEach((f) => f.dispose());
    edge.dispose();
    geo.dispose();
    envRT.dispose();
    envScene.dispose();
    pm.dispose();
    r.dispose();
  };
}
