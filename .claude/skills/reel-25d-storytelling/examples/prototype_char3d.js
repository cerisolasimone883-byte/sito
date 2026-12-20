// ---------- personaggio "stick 3D": corpo a fagiolo in 3D con vestito dipinto, testa a sfera, volto 2D che guarda la camera,
// copricapo 3D, arti a tubo con gomito e ginocchio (IK a due ossa), mani a guanto, contorno nero a scafo rovesciato ----------
import * as THREE from 'three';
const INK = new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.BackSide });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function hull(geo, w) { const g = geo.clone(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); const m = new THREE.Mesh(g, INK); m.castShadow = false; return m; }
function outlined(geo, mat, w = .022) { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m, hull(geo, w)); return g; }
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };
// vestito dipinto: avvolto attorno al corpo (u = giro, v = altezza)
function clothTex(o) {
  return tex(1024, 512, (g, W, H) => {
    g.fillStyle = o.color; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${.02 + (i * 7 % 10) / 300})`; g.fillRect((i * 193) % W, (i * 71) % H, 30 + (i * 13) % 60, 4 + (i % 5)); }   // pennellate
    if (o.pattern === 'tartan') { for (let x = 0; x < W; x += 64) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 0, 22, H); g.fillStyle = 'rgba(255,220,120,.5)'; g.fillRect(x + 40, 0, 4, H); } for (let y = 0; y < H; y += 64) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, W, 22); g.fillStyle = 'rgba(255,220,120,.5)'; g.fillRect(0, y + 40, W, 4); } }
    if (o.pattern === 'stripes') for (let y = 20; y < H; y += 70) { g.fillStyle = o.color2 || '#ffffff'; g.fillRect(0, y, W, 26); }
    const cx = W * .5;                                    // il davanti del corpo sta al centro della texture
    if (o.pants) { g.fillStyle = o.pants; g.fillRect(0, H * .72, W, H * .28); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H * .7, W, 8); }
    if (o.belt) { g.fillStyle = o.belt; g.fillRect(0, H * .62, W, 34); g.fillStyle = '#d9b03a'; g.fillRect(cx - 22, H * .62 - 4, 44, 42); g.fillStyle = o.belt; g.fillRect(cx - 12, H * .62 + 6, 24, 22); }
    if (o.coat) { g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx, H * .05); g.lineTo(cx, H * .7); g.stroke(); for (let i = 0; i < 4; i++) { g.fillStyle = o.buttons || '#d9b03a'; g.beginPath(); g.arc(cx + 22, H * (.16 + i * .13), 11, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); } }
    if (o.pockets) for (const s of [-1, 1]) { g.fillStyle = shade(o.color, -.06); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 5; g.beginPath(); g.roundRect(cx + s * 95 - 38, H * .3, 76, 70, 8); g.fill(); g.stroke(); g.beginPath(); g.moveTo(cx + s * 95 - 38, H * .3 + 22); g.lineTo(cx + s * 95 + 38, H * .3 + 22); g.stroke(); }
    if (o.apron) { g.fillStyle = o.apron; g.beginPath(); g.roundRect(cx - 120, H * .18, 240, H * .7, 14); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 5; g.stroke(); }
    if (o.scarf) { g.fillStyle = o.scarf; g.fillRect(0, 0, W, H * .13); g.fillStyle = shade(o.scarf, -.1); g.fillRect(cx + 30, H * .1, 60, H * .34); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(cx + 34 + i * 12, H * .4, 5, 26); } }
  });
}
function faceTex(o) {
  const draw = (f) => tex(512, 512, (g, W) => {
    g.lineCap = 'round'; g.lineJoin = 'round'; const k = W / 2; g.translate(k, k); const ink = '#151417';
    if (o.blush) for (const s of [-1, 1]) { g.fillStyle = 'rgba(255,120,140,.45)'; g.beginPath(); g.ellipse(s * k * .52, k * .22, k * .16, k * .1, 0, 0, 7); g.fill(); }
    for (const s of [-1, 1]) { const x = s * k * .3, y = -k * .1; g.lineWidth = k * .06; g.strokeStyle = ink;
      if (f.eyes === 'happy') { g.beginPath(); g.arc(x, y + k * .05, k * .14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      else if (f.eyes === 'half') { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, k * .17, 0, 7); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x, y + k * .03, k * .07, 0, 7); g.fill(); g.fillStyle = '#e9e6f2'; g.beginPath(); g.arc(x, y, k * .17, Math.PI, 0); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - k * .17, y); g.lineTo(x + k * .17, y); g.stroke(); }
      else { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, k * (f.eyes === 'wide' ? .2 : .16), 0, 7); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x + (f.look || 0) * k * .05, y, k * (f.eyes === 'wide' ? .06 : .075), 0, 7); g.fill(); }
      g.lineWidth = k * .065; g.beginPath(); const by = y - k * .3, a = f.brows === 'angry' ? s * -.35 : f.brows === 'worried' ? s * .35 : 0; g.moveTo(x - k * .16, by - Math.sin(a) * k * .16 * s * -1); g.lineTo(x + k * .16, by + Math.sin(a) * k * .16 * s * -1); if (f.brows !== 'none') g.stroke(); }
    g.lineWidth = k * .06; g.strokeStyle = ink; g.beginPath();
    if (f.mouth === 'open') { g.fillStyle = '#7a1f2a'; g.ellipse(0, k * .42, k * .15, k * .17, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ff8a8a'; g.beginPath(); g.ellipse(0, k * .5, k * .09, k * .06, 0, 0, 7); g.fill(); }
    else if (f.mouth === 'frown') { g.arc(0, k * .56, k * .16, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
    else if (f.mouth === 'o') { g.fillStyle = '#7a1f2a'; g.arc(0, k * .44, k * .08, 0, 7); g.fill(); g.stroke(); }
    else if (f.mouth === 'flat') { g.moveTo(-k * .12, k * .42); g.lineTo(k * .12, k * .42); g.stroke(); }
    else { g.arc(0, k * .3, k * .2, Math.PI * .2, Math.PI * .8); g.stroke(); }
    if (o.mustache) { g.fillStyle = o.hair || '#5a3a22'; g.beginPath(); g.moveTo(0, k * .2); g.bezierCurveTo(k * .2, k * .12, k * .42, k * .22, k * .5, k * .36); g.bezierCurveTo(k * .3, k * .34, k * .14, k * .36, 0, k * .3); g.bezierCurveTo(-k * .14, k * .36, -k * .3, k * .34, -k * .5, k * .36); g.bezierCurveTo(-k * .42, k * .22, -k * .2, k * .12, 0, k * .2); g.fill(); g.lineWidth = k * .04; g.stroke(); }
    if (o.glasses) for (const s of [-1, 1]) { g.lineWidth = k * .045; g.beginPath(); g.arc(s * k * .3, -k * .1, k * .24, 0, 7); g.stroke(); }
    if (o.freckles) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.fillStyle = '#c8784a'; g.beginPath(); g.arc(s * k * (.42 + i * .08), k * (.16 + (i % 2) * .07), k * .025, 0, 7); g.fill(); }
  });
  const cache = {}; return f => { const key = JSON.stringify(f); return cache[key] ||= draw(f); };
}
const HATS = {
  cap: (R, c) => { const g = new THREE.Group(); g.add(outlined(new THREE.CylinderGeometry(R * .86, R * .98, R * .5, 24), new THREE.MeshStandardMaterial({ color: c, roughness: .9 }))); const b = outlined(new THREE.CylinderGeometry(R * .7, R * .7, R * .05, 24, 1, false, -1, 2), new THREE.MeshStandardMaterial({ color: '#16131a', roughness: .5 })); b.position.set(0, -R * .22, R * .62); b.scale.z = 1.25; g.add(b); const band = new THREE.Mesh(new THREE.CylinderGeometry(R * .985, R * .995, R * .14, 24), new THREE.MeshStandardMaterial({ color: shade(c, -.14) })); band.position.y = -R * .16; g.add(band); g.position.y = R * .86; return g; },
  helmet: (R, c) => { const g = new THREE.Group(); const d = outlined(new THREE.SphereGeometry(R * 1.04, 24, 12, 0, 7, 0, Math.PI * .5), new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .3 })); d.scale.y = .78; g.add(d); const br = outlined(new THREE.CylinderGeometry(R * 1.55, R * 1.62, R * .06, 28), new THREE.MeshStandardMaterial({ color: shade(c, -.06), roughness: .55, metalness: .3 })); g.add(br); g.position.y = R * .42; g.rotation.x = -.08; return g; },
  tophat: (R, c) => { const g = new THREE.Group(); const t = outlined(new THREE.CylinderGeometry(R * .74, R * .68, R * 1.0, 24), new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); t.position.y = R * .5; const br = outlined(new THREE.CylinderGeometry(R * 1.25, R * 1.25, R * .06, 28), new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); const band = new THREE.Mesh(new THREE.CylinderGeometry(R * .7, R * .7, R * .18, 24), new THREE.MeshStandardMaterial({ color: '#c8322d' })); band.position.y = R * .14; g.add(t, br, band); g.position.y = R * .72; return g; },
  beanie: (R, c) => { const g = new THREE.Group(); const d = outlined(new THREE.SphereGeometry(R * 1.03, 24, 12, 0, 7, 0, Math.PI * .5), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); const cuff = outlined(new THREE.TorusGeometry(R * 1.0, R * .14, 10, 28), new THREE.MeshStandardMaterial({ color: shade(c, -.08), roughness: 1 })); cuff.rotation.x = Math.PI / 2; const pom = outlined(new THREE.SphereGeometry(R * .22, 12, 10), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 1 })); pom.position.y = R * 1.08; g.add(d, cuff, pom); g.position.y = R * .3; return g; },
  sunhat: (R, c) => { const g = new THREE.Group(); const d = outlined(new THREE.SphereGeometry(R * .9, 24, 12, 0, 7, 0, Math.PI * .5), new THREE.MeshStandardMaterial({ color: shade(c, .12), roughness: .9 })); d.scale.y = .7; const br = outlined(new THREE.CylinderGeometry(R * 1.9, R * 1.9, R * .05, 32), new THREE.MeshStandardMaterial({ color: c, roughness: .9 })); const fl = outlined(new THREE.SphereGeometry(R * .2, 10, 8), new THREE.MeshStandardMaterial({ color: '#c8322d' })); fl.position.set(R * .55, R * .2, R * .6); g.add(d, br, fl); g.position.y = R * .5; g.rotation.z = .12; return g; },
};
const q = new THREE.Quaternion(), UP = V(0, 1, 0);
function bone(r) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), new THREE.MeshBasicMaterial({ color: 0x111111 })); m.castShadow = true; return m; }
function setBone(m, a, b) { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); }
function ik(a, c, l1, l2, pole) { const d = c.clone().sub(a); let L = d.length(); const max = (l1 + l2) * .999; if (L > max) { d.multiplyScalar(max / L); L = max; } const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const n = d.clone().normalize(), side = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize(); return a.clone().addScaledVector(n, x).addScaledVector(side, h); }

// o: { height, build: 'slim'|'pear'|'big', color, pattern, pants, belt, coat, pockets, apron, scarf, hat, hatColor, hair, mustache, glasses, blush, freckles }
export function stick3d(scene, o = {}) {
  const Ht = o.height || 1.7, R = Ht * .16, build = o.build || 'pear', root = new THREE.Group();
  const w = { slim: [.62, .8, .86, .74], pear: [.6, .92, 1.12, .9], big: [.8, 1.25, 1.42, 1.05] }[build], bh = Ht * (build === 'big' ? .38 : .36), hip = Ht * .36;
  const pts = []; for (let i = 0; i <= 16; i++) { const v = i / 16, k = v < .12 ? w[3] * Math.sin(v / .12 * Math.PI / 2) : v < .4 ? THREE.MathUtils.lerp(w[3], w[2], (v - .12) / .28) : v < .75 ? THREE.MathUtils.lerp(w[2], w[1], (v - .4) / .35) : w[1] * Math.cos((v - .75) / .25 * Math.PI / 2 * .78) ; pts.push(new THREE.Vector2(Math.max(.001, k * R * .98), v * bh)); }
  const bodyGeo = new THREE.LatheGeometry(pts, 32); const ct = clothTex(o); ct.wrapS = THREE.RepeatWrapping; ct.offset.x = .5; ct.flipY = true;
  const body = outlined(bodyGeo, new THREE.MeshStandardMaterial({ map: ct, roughness: .85 }), .02); body.position.y = hip; root.add(body);
  const headY = hip + bh + R * .72, head = outlined(new THREE.SphereGeometry(R, 32, 20), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9, emissive: '#ffffff', emissiveIntensity: .8 }), .024); head.position.y = headY; root.add(head);
  const faces = faceTex(o), fmat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), face = new THREE.Mesh(new THREE.CircleGeometry(R * .98, 32), fmat); face.renderOrder = 3; root.add(face);
  if (o.hair) { const h = outlined(new THREE.SphereGeometry(R * 1.03, 24, 12, 0, 7, 0, Math.PI * .42), new THREE.MeshStandardMaterial({ color: o.hair, roughness: 1 })); h.position.y = headY; h.rotation.x = -.35; root.add(h); }
  if (o.hat && HATS[o.hat]) { const h = HATS[o.hat](R, o.hatColor || '#6f6a44'); h.position.y += headY; root.add(h); }
  const lr = Ht * .017, arms = [0, 1].map(() => [bone(lr), bone(lr)]), legs = [0, 1].map(() => [bone(lr), bone(lr)]); [...arms, ...legs].flat().forEach(b => root.add(b));
  const hands = [0, 1].map(() => { const h = outlined(new THREE.SphereGeometry(Ht * .042, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .8 }), .014); root.add(h); return h; });
  const feet = [0, 1].map(() => { const f = outlined(new THREE.SphereGeometry(Ht * .045, 12, 8), new THREE.MeshStandardMaterial({ color: o.shoes || '#3a2a1a', roughness: .8 }), .014); f.scale.set(.9, .6, 1.5); root.add(f); return f; });
  scene.add(root);
  const A = Ht * .19, Lg = hip * .52, api = { root, head: () => root.localToWorld(V(0, headY, 0)),
    // pose: { handL, handR, footL, footR: [x, y, z] in metri rispetto ai piedi; lean, bob, turn, face }
    pose(p = {}, camera) {
      const bob = p.bob || 0; body.position.y = hip + bob; body.rotation.set(p.lean || 0, 0, p.tilt || 0); head.position.set((p.tilt || 0) * -bh, headY + bob, (p.lean || 0) * bh);
      root.children.forEach(c => { if (c !== body && c !== head && c !== face && !arms.flat().includes(c) && !legs.flat().includes(c) && !hands.includes(c) && !feet.includes(c)) { c.position.x = head.position.x; c.position.z = head.position.z; } });
      for (const s of [0, 1]) { const sg = s ? 1 : -1, sh = V(sg * R * w[1] * .72, hip + bh * .86 + bob, 0), tgt = V(...(p[s ? 'handR' : 'handL'] || [sg * R * 1.25, hip + bh * .1, .04])), el = ik(sh, tgt, A, A, V(sg * .6, -.5, -.6)); const hd = el.clone().add(tgt.clone().sub(el).setLength(A)); setBone(arms[s][0], sh, el); setBone(arms[s][1], el, hd); hands[s].position.copy(hd);
        const hp = V(sg * R * .42, hip + bob + .02, 0), ft = V(...(p[s ? 'footR' : 'footL'] || [sg * R * .5, Ht * .028, 0])), kn = ik(hp, ft, Lg, Lg, V(0, 0, 1)); setBone(legs[s][0], hp, kn); setBone(legs[s][1], kn, ft); feet[s].position.copy(ft).add(V(0, 0, Ht * .02)); }
      fmat.map = faces(p.face || {}); fmat.needsUpdate = true;
      if (camera) { const hw = root.localToWorld(head.position.clone()), dir = camera.position.clone().sub(hw).normalize(); root.updateMatrixWorld(); const local = root.worldToLocal(hw.clone().addScaledVector(dir, R * 1.03)); face.position.copy(local); face.quaternion.copy(root.quaternion).invert().multiply(camera.quaternion); }
      return api; } };
  return api;
}
// alcune mosse: restituiscono una posa in funzione del tempo
export const MOVES = (Ht = 1.7) => { const R = Ht * .16, hip = Ht * .4, sh = hip + Ht * .29; return {
  idle: t => ({ bob: Math.sin(t * 2.2) * .006, face: { eyes: 'dot' } }),
  cheer: t => { const h = Math.abs(Math.sin(t * 8)); return { bob: h * .05, handL: [-R * 1.5, sh + .34 + h * .06, .05], handR: [R * 1.5, sh + .34 + h * .06, .05], face: { eyes: 'happy', mouth: 'open' } }; },
  point: t => ({ lean: .06, handR: [R * 2.6, sh + .02, .12], face: { eyes: 'wide', mouth: 'o', look: 1 } }),
  tiphat: t => ({ handR: [R * .9, sh + .46, .16], lean: .05, face: { eyes: 'half', mouth: 'smile' } }),
  belly: t => ({ handL: [-R * .5, hip + .18, R * 1.0], handR: [R * .5, hip + .18, R * 1.0], bob: Math.abs(Math.sin(t * 10)) * .02, lean: -.08, face: { eyes: 'happy', mouth: 'open' } }),
  flinch: t => ({ lean: -.16, handL: [-R * 1.1, sh + .2, .2], handR: [R * 1.1, sh + .2, .2], face: { eyes: 'wide', mouth: 'o', brows: 'worried' } }),
  walk: t => { const a = Math.sin(t * 7), b = Math.cos(t * 7); return { bob: Math.abs(b) * .018, footL: [-R * .5, Ht * .028 + Math.max(0, b) * .09, a * .2], footR: [R * .5, Ht * .028 + Math.max(0, -b) * .09, -a * .2], handL: [-R * 1.25, hip + .12, -a * .18], handR: [R * 1.25, hip + .12, a * .18], face: { eyes: 'dot' } }; },
}; };
