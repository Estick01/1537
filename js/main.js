/* 1537 · movimiento: hero que se abre, palabras, carta horizontal, video y navegación */
(() => {
  "use strict";
  const doc = document.documentElement;
  doc.classList.add("js");

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ── Navegación: sólida al bajar, se esconde al bajar y vuelve al subir ── */
  const nav = $("[data-nav]");
  const barra = $(".barra-movil");
  const franja = $(".franja");
  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    nav?.classList.toggle("is-solid", y > 40);
    nav?.classList.toggle("is-hidden", y > lastY && y > window.innerHeight * 0.6);
    if (barra && franja) barra.classList.toggle("is-on", franja.getBoundingClientRect().top < window.innerHeight * 0.5);
    lastY = y;
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ── Video de la casa: corre cuando se ve, con pausa a mano ── */
  const video = $("[data-video]");
  const videoBtn = $("[data-video-btn]");
  const btnText = videoBtn?.querySelector("span");
  let pausadoAMano = reduce;
  const setBtn = (playing) => {
    if (!videoBtn || !btnText) return;
    btnText.textContent = playing ? "Pausar video" : "Reproducir video";
    videoBtn.setAttribute("aria-pressed", String(playing));
  };
  const play = async () => {
    try { await video.play(); setBtn(true); }
    catch (err) { console.error("El video no pudo reproducirse", err); setBtn(false); }
  };
  if (video && videoBtn) {
    setBtn(false);
    videoBtn.addEventListener("click", () => {
      if (video.paused) { pausadoAMano = false; play(); }
      else { pausadoAMano = true; video.pause(); setBtn(false); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !pausadoAMano) play();
        else if (!e.isIntersecting && !video.paused) { video.pause(); setBtn(false); }
      }, { threshold: 0.35 }).observe(video);
    }
  }

  /* ── Palabras de la declaración (se parten siempre; se encienden solo con movimiento) ── */
  const declaracion = $("[data-palabras]");
  if (declaracion) {
    const palabras = declaracion.textContent.trim().split(/\s+/);
    declaracion.setAttribute("aria-label", declaracion.textContent.trim());
    declaracion.innerHTML = palabras.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(" ");
  }

  const { gsap, ScrollTrigger } = window;
  if (reduce || !gsap || !ScrollTrigger) {
    if (!gsap) console.warn("GSAP no cargó: la página queda estática.");
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  // En celulares la barra del navegador cambia el alto al hacer scroll: no recalcular por eso.
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ── Scroll suave ── */
  if (window.Lenis) {
    try {
      const lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (ev) => {
        const target = $(a.getAttribute("href"));
        if (!target) return;
        ev.preventDefault();
        lenis.scrollTo(target, { duration: 1.4 });
      }));
    } catch (err) {
      console.error("Lenis no arrancó; sigue el scroll nativo", err);
    }
  }

  /* ── Hero: el arco entra, y con el scroll se abre a la casa ── */
  const hero = $("[data-hero]");
  const ventana = $("[data-ventana]");
  if (hero && ventana) {
    const st = { open: 0, p: 0 };
    const escena = $(".hero-escena", hero);
    const copa = $(".ventana-copa", hero);
    const render = () => {
      const W = escena.clientWidth;
      const H = escena.clientHeight;
      const movil = W <= 560;
      const w = movil ? W * 0.54 : Math.min(380, Math.max(200, W * 0.25));
      const x0 = (W - w) / 2;
      const t0 = H * (movil ? 0.13 : 0.15);
      const b0 = H * (movil ? 0.40 : 0.24);
      const tE = lerp(H - b0, t0, st.open);
      const e = st.p;
      const x = lerp(x0, 0, e), t = lerp(tE, 0, e), b = lerp(b0, 0, e), r = lerp(w / 2, 0, e);
      ventana.style.clipPath = `inset(${t.toFixed(1)}px ${x.toFixed(1)}px ${b.toFixed(1)}px ${x.toFixed(1)}px round ${r.toFixed(1)}px ${r.toFixed(1)}px 0 0)`;
      // La copa llena siempre el arco completo (no el hueco que se abre), así se ve entera.
      if (copa) {
        const tTop = lerp(t0, 0, e);
        copa.style.inset = `${tTop.toFixed(1)}px ${x.toFixed(1)}px ${b.toFixed(1)}px ${x.toFixed(1)}px`;
        copa.style.width = "auto";
        copa.style.height = "auto";
      }
    };
    render();
    window.addEventListener("resize", render, { passive: true });

    const frase = $("[data-frase]");
    gsap.set(frase, { x: 0, y: 0, xPercent: -50, yPercent: -50 });

    const entrada = gsap.timeline({ defaults: { ease: "expo.out" } });
    entrada
      .from(".cifra > span", { yPercent: 110, opacity: 0, duration: 1.5, stagger: 0.09 }, 0.1)
      .to(st, { open: 1, duration: 1.6, ease: "expo.inOut", onUpdate: render }, 0.35)
      .from(".ventana-copa", { scale: 1.35, duration: 2.2 }, 0.35)
      .from("[data-hero-pie] > *", { y: 30, opacity: 0, duration: 1.1, stagger: 0.12 }, 1.1)
      .from(".nav", { yPercent: -100, duration: 1, clearProps: "transform" }, 1.2);

    const tl = gsap.timeline({
      scrollTrigger: { trigger: hero, start: "top top", end: "+=140%", pin: true, scrub: 0.8, anticipatePin: 1 },
    });
    tl.to(st, { p: 1, duration: 1, ease: "power2.inOut", onUpdate: render }, 0)
      .to(".cifra", { scale: 1.4, opacity: 0, duration: 0.55, ease: "power1.in" }, 0)
      .to("[data-hero-pie]", { opacity: 0, y: -24, duration: 0.25, ease: "none" }, 0)
      .fromTo("[data-casa]", { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 0.7, ease: "none" }, 0.3)
      .to(copa, { opacity: 0, duration: 0.3, ease: "none" }, 0.38)
      .to("[data-velo]", { opacity: 1, duration: 0.3, ease: "none" }, 0.62)
      .fromTo(frase, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, 0.72)
      .to({}, { duration: 0.15 });
  }

  /* ── Declaración: las palabras se encienden con el scroll ── */
  if (declaracion) {
    gsap.fromTo($$(".w", declaracion), { opacity: 0.16 }, {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: declaracion, start: "top 82%", end: "bottom 48%", scrub: true },
    });
  }
  const fotoNombre = $(".nombre-foto img");
  if (fotoNombre) {
    gsap.fromTo(fotoNombre, { yPercent: -12 }, {
      yPercent: 0, ease: "none",
      scrollTrigger: { trigger: fotoNombre.parentElement, start: "top bottom", end: "bottom top", scrub: true },
    });
  }

  /* ── Carta: recorrido horizontal fijado (en todas las pantallas; al bajar, los platos pasan de lado) ── */
  const carta = $("[data-carta]");
  const pista = $("[data-pista]");
  const barraCarta = $("[data-barra]");
  const mm = gsap.matchMedia();
  mm.add("(min-width: 0px)", () => {
    if (!carta || !pista) return undefined;
    doc.classList.add("js-pin");
    const distancia = () => Math.max(0, pista.scrollWidth - window.innerWidth);
    const pie = $(".carta-pie");
    const recorrido = gsap.to(pista, {
      x: () => -distancia(), ease: "none",
      scrollTrigger: {
        trigger: carta, start: "top top", end: () => `+=${distancia()}`,
        pin: true, scrub: 0.9, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (self) => {
          if (barraCarta) gsap.set(barraCarta, { scaleX: self.progress });
          // Al llegar al afiche final, el acceso fijo sobra: se oculta.
          pie?.classList.toggle("en-fin", self.progress > 0.86);
        },
      },
    });

    // Afiche final: la botella sube girando sobre el 116 mientras el recorrido llega a él.
    const afiche = $("[data-afiche]");
    const botella = $("[data-afiche-botella]");
    const num = $("[data-afiche-num]");
    if (afiche && botella && num) {
      gsap.set(botella, { xPercent: -50, x: 0 });
      const enAfiche = { trigger: afiche, containerAnimation: recorrido, start: "left right", end: "right right", scrub: true };
      gsap.fromTo(botella, { yPercent: 55, rotation: -30, scale: 0.7 }, { yPercent: 0, rotation: 10, scale: 1, ease: "none", scrollTrigger: enAfiche });
      gsap.fromTo(num, { xPercent: 35, opacity: 0.15 }, { xPercent: 0, opacity: 1, ease: "none", scrollTrigger: { ...enAfiche } });
    }
    return () => doc.classList.remove("js-pin");
  });

  /* ── Encabezados de sección: suben una vez al entrar ── */
  $$("main > section:not(.hero) h2").forEach((h) => {
    gsap.from(h, { yPercent: 40, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 88%", once: true } });
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
