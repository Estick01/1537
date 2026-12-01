/* 1537 · Reservas: cámara sobre la maqueta, selección y pase de mesa */
(() => {
  "use strict";

  const WHATSAPP = "573135264166";
  const ZONAS = { G: "Galeras", C: "Cocha", L: "Lajas" };
  const DIAS_ABIERTO = [3, 4, 5, 6]; // miércoles a sábado
  const HORAS = ["6:00", "6:30", "7:00", "7:30", "8:00", "8:30", "9:00", "9:30"];
  const PERSONAS = { min: 1, max: 15 };

  // Coordenadas tomadas del plano en producción (porcentaje sobre la imagen).
  const LUGARES = [
    ["C-1", "Palco", 14.03, 23.33], ["C-2", "Palco", 14.35, 37.56], ["C-3", "Palco", 14.35, 50],
    ["C-4", "Palco", 14.03, 60.77], ["C-5", "Palco", 14.35, 70.16],
    ["G-1", "Palco", 38.47, 17.46], ["G-2", "Palco", 60.79, 17.46], ["G-3", "Palco", 83.85, 17.46],
    ["G-4", "Palco", 86.72, 25.12], ["G-5", "Palco", 86.72, 31.76],
    ["C-8", "Mesa", 36.45, 32], ["G-8", "Mesa", 50.9, 32], ["G-7", "Mesa", 65.14, 32],
    ["C-7", "Mesa", 36.45, 41.33], ["G-9", "Mesa", 50.9, 41.33], ["G-6", "Mesa", 65.14, 41.33],
    ["C-6", "Mesa", 36.45, 50.84], ["C-9", "Mesa", 50.9, 50.84],
    ["L-1", "Mesa", 34.96, 61.48], ["L-2", "Mesa", 52.18, 61.48], ["L-7", "Mesa", 29.86, 68.36],
    ["PL-1", "Palco", 48.46, 69.44], ["L-6", "Mesa", 45.7, 77.57], ["L-3", "Mesa", 68.33, 77.57],
    ["L-5", "Mesa", 35.6, 84.87], ["L-4", "Mesa", 68.33, 85.17],
  ].map(([id, tipo, x, y]) => Object.freeze({ id, tipo, x, y, zona: id.startsWith("PL") ? "L" : id[0] }));

  const $ = (s) => document.querySelector(s);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const escena = $("[data-escena]");
  const maqueta = $("[data-maqueta]");
  const marcasEl = $("[data-marcas]");
  if (!escena || !maqueta || !marcasEl) return;

  // CONCEPTO: disponibilidad simulada y estable por noche + hora + lugar (~30 % reservado).
  // En producción esto se reemplaza por la consulta al sistema de reservas.
  const hash = (txt) => [...txt].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);
  const ocupado = (id, e = estado) => Boolean(e.fecha && e.hora) && hash(`${e.fecha.toDateString()}|${e.hora}|${id}`) % 100 < 30;

  let estado = Object.freeze({ fecha: null, hora: null, personas: 2, lugar: null });
  const actualizar = (cambios) => { estado = Object.freeze({ ...estado, ...cambios }); pintar(); };

  /* ── Cámara ── */
  const camara = ({ rx, s, x = 50, y = 50, luz = 140 }) => {
    const st = maqueta.style;
    st.setProperty("--rx", `${rx}deg`);
    st.setProperty("--s", String(s));
    st.setProperty("--tx", `${(50 - x).toFixed(2)}%`);
    st.setProperty("--ty", `${(50 - y).toFixed(2)}%`);
    st.setProperty("--lx", `${x}%`);
    st.setProperty("--ly", `${y}%`);
    st.setProperty("--lr", `${luz}%`);
  };
  const angosta = () => window.innerWidth <= 560;
  const vistaGeneral = () => camara({ rx: 42, s: angosta() ? 1 : 0.92 });
  const vistaLugar = (l) => camara({ rx: 54, s: angosta() ? 2.4 : 2.15, x: l.x, y: l.y, luz: 15 });
  const vistaZona = (z) => {
    const en = LUGARES.filter((l) => l.zona === z);
    const x = en.reduce((a, l) => a + l.x, 0) / en.length;
    const y = en.reduce((a, l) => a + l.y, 0) / en.length;
    camara({ rx: 48, s: angosta() ? 1.6 : 1.45, x, y, luz: 42 });
  };

  /* ── Marcas sobre la maqueta ── */
  const marcas = new Map();
  LUGARES.forEach((l, i) => {
    const m = document.createElement("div");
    m.className = "m";
    m.style.left = `${l.x}%`;
    m.style.top = `${l.y}%`;
    m.style.setProperty("--d", `${(0.6 + i * 0.035).toFixed(2)}s`);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "m-btn";
    btn.setAttribute("aria-label", `${l.tipo} ${l.id}, zona ${ZONAS[l.zona]}`);
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = `<span>${l.id}</span><span class="m-tipo">${l.tipo}</span>`;
    btn.addEventListener("click", () => elegir(l.id));
    m.innerHTML = '<span class="m-halo" aria-hidden="true"></span>';
    m.appendChild(btn);
    marcasEl.appendChild(m);
    marcas.set(l.id, { el: m, btn });
  });

  const zonaBtns = [...document.querySelectorAll("[data-zona]")];
  const volver = $("[data-volver]");
  const marcarZona = (z) => zonaBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.zona === z)));

  const elegir = (id) => {
    const l = LUGARES.find((x) => x.id === id);
    if (!l) return;
    if (estado.lugar === id) { soltar(); return; }
    if (ocupado(id)) {
      avisar(`${l.id} ya está reservado a esa hora. Prueba otro lugar u otra hora.`);
      const m = marcas.get(id)?.el;
      m?.classList.remove("niega"); void m?.offsetWidth; m?.classList.add("niega");
      return;
    }
    vistaLugar(l);
    marcarZona(null);
    actualizar({ lugar: id });
  };
  const soltar = () => {
    vistaGeneral();
    marcarZona("todo");
    actualizar({ lugar: null });
  };

  zonaBtns.forEach((b) => b.addEventListener("click", () => {
    const z = b.dataset.zona;
    marcarZona(z);
    if (estado.lugar) actualizar({ lugar: null });
    if (z === "todo") vistaGeneral(); else vistaZona(z);
  }));
  volver?.addEventListener("click", soltar);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && estado.lugar) soltar(); });

  /* ── Noches y horas ── */
  const fmtDia = new Intl.DateTimeFormat("es-CO", { weekday: "short" });
  const fmtMes = new Intl.DateTimeFormat("es-CO", { month: "short" });
  const fmtLargo = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" });
  const proximasNoches = (n) => {
    const out = [];
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    while (out.length < n) {
      if (DIAS_ABIERTO.includes(d.getDay())) out.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return out;
  };
  const fechasEl = $("[data-fechas]");
  const noches = proximasNoches(8);
  fechasEl.innerHTML = noches.map((d, i) => `
    <button class="ficha" type="button" aria-pressed="false" data-fecha="${i}" aria-label="${fmtLargo.format(d)}">
      <span class="dia">${fmtDia.format(d).replace(".", "")}</span><span class="num">${d.getDate()}</span><span class="mes">${fmtMes.format(d).replace(".", "")}</span>
    </button>`).join("");
  fechasEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fecha]");
    if (b) cambiarCuando({ fecha: noches[Number(b.dataset.fecha)] });
  });

  const horasEl = $("[data-horas]");
  horasEl.innerHTML = HORAS.map((h) => `
    <button class="ficha ficha-hora" type="button" aria-pressed="false" data-hora="${h}" aria-label="${h} p. m.">${h}<small>p. m.</small></button>`).join("");
  horasEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-hora]");
    if (b) cambiarCuando({ hora: b.dataset.hora });
  });

  // Si el lugar elegido queda reservado en la nueva noche u hora, se suelta y se avisa.
  function cambiarCuando(cambios) {
    const nuevo = { ...estado, ...cambios };
    if (nuevo.lugar && ocupado(nuevo.lugar, nuevo)) {
      const id = nuevo.lugar;
      vistaGeneral();
      marcarZona("todo");
      actualizar({ ...cambios, lugar: null });
      avisar(`${id} está reservado a esa hora. Elige otro lugar.`);
      return;
    }
    actualizar(cambios);
  }

  /* ── Personas ── */
  const menos = $("[data-menos]");
  const mas = $("[data-mas]");
  const cambiarPersonas = (delta) => {
    const n = Math.min(PERSONAS.max, Math.max(PERSONAS.min, estado.personas + delta));
    if (n !== estado.personas) actualizar({ personas: n });
  };
  menos.addEventListener("click", () => cambiarPersonas(-1));
  mas.addEventListener("click", () => cambiarPersonas(1));

  /* ── Pintar el estado ── */
  const lugarEl = $("[data-lugar]");
  const pase = $("[data-pase]");
  const confirmar = $("[data-confirmar]");
  const confirmarTxt = $("[data-confirmar-txt]");
  const falta = $("[data-falta]");
  const pista = $("[data-pista]");
  let lugarPintado = null;

  const faltantes = () => [
    !estado.fecha && "la noche",
    !estado.hora && "la hora",
    !estado.lugar && "el lugar",
  ].filter(Boolean);

  const mensaje = (l) => {
    const fecha = fmtLargo.format(estado.fecha).replace(",", "");
    return `Hola 1537, quiero reservar el ${l.tipo.toLowerCase()} ${l.id} (${ZONAS[l.zona]}) para ${estado.personas} ${estado.personas === 1 ? "persona" : "personas"} el ${fecha}, llegando a las ${estado.hora} p. m.`;
  };

  function pintar() {
    document.querySelectorAll("[data-fecha]").forEach((b) => b.setAttribute("aria-pressed", String(noches[Number(b.dataset.fecha)] === estado.fecha)));
    document.querySelectorAll("[data-hora]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hora === estado.hora)));
    $("[data-personas]").textContent = String(estado.personas);
    menos.disabled = estado.personas <= PERSONAS.min;
    mas.disabled = estado.personas >= PERSONAS.max;

    const l = LUGARES.find((x) => x.id === estado.lugar) || null;
    escena.classList.toggle("tiene-sel", Boolean(l));
    if (volver) volver.hidden = !l;
    const conHorario = Boolean(estado.fecha && estado.hora);
    escena.classList.toggle("con-horario", conHorario);
    marcas.forEach(({ el, btn }, id) => {
      const oc = ocupado(id);
      const l2 = LUGARES.find((x) => x.id === id);
      el.classList.toggle("is-ocupado", oc);
      el.classList.toggle("is-libre", conHorario && !oc);
      btn.setAttribute("aria-label", `${l2.tipo} ${id}, zona ${ZONAS[l2.zona]}${conHorario ? (oc ? ", reservado" : ", libre") : ""}`);
      el.classList.toggle("is-sel", id === estado.lugar);
      el.classList.toggle("is-dim", Boolean(l) && id !== estado.lugar);
      btn.setAttribute("aria-pressed", String(id === estado.lugar));
    });

    if (l) {
      lugarEl.className = "lugar tiene";
      lugarEl.innerHTML = `<span class="lugar-id">${l.id}</span><p class="lugar-txt"><strong>${l.tipo} en ${ZONAS[l.zona]}</strong>Tocaste este lugar en el plano.</p><button class="lugar-quitar" type="button" data-quitar>Cambiar</button>`;
      lugarEl.querySelector("[data-quitar]").addEventListener("click", soltar);
    } else {
      lugarEl.className = "lugar";
      lugarEl.innerHTML = '<p class="lugar-vacio">Toca una mesa o un palco en el plano.</p>';
    }

    const listo = faltantes().length === 0;
    pase.hidden = !l;
    if (l) {
      if (lugarPintado !== l.id) { pase.style.animation = "none"; void pase.offsetWidth; pase.style.animation = ""; }
      $("[data-pase-num]").textContent = l.id;
      $("[data-pase-fecha]").textContent = estado.fecha ? `${fmtDia.format(estado.fecha).replace(".", "")} ${estado.fecha.getDate()} ${fmtMes.format(estado.fecha).replace(".", "")}` : "Por elegir";
      $("[data-pase-hora]").textContent = estado.hora ? `${estado.hora} p. m.` : "Por elegir";
      $("[data-pase-personas]").textContent = String(estado.personas);
      $("[data-pase-zona]").textContent = ZONAS[l.zona];
    }
    lugarPintado = l ? l.id : null;

    confirmar.setAttribute("aria-disabled", String(!listo));
    if (listo) {
      confirmar.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje(l))}`;
      confirmarTxt.textContent = `Reservar ${l.id} por WhatsApp`;
      falta.textContent = "";
    } else if (falta.textContent.startsWith("Falta")) {
      falta.textContent = "";
      confirmar.href = `https://wa.me/${WHATSAPP}`;
      confirmarTxt.textContent = l ? "Elige noche y hora" : "Elige noche, hora y lugar";
    } else {
      confirmar.href = `https://wa.me/${WHATSAPP}`;
      confirmarTxt.textContent = l ? "Elige noche y hora" : "Elige noche, hora y lugar";
    }
    if (pista) {
      const libres = LUGARES.filter((x) => !ocupado(x.id)).length;
      pista.textContent = l ? "" : conHorario ? `${libres} lugares libres a esa hora · toca uno` : "Elige noche y hora para ver qué está libre";
    }
  }

  function avisar(txt) { falta.textContent = txt; }

  confirmar.addEventListener("click", (e) => {
    const f = faltantes();
    if (f.length === 0) return;
    e.preventDefault();
    falta.textContent = `Falta elegir ${f.join(", ").replace(/, ([^,]*)$/, " y $1")}.`;
  });

  /* ── Entrada: luces apagadas y vista cenital; luego baja la cámara ── */
  window.addEventListener("resize", () => {
    const l = LUGARES.find((x) => x.id === estado.lugar);
    if (l) vistaLugar(l); else vistaGeneral();
  }, { passive: true });

  pintar();
  if (reduce) { vistaGeneral(); return; }
  document.body.classList.add("cargando");
  camara({ rx: 0, s: 0.78 });
  const img = maqueta.querySelector(".plano");
  const arrancar = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    document.body.classList.remove("cargando");
    vistaGeneral();
  }));
  if (img.complete) arrancar();
  else {
    img.addEventListener("load", arrancar, { once: true });
    img.addEventListener("error", () => { console.error("No cargó el plano del salón"); arrancar(); }, { once: true });
  }
})();
