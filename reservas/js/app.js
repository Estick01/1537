/* 1537 · Reservas 3D: estado del panel, disponibilidad simulada y pase de mesa */
import { LUGARES, ZONAS, HORAS, PERSONAS, DIAS_ABIERTO, WHATSAPP, ocupado } from "./datos.js";

const $ = (s) => document.querySelector(s);
const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const soportaWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGL2RenderingContext && c.getContext("webgl2"));
  } catch { return false; }
};

async function iniciar() {
  const escena = $("[data-escena]");
  const lienzo = $("[data-lienzo]");
  const capa = $("[data-etiquetas]");
  if (!escena || !lienzo || !capa) return;
  if (!soportaWebGL()) { location.replace("plano-2d.html"); return; }

  let salon;
  try {
    const { montarSalon } = await import("./salon3d.js");
    salon = montarSalon(lienzo, capa, { alElegir: (id) => elegir(id), reducir });
  } catch (err) {
    console.error("No se pudo montar el salón 3D; se usa el plano 2D", err);
    location.replace("plano-2d.html");
    return;
  }
  escena.classList.add("listo");

  let estado = Object.freeze({ fecha: null, hora: null, personas: 2, lugar: null });
  const actualizar = (cambios) => { estado = Object.freeze({ ...estado, ...cambios }); pintar(); };
  const falta = $("[data-falta]");
  const avisar = (txt) => { falta.textContent = txt; };

  /* ── Zonas y selección ── */
  const zonaBtns = [...document.querySelectorAll("[data-zona]")];
  const volver = $("[data-volver]");
  const marcarZona = (z) => zonaBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.zona === z)));

  function elegir(id) {
    const l = LUGARES.find((x) => x.id === id);
    if (!l) return;
    if (estado.lugar === id) { soltar(); return; }
    if (ocupado(id, estado)) {
      avisar(`${l.id} ya está reservado a esa hora. Prueba otro lugar u otra hora.`);
      return;
    }
    salon.irA(id);
    marcarZona(null);
    avisar("");
    actualizar({ lugar: id });
  }
  function soltar() {
    salon.general();
    marcarZona("todo");
    actualizar({ lugar: null });
  }
  zonaBtns.forEach((b) => b.addEventListener("click", () => {
    const z = b.dataset.zona;
    marcarZona(z);
    if (estado.lugar) actualizar({ lugar: null });
    if (z === "todo") salon.general(); else if (z === "barra") salon.barra(); else salon.zona(z);
  }));
  volver?.addEventListener("click", soltar);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && estado.lugar) soltar(); });

  /* ── Noches, horas y personas ── */
  const fmtDia = new Intl.DateTimeFormat("es-CO", { weekday: "short" });
  const fmtMes = new Intl.DateTimeFormat("es-CO", { month: "short" });
  const fmtLargo = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" });
  const corto = (d) => `${fmtDia.format(d).replace(".", "")} ${d.getDate()} ${fmtMes.format(d).replace(".", "")}`;
  const noches = (() => {
    const out = [];
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    while (out.length < 8) {
      if (DIAS_ABIERTO.includes(d.getDay())) out.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return out;
  })();

  const fechasEl = $("[data-fechas]");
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
      salon.general();
      marcarZona("todo");
      actualizar({ ...cambios, lugar: null });
      avisar(`${id} está reservado a esa hora. Elige otro lugar.`);
      return;
    }
    actualizar(cambios);
  }

  const menos = $("[data-menos]");
  const mas = $("[data-mas]");
  const cambiarPersonas = (d) => {
    const n = Math.min(PERSONAS.max, Math.max(PERSONAS.min, estado.personas + d));
    if (n !== estado.personas) actualizar({ personas: n });
  };
  menos.addEventListener("click", () => cambiarPersonas(-1));
  mas.addEventListener("click", () => cambiarPersonas(1));

  /* ── Pintar ── */
  const lugarEl = $("[data-lugar]");
  const pase = $("[data-pase]");
  const confirmar = $("[data-confirmar]");
  const confirmarTxt = $("[data-confirmar-txt]");
  const pista = $("[data-pista]");
  let lugarPintado = null;

  const faltantes = () => [!estado.fecha && "la noche", !estado.hora && "la hora", !estado.lugar && "el lugar"].filter(Boolean);
  const mensaje = (l) => `Hola 1537, quiero reservar el ${l.tipo.toLowerCase()} ${l.id} (${ZONAS[l.zona]}) para ${estado.personas} ${estado.personas === 1 ? "persona" : "personas"} el ${fmtLargo.format(estado.fecha).replace(",", "")}, llegando a las ${estado.hora} p. m.`;

  function pintar() {
    document.querySelectorAll("[data-fecha]").forEach((b) => b.setAttribute("aria-pressed", String(noches[Number(b.dataset.fecha)] === estado.fecha)));
    document.querySelectorAll("[data-hora]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hora === estado.hora)));
    $("[data-personas]").textContent = String(estado.personas);
    menos.disabled = estado.personas <= PERSONAS.min;
    mas.disabled = estado.personas >= PERSONAS.max;

    const conHorario = Boolean(estado.fecha && estado.hora);
    const l = LUGARES.find((x) => x.id === estado.lugar) || null;
    escena.classList.toggle("tiene-sel", Boolean(l));
    escena.classList.toggle("con-horario", conHorario);
    if (volver) volver.hidden = !l;
    salon.estados((id) => {
      const oc = ocupado(id, estado);
      return { sel: id === estado.lugar, ocupado: oc, libre: conHorario && !oc };
    });

    if (l) {
      lugarEl.className = "lugar tiene";
      lugarEl.innerHTML = `<span class="lugar-id">${l.id}</span><p class="lugar-txt"><strong>${l.tipo} en ${ZONAS[l.zona]}</strong>Así se ve la noche desde tu lugar.</p><button class="lugar-quitar" type="button" data-quitar>Cambiar</button>`;
      lugarEl.querySelector("[data-quitar]").addEventListener("click", soltar);
    } else {
      lugarEl.className = "lugar";
      lugarEl.innerHTML = '<p class="lugar-vacio">Toca una mesa o un palco en el salón.</p>';
    }

    pase.hidden = !l;
    if (l) {
      if (lugarPintado !== l.id) { pase.style.animation = "none"; void pase.offsetWidth; pase.style.animation = ""; }
      $("[data-pase-num]").textContent = l.id;
      $("[data-pase-fecha]").textContent = estado.fecha ? corto(estado.fecha) : "Por elegir";
      $("[data-pase-hora]").textContent = estado.hora ? `${estado.hora} p. m.` : "Por elegir";
      $("[data-pase-personas]").textContent = String(estado.personas);
      $("[data-pase-zona]").textContent = ZONAS[l.zona];
    }
    lugarPintado = l ? l.id : null;

    const listo = faltantes().length === 0;
    confirmar.setAttribute("aria-disabled", String(!listo));
    confirmar.href = listo ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje(l))}` : `https://wa.me/${WHATSAPP}`;
    confirmarTxt.textContent = listo ? `Reservar ${l.id} por WhatsApp` : l ? "Elige noche y hora" : "Elige noche, hora y lugar";
    if (listo && falta.textContent.startsWith("Falta")) avisar("");

    const libres = LUGARES.filter((x) => !ocupado(x.id, estado)).length;
    pista.textContent = l ? "" : conHorario ? `${libres} lugares libres a esa hora · toca uno` : "Elige noche y hora para ver qué está libre";
  }

  confirmar.addEventListener("click", (e) => {
    const f = faltantes();
    if (f.length === 0) return;
    e.preventDefault();
    avisar(`Falta elegir ${f.join(", ").replace(/, ([^,]*)$/, " y $1")}.`);
  });

  pintar();
}

iniciar().catch((err) => console.error("Falló el inicio de reservas", err));
