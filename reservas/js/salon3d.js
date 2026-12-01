/* 1537 · Reservas: escena 3D, luces, cámara que viaja a cada mesa y etiquetas */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import gsap from "gsap";
import { LUGARES, ZONAS } from "./datos.js";
import { P, GIRO, crearMateriales, crearSalon, crearMueble } from "./muebles.js";

const ESCENARIO = P(66.7, 6).setY(1.6); // hacia donde miran las mesas: tarima y pantalla
const CIELO = 0x0a0908;

/**
 * Monta el salón en `contenedor` y pinta las etiquetas en `capa`.
 * @returns {{ general: Function, zona: Function, irA: Function, estados: Function, destruir: Function }}
 */
export function montarSalon(contenedor, capa, { alElegir, reducir = false }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  contenedor.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(CIELO);
  scene.fog = new THREE.Fog(CIELO, 34, 78);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.18;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

  /* ── Luces: penumbra cálida, velas y un foco para la mesa elegida ── */
  scene.add(new THREE.HemisphereLight(0xffe2b8, 0x0a0806, 0.35));
  const luna = new THREE.DirectionalLight(0xffd9a0, 0.9);
  luna.position.set(-8, 22, 10);
  luna.castShadow = true;
  luna.shadow.mapSize.set(2048, 2048);
  Object.assign(luna.shadow.camera, { left: -14, right: 14, top: 20, bottom: -20, near: 1, far: 60 });
  luna.shadow.bias = -0.0004;
  scene.add(luna);
  [[50, 30], [50, 45], [25, 30], [15, 55], [86, 50], [55, 80], [66, 8], [35, 8]].forEach(([x, y]) => {
    const l = new THREE.PointLight(0xffa860, 9, 10, 1.6);
    l.position.copy(P(x, y)).setY(3.2);
    scene.add(l);
  });
  const foco = new THREE.SpotLight(0xffd59a, 0, 14, 0.42, 0.55, 1.2);
  foco.castShadow = true;
  foco.shadow.mapSize.set(1024, 1024);
  scene.add(foco, foco.target);

  /* ── Salón y muebles ── */
  const mat = crearMateriales();
  scene.add(crearSalon(mat));
  const piezas = new Map();
  const tocables = [];
  const anilloGeo = new THREE.RingGeometry(1.05, 1.22, 48);
  LUGARES.forEach((l) => {
    const mueble = crearMueble(l, mat);
    scene.add(mueble);
    const anillo = new THREE.Mesh(anilloGeo, new THREE.MeshBasicMaterial({ color: 0xd1a75a, transparent: true, opacity: 0, depthWrite: false }));
    anillo.rotation.x = -Math.PI / 2;
    anillo.position.copy(P(l.x, l.y)).setY(l.zona === "C" && l.mueble === "palco" ? 0.18 : 0.02);
    if (l.mueble === "palco") anillo.scale.setScalar(1.3);
    scene.add(anillo);
    const zonaTocar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.4, 12), new THREE.MeshBasicMaterial({ visible: false }));
    zonaTocar.position.copy(P(l.x, l.y)).setY(0.7);
    zonaTocar.userData.id = l.id;
    scene.add(zonaTocar);
    tocables.push(zonaTocar);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "e3";
    btn.innerHTML = `<span class="e3-id">${l.id}</span><span class="e3-tipo">${l.tipo} · ${ZONAS[l.zona]}</span>`;
    btn.setAttribute("aria-label", `${l.tipo} ${l.id}, zona ${ZONAS[l.zona]}`);
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => alElegir(l.id));
    capa.appendChild(btn);
    piezas.set(l.id, { lugar: l, anillo, btn, punto: P(l.x, l.y).setY(l.mueble === "palco" ? 1.35 : 1.25) });
  });

  /* ── Posprocesado: brillo suave en velas y LED ── */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.45, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ── Cámara: un objetivo animable (posición + punto de mira) ── */
  const cam = { px: 0, py: 70, pz: 0.1, mx: 0, my: 0, mz: 0 };
  const angosto = () => contenedor.clientWidth < 620;
  const vistaGeneral = () => (angosto() ? { px: 0, py: 31, pz: 19, mx: 0, my: 0, mz: 1.5 } : { px: 0, py: 31, pz: 27, mx: 0, my: 0, mz: -0.5 });
  let modo = "general";
  let tl = null;

  const volar = (destino, dur = 1.8, ease = "power3.inOut") => {
    tl?.kill();
    if (reducir) { Object.assign(cam, destino); return null; }
    tl = gsap.timeline();
    tl.to(cam, { ...destino, duration: dur, ease });
    return tl;
  };

  const general = () => {
    modo = "general";
    capa.classList.remove("pov", "cerca");
    gsap.to(foco, { intensity: 0, duration: reducir ? 0 : 0.6 });
    volar(vistaGeneral(), 1.6);
  };

  const zona = (z) => {
    modo = "zona";
    capa.classList.remove("pov");
    capa.classList.add("cerca");
    gsap.to(foco, { intensity: 0, duration: reducir ? 0 : 0.6 });
    const en = LUGARES.filter((l) => l.zona === z).map((l) => P(l.x, l.y));
    const c = en.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(en.length);
    volar({ px: c.x + 2, py: angosto() ? 20 : 15, pz: c.z + 13, mx: c.x, my: 0, mz: c.z - 0.5 }, 1.6);
  };

  // Frente a la contrabarra, a la altura de los ojos, para ver los licores.
  const barra = () => {
    modo = "zona";
    capa.classList.add("cerca", "pov");
    gsap.to(foco, { intensity: 0, duration: reducir ? 0 : 0.6 });
    const ojo = P(71, 56), mira = P(94, 47);
    volar({ px: ojo.x, py: 1.7, pz: ojo.z, mx: mira.x, my: 1.35, mz: mira.z }, 2);
  };

  // Punto de vista sentado: en el palco, desde el respaldo hacia el salón; en la mesa, de espaldas a la tarima no: mirándola.
  const asiento = (l) => {
    const centro = P(l.x, l.y);
    if (l.mueble === "palco") {
      const ang = GIRO[l.abre];
      const fuera = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
      const ojo = centro.clone().addScaledVector(fuera, -0.55).setY(1.25);
      // Los palcos de los lados miran a la tarima; los que están pegados a ella, hacia el salón.
      const mira = l.abre === "sur" ? centro.clone().addScaledVector(fuera, 9).setY(0.8) : ESCENARIO.clone().setY(1.2);
      return { ojo, mira };
    }
    const hacia = ESCENARIO.clone().setY(0).sub(centro).normalize();
    // Detrás de la silla, un poco más alto, para ver la mesa propia y la tarima al fondo.
    const ojo = centro.clone().addScaledVector(hacia, -1.85).setY(1.45);
    return { ojo, mira: ESCENARIO.clone().setY(1.1) };
  };

  const irA = (id) => {
    const pz = piezas.get(id);
    if (!pz) return;
    modo = "pov";
    capa.classList.add("cerca");
    const l = pz.lugar;
    const c = P(l.x, l.y);
    const { ojo, mira } = asiento(l);
    foco.position.set(c.x, 6.5, c.z + 0.5);
    foco.target.position.copy(c);
    gsap.to(foco, { intensity: 140, duration: reducir ? 0 : 1.2, delay: reducir ? 0 : 0.4 });
    tl?.kill();
    if (reducir) { Object.assign(cam, { px: ojo.x, py: ojo.y, pz: ojo.z, mx: mira.x, my: mira.y, mz: mira.z }); capa.classList.add("pov"); return; }
    // 1) sube y se acerca por encima de la mesa; 2) baja al asiento y gira hacia la vista.
    tl = gsap.timeline({ onComplete: () => capa.classList.add("pov") });
    capa.classList.remove("pov");
    tl.to(cam, { px: c.x + (ojo.x - c.x) * 3, py: 6.5, pz: c.z + (ojo.z - c.z) * 3 + 1.5, mx: c.x, my: 0.4, mz: c.z, duration: 1.3, ease: "power2.inOut" })
      .to(cam, { px: ojo.x, py: ojo.y, pz: ojo.z, duration: 1.4, ease: "power3.inOut" }, "-=0.15")
      .to(cam, { mx: mira.x, my: mira.y, mz: mira.z, duration: 1.4, ease: "power2.inOut" }, "<");
  };

  /** Estado visual de cada lugar: { sel, libre, ocupado, conHorario }. */
  const estados = (fn) => {
    piezas.forEach((pz, id) => {
      const e = fn(id);
      pz.btn.classList.toggle("is-sel", e.sel);
      pz.btn.classList.toggle("is-ocupado", e.ocupado);
      pz.btn.classList.toggle("is-libre", e.libre);
      pz.btn.setAttribute("aria-pressed", String(e.sel));
      pz.btn.setAttribute("aria-label", `${pz.lugar.tipo} ${id}, zona ${ZONAS[pz.lugar.zona]}${e.ocupado ? ", reservado" : e.libre ? ", libre" : ""}`);
      const m = pz.anillo.material;
      const color = e.sel ? 0xe9c47e : e.libre ? 0x7fc79a : 0xd1a75a;
      m.color.setHex(color);
      gsap.to(m, { opacity: e.sel ? 0.95 : e.libre ? 0.5 : 0, duration: reducir ? 0 : 0.5 });
    });
  };

  /* ── Tocar muebles directamente en 3D ── */
  const ray = new THREE.Raycaster();
  const puntero = new THREE.Vector2();
  const pick = (ev) => {
    const r = renderer.domElement.getBoundingClientRect();
    puntero.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(puntero, camera);
    return ray.intersectObjects(tocables, false)[0]?.object.userData.id || null;
  };
  let hover = null;
  const mover = (ev) => {
    const id = modo === "pov" ? null : pick(ev);
    if (id !== hover) {
      if (hover) piezas.get(hover)?.btn.classList.remove("is-hover");
      if (id) piezas.get(id)?.btn.classList.add("is-hover");
      hover = id;
      renderer.domElement.style.cursor = id ? "pointer" : "";
    }
    if (modo === "general" && !reducir) { paralaje.x = puntero.x; paralaje.y = puntero.y; }
  };
  const paralaje = { x: 0, y: 0, vx: 0, vy: 0 };
  renderer.domElement.addEventListener("pointermove", mover);
  renderer.domElement.addEventListener("click", (ev) => { const id = pick(ev); if (id) alElegir(id); });

  /* ── Tamaño y bucle ── */
  const ajustar = () => {
    const w = contenedor.clientWidth, h = contenedor.clientHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w < 620 ? 46 : 38;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(() => { ajustar(); if (modo === "general") Object.assign(cam, vistaGeneral()); });
  ro.observe(contenedor);
  ajustar();

  const v = new THREE.Vector3();
  const pintarEtiquetas = () => {
    const w = contenedor.clientWidth, h = contenedor.clientHeight;
    piezas.forEach((pz) => {
      v.copy(pz.punto).project(camera);
      const visible = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
      pz.btn.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`;
      pz.btn.style.visibility = visible ? "visible" : "hidden";
    });
  };

  let vivo = true;
  const bucle = () => {
    if (!vivo) return;
    paralaje.vx += (paralaje.x - paralaje.vx) * 0.04;
    paralaje.vy += (paralaje.y - paralaje.vy) * 0.04;
    const px = modo === "general" ? paralaje.vx * 2.2 : 0;
    const py = modo === "general" ? paralaje.vy * 1.2 : 0;
    camera.position.set(cam.px + px, cam.py + py, cam.pz);
    camera.lookAt(cam.mx, cam.my, cam.mz);
    composer.render();
    pintarEtiquetas();
    requestAnimationFrame(bucle);
  };

  // Entrada: desde arriba, con las luces bajas, baja hasta la vista de la maqueta.
  renderer.toneMappingExposure = reducir ? 1.05 : 0.15;
  if (!reducir) gsap.to(renderer, { toneMappingExposure: 1.05, duration: 2.4, ease: "power2.out", delay: 0.2 });
  volar(vistaGeneral(), 2.8, "power3.inOut");
  requestAnimationFrame(bucle);

  return {
    general, zona, barra, irA, estados,
    destruir: () => { vivo = false; ro.disconnect(); renderer.dispose(); },
  };
}
