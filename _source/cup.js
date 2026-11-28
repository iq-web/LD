/* cup.js — DOiT signature glass cup (three.js).
   Everything that the scroll drives is a pure function of the (smoothed) scroll progress,
   so scrolling forwards or backwards never makes the pour jump or glitch:
     0.00–0.14  cup rises in and turns to face you
     0.14–0.62  espresso pours in a continuous stream, the glass fills, a ripple sits at the contact point
     0.62–0.80  the stream lifts away, the crema settles and latte art blooms on top
     0.80–1.00  steam rises and the cup turns to show the back print
   Drag / swipe spins it (with inertia), tilting is limited so the liquid never clips; a tap gives it a spin. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const smooth = (t) => t * t * (3 - 2 * t);
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function markImage(color) {
  const g = document.getElementById('mk');
  if (!g) return Promise.resolve(null);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="350 290 960 1110" width="960" height="1110"><g fill="${color}" color="${color}">${g.innerHTML.replace(/currentColor/g, color)}</g></svg>`;
  return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
}
function spaced(x, text, px, py, s) { if ('letterSpacing' in x) { x.letterSpacing = s + 'px'; x.fillText(text, px, py); x.letterSpacing = '0px'; } else x.fillText(text, px, py); }

/* ── textures ── */
const liquidTex = () => canvasTex(64, 1024, (x, w, h) => {
  const g = x.createLinearGradient(0, h, 0, 0);            // canvas top = v 1 = liquid top
  g.addColorStop(0, '#140802'); g.addColorStop(.45, '#261106'); g.addColorStop(.78, '#3f1f0d'); g.addColorStop(.93, '#6e3f1e'); g.addColorStop(1, '#a8703f');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,220,180,${Math.random() * .05})`; x.fillRect(0, Math.random() * h, w, 1 + Math.random() * 3); }
});
const cremaTex = () => canvasTex(1024, 1024, (x, w) => {
  const h = w / 2, g = x.createRadialGradient(h, h, 0, h, h, h);
  g.addColorStop(0, '#a8693a'); g.addColorStop(.6, '#8a512a'); g.addColorStop(.92, '#5e3218'); g.addColorStop(1, '#3f1f0d');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 2600; i++) {
    const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * h * .95;
    x.fillStyle = `rgba(${Math.random() < .5 ? '255,230,200' : '90,45,20'},${Math.random() * .07})`;
    x.beginPath(); x.arc(h + Math.cos(a) * r, h + Math.sin(a) * r, 2 + Math.random() * 9, 0, TAU); x.fill();
  }
});
const artTex = () => canvasTex(1024, 1024, (x, w) => {
  const c = w / 2;
  x.clearRect(0, 0, w, w);
  x.fillStyle = 'rgba(252,244,232,.96)'; x.shadowColor = 'rgba(252,244,232,.6)'; x.shadowBlur = 18;
  // rosetta: stacked leaves narrowing toward the top, then a pulled-through stem
  for (let i = 0; i < 7; i++) {
    const y = c + 250 - i * 68, rw = 250 - i * 26, rh = 48 - i * 2.5;
    x.beginPath(); x.ellipse(c, y, rw, rh, 0, Math.PI * 1.02, Math.PI * 1.98, false);
    x.ellipse(c, y + rh * .55, rw * .86, rh * .5, 0, Math.PI * 1.98, Math.PI * 1.02, true); x.closePath(); x.fill();
  }
  x.beginPath(); x.arc(c, c - 250, 58, 0, TAU); x.fill();                      // heart tip
  x.lineWidth = 12; x.strokeStyle = 'rgba(252,244,232,.9)'; x.beginPath(); x.moveTo(c, c - 300); x.lineTo(c, c + 330); x.stroke();
}, true);
const streamTex = () => {
  const t = canvasTex(64, 512, (x, w, h) => {
    x.fillStyle = '#3b1d0d'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${Math.random() < .6 ? '210,150,95' : '20,8,3'},${.06 + Math.random() * .16})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 20 + Math.random() * 120); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3);
  return t;
};
const softTex = (a = .5) => canvasTex(128, 128, (x, w) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
});
const shadowTex = () => canvasTex(256, 256, (x) => {
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(10,5,2,.55)'); g.addColorStop(.55, 'rgba(10,5,2,.2)'); g.addColorStop(1, 'rgba(10,5,2,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
});
function decalTex(mark, back) {
  return canvasTex(1024, 1024, (x, w) => {
    x.clearRect(0, 0, w, w); x.textAlign = 'center'; x.fillStyle = '#fbf4ea';
    if (!back) {
      if (mark) x.drawImage(mark, w / 2 - 150, 120, 300, 347);
      x.font = '800 190px "Bricolage Grotesque", sans-serif'; spaced(x, 'DOiT', w / 2, 690, -4);
      x.font = '600 50px "Bricolage Grotesque", sans-serif'; x.globalAlpha = .8; spaced(x, 'CAFFEE · BAGHDAD', w / 2 + 12, 790, 22); x.globalAlpha = 1;
    } else {
      x.font = '700 92px "Reem Kufi", "Plex Arabic", sans-serif'; x.direction = 'rtl';
      x.fillText('على كيفك.', w / 2, 420); x.direction = 'ltr';
      x.font = '600 46px "Bricolage Grotesque", sans-serif'; x.globalAlpha = .85;
      spaced(x, 'MADE WITH LOVE', w / 2 + 10, 540, 18); spaced(x, 'AL MANSOUR · BAGHDAD', w / 2 + 10, 620, 12); x.globalAlpha = 1;
    }
  });
}
function saucerTex(mark) {
  return canvasTex(2048, 2048, (x, w) => {
    const c = w / 2;
    x.fillStyle = '#efe5d8'; x.fillRect(0, 0, w, w);
    const g = x.createRadialGradient(c, c, c * .5, c, c, c); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(120,80,50,.12)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
    x.strokeStyle = '#b8743e'; x.lineWidth = 10; x.beginPath(); x.arc(c, c, c * .9, 0, TAU); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.arc(c, c, c * .86, 0, TAU); x.stroke();
    const txt = 'CAFFEE DOiT  ✳  AL MANSOUR  ✳  BAGHDAD  ✳  ';
    x.save(); x.translate(c, c); x.fillStyle = 'rgba(143,85,48,.85)'; x.font = '700 58px "Bricolage Grotesque", sans-serif'; x.textAlign = 'center';
    const ch = (txt + txt).split(''), st = TAU / ch.length; ch.forEach((k, i) => { x.save(); x.rotate(i * st); x.fillText(k, 0, -c * .76); x.restore(); }); x.restore();
    if (mark) { x.globalAlpha = .12; x.drawImage(mark, c - 200, c - 230, 400, 462); x.globalAlpha = 1; }
  });
}

export function mount(canvas, host) {
  let gl = null;
  try { gl = canvas.getContext('webgl2', { antialias: true, alpha: true }) || canvas.getContext('webgl', { antialias: true, alpha: true }); } catch (e) {}
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.sortObjects = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  const camera = new THREE.PerspectiveCamera(27, 1, .1, 100);
  const key = new THREE.DirectionalLight(0xffe6cc, 2.2); key.position.set(4, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc896, 2.4); rim.position.set(-6, 3, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xdfe8ff, .5); fill.position.set(-4, 1, 6); scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x2a1810, .55));

  const world = new THREE.Group(); scene.add(world);
  const cup = new THREE.Group(); world.add(cup);

  /* glass body: a single closed lathe, so the wall has real thickness and a rounded rim */
  const R = .95, RI = .885, BOT = -1.05, FLOOR = -.8, TOPY = 1.02;
  const prof = [
    [0, BOT], [.8, BOT], [.9, BOT + .03], [R, BOT + .14], [R, TOPY - .04], [R - .012, TOPY], [(R + RI) / 2, TOPY + .012], [RI + .012, TOPY], [RI, TOPY - .04],
    [RI, FLOOR + .07], [RI - .05, FLOOR + .01], [RI - .14, FLOOR], [0, FLOOR]
  ].map(([a, b]) => new THREE.Vector2(a, b));
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: .035, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false,
    clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.2, specularIntensity: 1, ior: 1.5, sheen: .2, sheenColor: new THREE.Color(0xffe8d0)
  });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 220), glassMat); glass.renderOrder = 5; cup.add(glass);
  // brighter thick base & rim so the glass reads on any background
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: 0xfff6ec, roughness: .05, transparent: true, opacity: .5, depthWrite: false, clearcoat: 1, envMapIntensity: 2.4 });
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry((R + RI) / 2, (R - RI) / 2 + .004, 16, 220), edgeMat);
  rimRing.rotation.x = Math.PI / 2; rimRing.position.y = TOPY; rimRing.renderOrder = 6; cup.add(rimRing);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.86, .9, FLOOR - BOT - .02, 160), new THREE.MeshPhysicalMaterial({ color: 0xf7efe6, roughness: .06, transparent: true, opacity: .32, depthWrite: false, clearcoat: 1, envMapIntensity: 2 }));
  base.position.y = (BOT + FLOOR) / 2; base.renderOrder = 4; cup.add(base);

  // handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.43, .08, 28, 80, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .42, depthWrite: false, clearcoat: 1, envMapIntensity: 2.4 }));
  handle.rotation.z = -Math.PI / 2; handle.position.set(R + .02, .08, 0); handle.renderOrder = 6; cup.add(handle);

  /* liquid: cylinder whose base sits on the glass floor; height = fill level */
  const LR = RI - .006, HMAX = TOPY - .2 - FLOOR;
  const liqGeo = new THREE.CylinderGeometry(LR, LR, 1, 160, 1, false); liqGeo.translate(0, .5, 0);
  const liqSide = new THREE.MeshPhysicalMaterial({ map: liquidTex(), roughness: .3, clearcoat: .5, clearcoatRoughness: .15, envMapIntensity: .5 });
  const crema = new THREE.MeshStandardMaterial({ map: cremaTex(), roughness: .6, envMapIntensity: .4 });
  const liquid = new THREE.Mesh(liqGeo, [liqSide, crema, liqSide]); liquid.position.y = FLOOR + .002; liquid.renderOrder = 1; cup.add(liquid);
  const art = new THREE.Mesh(new THREE.CircleGeometry(LR * .92, 96), new THREE.MeshStandardMaterial({ map: artTex(), transparent: true, roughness: .6, depthWrite: false, envMapIntensity: .5 }));
  art.rotation.x = -Math.PI / 2; art.renderOrder = 2; cup.add(art);

  // prints on the glass (front + back)
  const decalMat = (b) => new THREE.MeshStandardMaterial({ transparent: true, roughness: .45, depthWrite: false, side: THREE.FrontSide, opacity: b ? .9 : .95 });
  const front = new THREE.Mesh(new THREE.CylinderGeometry(R + .004, R + .004, 1.16, 64, 1, true, -.62, 1.24), decalMat(false));
  const back = new THREE.Mesh(new THREE.CylinderGeometry(R + .004, R + .004, 1.16, 64, 1, true, Math.PI - .62, 1.24), decalMat(true));
  front.position.y = back.position.y = .02; front.renderOrder = back.renderOrder = 7; cup.add(front, back);

  // saucer
  const sProf = [[0, -1.16], [1.05, -1.16], [1.35, -1.12], [1.6, -1.02], [1.66, -.99], [1.6, -.985], [1.32, -1.06], [1.0, -1.085], [0, -1.085]].map(([a, b]) => new THREE.Vector2(a, b));
  const saucerMat = new THREE.MeshPhysicalMaterial({ color: 0xf4ece1, roughness: .28, clearcoat: .8, clearcoatRoughness: .1 });
  world.add(new THREE.Mesh(new THREE.LatheGeometry(sProf, 200), saucerMat));
  const saucerTop = new THREE.Mesh(new THREE.CircleGeometry(1.0, 128), new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .8 }));
  saucerTop.rotation.x = -Math.PI / 2; saucerTop.position.y = -1.084; world.add(saucerTop);
  cup.position.y = .035;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.17; world.add(shadow);

  /* stream + ripple + droplets */
  const SRC = 4.4;
  const sGeo = new THREE.CylinderGeometry(.055, .068, 1, 28, 1, true); sGeo.translate(0, -.5, 0);
  const sTex = streamTex();
  const stream = new THREE.Mesh(sGeo, new THREE.MeshPhysicalMaterial({ map: sTex, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }));
  stream.renderOrder = 3; world.add(stream);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(.1, .14, 64), new THREE.MeshBasicMaterial({ color: 0xe8c39a, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ripple.rotation.x = -Math.PI / 2; ripple.renderOrder = 3; world.add(ripple);
  const ripple2 = ripple.clone(); ripple2.material = ripple.material.clone(); world.add(ripple2);
  const dropGeo = new THREE.SphereGeometry(.022, 10, 8), dropMat = new THREE.MeshPhysicalMaterial({ color: 0x4a2412, roughness: .1, clearcoat: 1 });
  const drops = [...Array(7)].map((_, i) => { const m = new THREE.Mesh(dropGeo, dropMat); m.userData = { a: i / 7 * TAU + .3, s: .6 + (i % 3) * .25 }; world.add(m); return m; });

  // steam
  const steamTex = softTex(.55);
  const steam = [...Array(9)].map((_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, color: 0xfff5ea, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData = { o: i / 9, x: (Math.random() - .5) * .5, z: (Math.random() - .5) * .4, w: .5 + Math.random() * .4 }; s.renderOrder = 8; world.add(s); return s;
  });

  // textures that depend on fonts / the logo
  function paint() {
    markImage('#fbf4ea').then((m) => {
      front.material.map && front.material.map.dispose(); back.material.map && back.material.map.dispose();
      front.material.map = decalTex(m, false); back.material.map = decalTex(m, true);
      front.material.needsUpdate = back.material.needsUpdate = true;
    });
    markImage('#8f5530').then((m) => { saucerTop.material.map && saucerTop.material.map.dispose(); saucerTop.material.map = saucerTex(m); saucerTop.material.needsUpdate = true; });
  }
  paint(); if (document.fonts) document.fonts.ready.then(paint);

  /* interaction */
  let progress = 0, sp = 0, userRot = 0, vel = 0, tilt = 0, tiltT = 0, hoverY = 0, dragging = false, lastX = 0, lastY = 0, moved = 0, used = false, spin = 0, hop = 0;
  const markUsed = () => { if (!used) { used = true; host.classList.add('is-used'); } };
  canvas.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; vel = 0; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect(); hoverY = ((e.clientX - r.left) / r.width - .5) * .3;
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    vel = dx * .011; userRot += vel; tiltT = clamp(tiltT + dy * .003, -.16, .16);
    if (moved > 18) markUsed();
  });
  const up = () => { if (!dragging) return; dragging = false; if (moved < 6) { spin += TAU; hop = 1; markUsed(); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { hoverY = 0; });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.userData.d = (w / h < .85 ? 11.4 : 9.6); camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  let visible = true, raf = 0, last = performance.now(); const t0 = last;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) loop(); }, { rootMargin: '120px' }).observe(host);

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; const time = (now - t0) / 1000;
    sp += (progress - sp) * (1 - Math.exp(-dt * 7));            // frame-rate independent smoothing
    const p = sp;
    const intro = ease(seg(p, 0, .14));
    const P = seg(p, .14, .62);                                   // pour
    const A = ease(seg(p, .64, .8));                              // art
    const S = smooth(seg(p, .66, .86));                           // steam
    const T = ease(seg(p, .82, 1));                               // turn

    if (!dragging) { userRot += vel; vel *= Math.pow(.92, dt * 60); }
    const sb = spin * (1 - Math.exp(-dt * 3.5)); spin -= sb; userRot += sb;
    hop = Math.max(0, hop - dt * 1.8);
    if (!dragging) tiltT *= Math.pow(.9, dt * 60);
    tilt += (tiltT - tilt) * (1 - Math.exp(-dt * 8));

    world.position.y = (1 - intro) * -.6 + Math.sin(time * 1.1) * .03 + Math.sin(hop * Math.PI) * .18;
    world.scale.setScalar(.86 + intro * .14);
    cup.rotation.y = -.9 + intro * .62 + T * Math.PI + userRot + Math.sin(time * .4) * .05 + hoverY;
    world.rotation.x = tilt;

    // fill level (starts once the stream reaches the floor)
    const fillT = smooth(seg(P, .07, 1));
    const h = Math.max(.0005, HMAX * fillT);
    liquid.scale.y = h; liquid.visible = fillT > .002;
    const surfLocal = FLOOR + .002 + h;
    art.position.y = surfLocal + .003;
    art.material.opacity = A; art.scale.setScalar(.35 + A * .65); art.visible = A > .002;
    const surfWorld = cup.position.y + surfLocal;          // stream, ripples, drops and steam live in `world`

    // stream: head falls from the source to the surface, tail follows when the pour ends
    const headK = smooth(seg(P, 0, .08)), tailK = smooth(seg(P, .9, 1));
    const top = SRC, floorW = cup.position.y + FLOOR;
    const target = fillT > .002 ? surfWorld : floorW;
    const headY = lerp(top, target, headK), tailY = lerp(top, target, tailK);
    const len = Math.max(0, tailY - headY);
    stream.visible = P > 0 && P < 1 && len > .01;
    stream.position.set(Math.sin(time * 6.3) * .006, tailY, Math.cos(time * 5.1) * .004);
    stream.scale.set(1 - tailK * .5, Math.max(.001, len), 1 - tailK * .5);
    sTex.offset.y = -time * 2.2;

    const contact = stream.visible && headK >= 1 ? 1 - tailK : 0;
    [ripple, ripple2].forEach((rp, i) => {
      const ph = ((time * 1.4) + i * .5) % 1;
      rp.visible = contact > .01 && fillT > .01;
      rp.position.set(0, surfWorld + .004, 0);
      rp.scale.setScalar(.6 + ph * 3.2);
      rp.material.opacity = (1 - ph) * .55 * contact;
    });
    drops.forEach((d, i) => {
      const u = d.userData, ph = ((time * 1.7) + i / drops.length) % 1;
      d.visible = contact > .05 && fillT > .02;
      const r = .08 + ph * .22 * u.s;
      d.position.set(Math.cos(u.a) * r, surfWorld + Math.sin(ph * Math.PI) * .16 * u.s, Math.sin(u.a) * r);
      d.scale.setScalar((1 - ph) * contact);
    });

    steam.forEach((s) => {
      const u = s.userData, ph = (time * .16 + u.o) % 1;
      s.visible = S > .01;
      s.position.set(u.x + Math.sin(time * .8 + u.o * 9) * .12 * ph, surfWorld + .1 + ph * 2.1, u.z);
      const k = u.w + ph * .9; s.scale.set(k, k * 1.3, 1);
      s.material.opacity = Math.sin(ph * Math.PI) * .22 * S;
    });

    // camera looks into the glass while it fills
    const look = smooth(seg(p, .1, .22)) * (1 - .25 * smooth(seg(p, .82, .95)));
    const d = camera.userData.d || 9.6;
    camera.position.set(0, 1.2 + look * 2.3, d - look * .6);
    camera.lookAt(0, .02 + look * .35, 0);
    shadow.material.opacity = .85;

    renderer.render(scene, camera);
  }
  function loop() { cancelAnimationFrame(raf); const tick = (n) => { if (!visible) return; frame(n); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
  loop();
  return { setProgress(v) { progress = clamp(v, 0, 1); } };
}
window.DOIT_TIN = { mount };
