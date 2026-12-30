// Carga del temario, las preguntas y los supuestos, y guardado en localStorage.
async function pedir(ruta, intentos = 3) {
  let r;
  try {
    r = await fetch(ruta, { cache: "no-cache" });
  } catch (error) {
    if (intentos <= 1) throw error; // un corte breve no debe dejar la web en blanco
    await new Promise((seguir) => setTimeout(seguir, 400));
    return pedir(ruta, intentos - 1);
  }
  if (!r.ok) throw new Error(`No se pudo leer ${ruta} (${r.status})`);
  return r.json();
}

export async function cargar() {
  const [temario, indice, oficial] = await Promise.all([
    pedir("preguntas/temario.json"), pedir("preguntas/supuestos/indice.json"), pedir("preguntas/examenes/oficial-2025.json"),
  ]);
  const temas = temario.bloques.flatMap((b) =>
    b.temas.map(async (t) => {
      const d = await pedir(`preguntas/b${b.bloque}/t${String(t.tema).padStart(2, "0")}.json`);
      return d.preguntas.map((p) => ({ ...p, bloque: b.bloque, tema: t.tema }));
    }));
  const [preguntas, supuestos] = await Promise.all([
    Promise.all(temas), Promise.all(indice.supuestos.map((s) => pedir(`preguntas/supuestos/${s}.json`))),
  ]);
  return { temario, preguntas: preguntas.flat(), supuestos, oficial };
}

const PREFIJO = "tai-test:";
export function leer(clave, porDefecto) {
  try {
    const v = localStorage.getItem(PREFIJO + clave);
    return v === null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}
// Devuelve false si el navegador no deja guardar (por ejemplo, sin espacio).
export function guardar(clave, valor) {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}
export function borrar(clave) {
  try {
    localStorage.removeItem(PREFIJO + clave);
  } catch {
    /* sin almacenamiento no hay nada que borrar */
  }
}
