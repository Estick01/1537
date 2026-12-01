/* 1537 · Carta: utilidades compartidas */
import { SB } from "./carta.js";

export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const src = (i) => (i.startsWith("SB:") ? SB + i.slice(3) : i);
export const contener = (i) => /\.png($|\?)/i.test(i) || i.includes("/licores/");
export const titulo = (n) => n.replace(/\s+/g, " ").trim();
export const selloClase = (b) => (b === "NUEVO" ? "sello nuevo" : b === "TOP VENTAS" ? "sello topventas" : "sello");
