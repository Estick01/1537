/* 1537 · Reservas: datos del salón (coordenadas en % del plano 941 × 1672 en producción) */

export const WHATSAPP = "573135264166";
export const ZONAS = Object.freeze({ G: "Galeras", C: "Cocha", L: "Lajas" });
export const DIAS_ABIERTO = Object.freeze([3, 4, 5, 6]); // miércoles a sábado
export const HORAS = Object.freeze(["6:00", "6:30", "7:00", "7:30", "8:00", "8:30", "9:00", "9:30"]);
export const PERSONAS = Object.freeze({ min: 1, max: 15 });

// mueble: palco (sofás en U), redonda6, redonda3, cuadrada4. abre: hacia dónde mira la abertura del palco.
const crudo = [
  ["C-1", "Palco", 14.03, 23.33, "palco", "este"], ["C-2", "Palco", 14.35, 37.56, "palco", "este"],
  ["C-3", "Palco", 14.35, 50, "palco", "este"], ["C-4", "Palco", 14.03, 60.77, "palco", "este"],
  ["C-5", "Palco", 14.35, 70.16, "palco", "este"],
  ["G-1", "Palco", 38.47, 17.46, "palco", "sur"], ["G-2", "Palco", 60.79, 17.46, "palco", "sur"],
  ["G-3", "Palco", 83.85, 17.46, "palco", "sur"], ["G-4", "Palco", 86.72, 25.12, "palco", "oeste"],
  ["G-5", "Palco", 86.72, 31.76, "palco", "oeste"],
  ["C-8", "Mesa", 36.45, 32, "redonda6"], ["G-8", "Mesa", 50.9, 32, "redonda6"], ["G-7", "Mesa", 65.14, 32, "redonda6"],
  ["C-7", "Mesa", 36.45, 41.33, "redonda6"], ["G-9", "Mesa", 50.9, 41.33, "redonda6"], ["G-6", "Mesa", 65.14, 41.33, "redonda6"],
  ["C-6", "Mesa", 36.45, 50.84, "redonda6"], ["C-9", "Mesa", 50.9, 50.84, "redonda6"],
  ["L-1", "Mesa", 34.96, 61.48, "cuadrada4"], ["L-2", "Mesa", 52.18, 61.48, "cuadrada4"],
  ["L-7", "Mesa", 29.86, 68.36, "redonda3"], ["PL-1", "Palco", 48.46, 70.4, "palco", "sur"],
  ["L-6", "Mesa", 45.7, 77.57, "redonda6"], ["L-3", "Mesa", 68.33, 77.57, "redonda6"],
  ["L-5", "Mesa", 35.6, 84.87, "redonda3"], ["L-4", "Mesa", 68.33, 85.17, "redonda6"],
];

export const LUGARES = Object.freeze(crudo.map(([id, tipo, x, y, mueble, abre = null]) => Object.freeze({
  id, tipo, x, y, mueble, abre, zona: id.startsWith("PL") ? "L" : id[0],
})));

// CONCEPTO: disponibilidad simulada y estable por noche + hora + lugar (~30 % reservado).
// En producción se reemplaza por la consulta al sistema de reservas.
const hash = (txt) => [...txt].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
export const ocupado = (id, e) => Boolean(e.fecha && e.hora) && hash(`${e.fecha.toDateString()}|${e.hora}|${id}`) % 100 < 30;
