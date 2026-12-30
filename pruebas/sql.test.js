import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { EJERCICIOS } from "../js/retos/sql-datos.js";
import { comprobar } from "../js/retos/sql-motor.js";

const modulo = { exports: {} };
const codigo = readFileSync(new URL("../vendor/sqljs/sql-wasm.js", import.meta.url), "utf8");
new Function("module", "exports", "require", "__dirname", "__filename", codigo)(
  modulo, modulo.exports, createRequire(import.meta.url), new URL("../vendor/sqljs", import.meta.url).pathname, "sql-wasm.js");
const SQL = await modulo.exports({ wasmBinary: readFileSync(new URL("../vendor/sqljs/sql-wasm.wasm", import.meta.url)) });

test("las soluciones de los ejercicios se aceptan y devuelven filas", () => {
  assert.equal(new Set(EJERCICIOS.map((x) => x.id)).size, EJERCICIOS.length);
  for (const x of EJERCICIOS) {
    const r = comprobar(SQL, x, x.sql);
    assert.ok(r.bien, `${x.id}: ${r.error ?? r.motivo}`);
    assert.ok(r.tabla.values.length > 0, `${x.id} no devuelve filas`);
  }
});

test("ninguna solución vale para otro ejercicio de consulta", () => {
  const consultas = EJERCICIOS.filter((x) => !x.tabla);
  for (const a of consultas)
    for (const b of consultas)
      if (a !== b) assert.ok(!comprobar(SQL, a, b.sql).bien, `${b.id} se acepta en ${a.id}`);
});

test("se aceptan otras formas correctas y se rechazan los errores típicos", () => {
  const de = (id, sql) => comprobar(SQL, EJERCICIOS.find((x) => x.id === id), sql);
  assert.ok(de("s26", "select titulo from curso where id not in (select id_curso from inscripcion);").bien);
  assert.ok(!de("s09", "SELECT asunto FROM expediente WHERE cerrado = NULL").bien);
  assert.ok(!de("s21", "SELECT u.nombre, COUNT(*) FROM unidad u LEFT JOIN empleado e ON e.id_unidad=u.id GROUP BY u.id").bien);
  assert.match(de("s05", "SELECT titulo, horas FROM curso ORDER BY horas").motivo, /otro orden/);
  assert.match(de("s02", "SELECT nombre FROM empleado").motivo, /columnas/);
  assert.ok(de("s01", "SELEC * FROM curso").error);
  assert.ok(!de("s38", "UPDATE empleado SET sueldo = sueldo + 1000").bien);
  assert.ok(!de("s42", "SELECT 1").bien);
});
