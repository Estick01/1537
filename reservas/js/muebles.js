/* 1537 · Reservas: arquitectura y muebles del salón en 3D (1 unidad ≈ 1 metro) */
import * as THREE from "three";

export const ANCHO = 18.82; // 941 px × 0.02
export const LARGO = 33.44; // 1672 px × 0.02
/** Convierte % del plano a coordenadas del mundo (x, z). */
export const P = (xp, yp) => new THREE.Vector3((xp / 100 - 0.5) * ANCHO, 0, (yp / 100 - 0.5) * LARGO);

/* ── Texturas dibujadas (sin imágenes externas: evitan problemas de CORS) ── */
const lienzo = (w, h, dibujar) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  dibujar(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const ruido = (ctx, w, h, base, var_, n) => {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = Math.random() * var_;
    ctx.fillStyle = `rgba(${v > var_ / 2 ? "255,240,220" : "0,0,0"},${Math.random() * 0.06})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
};
const texConcreto = () => {
  const t = lienzo(512, 512, (ctx, w, h) => ruido(ctx, w, h, "#6f6960", 10, 9000));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 10);
  return t;
};
const texMadera = () => {
  const t = lienzo(256, 512, (ctx, w, h) => {
    ruido(ctx, w, h, "#5a3219", 10, 3000);
    for (let x = 0; x < w; x += 32) { ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(x, 0, 2, h); }
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(255,190,120,${Math.random() * 0.06})`; ctx.beginPath(); const x = Math.random() * w; ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 6, h / 3, x - 6, h / 2, x, h); ctx.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 6);
  return t;
};
export const texTexto = (txt, { w = 512, h = 128, color = "#d1a75a", fondo = null, tam = 78 } = {}) => lienzo(w, h, (ctx) => {
  if (fondo) { ctx.fillStyle = fondo; ctx.fillRect(0, 0, w, h); }
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `900 ${tam}px "Big Shoulders Display", "Arial Narrow", sans-serif`;
  ctx.fillText(txt, w / 2, h / 2 + 4);
});
const texPantalla = () => lienzo(1024, 280, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#2a0f08"); g.addColorStop(0.5, "#7a2a12"); g.addColorStop(1, "#1a0a06");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f1c77e"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = '900 170px "Big Shoulders Display", sans-serif'; ctx.fillText("1537", w / 2, h / 2 - 8);
  ctx.font = '600 26px "Hanken Grotesk", sans-serif'; ctx.fillStyle = "rgba(241,232,214,.8)";
  ctx.fillText("G A S T R O B A R   ·   P A S T O", w / 2, h - 34);
});

/* ── Materiales ── */
export const crearMateriales = () => ({
  piso: new THREE.MeshStandardMaterial({ map: texConcreto(), roughness: 0.92 }),
  madera: new THREE.MeshStandardMaterial({ map: texMadera(), roughness: 0.55 }),
  muro: new THREE.MeshStandardMaterial({ color: 0x1b1816, roughness: 0.9 }),
  muroBajo: new THREE.MeshStandardMaterial({ color: 0x2a2521, roughness: 0.8 }),
  cuero: new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.45, metalness: 0.05 }),
  mesa: new THREE.MeshStandardMaterial({ color: 0x0f0d0c, roughness: 0.3, metalness: 0.2 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.35, metalness: 0.9 }),
  marmol: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.18, metalness: 0.15 }),
  vela: new THREE.MeshStandardMaterial({ color: 0xffb35c, emissive: 0xffa040, emissiveIntensity: 2.4 }),
  led: new THREE.MeshStandardMaterial({ color: 0xffc070, emissive: 0xffa94d, emissiveIntensity: 1.1 }),
  planta: new THREE.MeshStandardMaterial({ color: 0x2c4626, roughness: 0.8, flatShading: true }),
  maceta: new THREE.MeshStandardMaterial({ color: 0x1a1716, roughness: 0.6 }),
  bloque: new THREE.MeshStandardMaterial({ color: 0x121010, roughness: 0.85 }),
  pantalla: new THREE.MeshStandardMaterial({ map: texPantalla(), emissive: 0xffffff, emissiveMap: texPantalla(), emissiveIntensity: 0.7 }),
});

const caja = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
};
const cilindro = (r, h, mat, x = 0, y = 0, z = 0, seg = 28) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
};
/** Caja entre dos esquinas del plano (en %). */
export const bloquePlano = (x1, y1, x2, y2, alto, mat, base = 0) => {
  const a = P(x1, y1), b = P(x2, y2);
  return caja(Math.abs(b.x - a.x), alto, Math.abs(b.z - a.z), mat, (a.x + b.x) / 2, base, (a.z + b.z) / 2);
};
/** Texto plano tendido sobre una superficie. */
export const rotulo = (txt, x, y, z, ancho, opciones = {}) => {
  const tex = texTexto(txt, opciones);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho / 4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = opciones.giro || 0;
  m.position.set(x, y, z);
  return m;
};

/* ── Muebles ── */
const silla = (mat, ang, r) => {
  const g = new THREE.Group();
  g.add(caja(0.42, 0.06, 0.42, mat.cuero, 0, 0.44, 0));
  g.add(caja(0.42, 0.42, 0.07, mat.cuero, 0, 0.5, 0.2));
  g.add(cilindro(0.03, 0.44, mat.metal, 0, 0, 0, 8));
  g.position.set(Math.sin(ang) * r, 0, Math.cos(ang) * r);
  g.rotation.y = ang;
  return g;
};
const vela = (mat, y) => {
  const g = new THREE.Group();
  g.add(cilindro(0.05, 0.08, mat.metal, 0, y, 0, 12));
  const llama = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat.vela);
  llama.position.y = y + 0.11;
  g.add(llama);
  return g;
};
const redonda = (mat, n, r = 0.55) => {
  const g = new THREE.Group();
  g.add(cilindro(r, 0.05, mat.mesa, 0, 0.72), cilindro(0.06, 0.72, mat.metal, 0, 0, 0, 10), cilindro(0.28, 0.03, mat.metal));
  for (let i = 0; i < n; i++) g.add(silla(mat, (i / n) * Math.PI * 2 + 0.3, r + 0.42));
  g.add(vela(mat, 0.77));
  return g;
};
const cuadrada = (mat) => {
  const g = new THREE.Group();
  g.add(caja(0.85, 0.05, 0.85, mat.mesa, 0, 0.72), cilindro(0.06, 0.72, mat.metal, 0, 0, 0, 10));
  for (let i = 0; i < 4; i++) g.add(silla(mat, (i / 4) * Math.PI * 2, 0.78));
  g.add(vela(mat, 0.77));
  return g;
};
const sofa = (mat, w, x, z, giro) => {
  const g = new THREE.Group();
  g.add(caja(w, 0.42, 0.62, mat.cuero, 0, 0, 0));
  g.add(caja(w, 0.5, 0.16, mat.cuero, 0, 0.42, -0.23));
  g.position.set(x, 0, z); g.rotation.y = giro;
  return g;
};
const palco = (mat) => {
  const g = new THREE.Group();
  g.add(sofa(mat, 1.9, 0, -0.85, 0));
  g.add(sofa(mat, 1.1, -1.05, -0.1, Math.PI / 2));
  g.add(sofa(mat, 1.1, 1.05, -0.1, -Math.PI / 2));
  g.add(cilindro(0.42, 0.05, mat.mesa, 0, 0.5, 0.05), cilindro(0.05, 0.5, mat.metal, 0, 0, 0.05, 10));
  g.add(cilindro(0.17, 0.5, mat.cuero, -0.32, 0, 0.85, 16), cilindro(0.17, 0.5, mat.cuero, 0.32, 0, 0.85, 16));
  g.add(vela(mat, 0.55));
  g.add(caja(2.3, 0.04, 0.04, mat.led, 0, 0.02, -1.2)); // tira de luz bajo el respaldo
  return g;
};
export const GIRO = Object.freeze({ sur: 0, este: Math.PI / 2, oeste: -Math.PI / 2, norte: Math.PI });

export const crearMueble = (lugar, mat) => {
  const g = lugar.mueble === "palco" ? palco(mat)
    : lugar.mueble === "cuadrada4" ? cuadrada(mat)
      : redonda(mat, lugar.mueble === "redonda3" ? 3 : 6, lugar.mueble === "redonda3" ? 0.4 : 0.55);
  g.rotation.y = lugar.abre ? GIRO[lugar.abre] : 0;
  g.position.copy(P(lugar.x, lugar.y));
  return g;
};

export const planta = (mat, x, z, escala = 1) => {
  const g = new THREE.Group();
  g.add(cilindro(0.22, 0.4, mat.maceta, 0, 0, 0, 14));
  [[0, 0.75, 0, 0.42], [0.18, 0.95, 0.1, 0.3], [-0.15, 1.05, -0.08, 0.28]].forEach(([px, py, pz, r]) => {
    const h = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat.planta);
    h.position.set(px, py, pz); h.castShadow = true;
    g.add(h);
  });
  g.position.set(x, 0, z); g.scale.setScalar(escala);
  return g;
};

/* ── Licores: repisas iluminadas con botellas (instanciadas para no pesar) ── */
const LICORES = [
  [0x9a5a1e, 0.9], [0xc27a2c, 0.85], [0x6b3510, 0.9], [0xd9b46a, 0.75], // whisky, ron, añejos
  [0xe8e2d0, 0.45], [0xcfe3d8, 0.45], // tequila blanco, ginebra
  [0x2f5a3a, 0.9], [0x1e3b6e, 0.9], [0x5a1420, 0.95], [0x14110e, 0.95], // aguardiente, ginebra azul, vino, botellas oscuras
];
const botellas = (puntos) => {
  const n = puntos.length;
  const cuerpoGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.24, 12);
  cuerpoGeo.translate(0, 0.12, 0);
  const cuelloGeo = new THREE.CylinderGeometry(0.014, 0.03, 0.1, 10);
  cuelloGeo.translate(0, 0.29, 0);
  const vidrio = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.82, emissive: 0x2a1606, emissiveIntensity: 0.6 });
  const cuerpo = new THREE.InstancedMesh(cuerpoGeo, vidrio, n);
  const cuello = new THREE.InstancedMesh(cuelloGeo, vidrio, n);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const col = new THREE.Color();
  puntos.forEach(([x, y, z, esc], i) => {
    m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, esc, 1));
    cuerpo.setMatrixAt(i, m4); cuello.setMatrixAt(i, m4);
    const [hex] = LICORES[(i * 7 + Math.floor(i / 3)) % LICORES.length];
    col.setHex(hex);
    cuerpo.setColorAt(i, col); cuello.setColorAt(i, col);
  });
  cuerpo.castShadow = true;
  const g = new THREE.Group();
  g.add(cuerpo, cuello);
  return g;
};
const contrabarra = (mat) => {
  const g = new THREE.Group();
  const z1 = 35, z2 = 65;
  g.add(bloquePlano(94.4, 34, 95.2, 66, 2.9, mat.bloque)); // fondo
  g.add(bloquePlano(93, 34, 95.2, 66, 0.9, mat.marmol)); // mueble bajo
  const fondoLuz = new THREE.MeshStandardMaterial({ color: 0x2a1a0c, emissive: 0xc98a3c, emissiveIntensity: 0.35 });
  g.add(bloquePlano(94.35, z1, 94.4, z2, 1.7, fondoLuz, 1)); // panel retroiluminado
  const puntos = [];
  [0.9, 1.45, 2.0].forEach((alto) => {
    g.add(bloquePlano(93.3, z1, 94.4, z2, 0.03, mat.metal, alto)); // repisa
    g.add(bloquePlano(93.3, z1, 93.38, z2, 0.02, mat.led, alto - 0.02)); // luz bajo la repisa
    const a = P(93.85, z1), b = P(93.85, z2);
    for (let z = a.z + 0.12; z < b.z - 0.1; z += 0.17 + (Math.sin(z * 9.7) + 1) * 0.03) {
      const fila = Math.sin(z * 13.1) > 0 ? -0.12 : 0.12;
      puntos.push([a.x + fila, alto + 0.03, z, 0.85 + (Math.sin(z * 5.3) + 1) * 0.22]);
    }
  });
  // Unas cuantas botellas servidas sobre la barra.
  [[78.6, 40], [78.6, 40.8], [78.6, 52], [78.6, 52.7], [78.6, 61]].forEach(([x, y]) => {
    const p = P(x, y);
    puntos.push([p.x, 1.1, p.z, 1]);
  });
  g.add(botellas(puntos));
  return g;
};

/* ── Arquitectura ── */
export const crearSalon = (mat) => {
  const s = new THREE.Group();
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, LARGO), mat.piso);
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true;
  s.add(piso);

  // Muros perimetrales: altos al fondo (norte) y a los lados, bajos al frente para ver la maqueta.
  s.add(bloquePlano(4.6, 1.6, 96, 2.4, 4.2, mat.muro));
  s.add(bloquePlano(4.6, 1.6, 5.4, 93.2, 3.2, mat.muro));
  s.add(bloquePlano(95.2, 1.6, 96, 93.2, 3.2, mat.muro));
  s.add(bloquePlano(4.6, 92.6, 96, 93.4, 0.9, mat.muroBajo));

  // Deck de madera de la Cocha y barandas bajas del salón.
  s.add(bloquePlano(5.4, 17.6, 24.7, 74.4, 0.16, mat.madera));
  s.add(bloquePlano(24.2, 30, 25, 66, 0.95, mat.muroBajo));
  s.add(bloquePlano(25, 65.8, 40, 66.6, 0.95, mat.muroBajo));
  s.add(bloquePlano(57, 65.8, 77, 66.6, 0.95, mat.muroBajo));

  // Tarima, cabina y pantalla.
  s.add(bloquePlano(27, 2.4, 95.2, 13, 0.35, mat.bloque));
  s.add(bloquePlano(27, 12.8, 95.2, 13.2, 0.04, mat.led, 0.35));
  s.add(bloquePlano(58.7, 7.1, 74.7, 10.3, 1.15, mat.marmol, 0.35));
  s.add(bloquePlano(58.7, 10.2, 74.7, 10.5, 0.05, mat.led, 1.1));
  const a = P(44.8, 2.4), b = P(89.4, 2.4);
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(b.x - a.x, (b.x - a.x) * 0.27), mat.pantalla);
  pantalla.position.set((a.x + b.x) / 2, 2.6, a.z + 0.03);
  s.add(pantalla);

  // Barra de mármol con luz bajo el borde, taburetes y contrabarra.
  s.add(bloquePlano(77, 34, 83, 37.2, 1.1, mat.marmol));
  s.add(bloquePlano(77, 37.2, 80.2, 66, 1.1, mat.marmol));
  s.add(bloquePlano(76.8, 37.2, 77.1, 66, 0.05, mat.led, 0.12));
  s.add(contrabarra(mat));
  for (let i = 0; i < 7; i++) {
    const p = P(74.2, 39 + i * 3.6);
    s.add(cilindro(0.2, 0.06, mat.cuero, p.x, 0.75, p.z, 16), cilindro(0.03, 0.75, mat.metal, p.x, 0, p.z, 8));
  }
  s.add(rotulo("BARRA", P(87, 50).x, 0.02, P(87, 50).z, 3.2, { giro: Math.PI / 2 }));

  // Cocina, baños y cabina de sonido como volúmenes cerrados con su nombre en el techo.
  s.add(bloquePlano(77, 69, 95.2, 92.6, 3, mat.bloque));
  s.add(rotulo("COCINA", P(86, 81).x, 3.02, P(86, 81).z, 3.4, { giro: Math.PI / 2 }));
  s.add(bloquePlano(5.4, 74.6, 30.5, 87, 3, mat.bloque));
  s.add(rotulo("BAÑOS", P(18, 80.8).x, 3.02, P(18, 80.8).z, 3.2));
  s.add(bloquePlano(23, 71.2, 36, 74.4, 1.25, mat.marmol));

  // Jardín de la entrada con luces pequeñas, y plantas del deck.
  [[10, 5, 1.3], [18, 8, 1.1], [9, 13, 1.2], [6.5, 30, 0.9], [6.5, 43.5, 0.9], [6.5, 56, 0.9], [6.5, 66, 0.9], [46, 15.6, 0.7], [72, 15.6, 0.7]]
    .forEach(([x, y, e]) => { const p = P(x, y); s.add(planta(mat, p.x, p.z, e)); });
  for (let i = 0; i < 26; i++) {
    const p = P(6 + Math.random() * 20, 3 + Math.random() * 13);
    const luz = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), mat.vela);
    luz.position.set(p.x, 0.6 + Math.random() * 1.6, p.z);
    s.add(luz);
  }
  return s;
};
