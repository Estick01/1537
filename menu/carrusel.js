/* 1537 · Carta: carruseles horizontales con flechas, barra de progreso, arrastre con mouse y teclado.
   En pantallas táctiles el dedo sigue desplazando de forma nativa. */

const reducir = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** @param {HTMLElement} pista elemento con overflow-x */
function montar(pista) {
  const marco = pista.closest("[data-carrusel-marco]");
  const prev = marco?.querySelector("[data-car-prev]");
  const next = marco?.querySelector("[data-car-next]");
  const barra = marco?.querySelector("[data-car-barra]");

  const paso = () => Math.max(200, pista.clientWidth * 0.8);
  const mover = (dir) => pista.scrollBy({ left: dir * paso(), behavior: reducir() ? "auto" : "smooth" });

  const pintar = () => {
    const max = pista.scrollWidth - pista.clientWidth;
    const p = max > 0 ? pista.scrollLeft / max : 0;
    if (barra) barra.style.transform = `scaleX(${Math.max(0.08, p)})`;
    if (prev) prev.disabled = pista.scrollLeft <= 2;
    if (next) next.disabled = pista.scrollLeft >= max - 2;
    marco?.classList.toggle("sin-desborde", max <= 2);
  };

  prev?.addEventListener("click", () => mover(-1));
  next?.addEventListener("click", () => mover(1));
  pista.addEventListener("scroll", () => requestAnimationFrame(pintar), { passive: true });
  window.addEventListener("resize", pintar, { passive: true });

  // Teclado: flechas cuando el carrusel tiene el foco.
  pista.tabIndex = 0;
  pista.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); mover(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); mover(-1); }
  });

  // Arrastre con mouse (el táctil ya es nativo). Si hubo arrastre, el clic al soltar no abre el producto.
  let arrastre = null;
  pista.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    arrastre = { x: e.clientX, inicio: pista.scrollLeft, movido: false };
  });
  window.addEventListener("pointermove", (e) => {
    if (!arrastre) return;
    const dx = e.clientX - arrastre.x;
    if (!arrastre.movido && Math.abs(dx) > 6) {
      arrastre.movido = true;
      pista.classList.add("arrastrando");
    }
    if (arrastre.movido) pista.scrollLeft = arrastre.inicio - dx;
  });
  window.addEventListener("pointerup", () => {
    if (!arrastre) return;
    const huboArrastre = arrastre.movido;
    arrastre = null;
    pista.classList.remove("arrastrando");
    if (huboArrastre) {
      const bloquear = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      pista.addEventListener("click", bloquear, { capture: true, once: true });
      setTimeout(() => pista.removeEventListener("click", bloquear, { capture: true }), 50);
    }
  });

  pintar();
}

export function montarCarruseles(raiz = document) {
  raiz.querySelectorAll("[data-carrusel]").forEach(montar);
}
