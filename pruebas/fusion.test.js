import test from "node:test";
import assert from "node:assert/strict";
import { decidir, unir } from "../js/fusion.js";
import { nuevaPartida } from "../js/juego.js";

const progreso = (cambios = {}, historial = {}, vida = 0) => ({ vida, partida: { ...nuevaPartida(0), ...cambios }, historial });
const h = (a, f, ult = 1) => ({ a, f, caja: 1, prox: 2, ult });

test("la primera vez une lo de aquí con lo de la cuenta", () => {
  const r = decidir(progreso({ xp: 10 }, { x: h(1, 0) }), null, "ana", { rev: 4, ...progreso({ xp: 90, monedas: 7 }, { y: h(2, 1) }) });
  assert.equal(r.subir, true);
  assert.deepEqual(Object.keys(r.progreso.historial).sort(), ["x", "y"]);
  assert.equal(r.progreso.partida.xp, 90);
  assert.equal(r.progreso.partida.monedas, 7);
});
test("la primera vez, un borrado antiguo en la cuenta no se lleva lo de aquí", () => {
  const r = decidir(progreso({ xp: 50 }, { x: h(1, 0) }), null, "ana", { rev: 4, ...progreso({}, {}, 999) });
  assert.equal(r.progreso.partida.xp, 50);
  assert.equal(r.progreso.vida, 999);
});
test("con la cuenta vacía, sube lo de aquí", () => {
  const local = progreso({ xp: 5 });
  assert.deepEqual(decidir(local, null, "ana", null), { progreso: local, subir: true });
});
test("no mezcla el progreso de dos personas en el mismo navegador", () => {
  const v = { uid: "ana", rev: 3, sucio: true };
  const deLuis = { rev: 1, ...progreso({ xp: 2 }) };
  assert.deepEqual(decidir(progreso({ xp: 500 }), v, "luis", deLuis), { progreso: deLuis, subir: false });
  assert.deepEqual(decidir(progreso({ xp: 500 }), v, "luis", null), { progreso: null, subir: false });
});
test("gastar monedas aquí no se deshace al sincronizar", () => {
  const local = progreso({ xp: 100, monedas: 5 });
  const r = decidir(local, { uid: "ana", rev: 3, sucio: true }, "ana", { rev: 3, ...progreso({ xp: 100, monedas: 80 }) });
  assert.equal(r.progreso, local);
});
test("sin cambios aquí, manda la cuenta", () => {
  const remoto = { rev: 9, ...progreso({ xp: 100, monedas: 1 }) };
  assert.deepEqual(decidir(progreso({ xp: 100, monedas: 80 }), { uid: "ana", rev: 3, sucio: false }, "ana", remoto), { progreso: remoto, subir: false });
});
test("borrar todo llega a los demás dispositivos y no resucita", () => {
  const v = { uid: "ana", rev: 3, sucio: true };
  const borrado = progreso({}, {}, 500);
  const viejo = progreso({ xp: 900 }, { x: h(5, 5) });
  assert.equal(decidir(borrado, v, "ana", { rev: 8, ...viejo }).progreso, borrado);
  assert.equal(decidir(viejo, v, "ana", { rev: 8, ...borrado }).progreso.partida.xp, 0);
});
test("jugar en dos sitios sin conexión conserva lo mejor de cada uno", () => {
  const a = progreso({ xp: 200, armario: ["gorra"], logros: { uno: 5 }, dias: { "2027-01-01": 10 }, retos: { sql: ["s01"] }, racha: { dias: 2, mejor: 9, ultimo: 10, protectores: 1 } }, { x: h(3, 0) });
  const b = progreso({ xp: 100, armario: ["gafas"], logros: { uno: 3, dos: 6 }, dias: { "2027-01-01": 4, "2027-01-02": 12 }, retos: { sql: ["s02"] }, racha: { dias: 3, mejor: 3, ultimo: 11, protectores: 0 } }, { x: h(1, 1), y: h(0, 1) });
  for (const r of [unir(a, b), unir(b, a)]) {
    assert.deepEqual(r.partida.armario.toSorted(), ["gafas", "gorra"]);
    assert.deepEqual(r.partida.logros, { uno: 3, dos: 6 });
    assert.deepEqual(r.partida.dias, { "2027-01-01": 10, "2027-01-02": 12 });
    assert.deepEqual(r.partida.retos.sql.toSorted(), ["s01", "s02"]);
    assert.deepEqual(r.partida.racha, { dias: 3, mejor: 9, ultimo: 11, protectores: 0 });
    assert.deepEqual(r.historial.x, h(3, 0));
    assert.ok(r.historial.y);
  }
});
