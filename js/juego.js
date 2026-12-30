// Reglas del juego, sin interfaz: monedas, niveles, racha, mascota, misiones y logros.

export const META_DIARIA = 10; // preguntas para que el día cuente en la racha
export const MAX_PROTECTORES = 2;
const HORAS_HASTA_VACIO = 72;

/* ---------- fechas ---------- */

// Número de día en hora local: restar dos días da los días que han pasado.
export const diaDe = (fecha = new Date()) =>
  Math.round(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) / 864e5);
export const fechaDe = (dia) => new Date(dia * 864e5).toISOString().slice(0, 10);

/* ---------- partida ---------- */

export function nuevaPartida(ahora = Date.now()) {
  return {
    v: 1,
    xp: 0,
    monedas: 30,
    nombre: "Bit",
    racha: { dias: 0, mejor: 0, ultimo: null, protectores: 1 },
    hoy: null,
    mascota: { saciedad: 60, desde: ahora },
    despensa: { guisantes: 2 },
    armario: [],
    puesto: {},
    logros: {},
    dias: {},
    cuenta: {
      respondidas: 0, aciertos: 0, tests: 0, perfectos: 0, simulacros: 0, aprobados: 0, supuestos: 0,
      comidas: 0, repasadas: 0, recuperadas: 0, combo: 0, misiones: 0, relampago: 0, madrugon: 0, noche: 0,
    },
    retos: {},
  };
}

// Completa una partida guardada por una versión anterior o importada.
export function normalizarPartida(p, ahora = Date.now()) {
  const base = nuevaPartida(ahora);
  if (!p || typeof p !== "object") return base;
  const r = { ...base, ...p };
  for (const k of ["racha", "mascota", "cuenta"]) r[k] = { ...base[k], ...(p[k] ?? {}) };
  for (const k of ["despensa", "puesto", "logros", "dias", "retos"])
    r[k] = p[k] && typeof p[k] === "object" && !Array.isArray(p[k]) ? p[k] : base[k];
  if (!Array.isArray(r.armario)) r.armario = [];
  for (const k of ["xp", "monedas"]) if (!Number.isFinite(r[k]) || r[k] < 0) r[k] = base[k];
  return r;
}

/* ---------- niveles ---------- */

export const xpDeNivel = (n) => 50 * n * (n - 1); // experiencia total para llegar al nivel n
export const nivelDe = (xp) => Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2);
export function progresoNivel(xp) {
  const nivel = nivelDe(xp);
  const desde = xpDeNivel(nivel);
  const hasta = xpDeNivel(nivel + 1);
  return { nivel, hecho: xp - desde, total: hasta - desde, parte: (xp - desde) / (hasta - desde) };
}
export const ETAPAS = [
  { id: "huevo", desde: 1, nombre: "Huevo" },
  { id: "patito", desde: 2, nombre: "Patito" },
  { id: "joven", desde: 7, nombre: "Pato joven" },
  { id: "pato", desde: 14, nombre: "Pato" },
];
export const etapaDe = (nivel) => ETAPAS.filter((e) => nivel >= e.desde).at(-1);

/* ---------- día y racha ---------- */

export function misionesDelDia(dia) {
  // Tres distintas, siempre las mismas para un mismo día.
  const elegidas = [];
  let s = (dia * 2654435761) % 4294967296;
  while (elegidas.length < 3) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const m = MISIONES[Math.floor((s / 4294967296) * MISIONES.length)];
    if (!elegidas.some((x) => x.tipo === m.tipo)) elegidas.push(m);
  }
  return elegidas.map((m) => ({ id: m.id, hecho: 0, cobrada: false }));
}

export const MISIONES = [
  { id: "aciertos15", tipo: "aciertos", meta: 15, texto: "Acierta 15 preguntas", premio: 20 },
  { id: "aciertos25", tipo: "aciertos", meta: 25, texto: "Acierta 25 preguntas", premio: 30 },
  { id: "combo5", tipo: "combo", meta: 5, texto: "Encadena 5 aciertos seguidos", premio: 15 },
  { id: "combo10", tipo: "combo", meta: 10, texto: "Encadena 10 aciertos seguidos", premio: 30 },
  { id: "temas3", tipo: "temas", meta: 3, texto: "Responde preguntas de 3 temas distintos", premio: 15 },
  { id: "temas6", tipo: "temas", meta: 6, texto: "Responde preguntas de 6 temas distintos", premio: 25 },
  { id: "repaso5", tipo: "repaso", meta: 5, texto: "Acierta 5 preguntas que ya habías fallado", premio: 25 },
  { id: "retos5", tipo: "retos", meta: 5, texto: "Supera 5 pruebas en los retos de código", premio: 20 },
  { id: "retos10", tipo: "retos", meta: 10, texto: "Supera 10 pruebas en los retos de código", premio: 30 },
  { id: "dificiles3", tipo: "dificiles", meta: 3, texto: "Acierta 3 preguntas difíciles", premio: 20 },
  { id: "comida1", tipo: "comida", meta: 1, texto: "Da de comer a tu mascota", premio: 10 },
];
export const misionPorId = (id) => MISIONES.find((m) => m.id === id);

// Prepara el día. Devuelve { perdida, protegida } si la racha ha cambiado por faltar.
export function abrirDia(partida, hoy) {
  const aviso = {};
  const r = partida.racha;
  if (r.ultimo !== null && r.dias > 0) {
    const faltan = hoy - r.ultimo - 1;
    if (faltan > 0) {
      if (faltan <= r.protectores) {
        r.protectores -= faltan;
        r.ultimo = hoy - 1;
        aviso.protegida = faltan;
      } else {
        aviso.perdida = r.dias;
        r.dias = 0;
      }
    }
  }
  if (partida.hoy?.dia !== hoy)
    partida.hoy = { dia: hoy, hechas: 0, temas: [], combo: 0, misiones: misionesDelDia(hoy) };
  return aviso;
}

function avanzarMision(partida, tipo, cantidad, absoluto = false) {
  for (const m of partida.hoy.misiones) {
    const def = misionPorId(m.id);
    if (!def || def.tipo !== tipo) continue;
    m.hecho = Math.min(def.meta, absoluto ? Math.max(m.hecho, cantidad) : m.hecho + cantidad);
  }
}

export function cobrarMision(partida, id) {
  const m = partida.hoy?.misiones.find((x) => x.id === id);
  const def = misionPorId(id);
  if (!m || !def || m.cobrada || m.hecho < def.meta) return 0;
  m.cobrada = true;
  partida.monedas += def.premio;
  partida.cuenta.misiones++;
  return def.premio;
}

function sumarActividad(partida, cantidad) {
  const { hoy, racha } = partida;
  const antes = hoy.hechas;
  hoy.hechas += cantidad;
  const clave = fechaDe(hoy.dia);
  partida.dias[clave] = (partida.dias[clave] ?? 0) + cantidad;
  if (antes >= META_DIARIA || hoy.hechas < META_DIARIA || racha.ultimo === hoy.dia) return null;
  racha.dias++;
  racha.ultimo = hoy.dia;
  racha.mejor = Math.max(racha.mejor, racha.dias);
  const premio = 10 + Math.min(racha.dias, 20);
  partida.monedas += premio;
  let protector = false;
  if (racha.dias % 7 === 0 && racha.protectores < MAX_PROTECTORES) {
    racha.protectores++;
    protector = true;
  }
  return { dias: racha.dias, premio, protector };
}

const XP = { "fácil": 8, media: 10, "difícil": 14 };

// Anota una respuesta de test. `previo` es la memoria de la pregunta antes de responder.
export function premiarRespuesta(partida, { acierto, dificultad, clave, previo }) {
  const { cuenta, hoy } = partida;
  const nivelAntes = nivelDe(partida.xp);
  const repetidaHoy = previo?.ult === hoy.dia && previo.caja > 0;
  let xp = acierto ? XP[dificultad] ?? 10 : 3; // fallar y leer la explicación también enseña
  let monedas = acierto ? 1 : 0;
  if (repetidaHoy) {
    xp = 1;
    monedas = 0;
  }
  cuenta.respondidas++;
  if (acierto) {
    cuenta.aciertos++;
    hoy.combo++;
    cuenta.combo = Math.max(cuenta.combo, hoy.combo);
    if (hoy.combo % 5 === 0 && !repetidaHoy) monedas += 3;
    avanzarMision(partida, "aciertos", 1);
    avanzarMision(partida, "combo", hoy.combo, true);
    if (dificultad === "difícil") avanzarMision(partida, "dificiles", 1);
    if (previo?.f > 0) {
      cuenta.repasadas++;
      if (previo.caja === 0) cuenta.recuperadas++;
      avanzarMision(partida, "repaso", 1);
    }
  } else hoy.combo = 0;
  if (clave && !hoy.temas.includes(clave)) {
    hoy.temas.push(clave);
    avanzarMision(partida, "temas", hoy.temas.length, true);
  }
  partida.xp += xp;
  partida.monedas += monedas;
  const racha = sumarActividad(partida, 1);
  return { xp, monedas, combo: hoy.combo, racha, nivel: subida(partida, nivelAntes) };
}

const subida = (partida, antes) => (nivelDe(partida.xp) > antes ? nivelDe(partida.xp) : null);

export function premiarTest(partida, { total, aciertos }) {
  if (!total) return 0;
  partida.cuenta.tests++;
  let premio = total >= 10 ? 5 : 2;
  if (aciertos === total && total >= 10) {
    partida.cuenta.perfectos++;
    premio += 15;
  }
  partida.monedas += premio;
  return premio;
}

// Las preguntas ya se han premiado una a una: aquí solo va el premio por terminar.
export function premiarExamen(partida, { tipo, aprobado }) {
  const nivelAntes = nivelDe(partida.xp);
  if (tipo === "supuesto") partida.cuenta.supuestos++;
  else partida.cuenta.simulacros++;
  if (aprobado && tipo !== "supuesto") partida.cuenta.aprobados++;
  const monedas = (tipo === "supuesto" ? 15 : 40) + (aprobado ? 20 : 0);
  const xp = tipo === "supuesto" ? 30 : 100;
  partida.monedas += monedas;
  partida.xp += xp;
  return { monedas, xp, nivel: subida(partida, nivelAntes) };
}

// Prueba de un reto. Solo la primera vez que se supera cada una da el premio completo.
export function premiarReto(partida, juego, idPrueba, superada, valor = 1) {
  const nivelAntes = nivelDe(partida.xp);
  const lista = (partida.retos[juego] ??= []);
  const nueva = superada && !lista.includes(idPrueba);
  if (nueva) lista.push(idPrueba);
  const xp = nueva ? 8 * valor : 2;
  const monedas = nueva ? 2 * valor : 0;
  partida.xp += xp;
  partida.monedas += monedas;
  if (superada) avanzarMision(partida, "retos", 1);
  return { xp, monedas, racha: sumarActividad(partida, valor), nivel: subida(partida, nivelAntes) };
}

/* ---------- mascota ---------- */

export const COMIDAS = [
  { id: "guisantes", nombre: "Guisantes", precio: 5, sacia: 15 },
  { id: "lechuga", nombre: "Lechuga", precio: 7, sacia: 22 },
  { id: "maiz", nombre: "Maíz", precio: 9, sacia: 30 },
  { id: "avena", nombre: "Copos de avena", precio: 12, sacia: 42 },
  { id: "sandia", nombre: "Sandía", precio: 18, sacia: 65 },
  { id: "tarta", nombre: "Tarta de algas", precio: 28, sacia: 100 },
];

export function saciedad(partida, ahora = Date.now()) {
  const horas = Math.max(0, (ahora - partida.mascota.desde) / 36e5);
  return Math.max(0, Math.min(100, partida.mascota.saciedad - (100 * horas) / HORAS_HASTA_VACIO));
}
export function humor(partida, ahora = Date.now()) {
  const s = saciedad(partida, ahora);
  if (s < 20) return "hambriento";
  return s >= 55 && partida.hoy?.hechas > 0 ? "feliz" : "tranquilo";
}
export function darDeComer(partida, id, ahora = Date.now()) {
  const c = COMIDAS.find((x) => x.id === id);
  if (!c || !(partida.despensa[id] > 0)) return false;
  const antes = saciedad(partida, ahora);
  if (antes >= 97) return false; // está llena: no se desperdicia comida
  partida.despensa[id]--;
  partida.mascota = { saciedad: Math.min(100, antes + c.sacia), desde: ahora };
  partida.cuenta.comidas++;
  avanzarMision(partida, "comida", 1);
  return true;
}

/* ---------- tienda ----------
   precio: se compra con monedas (nivel: a partir de cuál). logro: se regala al conseguirlo. */

export const ZONAS = [["cabeza", "Cabeza"], ["cara", "Cara"], ["cuello", "Cuello"], ["cuerpo", "Cuerpo"], ["fondo", "Lugar"]];
export const PRENDAS = [
  { id: "lazo", zona: "cabeza", nombre: "Lazo", precio: 25, nivel: 2 },
  { id: "gorra", zona: "cabeza", nombre: "Gorra", precio: 40, nivel: 2 },
  { id: "lana", zona: "cabeza", nombre: "Gorro de lana", precio: 60, nivel: 3 },
  { id: "auriculares", zona: "cabeza", nombre: "Auriculares", precio: 90, nivel: 5 },
  { id: "chef", zona: "cabeza", nombre: "Gorro de cocina", logro: "gourmet" },
  { id: "detective", zona: "cabeza", nombre: "Gorra de detective", logro: "cazafallos" },
  { id: "mago", zona: "cabeza", nombre: "Sombrero de mago", precio: 160, nivel: 9 },
  { id: "birrete", zona: "cabeza", nombre: "Birrete", logro: "aprobado" },
  { id: "corona", zona: "cabeza", nombre: "Corona", logro: "racha30" },
  { id: "gafas", zona: "cara", nombre: "Gafas de estudiar", precio: 35, nivel: 2 },
  { id: "sol", zona: "cara", nombre: "Gafas de sol", precio: 70, nivel: 4 },
  { id: "monoculo", zona: "cara", nombre: "Monóculo", precio: 120, nivel: 8 },
  { id: "pajarita", zona: "cuello", nombre: "Pajarita", precio: 30, nivel: 2 },
  { id: "bufanda", zona: "cuello", nombre: "Bufanda", logro: "racha7" },
  { id: "corbata", zona: "cuello", nombre: "Corbata", precio: 80, nivel: 6 },
  { id: "acreditacion", zona: "cuello", nombre: "Acreditación oficial", logro: "temario" },
  { id: "flotador", zona: "cuerpo", nombre: "Flotador", precio: 55, nivel: 3 },
  { id: "capa", zona: "cuerpo", nombre: "Capa", logro: "combo20" },
  { id: "sudadera", zona: "cuerpo", nombre: "Sudadera con código", logro: "sql20" },
  { id: "noche", zona: "fondo", nombre: "Noche estrellada", precio: 50, nivel: 3 },
  { id: "playa", zona: "fondo", nombre: "Playa", precio: 110, nivel: 6 },
  { id: "biblioteca", zona: "fondo", nombre: "Biblioteca", precio: 140, nivel: 8 },
  { id: "cpd", zona: "fondo", nombre: "Centro de datos", logro: "terminal50" },
];
export const PRECIO_PROTECTOR = 60;

export function comprar(partida, tipo, id) {
  if (tipo === "protector") {
    if (partida.racha.protectores >= MAX_PROTECTORES) return "Ya tienes el máximo de protectores.";
    if (partida.monedas < PRECIO_PROTECTOR) return "No te llegan las monedas.";
    partida.monedas -= PRECIO_PROTECTOR;
    partida.racha.protectores++;
    return null;
  }
  const cosa = (tipo === "comida" ? COMIDAS : PRENDAS).find((x) => x.id === id);
  if (!cosa || cosa.logro) return "Eso no se vende.";
  if (tipo === "prenda") {
    if (partida.armario.includes(id)) return "Ya la tienes.";
    if (nivelDe(partida.xp) < cosa.nivel) return `Se desbloquea en el nivel ${cosa.nivel}.`;
  }
  if (partida.monedas < cosa.precio) return "No te llegan las monedas.";
  partida.monedas -= cosa.precio;
  if (tipo === "comida") partida.despensa[id] = (partida.despensa[id] ?? 0) + 1;
  else partida.armario.push(id);
  return null;
}
export function ponerse(partida, id) {
  const p = PRENDAS.find((x) => x.id === id);
  if (!p || !partida.armario.includes(id)) return;
  if (partida.puesto[p.zona] === id) delete partida.puesto[p.zona];
  else partida.puesto[p.zona] = id;
}

/* ---------- logros ----------
   `valor` recibe la partida y un resumen { estrellas por tema, temas vistos } */

const c = (k) => (p) => p.cuenta[k];
const reto = (k) => (p) => p.retos[k]?.length ?? 0;
export const LOGROS = [
  { id: "primera", nombre: "¡Cua!", texto: "Responde tu primera pregunta", meta: 1, valor: c("respondidas") },
  { id: "nace", nombre: "Ha nacido", texto: "Haz que se abra el huevo", meta: 2, valor: (p) => nivelDe(p.xp) },
  { id: "r100", nombre: "Cien preguntas", texto: "Responde 100 preguntas", meta: 100, valor: c("respondidas") },
  { id: "r500", nombre: "Medio millar", texto: "Responde 500 preguntas", meta: 500, valor: c("respondidas") },
  { id: "r1000", nombre: "Cuatro cifras", texto: "Responde 1000 preguntas", meta: 1000, valor: c("respondidas") },
  { id: "r3000", nombre: "Sin freno", texto: "Responde 3000 preguntas", meta: 3000, valor: c("respondidas") },
  { id: "racha3", nombre: "Tres en raya", texto: "Llega a 3 días de racha", meta: 3, valor: (p) => p.racha.mejor },
  { id: "racha7", nombre: "Semana redonda", texto: "Llega a 7 días de racha", meta: 7, valor: (p) => p.racha.mejor },
  { id: "racha14", nombre: "Quincena", texto: "Llega a 14 días de racha", meta: 14, valor: (p) => p.racha.mejor },
  { id: "racha30", nombre: "Un mes entero", texto: "Llega a 30 días de racha", meta: 30, valor: (p) => p.racha.mejor },
  { id: "racha100", nombre: "Cien días", texto: "Llega a 100 días de racha", meta: 100, valor: (p) => p.racha.mejor },
  { id: "combo10", nombre: "Carrerilla", texto: "Encadena 10 aciertos en un día", meta: 10, valor: c("combo") },
  { id: "combo20", nombre: "A volar", texto: "Encadena 20 aciertos en un día", meta: 20, valor: c("combo") },
  { id: "perfecto", nombre: "Pleno", texto: "Acierta todas en un test de 10 o más", meta: 1, valor: c("perfectos") },
  { id: "perfecto10", nombre: "Diez plenos", texto: "Haz 10 tests sin fallos", meta: 10, valor: c("perfectos") },
  { id: "recuperadas25", nombre: "Segunda oportunidad", texto: "Acierta 25 preguntas que tenías falladas", meta: 25, valor: c("recuperadas") },
  { id: "recuperadas100", nombre: "Tropezar una vez", texto: "Acierta 100 preguntas que tenías falladas", meta: 100, valor: c("recuperadas") },
  { id: "simulacro", nombre: "Ensayo general", texto: "Termina un simulacro", meta: 1, valor: c("simulacros") },
  { id: "simulacro5", nombre: "Quinto ensayo", texto: "Termina 5 simulacros", meta: 5, valor: c("simulacros") },
  { id: "aprobado", nombre: "Con birrete", texto: "Llega al 50 % en las dos partes de un simulacro", meta: 1, valor: c("aprobados") },
  { id: "supuesto", nombre: "Caso resuelto", texto: "Termina un supuesto práctico", meta: 1, valor: c("supuestos") },
  { id: "supuesto5", nombre: "Caso por caso", texto: "Termina 5 supuestos prácticos", meta: 5, valor: c("supuestos") },
  { id: "temas34", nombre: "Vuelta al temario", texto: "Responde alguna pregunta de los 34 temas", meta: 34, valor: (p, r) => r.vistos },
  { id: "estrella", nombre: "Primera estrella", texto: "Consigue una estrella en un tema", meta: 1, valor: (p, r) => r.maxEstrellas },
  { id: "cinco", nombre: "Tema dominado", texto: "Consigue las 5 estrellas de un tema", meta: 5, valor: (p, r) => r.maxEstrellas },
  { id: "temario", nombre: "Todo el temario", texto: "Consigue 3 estrellas en los 34 temas", meta: 34, valor: (p, r) => r.conTres },
  { id: "sql20", nombre: "Consulta sin duda", texto: "Resuelve 20 ejercicios del taller de SQL", meta: 20, valor: reto("sql") },
  { id: "terminal50", nombre: "Pantalla negra", texto: "Supera 50 órdenes en la terminal", meta: 50, valor: reto("terminal") },
  { id: "ordena10", nombre: "Todo en orden", texto: "Ordena 10 fragmentos de código", meta: 10, valor: reto("ordena") },
  { id: "imprime20", nombre: "Lees como una máquina", texto: "Adivina la salida de 20 programas", meta: 20, valor: reto("imprime") },
  { id: "cazafallos", nombre: "Cazafallos", texto: "Encuentra 10 fallos en el código", meta: 10, valor: reto("caza") },
  { id: "relampago15", nombre: "Relámpago", texto: "Haz 15 puntos en un relámpago", meta: 15, valor: c("relampago") },
  { id: "gourmet", nombre: "Buen comer", texto: "Da de comer 25 veces a tu mascota", meta: 25, valor: c("comidas") },
  { id: "misiones20", nombre: "Misión cumplida", texto: "Cobra 20 misiones diarias", meta: 20, valor: c("misiones") },
  { id: "madrugon", nombre: "A quien madruga", texto: "Estudia antes de las 8 de la mañana", meta: 1, valor: c("madrugon") },
  { id: "noche", nombre: "Pato nocturno", texto: "Estudia después de las 11 de la noche", meta: 1, valor: c("noche") },
];

export function revisarLogros(partida, resumen, dia) {
  const nuevos = [];
  for (const l of LOGROS) {
    if (partida.logros[l.id] !== undefined || l.valor(partida, resumen) < l.meta) continue;
    partida.logros[l.id] = dia;
    partida.monedas += 15;
    const regalo = PRENDAS.find((p) => p.logro === l.id);
    if (regalo && !partida.armario.includes(regalo.id)) partida.armario.push(regalo.id);
    nuevos.push({ ...l, regalo });
  }
  return nuevos;
}

export function anotarHora(partida, hora) {
  if (hora >= 5 && hora < 8) partida.cuenta.madrugon = 1;
  if (hora >= 23) partida.cuenta.noche = 1;
}
