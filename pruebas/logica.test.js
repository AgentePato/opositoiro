import test from "node:test";
import assert from "node:assert/strict";
import * as M from "../js/motor.js";
import * as J from "../js/juego.js";
import { GENERADORES, ipNumero, mascara } from "../js/generadores.js";

function azarFijo(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const banco = Array.from({ length: 340 }, (_, i) => ({
  id: `q${i}`, bloque: 1 + (i % 4), tema: 1 + (i % 7), correcta: 1 + (i % 4), dificultad: "media",
}));

test("puntuación: cada fallo resta un tercio y el blanco no resta", () => {
  const porId = new Map(banco.map((p) => [p.id, p]));
  const fichas = [
    { id: "q0", marcada: 0 }, { id: "q1", marcada: 1 }, { id: "q2", marcada: 0 }, { id: "q3", marcada: null },
  ];
  const r = M.corregir(fichas, porId);
  assert.deepEqual([r.acierto, r.fallo, r.blanco], [2, 1, 1]);
  assert.ok(Math.abs(r.puntos - (2 - 1 / 3)) < 1e-9);
});

test("simulacro: 80 preguntas distintas más las 20 del supuesto en su orden y sin reservas", () => {
  const sup = { bloques: [3], preguntas: Array.from({ length: 24 }, (_, i) => ({ id: `s-${i}`, reserva: i >= 20 })) };
  const f = M.crearSimulacro(banco, sup, azarFijo(1));
  assert.equal(f.length, 100);
  assert.equal(new Set(f.map((x) => x.id)).size, 100);
  assert.deepEqual(f.slice(80).map((x) => x.id), sup.preguntas.slice(0, 20).map((p) => p.id));
  assert.ok(f.every((x) => [...x.orden].sort().join() === "0,1,2,3"));
});

test("supuestos: el de bloque II sirve para las dos opciones y el de III, solo para la suya", () => {
  const s = [{ bloques: [2] }, { bloques: [3] }, { bloques: [4] }, { bloques: [2, 3] }];
  assert.equal(M.supuestosPara(s, 3).length, 3);
  assert.equal(M.supuestosPara(s, 4).length, 2);
});

test("memoria: subir de caja espacia y fallar vuelve a empezar", () => {
  const h = {};
  M.anotar(h, "a", true, 100);
  assert.deepEqual([h.a.caja, h.a.prox], [1, 101]);
  M.anotar(h, "a", true, 100); // el mismo día no sube más
  assert.equal(h.a.caja, 1);
  M.anotar(h, "a", true, 101);
  assert.deepEqual([h.a.caja, h.a.prox], [2, 104]);
  M.anotar(h, "a", false, 104);
  assert.deepEqual([h.a.caja, h.a.prox, h.a.f], [0, 104, 1]);
  assert.ok(M.pendiente(h.a) && M.tocaRepasar(h.a, 104));
});

test("las preguntas que más se fallan salen mucho más", () => {
  const h = {};
  for (const p of banco) M.anotar(h, p.id, true, 50);
  for (let i = 0; i < 4; i++) for (const p of banco.slice(0, 34)) M.anotar(h, p.id, false, 50);
  const azar = azarFijo(7);
  let falladas = 0;
  for (let i = 0; i < 100; i++)
    falladas += M.elegirPonderadas(banco, h, 10, 50, azar).filter((p) => h[p.id].f > 0).length;
  assert.ok(falladas > 600, `solo ${falladas} de 1000, siendo el 10 % del banco`);
  assert.deepEqual(M.masFalladas(banco, h, 3).length, 3);
  assert.ok(M.masFalladas(banco, h, 99).every((p) => h[p.id].f === 4));
});

test("racha: cuenta días seguidos, gasta protectores y se pierde sin ellos", () => {
  const p = J.nuevaPartida(0);
  const dia = (n) => {
    const aviso = J.abrirDia(p, n);
    for (let i = 0; i < J.META_DIARIA; i++)
      J.premiarRespuesta(p, { acierto: true, dificultad: "media", clave: "b1-t01", previo: null });
    return aviso;
  };
  dia(10); dia(11);
  assert.equal(p.racha.dias, 2);
  assert.deepEqual(dia(13), { protegida: 1 });
  assert.deepEqual([p.racha.dias, p.racha.protectores], [3, 0]);
  assert.deepEqual(dia(15), { perdida: 3 });
  assert.deepEqual([p.racha.dias, p.racha.mejor], [1, 3]);
  dia(15); // más preguntas el mismo día no suman otro
  assert.equal(p.racha.dias, 1);
  for (let d = 16; d <= 21; d++) dia(d);
  assert.deepEqual([p.racha.dias, p.racha.protectores], [7, 1]);
});

test("no se regalan monedas por repetir la misma pregunta el mismo día", () => {
  const p = J.nuevaPartida(0);
  J.abrirDia(p, 5);
  const r = J.premiarRespuesta(p, { acierto: true, dificultad: "media", clave: "x", previo: { a: 1, f: 0, caja: 1, ult: 5 } });
  assert.deepEqual([r.monedas, r.xp], [0, 1]);
});

test("niveles: xpDeNivel y nivelDe son coherentes", () => {
  for (let n = 1; n < 60; n++) {
    assert.equal(J.nivelDe(J.xpDeNivel(n)), n);
    if (n > 1) assert.equal(J.nivelDe(J.xpDeNivel(n) - 1), n - 1);
  }
});

test("mascota: pasa hambre, come y nunca baja de cero", () => {
  const h = 36e5;
  const p = J.nuevaPartida(0);
  assert.equal(J.saciedad(p, 0), 60);
  assert.equal(J.saciedad(p, 1000 * h), 0);
  J.abrirDia(p, 1);
  assert.ok(J.darDeComer(p, "guisantes", 1000 * h));
  assert.equal(J.saciedad(p, 1000 * h), 15);
  assert.equal(p.despensa.guisantes, 1);
  assert.equal(J.darDeComer(p, "tarta", 1000 * h), false);
});

test("tienda: cobra, respeta nivel y no vende premios de logros", () => {
  const p = J.nuevaPartida(0);
  p.monedas = 1000;
  assert.match(J.comprar(p, "prenda", "gorra"), /nivel 2/);
  p.xp = J.xpDeNivel(5);
  assert.equal(J.comprar(p, "prenda", "gorra"), null);
  assert.equal(p.monedas, 960);
  assert.match(J.comprar(p, "prenda", "gorra"), /Ya la tienes/);
  assert.match(J.comprar(p, "prenda", "corona"), /no se vende/);
  J.ponerse(p, "gorra");
  assert.equal(p.puesto.cabeza, "gorra");
  J.ponerse(p, "gorra");
  assert.equal(p.puesto.cabeza, undefined);
  p.monedas = 3;
  assert.match(J.comprar(p, "comida", "maiz"), /monedas/);
});

test("cada prenda de logro tiene un logro que la da, y los logros se cobran una vez", () => {
  const ids = new Set(J.LOGROS.map((l) => l.id));
  assert.equal(ids.size, J.LOGROS.length);
  for (const x of J.PRENDAS) if (x.logro) assert.ok(ids.has(x.logro), x.id);
  const p = J.nuevaPartida(0);
  p.racha.mejor = 7;
  const r = { vistos: 0, maxEstrellas: 0, conTres: 0 };
  assert.deepEqual(J.revisarLogros(p, r, 1).map((l) => l.id), ["racha3", "racha7"]);
  assert.ok(p.armario.includes("bufanda"));
  assert.equal(J.revisarLogros(p, r, 1).length, 0);
});

test("misiones: tres de tipo distinto, estables en el día y cobrables una vez", () => {
  for (let d = 20000; d < 20400; d++) {
    const m = J.misionesDelDia(d).map((x) => J.misionPorId(x.id).tipo);
    assert.equal(new Set(m).size, 3);
    assert.deepEqual(J.misionesDelDia(d), J.misionesDelDia(d));
  }
  const p = J.nuevaPartida(0);
  J.abrirDia(p, 1);
  p.hoy.misiones = [{ id: "combo5", hecho: 0, cobrada: false }];
  assert.equal(J.cobrarMision(p, "combo5"), 0);
  for (let i = 0; i < 5; i++) J.premiarRespuesta(p, { acierto: true, dificultad: "media", clave: "x", previo: null });
  assert.equal(J.cobrarMision(p, "combo5"), 15);
  assert.equal(J.cobrarMision(p, "combo5"), 0);
});

test("una partida guardada a medias o rota se completa sin perder lo válido", () => {
  const p = J.normalizarPartida({ monedas: 77, racha: { dias: 4 }, armario: "x", xp: -3 }, 0);
  assert.deepEqual([p.monedas, p.racha.dias, p.racha.protectores, p.armario.length, p.xp], [77, 4, 1, 0, 0]);
  assert.equal(J.normalizarPartida(null, 0).monedas, 30);
});

test("los días se cuentan bien al cambiar de hora y de año", () => {
  assert.equal(J.diaDe(new Date(2026, 2, 30, 0, 30)) - J.diaDe(new Date(2026, 2, 28, 23, 30)), 2);
  assert.equal(J.diaDe(new Date(2027, 0, 1)) - J.diaDe(new Date(2026, 11, 31)), 1);
  assert.equal(J.fechaDe(J.diaDe(new Date(2026, 11, 29, 12))), "2026-12-29");
});

test("generadores: 300 preguntas de cada tipo, con 4 respuestas distintas", () => {
  for (const [k, g] of Object.entries(GENERADORES)) {
    const azar = azarFijo(k.length * 31);
    let nulas = 0;
    for (let i = 0; i < 300; i++) {
      const q = g(azar);
      if (!q) { nulas++; continue; }
      assert.equal(new Set(q.respuestas).size, 4, k);
      assert.ok(q.correcta >= 0 && q.correcta < 4, k);
      assert.ok(!/NaN|undefined|Infinity|(^|\D)-\d/.test(q.pregunta + q.respuestas + q.explicacion), `${k}: ${JSON.stringify(q)}`);
    }
    assert.ok(nulas < 30, `${k}: ${nulas} sin distractores`);
  }
});

test("generadores: la respuesta coincide con un cálculo hecho por otro camino", () => {
  const azar = azarFijo(99);
  const buena = (q) => q.respuestas[q.correcta];
  for (let i = 0; i < 300; i++) {
    let q = GENERADORES.difusion(azar);
    let [, ip, p] = q.pregunta.match(/([\d.]+)\/(\d+)/);
    const m = ipNumero(mascara(+p));
    assert.equal(ipNumero(buena(q)), ((ipNumero(ip) & m) | ~m) >>> 0);
    q = GENERADORES.direccionRed(azar);
    [, ip, p] = q.pregunta.match(/([\d.]+)\/(\d+)/);
    assert.equal(ipNumero(buena(q)), (ipNumero(ip) & ipNumero(mascara(+p))) >>> 0);
    q = GENERADORES.complemento(azar);
    assert.equal(new Int8Array([parseInt(buena(q), 2)])[0], -Number(q.pregunta.match(/−(\d+)/)[1]));
    q = GENERADORES.prefijoNecesario(azar);
    const n = +q.pregunta.match(/caben (\d+)/)[1];
    const pre = +buena(q).slice(1);
    assert.ok(2 ** (32 - pre) - 2 >= n && 2 ** (31 - pre) - 2 < n);
  }
});
