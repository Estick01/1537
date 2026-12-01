/* 1537 · Carta: capítulos de categoría (color, nombre gigante, producto estrella) y franja de platos */
import { PRODUCTOS } from "./carta.js";
import { esc, src, contener, titulo } from "./util.js";

// Cada categoría abre con su color y su producto estrella. Colores de la casa, ninguno violeta.
export const CAPITULOS = Object.freeze({
  imperdibles: { color: "#d1a75a", tinta: "#0c0b0a", estrella: "PICADA GALERAS", frase: "Lo que más se pide en la casa" },
  cocteles: { color: "#c9741f", tinta: "#0c0b0a", estrella: "SOL DE LOS PASTOS", frase: "De autor, clásicos y para compartir" },
  licores: { color: "#4a1018", tinta: "#f1e8d6", estrella: "THE MACALLAN 12 AÑOS", frase: "Por botella o por shot" },
  bebidas: { color: "#1f4a3a", tinta: "#f1e8d6", estrella: "SODA DE LYCHEES", frase: "Sodas, cervezas y para seguir la noche" },
  comida: { color: "#a8361f", tinta: "#f1e8d6", estrella: "LOMO 1537", frase: "Papa nativa, uvilla y fuego" },
  promociones: { color: "#e9c47e", tinta: "#0c0b0a", estrella: "1 BOTELLA LEÓN DORMIDO + PICADA", frase: "Para la mesa entera" },
});

const buscarIdx = (nombre) => PRODUCTOS.findIndex((p) => p.n.trim() === nombre);

/**
 * @param {string} id categoría
 * @param {string} nombre nombre visible
 * @param {number} n posición (1, 2, …)
 * @param {Array} items productos de la categoría ya ordenados
 */
export function capituloHTML(id, nombre, n, items) {
  const cap = CAPITULOS[id];
  if (!cap) return "";
  let idx = buscarIdx(cap.estrella);
  if (idx < 0 || !items.some((p) => p.idx === idx)) idx = items.find((p) => p.i)?.idx ?? -1;
  const p = idx >= 0 ? PRODUCTOS[idx] : null;
  const recorte = p && contener(p.i);
  const estrella = p ? `
    <button class="cap-estrella${recorte ? " recorte" : ""}" type="button" data-p="${idx}" aria-label="Ver ${esc(titulo(p.n))}">
      <span class="cap-objeto" data-objeto><img src="${esc(src(p.i))}" alt="" loading="lazy" width="600" height="600"></span>
      <span class="cap-ficha"><span class="cap-ficha-n">${esc(titulo(p.n))}</span>${p.p ? `<span class="cap-ficha-p">${esc(p.p)}</span>` : ""}</span>
    </button>` : "";
  const nombres = items.slice(0, 14).map((x) => `<span>${esc(titulo(x.n))}</span><i>✦</i>`).join("");
  return `
  <header class="capitulo" style="--c:${cap.color};--t:${cap.tinta}" data-capitulo>
    <div class="cap-grid">
      <div class="cap-texto">
        <span class="cap-num">Capítulo ${String(n).padStart(2, "0")}</span>
        <h2 id="${id}-t" class="cap-titulo" data-cap-titulo>${esc(nombre)}</h2>
        <p class="cap-frase">${esc(cap.frase)} · <em>${items.length} en la carta</em></p>
      </div>
      ${estrella}
    </div>
    <div class="cap-franja" aria-hidden="true"><div class="cap-franja-pista" data-cap-franja>${nombres}${nombres}</div></div>
  </header>`;
}

/** Dos filas de platos y cócteles con foto redonda que corren en sentidos opuestos. */
export function franjaHTML() {
  const conFoto = (cat) => PRODUCTOS.filter((p) => p.c.includes(cat) && p.i && !contener(p.i)).slice(0, 10);
  const fila = (lista) => lista.map((p) => `<span class="pl"><img src="${esc(src(p.i))}" alt="" loading="lazy" width="96" height="96"><b>${esc(titulo(p.n))}</b></span>`).join("");
  const comida = fila(conFoto("comida"));
  const cocteles = fila(conFoto("cocteles"));
  return `
    <div class="fr fr-a"><div class="fr-pista">${comida}${comida}</div></div>
    <div class="fr fr-b"><div class="fr-pista">${cocteles}${cocteles}</div></div>`;
}
