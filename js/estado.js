// Estado de la aplicación: datos cargados, partida guardada y reparto de premios.
import { borrar, cargar, guardar, leer } from "./datos.js";
import { anotar, claveTema, estadisticas, estrellas, estadoFicha, corregir } from "./motor.js";
import * as J from "./juego.js";
import { avisar, dialogo, el, icono } from "./ui.js";
import { escena } from "./mascota.js";

export const datos = { temario: null, preguntas: [], supuestos: [], oficial: null, porId: new Map() };
export const e = {}; // partida, historial, sesion, examen, resultado
let avisoGuardado = false;
let alGuardar = () => {};
export const escuchar = (f) => (alGuardar = f); // avisa a la nube de que hay algo que subir

function leerEstado() {
  e.partida = J.normalizarPartida(leer("partida", null));
  e.historial = leer("historial", {}) ?? {};
  e.sesion = leer("sesion", null);
  e.examen = leer("examen", null);
  e.resultado = leer("resultado", null);
}
export async function iniciar() {
  Object.assign(datos, await cargar());
  for (const p of datos.preguntas) datos.porId.set(p.id, p);
  for (const s of datos.supuestos) for (const p of s.preguntas) datos.porId.set(p.id, p);
  leerEstado();
  // Un test guardado puede citar una pregunta que ya no existe.
  const entero = (x) => x?.fichas?.every((f) => datos.porId.has(f.id));
  for (const k of ["sesion", "examen", "resultado"]) if (e[k] && !entero(e[k])) quitar(k);
  window.addEventListener("storage", leerEstado); // otra pestaña ha guardado
}

export function salvar(...claves) {
  for (const k of claves)
    if (!guardar(k, e[k]) && !avisoGuardado) {
      avisoGuardado = true;
      avisar("No se puede guardar", "El navegador no deja guardar tu progreso. ¿Estás en modo privado?");
    }
  if (claves.includes("partida") || claves.includes("historial")) alGuardar();
}
// Cambia el progreso entero por el de la cuenta.
export function ponerProgreso(partida, historial) {
  e.partida = J.normalizarPartida(partida);
  e.historial = historial;
  guardar("partida", e.partida);
  guardar("historial", historial);
}
// Lo que hay ahora sustituye a lo de la cuenta en vez de unirse a ello.
export function empezarVida() {
  guardar("vida", Date.now());
  alGuardar();
}
export function quitar(clave) {
  e[clave] = null;
  borrar(clave);
}
export const hoy = () => J.diaDe();
export const nivel = () => J.nivelDe(e.partida.xp);
export const temas = () => estadisticas(datos.preguntas, e.historial);
export const infoTema = (clave) => {
  const [b, t] = clave.slice(1).split("-t").map(Number);
  const bloque = datos.temario.bloques.find((x) => x.bloque === b);
  return { bloque, tema: bloque?.temas.find((x) => x.tema === t) };
};

export function abrirDia() {
  const antes = e.partida.hoy?.dia;
  const a = J.abrirDia(e.partida, hoy());
  if (a.protegida) avisar("Racha a salvo", `Has gastado ${a.protegida === 1 ? "un protector" : `${a.protegida} protectores`}.`, icono("escudo"));
  if (a.perdida) avisar("La racha vuelve a empezar", `Habías llegado a ${a.perdida} ${a.perdida === 1 ? "día" : "días"}. Tu récord se queda.`, icono("llama"));
  if (antes !== e.partida.hoy.dia || a.protegida || a.perdida) salvar("partida");
}

function resumenLogros() {
  const t = temas();
  const est = [...t.values()].map(estrellas);
  return {
    vistos: [...t.values()].filter((x) => x.vistas > 0).length,
    maxEstrellas: Math.max(0, ...est),
    conTres: est.filter((n) => n >= 3).length,
  };
}

export const escenaActual = (extra = {}) => {
  const p = e.partida;
  const pr = J.progresoNivel(p.xp);
  const etapa = J.etapaDe(pr.nivel).id;
  return escena({
    etapa, humor: J.humor(p), puesto: p.puesto, grietas: pr.parte,
    titulo: etapa === "huevo" ? "Un huevo que flota en el estanque" : "Tu mascota, un pato, flotando", ...extra,
  });
};

function celebrar({ racha, nivel: n }) {
  if (racha) avisar(`¡${racha.dias} ${racha.dias === 1 ? "día" : "días"} de racha!`, `+${racha.premio} monedas${racha.protector ? " y un protector" : ""}`, icono("llama"));
  if (n) {
    const etapa = J.ETAPAS.find((x) => x.desde === n);
    if (etapa)
      dialogo({
        titulo: etapa.id === "patito" ? "¡Se ha abierto el huevo!" : `¡Ahora es un ${etapa.nombre.toLowerCase()}!`,
        cuerpo: [el("div", { class: "escena-dialogo", svg: escenaActual({ humor: "feliz" }) }), el("p", {}, `Has llegado al nivel ${n}.`)],
        acciones: [["Seguir", true, "principal"]],
      });
    else avisar(`Nivel ${n}`, "Mira si hay ropa nueva en la tienda.", icono("estrella"));
  }
  J.anotarHora(e.partida, new Date().getHours());
  for (const l of J.revisarLogros(e.partida, resumenLogros(), hoy()))
    avisar(`Logro: ${l.nombre}`, `+15 monedas${l.regalo ? ` y ${l.regalo.nombre.toLowerCase()}` : ""}`, icono("estrella"));
}

// Punto único por el que pasa toda respuesta de test: memoria, premios y logros.
export function responder(pregunta, acierto) {
  abrirDia();
  const previo = e.historial[pregunta.id] ? { ...e.historial[pregunta.id] } : null;
  anotar(e.historial, pregunta.id, acierto, hoy());
  const premio = J.premiarRespuesta(e.partida, { acierto, dificultad: pregunta.dificultad, clave: claveTema(pregunta), previo });
  celebrar(premio);
  salvar("historial", "partida");
  return premio;
}
export function superarReto(juego, id, superada, valor) {
  abrirDia();
  const premio = J.premiarReto(e.partida, juego, id, superada, valor);
  celebrar(premio);
  salvar("partida");
  return premio;
}
export function terminarTest(resumen) {
  const premio = J.premiarTest(e.partida, resumen);
  celebrar({});
  salvar("partida");
  return premio;
}
export function revisar() {
  celebrar({});
  salvar("partida");
}

// Corrige el examen en curso, reparte premios y guarda el resultado.
export function entregarExamen() {
  const x = e.examen;
  const partes = [1, 2].map((n) => x.fichas.filter((f) => f.parte === n)).filter((l) => l.length)
    .map((l) => ({ parte: l[0].parte, ...corregir(l, datos.porId) }));
  const aprobado = partes.every((p) => p.puntos >= p.total / 2);
  quitar("examen"); // antes de premiar, para que no se pueda entregar dos veces
  for (const f of x.fichas) {
    const p = datos.porId.get(f.id);
    const estado = estadoFicha(f, p);
    if (estado !== "blanco") {
      abrirDia();
      const previo = e.historial[p.id] ? { ...e.historial[p.id] } : null;
      anotar(e.historial, p.id, estado === "acierto", hoy());
      celebrar(J.premiarRespuesta(e.partida, { acierto: estado === "acierto", dificultad: p.dificultad, clave: claveTema(p), previo }));
    }
  }
  const premio = J.premiarExamen(e.partida, { tipo: x.tipo, aprobado });
  celebrar(premio);
  e.resultado = { tipo: x.tipo, titulo: x.titulo, supuesto: x.supuesto, fichas: x.fichas, partes, aprobado, premio, dia: hoy(), minutos: Math.round((Math.min(Date.now(), x.fin ?? Infinity) - x.inicio) / 6e4) };
  salvar("resultado", "historial", "partida");
}

