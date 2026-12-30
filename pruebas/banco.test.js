import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { revisarPregunta, validar } from "../validar.js";

const raiz = new URL("..", import.meta.url).pathname;
const banco = validar(raiz);

test("el banco de preguntas y los supuestos pasan el validador", () => assert.deepEqual(banco.errores, []));

test("el examen oficial tiene 80 preguntas que existen y dos supuestos", () => {
  const x = JSON.parse(readFileSync(new URL("../preguntas/examenes/oficial-2025.json", import.meta.url)));
  const ids = new Set(banco.preguntas.map((p) => p.id));
  assert.equal(new Set(x.primera).size, 80);
  assert.ok(x.primera.every((id) => ids.has(id)));
  assert.ok(x.segunda.every((s) => existsSync(new URL(`../preguntas/supuestos/${s}.json`, import.meta.url))));
});

test("el validador detecta los fallos típicos", () => {
  const buena = { id: "b1-t01-001", pregunta: "¿?", respuestas: ["a", "b", "c", "d"], correcta: 2, explicacion: "x", fuente: "y", dificultad: "media", verificada: true, origen: "nueva" };
  assert.deepEqual(revisarPregunta(buena, "t"), []);
  for (const cambio of [
    { correcta: 0 }, { correcta: 5 }, { correcta: "2" }, { respuestas: ["a", "a", "c", "d"] }, { respuestas: ["a", "b", "c"] }, { fuente: " " }, { dificultad: "facil" },
    { verificada: "sí" }, { explicacion: "La opción b) es falsa." }, { respuestas: ["a", "b", "c", "Todas las anteriores"] }, { pregunta: "Qué hace `ls" }, { origen: undefined },
  ]) assert.ok(revisarPregunta({ ...buena, ...cambio }, "t").length > 0, JSON.stringify(cambio));
  // En código, un signo distingue dos respuestas.
  assert.deepEqual(revisarPregunta({ ...buena, respuestas: ["`a > b`", "`a < b`", "`a = b`", "`a >= b`"] }, "t"), []);
});
