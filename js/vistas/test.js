// Preguntas tipo test: elegir temas, responder y ver el resumen.
import { barajar, claveTema, crearFicha, elegirPonderadas, elegirRepaso, estadoFicha, estrellas, masFalladas, corregir, tocaRepasar, CAJA_DOMINADA } from "../motor.js";
import { datos, e, escenaActual, hoy, infoTema, quitar, responder, salvar, temas, terminarTest } from "../estado.js";
import { LETRAS, avisar, barra, boton, confirmar, el, enLinea, enlace, estrellasNodo, icono, numero, pintar, plural, textoRico, volver } from "../ui.js";

const DIFICULTADES = [["fácil", "Fácil"], ["media", "Media"], ["difícil", "Difícil"]];

/* ---------- piezas que comparten test, examen y repaso ---------- */

export function explicacion(p) {
  return el("div", { class: "explicacion" }, textoRico(p.explicacion),
    el("p", { class: "fuente" }, p.fuente, !p.verificada && p.origen === "nueva" && el("span", {}, " · Sin contrastar con la fuente")));
}

// modo: "practica" (se corrige al pulsar), "examen" (sin corregir) o "repaso" (ya corregida)
export function listaRespuestas(ficha, p, modo, alPulsar) {
  const corregida = modo === "repaso" || (modo === "practica" && ficha.marcada !== null);
  return el("ul", { class: "respuestas" }, ficha.orden.map((original, i) => {
    const esCorrecta = original === p.correcta - 1;
    const esMarcada = original === ficha.marcada;
    let clase = "respuesta";
    let marca = null;
    if (corregida && esCorrecta) {
      clase += " bien";
      marca = esMarcada ? "Bien" : "Era esta";
    } else if (corregida && esMarcada) {
      clase += " mal";
      marca = "Tu respuesta";
    }
    const r = p.respuestas[original];
    return el("li", {}, el("button", { type: "button", class: clase, disabled: corregida, "aria-pressed": modo === "examen" ? String(esMarcada) : null, onclick: () => alPulsar(original) },
      el("span", { class: "letra" }, LETRAS[i]),
      el("span", { class: "cuerpo" }, r.startsWith("```") ? el("code", { class: "bloque" }, r.replace(/^```\n?|\n?```$/g, "")) : enLinea(r),
        marca && el("span", { class: "marca" }, marca))));
  }));
}

export function enunciadoSupuesto(s, abierto) {
  return el("details", { class: "supuesto", open: abierto }, el("summary", {}, "Enunciado del supuesto"),
    s.enunciado.map((t) => textoRico(t)),
    s.imagen && el("a", { href: s.imagen.src, target: "_blank", rel: "noopener" }, el("img", { src: s.imagen.src, alt: s.imagen.alt, loading: "lazy" })));
}

/* ---------- pantalla de elección ---------- */

export function verTest() {
  const t = temas();
  const repasar = datos.preguntas.filter((p) => tocaRepasar(e.historial[p.id], hoy())).length;
  const falladas = datos.preguntas.filter((p) => e.historial[p.id]?.f > 0).length;
  pintar(
    el("h1", {}, "Preguntas tipo test"),
    el("p", { class: "suave" }, `${numero.format(datos.preguntas.length)} preguntas de los 34 temas.`),
    el("div", { class: "modos" },
      modo("#empezar/mezcla/10", "Mezcla", "Nuevas y, más a menudo, las que fallas"),
      modo(repasar ? "#empezar/repaso/15" : null, "Repaso de hoy", repasar ? plural(repasar, "pregunta te toca", "preguntas te tocan") : "Hoy no te toca ninguna"),
      modo(falladas ? "#empezar/falladas/15" : null, "Las que más fallas", falladas ? `Tienes ${numero.format(falladas)} en la lista` : "Todavía no hay ninguna"),
      modo("#medida", "A medida", "Eliges temas, dificultad y número"),
      modo("#simulacro", "Simulacro", "100 preguntas en 120 minutos")),
    datos.temario.bloques.map((b) => [
      el("h2", {}, `Bloque ${["", "I", "II", "III", "IV"][b.bloque]}. ${b.titulo}`),
      el("ul", { class: "temas" }, b.temas.map((x) => {
        const clave = claveTema({ bloque: b.bloque, tema: x.tema });
        const d = t.get(clave);
        return el("li", {}, el("a", { href: `#tema/${clave}` },
          el("span", { class: "num" }, String(x.tema)), el("span", { class: "nombre" }, x.corto, el("small", {}, plural(d?.total ?? 0, "pregunta", "preguntas"))), estrellasNodo(estrellas(d))));
      }))]));
}
const modo = (href, titulo, texto) => el(href ? "a" : "div", { href, class: `modo${href ? "" : " apagado"}` }, el("strong", {}, titulo), el("span", {}, texto));

export function verTema(clave) {
  const { bloque, tema } = infoTema(clave ?? "b0-t00");
  if (!tema) return void (location.hash = "#test");
  const d = temas().get(clave);
  const total = d.aciertos + d.fallos;
  pintar(
    volver("#test", "Temas"),
    el("h1", {}, `${tema.tema}. ${tema.corto}`),
    el("p", { class: "suave" }, tema.titulo),
    el("div", { class: "linea" }, estrellasNodo(estrellas(d)), el("span", {}, `${d.dominadas} de ${d.total} dominadas`)),
    barra(d.avance / d.total, "Dominio del tema"),
    el("p", { class: "suave" }, total ? `Has visto ${d.vistas} de ${d.total} y aciertas el ${Math.round((100 * d.aciertos) / total)} %.` : "Aún no has respondido ninguna de este tema."),
    el("div", { class: "acciones" },
      enlace("Test de 10", `#empezar/mezcla/10/${clave}`, "boton principal"), enlace("Test de 20", `#empezar/mezcla/20/${clave}`),
      enlace(`Todas (${d.total})`, `#empezar/todas/${d.total}/${clave}`), d.fallos > 0 && enlace("Solo las falladas", `#empezar/falladas/20/${clave}`)),
    el("p", { class: "suave" }, `Una pregunta queda dominada cuando la aciertas en ${CAJA_DOMINADA} días distintos.`));
}

export function verMedida() {
  const casillas = new Map();
  const cuenta = el("p", { role: "status" });
  const dif = DIFICULTADES.map(([v, t]) => [v, el("input", { type: "checkbox", checked: true, onchange: () => contar() }), t]);
  const cuantas = el("select", { id: "cuantas" }, [10, 20, 30, 50, 80].map((n) => el("option", { value: n, selected: n === 20 }, `${n} preguntas`)));
  const origen = el("select", { id: "origen", onchange: () => contar() }, [["", "Todas"], ["oficial-2025", "Solo del examen oficial de 2025"]].map(([v, t]) => el("option", { value: v }, t)));
  const elegidas = () => {
    const ds = dif.filter(([, c]) => c.checked).map(([v]) => v);
    return datos.preguntas.filter((p) => casillas.get(claveTema(p))?.checked && ds.includes(p.dificultad) && (!origen.value || p.origen === origen.value));
  };
  const contar = () => {
    const n = elegidas().length;
    cuenta.textContent = n ? `${plural(n, "pregunta disponible", "preguntas disponibles")}.` : "Con esta selección no hay preguntas.";
  };
  const bloques = datos.temario.bloques.map((b) => {
    const suyas = b.temas.map((t) => {
      const c = el("input", { type: "checkbox", onchange: () => actualizar() });
      casillas.set(claveTema({ bloque: b.bloque, tema: t.tema }), c);
      return [c, t];
    });
    const todo = el("input", { type: "checkbox", onchange: () => { suyas.forEach(([c]) => (c.checked = todo.checked)); contar(); } });
    const actualizar = () => {
      const n = suyas.filter(([c]) => c.checked).length;
      todo.checked = n === suyas.length;
      todo.indeterminate = n > 0 && n < suyas.length;
      contar();
    };
    return el("div", { class: "grupo" }, el("label", { class: "casilla fuerte" }, todo, el("span", {}, `Bloque ${["", "I", "II", "III", "IV"][b.bloque]}. ${b.titulo}`)),
      el("details", {}, el("summary", {}, "Elegir temas"), suyas.map(([c, t]) => el("label", { class: "casilla" }, c, el("span", {}, `${t.tema}. ${t.corto}`)))));
  });
  contar();
  pintar(volver("#test", "Tipo test"), el("h1", {}, "Test a medida"),
    el("form", { onsubmit: (ev) => {
      ev.preventDefault();
      const l = elegidas();
      if (!l.length) return avisar("Falta elegir", "Marca al menos un bloque o un tema, y una dificultad.");
      empezar(elegirPonderadas(l, e.historial, Number(cuantas.value), hoy()), "Test a medida");
    } },
    el("fieldset", {}, el("legend", {}, "Temas"), bloques),
    el("fieldset", {}, el("legend", {}, "Dificultad"), el("div", { class: "fila" }, dif.map(([, c, t]) => el("label", { class: "casilla" }, c, el("span", {}, t))))),
    el("div", { class: "fila campos" }, el("label", { for: "cuantas" }, "Cuántas", cuantas), el("label", { for: "origen" }, "De dónde", origen)),
    cuenta, el("div", { class: "acciones" }, el("button", { type: "submit", class: "principal" }, "Empezar"))));
}

/* ---------- empezar ---------- */

export function empezar(preguntas, titulo, extra = {}) {
  e.sesion = { titulo, fichas: preguntas.map((p) => crearFicha(p)), actual: 0, xp: 0, monedas: 0, ...extra };
  salvar("sesion");
  // replace: al ir atrás no se crea otro test
  location.replace("#sesion");
}

export async function lanzar(tipo, cuantas, clave) {
  if (e.sesion?.fichas.some((f) => f.marcada !== null) && !(await confirmar("Hay un test a medias", "Si empiezas otro, se pierde el que tenías. Lo ya respondido sigue contando.", "Empezar otro", "Seguir con el mío")))
    return location.replace("#sesion");
  const n = Math.min(100, Math.max(1, Number(cuantas) || 10));
  const lista = clave ? datos.preguntas.filter((p) => claveTema(p) === clave) : datos.preguntas;
  const nombre = clave ? infoTema(clave).tema?.corto : null;
  let r;
  if (tipo === "repaso") r = elegirRepaso(lista, e.historial, n, hoy());
  else if (tipo === "falladas") r = masFalladas(lista, e.historial, n);
  else if (tipo === "todas") r = barajar(lista).slice(0, n);
  else r = elegirPonderadas(lista, e.historial, n, hoy());
  if (!r.length) {
    avisar("Nada por aquí", "No hay preguntas de ese tipo ahora mismo.");
    return location.replace("#test");
  }
  empezar(r, nombre ?? { repaso: "Repaso de hoy", falladas: "Las que más fallas" }[tipo] ?? "Mezcla");
}

/* ---------- responder ---------- */

export function verSesion() {
  const s = e.sesion;
  if (!s) return void location.replace("#test");
  const f = s.fichas[s.actual];
  const p = datos.porId.get(f.id);
  const sup = s.supuesto && datos.supuestos.find((x) => x.id === s.supuesto);
  const hechas = s.fichas.filter((x) => x.marcada !== null).length;
  const respondida = f.marcada !== null;
  const ultima = s.actual === s.fichas.length - 1;
  const seguir = () => {
    if (ultima) return terminar();
    s.actual++;
    salvar("sesion");
    verSesion();
    window.scrollTo(0, 0);
  };
  const marcar = (i) => {
    if (f.marcada !== null) return;
    f.marcada = i;
    const premio = responder(p, estadoFicha(f, p) === "acierto");
    s.xp += premio.xp;
    s.monedas += premio.monedas;
    s.ultimo = premio;
    salvar("sesion");
    verSesion();
    document.getElementById("seguir")?.focus({ preventScroll: true });
    document.querySelector(".respuestas + .veredicto")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const bien = respondida && estadoFicha(f, p) === "acierto";
  const tema = infoTema(claveTema(p));
  pintar(
    el("div", { class: "barra-test" },
      el("button", { type: "button", class: "cerrar", "aria-label": "Dejar el test", onclick: () => dejar() }, "✕"),
      barra(hechas / s.fichas.length, "Avance del test"), el("span", { class: "cuenta" }, `${s.actual + 1}/${s.fichas.length}`)),
    sup && enunciadoSupuesto(sup, s.actual === 0 && !respondida),
    el("p", { class: "suave donde" }, `${["", "I", "II", "III", "IV"][p.bloque]}.${p.tema} ${tema.tema.corto}`, p.origen === "oficial-2025" && el("span", { class: "sello" }, "Examen 2025")),
    p.contexto && el("p", { class: "contexto" }, p.contexto),
    el("div", { class: "enunciado" }, textoRico(p.pregunta)),
    listaRespuestas(f, p, "practica", marcar),
    respondida && el("div", { class: `veredicto ${bien ? "bien" : "mal"}`, role: "status" },
      el("p", { class: "titular" }, bien ? (s.ultimo?.combo >= 3 ? `¡Bien! ${s.ultimo.combo} seguidas` : "¡Bien!") : "No era esa", s.ultimo && el("span", { class: "premio" }, `+${s.ultimo.xp} XP`, s.ultimo.monedas > 0 && [" ", icono("moneda"), `+${s.ultimo.monedas}`])),
      explicacion(p)),
    el("div", { class: "acciones pie" },
      respondida ? boton(ultima ? "Ver el resultado" : "Siguiente", seguir, "principal grande", { id: "seguir" })
        : boton(ultima ? "Terminar sin responder" : "Dejar en blanco", seguir)));
}

function dejar() {
  const s = e.sesion;
  if (!s.fichas.some((f) => f.marcada !== null)) {
    quitar("sesion");
    return void (location.hash = "#test");
  }
  confirmar("¿Dejar el test?", "Lo que has respondido ya cuenta. Puedes ver el resultado ahora o seguir más tarde desde el inicio.", "Ver el resultado", "Seguir más tarde").then((v) => {
    if (v) terminar();
    else if (v === false) location.hash = "#inicio";
  });
}

function terminar() {
  const s = e.sesion;
  const contestadas = s.fichas.filter((f) => f.marcada !== null);
  const r = corregir(s.fichas, datos.porId);
  const extra = contestadas.length ? terminarTest({ total: s.fichas.length, aciertos: r.acierto }) : 0;
  quitar("sesion");
  if (!contestadas.length) return void (location.hash = "#test");
  const malas = s.fichas.filter((f) => estadoFicha(f, datos.porId.get(f.id)) !== "acierto");
  pintar(
    el("section", { class: "estanque bajo" }, el("div", { class: "marco-escena", svg: escenaActual(r.acierto >= r.total / 2 ? { humor: "feliz" } : {}) })),
    el("h1", { class: "arriba" }, r.acierto === r.total ? "¡Pleno!" : `${r.acierto} de ${r.total}`),
    el("p", {}, `${s.titulo}: ${plural(r.acierto, "acierto", "aciertos")}, ${plural(r.fallo, "fallo", "fallos")} y ${r.blanco} en blanco. En el examen serían ${numero.format(r.puntos)} puntos de ${r.total}.`),
    el("p", { class: "ganado" }, `+${s.xp} XP `, icono("moneda"), ` +${s.monedas + extra}`),
    el("div", { class: "acciones" }, enlace("Otras 10", "#empezar/mezcla/10", "boton principal"), enlace("Inicio", "#inicio")),
    malas.length > 0 && [el("h2", {}, "Para repasar"), malas.map((f) => repasada(f))]);
  window.scrollTo(0, 0);
  document.getElementById("vista").focus({ preventScroll: true });
}
export function repasada(f, n) {
  const p = datos.porId.get(f.id);
  return el("article", { class: "repaso" }, n && el("p", { class: "suave" }, `Pregunta ${n}${f.marcada === null ? ", en blanco" : ""}`),
    el("div", { class: "enunciado" }, textoRico(p.pregunta)), listaRespuestas(f, p, "repaso", () => {}), explicacion(p));
}

// Teclado: A-D o 1-4 para responder. Intro ya actúa sobre el botón «Siguiente», que recibe el foco.
export function teclaTest(ev) {
  if (ev.metaKey || ev.ctrlKey || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || document.querySelector("dialog[open]")) return;
  const i = "abcd".indexOf(ev.key.toLowerCase()) >= 0 ? "abcd".indexOf(ev.key.toLowerCase()) : "1234".indexOf(ev.key);
  if (i >= 0 && ev.key.length === 1) document.querySelectorAll(".respuesta")[i]?.click();
}
