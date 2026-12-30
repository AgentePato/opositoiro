import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { PROGRAMAS } from "../js/retos/imprime-datos.js";
import { FRAGMENTOS, bienOrdenado } from "../js/retos/ordena-datos.js";
import { FALLOS } from "../js/retos/caza-datos.js";
import { GRUPOS } from "../js/retos/parejas-datos.js";

const unicos = (l) => assert.equal(new Set(l.map((x) => x.id)).size, l.length);
const EJECUTAR = { JavaScript: [process.execPath, "-e"], Python: ["python3", "-c"], Bash: ["bash", "-c"] };

test("¿Qué imprime?: cuatro salidas distintas", () => {
  unicos(PROGRAMAS);
  for (const p of PROGRAMAS) assert.equal(new Set([p.salida, ...p.malas]).size, 4, p.id);
});
for (const [lenguaje, [orden, ...args]] of Object.entries(EJECUTAR))
  test(`¿Qué imprime?: la salida de ${lenguaje} es la que se da por buena`, () => {
    for (const p of PROGRAMAS.filter((x) => x.lenguaje === lenguaje)) {
      const r = spawnSync(orden, [...args, p.codigo], { encoding: "utf8" });
      const salida = r.stdout.trim().split("\n").map((l) => l.trim()).join("\n");
      assert.equal(salida, p.salida, `${p.id}: ${r.stderr}`);
    }
  });

test("Ordena: sin líneas repetidas que hagan ambiguo el orden", () => {
  unicos(FRAGMENTOS);
  for (const f of FRAGMENTOS) {
    assert.ok(f.lineas.length >= 4 && f.nota, f.id);
    // Las llaves de cierre idénticas se aceptan en cualquier orden, porque el resultado es el mismo.
    const texto = f.lineas.filter((l) => !/^\s*(\}|\};|end;)\s*$/i.test(l));
    assert.equal(new Set(texto).size, texto.length, f.id);
  }
});
test("Ordena: acepta los cambios indiferentes y rechaza los demás", () => {
  const f = FRAGMENTOS.find((x) => x.id === "o12");
  const cambia = (i, j) => {
    const l = [...f.lineas];
    [l[i], l[j]] = [l[j], l[i]];
    return l;
  };
  assert.ok(FRAGMENTOS.every((x) => bienOrdenado(x, x.lineas)));
  assert.ok(bienOrdenado(f, cambia(0, 1)));
  assert.ok(!bienOrdenado(f, cambia(2, 3)));
});
test("Caza el fallo: la línea señalada existe", () => {
  unicos(FALLOS);
  for (const f of FALLOS) assert.ok(f.lineas[f.mala]?.trim() && f.arreglo && f.nota, f.id);
});
test("Parejas: sin repetidos a ningún lado", () => {
  unicos(GRUPOS);
  for (const g of GRUPOS) {
    assert.ok(g.pares.length >= 5, g.id);
    for (const i of [0, 1]) assert.equal(new Set(g.pares.map((x) => x[i])).size, g.pares.length, g.id);
  }
});
