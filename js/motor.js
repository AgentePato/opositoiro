// Lógica de los tests, sin interfaz: elegir preguntas, barajar y corregir.
// No toca el DOM, así que se prueba con `node --test`.

export const PARTE_1 = 80;
export const PARTE_2 = 20;
export const MINUTOS = 120;
// Días hasta volver a ver una pregunta según su caja (sistema Leitner).
export const ESPERA = [0, 1, 3, 7, 16, 35];
export const CAJA_DOMINADA = 3;

export function barajar(lista, azar = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export const claveTema = (p) => `b${p.bloque}-t${String(p.tema).padStart(2, "0")}`;

/* ---------- memoria de cada pregunta ----------
   historial[id] = { a: aciertos, f: fallos, caja: 0 a 5, prox: día en que toca, ult: último día } */

export function anotar(historial, id, acierto, hoy) {
  const h = historial[id] ?? { a: 0, f: 0, caja: 0, prox: hoy, ult: null };
  if (acierto) {
    h.a++;
    // Acertarla dos veces el mismo día no demuestra que se recuerde: no sube otra caja.
    if (h.ult !== hoy || h.caja === 0) h.caja = Math.min(h.caja + 1, ESPERA.length - 1);
  } else {
    h.f++;
    h.caja = 0;
  }
  h.prox = hoy + ESPERA[h.caja];
  h.ult = hoy;
  historial[id] = h;
  return h;
}

export const tocaRepasar = (h, hoy) => !!h && h.prox <= hoy;
export const pendiente = (h) => !!h && h.f > 0 && h.caja < 2;

// Cuanto mayor es el peso, más sale la pregunta: las que fallas, varias veces más.
export function peso(h, hoy) {
  if (!h) return 3;
  const tasa = h.f / (h.a + h.f);
  let p = 1 + 6 * tasa + Math.min(h.f, 5);
  if (tocaRepasar(h, hoy)) p *= 2;
  else if (h.caja >= CAJA_DOMINADA) p *= 0.15;
  else p *= 0.5;
  return p;
}

// Muestreo ponderado sin repetición (Efraimidis y Spirakis).
export function elegirPonderadas(preguntas, historial, cuantas, hoy, azar = Math.random) {
  return preguntas
    .map((p) => ({ p, k: Math.pow(azar() || 1e-9, 1 / peso(historial[p.id], hoy)) }))
    .sort((x, y) => y.k - x.k)
    .slice(0, cuantas)
    .map((x) => x.p);
}

// Las que tocan hoy, empezando por las que más se fallan.
export function elegirRepaso(preguntas, historial, cuantas, hoy) {
  return preguntas
    .filter((p) => tocaRepasar(historial[p.id], hoy))
    .sort((x, y) => peso(historial[y.id], hoy) - peso(historial[x.id], hoy))
    .slice(0, cuantas);
}

export function masFalladas(preguntas, historial, cuantas) {
  const tasa = (h) => h.f / (h.a + h.f);
  return preguntas
    .filter((p) => historial[p.id]?.f > 0)
    .sort((x, y) => {
      const a = historial[x.id];
      const b = historial[y.id];
      return b.f * tasa(b) - a.f * tasa(a) || b.f - a.f;
    })
    .slice(0, cuantas);
}

// Reparte la selección entre los temas para que ninguno acapare el examen.
export function elegirRepartidas(preguntas, cuantas, azar = Math.random) {
  const porTema = new Map();
  for (const p of barajar(preguntas, azar)) {
    const k = claveTema(p);
    if (!porTema.has(k)) porTema.set(k, []);
    porTema.get(k).push(p);
  }
  const elegidas = [];
  let montones = [...porTema.values()];
  while (elegidas.length < cuantas && montones.length) {
    for (const monton of barajar(montones, azar)) {
      if (elegidas.length === cuantas) break;
      elegidas.push(monton.pop());
    }
    montones = montones.filter((m) => m.length);
  }
  return barajar(elegidas, azar);
}

/* ---------- fichas y exámenes ---------- */

// Una "ficha" es una pregunta colocada en un test: el orden de sus respuestas
// (índices de 0 a 3 del original) y cuál se ha marcado.
export function crearFicha(pregunta, parte = 1, azar = Math.random) {
  return { id: pregunta.id, parte, orden: barajar([0, 1, 2, 3], azar), marcada: null };
}

export const supuestosPara = (supuestos, bloque) =>
  supuestos.filter((s) => s.bloques.every((b) => b === 2 || b === bloque));

export function crearSimulacro(preguntas, supuesto, azar = Math.random) {
  return [
    ...elegirRepartidas(preguntas, PARTE_1, azar).map((p) => crearFicha(p, 1, azar)),
    ...supuesto.preguntas.filter((p) => !p.reserva).slice(0, PARTE_2).map((p) => crearFicha(p, 2, azar)),
  ];
}

export function estadoFicha(ficha, pregunta) {
  if (ficha.marcada === null) return "blanco";
  return ficha.marcada === pregunta.correcta - 1 ? "acierto" : "fallo";
}

// Cada fallo descuenta un tercio de acierto; en blanco no descuenta.
export const puntuar = (aciertos, fallos) => aciertos - fallos / 3;

export function corregir(fichas, porId) {
  const r = { total: fichas.length, acierto: 0, fallo: 0, blanco: 0 };
  for (const f of fichas) r[estadoFicha(f, porId.get(f.id))]++;
  r.puntos = puntuar(r.acierto, r.fallo);
  return r;
}

export function estadisticas(preguntas, historial) {
  const temas = new Map();
  for (const p of preguntas) {
    const k = claveTema(p);
    const t = temas.get(k) ?? { total: 0, vistas: 0, aciertos: 0, fallos: 0, dominadas: 0, avance: 0 };
    t.total++;
    const h = historial[p.id];
    if (h) {
      t.vistas++;
      t.aciertos += h.a;
      t.fallos += h.f;
      t.avance += Math.min(h.caja, CAJA_DOMINADA) / CAJA_DOMINADA;
      if (h.caja >= CAJA_DOMINADA) t.dominadas++;
    }
    temas.set(k, t);
  }
  return temas;
}

// De 0 a 5 estrellas según lo dominado del tema.
export const estrellas = (t) => (t && t.total ? Math.floor((5 * t.avance) / t.total + 1e-9) : 0);
