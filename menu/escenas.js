/* 1537 · Carta: movimiento de la portada y de los capítulos (opcional: si GSAP no carga, la carta funciona igual) */
const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

async function iniciar() {
  if (reducir) return;
  let gsap, ScrollTrigger;
  try {
    ({ default: gsap } = await import("gsap"));
    ({ ScrollTrigger } = await import("gsap/ScrollTrigger"));
  } catch (err) {
    console.warn("GSAP no cargó; la carta queda sin animación de escenas.", err);
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("con-escenas");

  /* ── Portada ── */
  const portada = document.querySelector("[data-portada]");
  if (portada) {
    const angosto = () => window.innerWidth <= 600;
    const sep = () => window.innerWidth * (angosto() ? 0.24 : 0.09);
    const abre = () => window.innerWidth * (angosto() ? 0.36 : 0.27);
    const [c, i, d] = ["c", "i", "d"].map((k) => portada.querySelector(`[data-bt="${k}"]`));
    const [a, b] = ["a", "b"].map((k) => portada.querySelector(`[data-pt="${k}"]`));

    gsap.set(c, { xPercent: -50, yPercent: -52, x: 0, y: 0 });
    gsap.set(i, { xPercent: -50, yPercent: -44, x: () => -sep(), rotation: -9 });
    gsap.set(d, { xPercent: -50, yPercent: -44, x: () => sep(), rotation: 9 });

    // Entrada: las palabras llegan de los lados y la botella sube girando.
    const entrada = gsap.timeline({ defaults: { ease: "expo.out" } });
    entrada
      .from(a, { xPercent: -60, opacity: 0, duration: 1.4 }, 0.1)
      .from(b, { xPercent: 60, opacity: 0, duration: 1.4 }, 0.1)
      .from(c, { y: () => window.innerHeight * 0.5, rotation: -24, opacity: 0, duration: 1.6, ease: "back.out(1.3)" }, 0.25)
      .from([i, d], { x: 0, rotation: 0, opacity: 0, duration: 1.3, stagger: 0.08 }, 0.7);


    // Con el scroll: las palabras se apartan y las botellas se abren en abanico.
    gsap.timeline({
      scrollTrigger: { trigger: portada, start: "top top", end: "+=90%", pin: true, scrub: 0.8, invalidateOnRefresh: true },
    })
      .to(a, { x: () => -window.innerWidth * (angosto() ? 0.05 : 0.14), duration: 1 }, 0)
      .to(b, { x: () => window.innerWidth * (angosto() ? 0.05 : 0.14), duration: 1 }, 0)
      .to(c, { rotation: 10, scale: 1.08, y: () => -window.innerHeight * 0.03, duration: 1 }, 0)
      .to(i, { x: () => -abre(), rotation: -18, y: () => window.innerHeight * 0.05, duration: 1 }, 0)
      .to(d, { x: () => abre(), rotation: 18, y: () => window.innerHeight * 0.05, duration: 1 }, 0)
      .to(".portada-sub, .portada-ojo", { opacity: 0, duration: 0.4 }, 0)
      .to(".portada-brillo", { scale: 1.4, opacity: 0.6, duration: 1 }, 0);
  }

  /* ── Capítulos: el plato gira, la botella flota, el título se desliza ── */
  document.querySelectorAll("[data-capitulo]").forEach((cap) => {
    const objeto = cap.querySelector("[data-objeto]");
    const tituloEl = cap.querySelector("[data-cap-titulo]");
    const recorte = cap.querySelector(".cap-estrella.recorte");
    const st = { trigger: cap, start: "top bottom", end: "bottom top", scrub: 0.6 };
    if (objeto) {
      gsap.fromTo(objeto, recorte ? { rotation: -8, y: 60 } : { rotation: -40 }, { ...(recorte ? { rotation: 8, y: -60 } : { rotation: 40 }), ease: "none", scrollTrigger: st });
      gsap.from(objeto, { scale: 0.6, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: cap, start: "top 75%", once: true } });
    }
    if (tituloEl) gsap.fromTo(tituloEl, { xPercent: 4 }, { xPercent: -4, ease: "none", scrollTrigger: st });
  });

  const refrescar = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(refrescar).catch(() => {});
  window.addEventListener("load", refrescar);
}

iniciar().catch((err) => console.error("Falló la animación de la carta", err));
