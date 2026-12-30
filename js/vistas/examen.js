// Simulacros, examen oficial y supuestos prácticos.
import { MINUTOS, PARTE_1, PARTE_2, crearFicha, crearSimulacro, estadoFicha, supuestosPara } from "../motor.js";
import { datos, e, entregarExamen, escenaActual, quitar, salvar } from "../estado.js";
import { avisar, barra, boton, confirmar, el, enlace, icono, numero, pintar, plural, textoRico, volver } from "../ui.js";
import { empezar, enunciadoSupuesto, explicacion, listaRespuestas } from "./test.js";

const al = (l) => l[Math.floor(Math.random() * l.length)];
const nombreBloques = (s) => `Bloque ${s.bloques.map((b) => ["", "I", "II", "III", "IV"][b]).join(" y ")}`;

async function comenzar(examen) {
  if (e.examen && !(await confirmar("Ya tienes un examen a medias", `Si empiezas este, se descarta «${e.examen.titulo}» sin corregir.`, "Empezar el nuevo", "Volver"))) return;
  e.examen = { actual: 0, inicio: Date.now(), ...examen };
  salvar("examen");
  location.hash = "#examen";
}

export function verSimulacro() {
  const conBloque = (b) => comenzar((() => {
    const s = al(supuestosPara(datos.supuestos, b));
    return { tipo: "simulacro", titulo: "Simulacro", supuesto: s.id, fichas: crearSimulacro(datos.preguntas, s), fin: Date.now() + MINUTOS * 6e4 };
  })());
  const oficial = (sid) => comenzar({
    tipo: "oficial", titulo: "Examen oficial de 2025", supuesto: sid, fin: Date.now() + MINUTOS * 6e4,
    fichas: [
      ...datos.oficial.primera.map((id) => ({ id, parte: 1, orden: [0, 1, 2, 3], marcada: null })),
      ...datos.supuestos.find((s) => s.id === sid).preguntas.filter((p) => !p.reserva).slice(0, PARTE_2).map((p) => ({ id: p.id, parte: 2, orden: [0, 1, 2, 3], marcada: null })),
    ],
  });
  pintar(volver("#test", "Tipo test"), el("h1", {}, "Simulacro de examen"),
    el("p", {}, `Como el de verdad: ${PARTE_1} preguntas de todo el temario y un supuesto práctico de ${PARTE_2}, en ${MINUTOS} minutos. Cada fallo resta un tercio de un acierto y las que dejas en blanco no restan. Las soluciones salen al final.`),
    el("h2", {}, "Simulacro nuevo"),
    el("p", {}, "En el examen eliges el supuesto entre dos opciones. ¿Cuál quieres?"),
    el("div", { class: "acciones" }, boton("Bloques II y III", () => conBloque(3), "principal"), boton("Bloques II y IV", () => conBloque(4), "principal")),
    el("h2", {}, "Examen oficial de 2025"),
    el("p", {}, "Las preguntas del último examen de ingreso libre, en su orden, corregidas con la plantilla definitiva."),
    el("p", { class: "suave" }, datos.oficial.nota),
    el("div", { class: "acciones" }, boton("Con el supuesto de desarrollo", () => oficial("s01")), boton("Con el supuesto de sistemas", () => oficial("s02"))),
    e.resultado && el("p", {}, el("a", { href: "#resultado" }, `Ver el último resultado: ${e.resultado.titulo}`)));
}

export function verSupuestos() {
  const mejor = (s) => {
    const ps = s.preguntas.filter((p) => !p.reserva);
    return { vistas: ps.filter((p) => e.historial[p.id]).length, bien: ps.filter((p) => e.historial[p.id]?.caja > 0).length, total: ps.length };
  };
  pintar(el("h1", {}, "Supuestos prácticos"),
    el("p", {}, "Un caso y 20 preguntas sobre él, como la segunda parte del examen. Puedes hacerlos paso a paso, con la explicación al momento, o como en el examen, con las soluciones al final."),
    el("ul", { class: "casos" }, datos.supuestos.map((s) => {
      const m = mejor(s);
      return el("li", {}, el("h2", {}, s.titulo),
        el("p", { class: "suave" }, nombreBloques(s), s.origen === "oficial-2025" && el("span", { class: "sello" }, "Examen oficial 2025"), m.vistas > 0 && ` · ${m.bien} de ${m.total} bien la última vez`),
        el("p", {}, `${s.enunciado[0].replace(/`/g, "").slice(0, 170)}${s.enunciado[0].length > 170 ? "…" : ""}`),
        el("div", { class: "acciones" },
          boton("Paso a paso", async () => {
            if (e.sesion && !(await confirmar("Hay un test a medias", "Si empiezas el supuesto, se pierde. Lo ya respondido sigue contando.", "Empezar", "Volver"))) return;
            empezar(s.preguntas, s.titulo, { supuesto: s.id });
          }, "principal"),
          boton("Como en el examen", () => comenzar({ tipo: "supuesto", titulo: s.titulo, supuesto: s.id, fin: null, fichas: s.preguntas.filter((p) => !p.reserva).map((p) => crearFicha(p, 2)) }))));
    })));
}

/* ---------- examen en curso ---------- */
let reloj = null;
export function pararReloj() {
  clearInterval(reloj);
}
const tiempo = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export function verExamen() {
  const x = e.examen;
  if (!x) return void location.replace("#simulacro");
  const agotar = () => {
    pararReloj();
    if (e.examen !== x) return;
    entregarExamen();
    avisar("Se acabó el tiempo", "El examen se ha entregado solo.");
    location.replace("#resultado");
  };
  if (x.fin && Date.now() >= x.fin) return agotar();
  const f = x.fichas[x.actual];
  const p = datos.porId.get(f.id);
  const sup = datos.supuestos.find((s) => s.id === x.supuesto);
  const hechas = x.fichas.filter((q) => q.marcada !== null).length;
  const ir = (i) => {
    x.actual = i;
    salvar("examen");
    verExamen();
    window.scrollTo(0, 0);
  };
  const marcador = el("strong", { class: "reloj" }, x.fin ? tiempo(x.fin - Date.now()) : "");
  pararReloj();
  if (x.fin)
    reloj = setInterval(() => {
      const queda = x.fin - Date.now();
      marcador.textContent = tiempo(queda);
      marcador.classList.toggle("apura", queda < 10 * 6e4);
      if (queda <= 0) agotar();
    }, 500);
  const entregar = async () => {
    const blanco = x.fichas.length - hechas;
    if (!(await confirmar("¿Entregar?", blanco ? `Dejas ${plural(blanco, "pregunta", "preguntas")} en blanco.` : "Has respondido todas.", "Entregar", "Seguir"))) return;
    if (e.examen !== x) return;
    pararReloj();
    entregarExamen();
    location.replace("#resultado");
  };
  const dosPartes = x.fichas.some((q) => q.parte === 1) && x.fichas.some((q) => q.parte === 2);
  const casilla = (q, i) => el("button", { type: "button", class: q.marcada !== null ? "contestada" : "", "aria-current": i === x.actual ? "true" : null, "aria-label": `Pregunta ${i + 1}${q.marcada !== null ? ", contestada" : ", en blanco"}`, onclick: () => ir(i) }, String(i + 1));
  pintar(
    el("div", { class: "barra-test" }, el("a", { class: "cerrar", href: "#inicio", "aria-label": "Salir sin entregar" }, "✕"),
      barra(hechas / x.fichas.length, "Preguntas contestadas"), el("span", { class: "cuenta" }, `${x.actual + 1}/${x.fichas.length}`), marcador),
    f.parte === 2 && enunciadoSupuesto(sup, x.actual === x.fichas.findIndex((q) => q.parte === 2)),
    dosPartes && el("p", { class: "suave donde" }, f.parte === 1 ? "Primera parte" : "Segunda parte: supuesto práctico"),
    p.contexto && el("p", { class: "contexto" }, p.contexto),
    el("div", { class: "enunciado" }, textoRico(p.pregunta)),
    listaRespuestas(f, p, "examen", (i) => {
      f.marcada = f.marcada === i ? null : i; // pulsar otra vez la deja en blanco
      salvar("examen");
      const y = window.scrollY;
      verExamen();
      window.scrollTo(0, y);
      document.querySelector('.respuesta[aria-pressed="true"]')?.focus({ preventScroll: true });
    }),
    el("div", { class: "acciones pie" }, boton("Anterior", () => ir(x.actual - 1), "", { disabled: x.actual === 0 }),
      x.actual < x.fichas.length - 1 ? boton("Siguiente", () => ir(x.actual + 1), "principal") : boton("Entregar", entregar, "principal")),
    el("details", { class: "mapa" }, el("summary", {}, `Todas las preguntas (${hechas} contestadas)`), el("div", { class: "indice" }, x.fichas.map(casilla)),
      el("div", { class: "acciones" }, boton("Entregar ahora", entregar), boton("Descartar", async () => {
        if (await confirmar("¿Descartar el examen?", "Se borra sin corregir y no podrás recuperarlo.", "Descartar", "Volver")) {
          pararReloj();
          quitar("examen");
          location.hash = "#inicio";
        }
      }, "peligro"))));
}

export function verResultado() {
  const r = e.resultado;
  if (!r) return void location.replace("#simulacro");
  const caja = el("div");
  const filtro = el("div", { class: "pestanas" });
  const mostrar = (soloMal) => {
    filtro.replaceChildren(...[[true, "Falladas y en blanco"], [false, "Todas"]].map(([v, t]) => boton(t, () => mostrar(v), "", { "aria-pressed": String(v === soloMal) })));
    const l = r.fichas.map((f, i) => [f, i, datos.porId.get(f.id)]).filter(([f, , p]) => !soloMal || estadoFicha(f, p) !== "acierto");
    caja.replaceChildren(...(l.length ? l.map(([f, i, p]) => el("article", { class: "repaso" }, el("p", { class: "suave" }, `Pregunta ${i + 1}${f.marcada === null ? ", en blanco" : ""}`),
      p.contexto && el("p", { class: "contexto" }, p.contexto), el("div", { class: "enunciado" }, textoRico(p.pregunta)), listaRespuestas(f, p, "repaso", () => {}), explicacion(p))) : [el("p", {}, "Ninguna. ¡Todo bien!")]));
  };
  mostrar(true);
  pintar(
    el("section", { class: "estanque bajo" }, el("div", { class: "marco-escena", svg: escenaActual(r.aprobado ? { humor: "feliz" } : {}) })),
    el("h1", { class: "arriba" }, r.titulo),
    el("div", { class: "notas" }, r.partes.map((p) => el("div", {}, el("p", { class: "suave" }, r.partes.length > 1 ? (p.parte === 1 ? "Primera parte" : "Supuesto") : "Supuesto"),
      el("p", { class: "nota" }, numero.format(p.puntos), el("small", {}, ` de ${p.total}`)), barra(Math.max(0, p.puntos) / p.total, "Puntuación", p.puntos >= p.total / 2 ? "" : "floja"),
      el("p", { class: "suave" }, `${plural(p.acierto, "acierto", "aciertos")}, ${plural(p.fallo, "fallo", "fallos")}, ${p.blanco} en blanco`)))),
    el("p", {}, r.aprobado ? "Has llegado a la mitad de los puntos en todo. " : "Aquí la meta es llegar a la mitad de los puntos en cada parte. ", el("span", { class: "ganado" }, `+${r.premio.xp} XP `, icono("moneda"), ` +${r.premio.monedas}`)),
    r.partes.length > 1 && el("p", { class: "suave" }, "En la oposición, cada parte se puntúa de 0 a 50 y hacen falta 25. La Comisión decide qué puntuación directa equivale a ese 25, que nunca baja del 30 % del máximo (24 y 6 puntos)."),
    el("div", { class: "acciones" }, enlace("Inicio", "#inicio", "boton principal"), enlace(r.tipo === "supuesto" ? "Otro supuesto" : "Otro simulacro", r.tipo === "supuesto" ? "#supuestos" : "#simulacro")),
    el("h2", {}, "Corrección"), r.partes.some((p) => p.parte === 2) && enunciadoSupuesto(datos.supuestos.find((s) => s.id === r.supuesto), false), filtro, caja);
}
