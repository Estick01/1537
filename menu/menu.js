/* 1537 · Carta: secciones, categorías que siguen el scroll, detalle y búsqueda */
import { PRODUCTOS } from "./carta.js";
import { esc, src, contener, titulo, selloClase } from "./util.js";
import { capituloHTML, franjaHTML } from "./capitulos.js";
import { montarDetalle } from "./detalle.js";
import { montarCarruseles } from "./carrusel.js";

const CATEGORIAS = Object.freeze([
  ["imperdibles", "Imperdibles"], ["cocteles", "Cócteles"], ["licores", "Licores"],
  ["bebidas", "Bebidas"], ["comida", "Comida"], ["promociones", "Promociones"],
]);
const SUBS = Object.freeze({
  autor: "De autor", clasicos: "Clásicos", compartir: "Para compartir", "sin-licor": "Sin licor",
  whisky: "Whisky", tequila: "Tequila", ron: "Ron", gin: "Ginebra", vodka: "Vodka", aguardiente: "Aguardiente",
  vinos: "Vinos", champagne: "Espumosos", cremas: "Cremas", cognac: "Cognac",
  entradas: "Para picar", fuertes: "Platos fuertes", hamburguesas: "Hamburguesas", ensaladas: "Ensaladas",
  "sin-alcohol": "Sin alcohol", cervezas: "Cervezas", "aguas-mixers": "Aguas y mezcladores", energizantes: "Energizantes", gaseosas: "Gaseosas",
});
const ORDEN_SUBS = Object.keys(SUBS);
const WHATSAPP = "573135264166";

const $ = (s, el = document) => el.querySelector(s);

// Una promoción se muestra solo entre su fecha de inicio y de fin.
const vigente = (p, ahora = Date.now()) => (!p.f || Date.parse(p.f) <= ahora) && (!p.u || Date.parse(p.u) >= ahora);
const porCategoria = (cat) => PRODUCTOS
  .map((p, idx) => ({ ...p, idx }))
  .filter((p) => p.c.includes(cat) && (cat !== "promociones" || vigente(p)))
  .sort((a, b) => (a.o[cat] ?? 999) - (b.o[cat] ?? 999));

/* ── Plantillas ── */
const itemHTML = (p, resaltar = null) => {
  const nombre = resaltar ? esc(titulo(p.n)).replace(resaltar, "<mark>$&</mark>") : esc(titulo(p.n));
  const chips = p.x.map((x) => `<span class="chip">${esc(x.l)} ${esc(x.p)}</span>`).join("");
  const sello = p.b ? `<span class="${selloClase(p.b)}">${esc(p.b.toLowerCase())}</span>` : "";
  return `<li class="item">
    <button class="item-btn" type="button" data-p="${p.idx}">
      <span class="item-foto${contener(p.i) ? " contener" : ""}">${p.i ? `<img src="${esc(src(p.i))}" alt="" loading="lazy" width="176" height="176">` : ""}</span>
      <span class="item-cuerpo">
        <span class="item-top"><h3>${nombre}</h3>${p.p ? `<span class="precio">${esc(p.p)}</span>` : ""}</span>
        ${p.d ? `<p class="item-desc">${esc(p.d)}</p>` : ""}
        ${chips || sello ? `<span class="item-extra">${sello}${chips}</span>` : ""}
      </span>
    </button>
  </li>`;
};

const destacadoHTML = (p) => `
  <button class="destacado${contener(p.i) ? " contener" : ""}" type="button" data-p="${p.idx}">
    ${p.i ? `<img src="${esc(src(p.i))}" alt="" loading="lazy" width="640" height="853">` : ""}
    <span class="destacado-info">
      ${p.b ? `<span class="${selloClase(p.b)}">${esc(p.b.toLowerCase())}</span>` : ""}
      <h3>${esc(titulo(p.n))}</h3>
      ${p.p ? `<span class="precio">${esc(p.p)}</span>` : ""}
    </span>
  </button>`;

const seccionHTML = ([id, nombre], i) => {
  const items = porCategoria(id);
  if (!items.length) return "";
  const cabeza = capituloHTML(id, nombre, i + 1, items);
  if (id === "imperdibles") {
    return `<section class="seccion" id="${id}" aria-labelledby="${id}-t" data-seccion>${cabeza}<div class="seccion-cuerpo"><div class="carril-marco" data-carrusel-marco><div class="carril" data-carrusel aria-label="Imperdibles: desliza o usa las flechas">${items.map(destacadoHTML).join("")}</div><div class="carril-ctrl"><button class="carril-btn" type="button" data-car-prev aria-label="Ver anteriores">←</button><span class="carril-prog" aria-hidden="true"><i data-car-barra></i></span><button class="carril-btn" type="button" data-car-next aria-label="Ver siguientes">→</button></div></div></div></section>`;
  }
  const grupos = new Map();
  items.forEach((p) => {
    const k = SUBS[p.s] ? p.s : "otros";
    grupos.set(k, [...(grupos.get(k) || []), p]);
  });
  const claves = [...grupos.keys()].sort((a, b) => (ORDEN_SUBS.indexOf(a) + 1 || 99) - (ORDEN_SUBS.indexOf(b) + 1 || 99));
  const cuerpo = claves.map((k) => {
    const lista = `<ul class="lista">${grupos.get(k).map((p) => itemHTML(p)).join("")}</ul>`;
    return claves.length > 1 ? `<h3 class="sub">${esc(SUBS[k] || "Más")}</h3>${lista}` : lista;
  }).join("");
  return `<section class="seccion" id="${id}" aria-labelledby="${id}-t" data-seccion>${cabeza}<div class="seccion-cuerpo">${cuerpo}</div></section>`;
};

/* ── Pintar la carta ── */
$("[data-secciones]").innerHTML = CATEGORIAS.filter(([id]) => porCategoria(id).length).map(seccionHTML).join("");
montarCarruseles();
const franja = $("[data-franja]");
if (franja) franja.innerHTML = franjaHTML();

// Si se llega con #categoria (desde la página principal), saltar a esa sección ya construida.
// La página cambia de alto mientras cargan fuentes, imágenes y la portada fija, así que el salto
// se repite cada vez que el documento cambia de tamaño durante 3 s, salvo que la persona ya se haya movido.
(() => {
  const destino = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!destino) return;
  let movido = false;
  const alinear = () => { if (!movido) destino.scrollIntoView({ behavior: "instant", block: "start" }); };
  const parar = () => { movido = true; };
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((ev) => window.addEventListener(ev, parar, { once: true, passive: true }));
  const ro = new ResizeObserver(alinear);
  ro.observe(document.body);
  requestAnimationFrame(alinear);
  setTimeout(() => { ro.disconnect(); alinear(); }, 3000);
})();
const pista = $("[data-cats-pista]");
const luz = $("[data-cats-luz]");
pista.insertAdjacentHTML("beforeend", CATEGORIAS
  .filter(([id]) => porCategoria(id).length)
  .map(([id, nombre]) => `<a class="cat" href="#${id}" data-cat="${id}">${esc(nombre)} <small>${porCategoria(id).length}</small></a>`).join(""));

/* ── Categoría activa: la píldora dorada se desliza a la sección visible ── */
const cats = [...pista.querySelectorAll("[data-cat]")];
const activar = (id) => {
  const a = cats.find((c) => c.dataset.cat === id);
  if (!a) return;
  cats.forEach((c) => c.classList.toggle("is-on", c === a));
  cats.forEach((c) => (c === a ? c.setAttribute("aria-current", "true") : c.removeAttribute("aria-current")));
  luz.style.setProperty("--x", `${a.offsetLeft}px`);
  luz.style.setProperty("--w", `${a.offsetWidth}px`);
  const izq = a.offsetLeft - pista.clientWidth / 2 + a.offsetWidth / 2;
  pista.scrollTo({ left: izq, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};
// La activa es la última sección cuyo borde superior ya pasó bajo las barras fijas.
const secciones = [...document.querySelectorAll("[data-seccion]")];
let pendiente = false;
const seguir = () => {
  pendiente = false;
  const linea = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 140) + 4;
  let actual = secciones[0];
  secciones.forEach((sec) => { if (sec.getBoundingClientRect().top <= linea) actual = sec; });
  if (actual && !cats.find((c) => c.dataset.cat === actual.id)?.classList.contains("is-on")) activar(actual.id);
};
window.addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(seguir); } }, { passive: true });
activar(CATEGORIAS[0][0]);
window.addEventListener("resize", () => { const on = cats.find((c) => c.classList.contains("is-on")); if (on) activar(on.dataset.cat); }, { passive: true });
document.fonts?.ready.then(() => { const on = cats.find((c) => c.classList.contains("is-on")); if (on) activar(on.dataset.cat); }).catch(() => {});

/* ── Detalle de producto ── */
const detalle = montarDetalle({ porCategoria, subs: SUBS });
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-p]");
  if (!b) return;
  // Anterior/siguiente siguen el orden en que se ven los productos en esa sección.
  const seccion = b.closest("[data-seccion]");
  const orden = seccion ? [...new Set([...seccion.querySelectorAll(".seccion-cuerpo [data-p]")].map((x) => Number(x.dataset.p)))] : null;
  detalle.abrir(Number(b.dataset.p), seccion?.id || null, orden);
});

/* ── Búsqueda ── */
const buscador = $("[data-buscador]");
const q = $("[data-q]");
const res = $("[data-q-res]");
const estado = $("[data-q-estado]");
const normal = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const indice = PRODUCTOS.map((p, idx) => ({ ...p, idx, k: normal(`${p.n} ${p.d} ${p.s}`) }));
const buscar = () => {
  const t = normal(q.value.trim());
  if (t.length < 2) { res.innerHTML = ""; estado.textContent = "Escribe al menos dos letras."; return; }
  const hallados = indice.filter((p) => p.k.includes(t));
  const patron = new RegExp(q.value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  res.innerHTML = hallados.slice(0, 40).map((p) => itemHTML(p, patron)).join("");
  estado.textContent = hallados.length ? `${hallados.length} ${hallados.length === 1 ? "resultado" : "resultados"}` : `Nada con «${q.value.trim()}». Prueba con otra palabra.`;
};
q?.addEventListener("input", buscar);
$("[data-abrir-buscar]")?.addEventListener("click", () => { buscador.showModal(); q.focus(); buscar(); });
$("[data-cerrar-buscar]")?.addEventListener("click", () => buscador.close());
buscador?.addEventListener("click", (e) => {
  if (e.target === buscador) buscador.close();
  if (e.target.closest("[data-p]")) buscador.close();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !buscador.open && document.activeElement?.tagName !== "INPUT") { e.preventDefault(); buscador.showModal(); q.focus(); }
});
