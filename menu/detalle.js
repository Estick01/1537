/* 1537 · Carta: detalle de producto con color del capítulo, anterior/siguiente, relacionados y gesto para cerrar */
import { PRODUCTOS } from "./carta.js";
import { esc, src, contener, titulo, selloClase } from "./util.js";
import { CAPITULOS } from "./capitulos.js";

const WHATSAPP = "573135264166";
const NOMBRES = Object.freeze({ imperdibles: "Imperdibles", cocteles: "Cócteles", licores: "Licores", bebidas: "Bebidas", comida: "Comida", promociones: "Promociones" });
const reducir = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(.16, 1, .3, 1)";

/**
 * @param {{ porCategoria: (cat: string) => Array, subs: Record<string, string> }} opciones
 * @returns {{ abrir: (idx: number, cat: string | null, orden?: number[] | null) => void }}
 */
export function montarDetalle({ porCategoria, subs }) {
  const dlg = document.querySelector("[data-det]");
  if (!dlg) return { abrir: () => {} };
  const q = (s) => dlg.querySelector(s);
  const panel = q("[data-det-panel]");
  const escena = q("[data-det-escena]");
  const img = q("[data-det-img]");
  const info = q("[data-det-info]");

  let lista = [];
  let pos = 0;
  let cat = null;

  const categoriaDe = (p, preferida) => {
    if (preferida && p.c.includes(preferida)) return preferida;
    return p.c.find((c) => c !== "imperdibles") || p.c[0];
  };

  const precios = (p) => {
    if (!p.x.length) return p.p ? [{ l: "Precio", p: p.p }] : [];
    const tieneBotella = p.x.some((x) => x.l === "Botella");
    return (!tieneBotella && p.p ? [{ l: "Botella", p: p.p }] : []).concat(p.x);
  };

  const relacionados = (p) => {
    const misma = lista.filter((x) => x.idx !== p.idx && p.s && x.s === p.s);
    const resto = lista.filter((x) => x.idx !== p.idx && !misma.includes(x));
    return [...misma, ...resto].slice(0, 4);
  };

  const animarEntrada = (dir) => {
    if (reducir()) return;
    const recorte = escena.classList.contains("recorte");
    img.animate([
      { opacity: 0, transform: `translateX(${dir * 48}px) scale(.86) rotate(${recorte ? dir * -10 : 0}deg)` },
      { opacity: 1, transform: "none" },
    ], { duration: 700, easing: EASE });
    [...info.children].forEach((el, i) => el.animate([
      { opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" },
    ], { duration: 560, delay: 60 + i * 55, easing: EASE, fill: "backwards" }));
  };

  const pintar = (dir = 0) => {
    const p = lista[pos];
    if (!p) return;
    const cap = CAPITULOS[cat] || CAPITULOS.imperdibles;
    panel.style.setProperty("--c", cap.color);
    panel.style.setProperty("--t", cap.tinta);
    const recorte = contener(p.i);
    escena.classList.toggle("recorte", recorte);
    escena.classList.toggle("sin-foto", !p.i);
    img.src = p.i ? src(p.i) : "";
    img.alt = titulo(p.n);

    q("[data-det-cuenta]").textContent = `${pos + 1} / ${lista.length}`;
    q("[data-det-cat]").textContent = [NOMBRES[cat], subs[p.s]].filter(Boolean).join(" · ");
    const sello = q("[data-det-sello]");
    sello.hidden = !p.b;
    sello.className = `det-sello ${selloClase(p.b)}`;
    sello.textContent = p.b.toLowerCase();
    q("[data-det-titulo]").textContent = titulo(p.n);
    const desc = q("[data-det-desc]");
    desc.textContent = p.d || "";
    desc.hidden = !p.d;
    q("[data-det-precios]").innerHTML = precios(p)
      .map((x) => `<li><span>${esc(x.l)}</span><span class="det-precio">${esc(x.p)}</span></li>`).join("");
    q("[data-det-wa]").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola 1537, tengo una pregunta sobre ${titulo(p.n)} de la carta.`)}`;

    const rel = relacionados(p);
    q("[data-det-rel-wrap]").hidden = !rel.length;
    q("[data-det-rel-t]").textContent = `También en ${subs[p.s] && rel.some((x) => x.s === p.s) ? subs[p.s] : NOMBRES[cat]}`;
    q("[data-det-rel]").innerHTML = rel.map((x) => `
      <li><button class="det-rel-btn" type="button" data-det-ir="${x.idx}">
        <span class="det-rel-foto${contener(x.i) ? " contener" : ""}">${x.i ? `<img src="${esc(src(x.i))}" alt="" loading="lazy" width="120" height="120">` : ""}</span>
        <span class="det-rel-n">${esc(titulo(x.n))}</span>${x.p ? `<span class="det-rel-p">${esc(x.p)}</span>` : ""}
      </button></li>`).join("");

    q("[data-det-prev]").disabled = lista.length < 2;
    q("[data-det-next]").disabled = lista.length < 2;
    info.scrollTop = 0;
    panel.scrollTop = 0;
    animarEntrada(dir);
  };

  const mover = (paso) => {
    if (lista.length < 2) return;
    pos = (pos + paso + lista.length) % lista.length;
    pintar(paso);
  };

  const cerrar = () => {
    if (!dlg.open) return;
    if (reducir()) { dlg.close(); return; }
    const angosto = window.innerWidth <= 760;
    const anim = panel.animate([
      { transform: panel.style.transform || "none", opacity: 1 },
      { transform: angosto ? "translateY(100%)" : "translateY(30px) scale(.97)", opacity: angosto ? 1 : 0 },
    ], { duration: angosto ? 320 : 220, easing: "cubic-bezier(.4, 0, 1, 1)" });
    anim.onfinish = () => { panel.style.transform = ""; dlg.close(); };
  };

  const abrir = (idx, preferida, orden = null) => {
    const p = PRODUCTOS[idx];
    if (!p) return;
    cat = categoriaDe(p, preferida);
    lista = orden?.length ? orden.map((i) => ({ ...PRODUCTOS[i], idx: i })) : porCategoria(cat);
    pos = Math.max(0, lista.findIndex((x) => x.idx === idx));
    if (!lista.length) { lista = [{ ...p, idx }]; pos = 0; }
    panel.style.transform = "";
    pintar(0);
    if (!dlg.open) dlg.showModal();
    if (!reducir()) {
      const angosto = window.innerWidth <= 760;
      panel.animate([
        { transform: angosto ? "translateY(100%)" : "translateY(40px) scale(.96)", opacity: angosto ? 1 : 0 },
        { transform: "none", opacity: 1 },
      ], { duration: angosto ? 520 : 600, easing: EASE });
    }
  };

  /* ── Controles ── */
  q("[data-det-prev]").addEventListener("click", () => mover(-1));
  q("[data-det-next]").addEventListener("click", () => mover(1));
  q("[data-det-cerrar]").addEventListener("click", cerrar);
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) { cerrar(); return; }
    const ir = e.target.closest("[data-det-ir]");
    if (ir) {
      const nuevo = lista.findIndex((x) => x.idx === Number(ir.dataset.detIr));
      if (nuevo >= 0) { const dir = nuevo > pos ? 1 : -1; pos = nuevo; pintar(dir); }
    }
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); mover(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); mover(-1); }
  });

  /* ── Gestos: deslizar a los lados cambia de producto; arrastrar hacia abajo cierra (celular) ── */
  let inicio = null;
  escena.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    inicio = { x: e.clientX, y: e.clientY, t: performance.now(), eje: null };
    escena.setPointerCapture(e.pointerId);
  });
  escena.addEventListener("pointermove", (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x;
    const dy = e.clientY - inicio.y;
    if (!inicio.eje && Math.hypot(dx, dy) > 8) inicio.eje = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (inicio.eje === "y" && dy > 0 && window.innerWidth <= 760) panel.style.transform = `translateY(${dy}px)`;
    if (inicio.eje === "x") img.style.transform = `translateX(${dx * 0.5}px) rotate(${dx * 0.02}deg)`;
  });
  const soltar = (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x;
    const dy = e.clientY - inicio.y;
    const vel = dy / Math.max(1, performance.now() - inicio.t);
    const eje = inicio.eje;
    inicio = null;
    img.style.transform = "";
    if (eje === "x" && Math.abs(dx) > 60) { mover(dx < 0 ? 1 : -1); return; }
    if (eje === "y" && window.innerWidth <= 760) {
      if (dy > 130 || vel > 0.6) { cerrar(); return; }
      panel.animate([{ transform: panel.style.transform }, { transform: "none" }], { duration: 380, easing: EASE });
      panel.style.transform = "";
    }
  };
  escena.addEventListener("pointerup", soltar);
  escena.addEventListener("pointercancel", soltar);

  return { abrir };
}
