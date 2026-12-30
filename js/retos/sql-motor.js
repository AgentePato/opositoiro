// Ejecuta la consulta de la persona y la de referencia en dos copias de la base y compara.
import { ESQUEMA } from "./sql-datos.js";

const celda = (v) => (typeof v === "number" ? String(Math.round(v * 1e6) / 1e6) : v === null ? "\u0000NULL" : String(v));
const clave = (fila) => JSON.stringify(fila.map(celda));

export function iguales(a, b, orden) {
  const x = a.map(clave);
  const y = b.map(clave);
  if (x.length !== y.length) return false;
  if (!orden) {
    x.sort();
    y.sort();
  }
  return x.every((f, i) => f === y[i]);
}

function ultima(resultados) {
  return resultados.at(-1) ?? { columns: [], values: [] };
}

export function comprobar(SQL, ejercicio, consulta) {
  const suya = new SQL.Database();
  const buena = new SQL.Database();
  try {
    suya.exec(ESQUEMA);
    buena.exec(ESQUEMA);
    let r = ultima(suya.exec(consulta));
    let b = ultima(buena.exec(ejercicio.sql));
    if (ejercicio.tabla) {
      b = ultima(buena.exec(ejercicio.tabla));
      try {
        r = ultima(suya.exec(ejercicio.tabla));
      } catch {
        return { bien: false, tabla: null, motivo: "La orden se ejecuta, pero no hace lo que se pide." };
      }
    }
    const bien = iguales(r.values, b.values, ejercicio.orden);
    let motivo = null;
    if (!bien) {
      if (!r.columns.length) motivo = b.values.length ? "Tu consulta no devuelve ninguna fila." : null;
      else if (r.columns.length !== b.columns.length) motivo = `Devuelve ${r.columns.length} columnas y se esperaban ${b.columns.length}.`;
      else if (r.values.length !== b.values.length) motivo = `Devuelve ${r.values.length} filas y se esperaban ${b.values.length}.`;
      else if (ejercicio.orden && iguales(r.values, b.values, false)) motivo = "Las filas son esas, pero en otro orden.";
      else motivo = "El número de filas cuadra, pero los datos no.";
    }
    return { bien, tabla: r, motivo };
  } catch (e) {
    return { bien: false, error: e.message };
  } finally {
    suya.close();
    buena.close();
  }
}
