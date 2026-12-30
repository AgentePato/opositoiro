// Piezas de interfaz comunes a todas las pantallas.
export const vista = document.getElementById("vista");
export const LETRAS = "ABCD";
export const numero = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
export const plural = (n, uno, varios) => `${numero.format(n)} ${n === 1 ? uno : varios}`;

export function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) nodo.addEventListener(k.slice(2), v);
    else if (k === "svg") nodo.innerHTML = v; // solo dibujos propios, nunca texto de preguntas
    else nodo.setAttribute(k, v === true ? "" : v);
  }
  nodo.append(...hijos.flat(Infinity).filter((h) => h !== null && h !== undefined && h !== false));
  return nodo;
}

const TRAZOS = {
  inicio: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  test: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  supuestos: '<path d="M4 7h16v13H4zM9 7V4h6v3M4 12h16M12 11v3"/>',
  retos: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
  progreso: '<path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/>',
  llama: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3 0-6 2-10z" fill="currentColor"/>',
  moneda: '<circle cx="12" cy="12" r="8.5" fill="currentColor"/><circle cx="12" cy="12" r="4.5" stroke="#fff" stroke-width="1.8"/>',
  escudo: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" fill="currentColor"/>',
  estrella: '<path d="M12 3l2.7 5.8 6.3.7-4.7 4.2 1.3 6.3-5.6-3.2L6.4 20l1.3-6.3L3 9.5l6.3-.7z" fill="currentColor"/>',
  candado: '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
};
export const icono = (id) =>
  el("span", { class: `icono i-${id}`, "aria-hidden": "true", svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TRAZOS[id].replace(/(\.\d)00/g, "$1")}</svg>` });

// Convierte `código` y bloques ``` en nodos. El resto entra como texto,
// así que una pregunta puede contener etiquetas HTML sin riesgo.
export const enLinea = (texto) => texto.split(/`([^`]+)`/).map((t, i) => (i % 2 ? el("code", {}, t) : t));
export function textoRico(texto) {
  return texto.split(/```(?:\w*\n)?([\s\S]*?)```/).flatMap((t, i) => {
    if (i % 2) return [bloqueCodigo(t.replace(/\n$/, ""))];
    if (!t.trim()) return [];
    const lineas = t.trim().split("\n");
    if (lineas.every((l) => l.startsWith("- "))) return [el("ul", {}, lineas.map((l) => el("li", {}, enLinea(l.slice(2)))))];
    return [el("p", {}, enLinea(t.trim()))];
  });
}
export const bloqueCodigo = (t) => el("pre", { tabindex: "0" }, el("code", {}, t));

export function pintar(...nodos) {
  vista.replaceChildren(...nodos.flat(Infinity).filter(Boolean));
}
export const boton = (texto, alPulsar, clase = "", extra = {}) => el("button", { type: "button", class: clase, onclick: alPulsar, ...extra }, texto);
export const enlace = (texto, href, clase = "boton") => el("a", { href, class: clase }, texto);
export const volver = (href, texto) => el("a", { class: "volver", href }, `‹ ${texto}`);

export function barra(parte, etiqueta, clase = "") {
  const pc = Math.round(100 * Math.max(0, Math.min(1, parte)));
  const relleno = el("span");
  relleno.style.width = `${pc}%`;
  return el("div", { class: `barra ${clase}`, role: "progressbar", "aria-label": etiqueta, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pc }, relleno);
}
// Lo dominado de un tema, en tanto por ciento.
export function dominio(t) {
  const pc = t?.total ? Math.floor((100 * t.avance) / t.total + 1e-9) : 0;
  return el("span", { class: "dominio" }, barra(pc / 100, "Dominio del tema"), el("span", {}, `${pc} %`));
}

/* ---------- avisos ---------- */
const avisos = el("div", { class: "avisos", role: "status", "aria-live": "polite" });
document.body.append(avisos);
export function avisar(titulo, texto, dibujo) {
  const n = el("div", { class: "aviso-flotante" }, dibujo, el("div", {}, el("strong", {}, titulo), texto && el("span", {}, texto)));
  n.addEventListener("click", () => n.remove());
  avisos.append(n);
  while (avisos.children.length > 2) avisos.firstChild.remove();
  setTimeout(() => n.remove(), 3200);
}

export function dialogo({ titulo, cuerpo, acciones }) {
  return new Promise((resolver) => {
    const d = el("dialog", { "aria-labelledby": "titulo-dialogo" });
    const cerrar = (v) => {
      d.close();
      d.remove();
      resolver(v);
    };
    d.append(el("h2", { id: "titulo-dialogo" }, titulo), ...[cuerpo].flat().filter(Boolean),
      el("div", { class: "acciones" }, acciones.map(([texto, valor, clase]) => boton(texto, () => cerrar(valor), clase))));
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      cerrar(null);
    });
    document.body.append(d);
    d.showModal();
  });
}
export const confirmar = (titulo, texto, si, no = "Cancelar") =>
  dialogo({ titulo, cuerpo: el("p", {}, texto), acciones: [[no, false, ""], [si, true, "principal"]] });
