#!/usr/bin/env node
// Comprueba el banco de preguntas y los supuestos. Uso: node validar.js
// Los errores hacen fallar la comprobación; los avisos solo informan.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const MINIMO = 40;
const DIFICULTADES = ["fácil", "media", "difícil"];
const ORIGENES = ["apuntes", "oficial-2025", "nueva"];
const LETRAS = "ABCD";

export const normalizar = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// Las respuestas se comparan casi tal cual: en código, un signo cambia todo.
const compacta = (s) => s.replace(/\s+/g, " ").trim();
const texto = (v) => typeof v === "string" && v.trim() !== "";

export function revisarPregunta(p, donde) {
  const errores = [];
  const mal = (m) => errores.push(`${donde} ${p?.id ?? "(sin id)"}: ${m}`);
  if (typeof p !== "object" || p === null) return [`${donde}: hay una pregunta que no es un objeto`];
  for (const c of ["id", "pregunta", "explicacion", "fuente"]) if (!texto(p[c])) mal(`falta «${c}»`);
  if (!Array.isArray(p.respuestas) || p.respuestas.length !== 4 || !p.respuestas.every(texto)) {
    mal("tiene que haber 4 respuestas con texto");
  } else {
    if (new Set(p.respuestas.map(compacta)).size !== 4) mal("hay respuestas repetidas");
    if (p.respuestas.some((r) => /^(todas|ninguna) (de )?las (anteriores|demás)/i.test(r)))
      mal("«todas/ninguna de las anteriores» no sirve: las respuestas se barajan");
    if (p.respuestas.some((r) => /^[a-d]\) y [a-d]\)/i.test(r))) mal("una respuesta cita otras por su letra");
  }
  if (!Number.isInteger(p.correcta) || p.correcta < 1 || p.correcta > 4) mal("«correcta» tiene que ir de 1 a 4");
  if (!DIFICULTADES.includes(p.dificultad)) mal(`dificultad desconocida: ${p.dificultad}`);
  if (!ORIGENES.includes(p.origen)) mal(`origen desconocido: ${p.origen}`);
  if (typeof p.verificada !== "boolean") mal("«verificada» tiene que ser true o false");
  if (texto(p.explicacion) && /\b(la|opci[oó]n|respuesta) [a-dA-D]\)/.test(p.explicacion))
    mal("la explicación cita una letra, y las respuestas se barajan");
  for (const s of [p.pregunta, p.explicacion, ...(p.respuestas ?? [])])
    if (texto(s) && (s.split("`").length - 1) % 2) mal(`comillas de código sin cerrar: ${s.slice(0, 50)}`);
  return errores;
}

export function repartoCorrectas(preguntas) {
  const n = [0, 0, 0, 0];
  for (const p of preguntas) if (n[p.correcta - 1] !== undefined) n[p.correcta - 1]++;
  return n;
}

function parecido(a, b) {
  let comunes = 0;
  for (const x of a) if (b.has(x)) comunes++;
  return comunes / (a.size + b.size - comunes || 1);
}

export function validar(raiz) {
  const errores = [];
  const avisos = [];
  const ids = new Map();
  const todas = [];
  const leer = (ruta) => {
    try {
      return JSON.parse(readFileSync(join(raiz, ruta), "utf8"));
    } catch (e) {
      errores.push(`${ruta}: no se puede leer (${e.message})`);
      return null;
    }
  };
  const registrar = (p, ruta) => {
    errores.push(...revisarPregunta(p, ruta));
    if (!p || !texto(p.id)) return;
    if (ids.has(p.id)) errores.push(`${ruta}: id repetido ${p.id} (también en ${ids.get(p.id)})`);
    ids.set(p.id, ruta);
  };

  const temario = leer("preguntas/temario.json");
  const temas = {};
  for (const b of temario?.bloques ?? [])
    for (const t of b.temas) {
      const nn = String(t.tema).padStart(2, "0");
      const ruta = `preguntas/b${b.bloque}/t${nn}.json`;
      if (!existsSync(join(raiz, ruta))) {
        errores.push(`${ruta}: falta el tema`);
        continue;
      }
      const d = leer(ruta);
      if (!d) continue;
      if (d.bloque !== b.bloque || d.tema !== t.tema) errores.push(`${ruta}: bloque o tema equivocado`);
      if (d.titulo !== t.titulo) errores.push(`${ruta}: el título no coincide con el temario`);
      const ps = Array.isArray(d.preguntas) ? d.preguntas : [];
      for (const p of ps) {
        registrar(p, ruta);
        if (texto(p?.id) && !new RegExp(`^b${b.bloque}-t${nn}-\\d{3}$`).test(p.id))
          errores.push(`${ruta}: id fuera de formato ${p.id}`);
      }
      if (d.terminado && ps.length < MINIMO)
        errores.push(`${ruta}: figura terminado con ${ps.length} preguntas (mínimo ${MINIMO})`);
      const reparto = repartoCorrectas(ps);
      reparto.forEach((n, i) => {
        const pc = (100 * n) / ps.length;
        if (pc < 15 || pc > 35)
          errores.push(`${ruta}: la ${LETRAS[i]} es la correcta en el ${pc.toFixed(0)} % (entre 15 y 35)`);
      });
      const larga = ps.filter((p) => {
        const l = (p.respuestas ?? []).map((r) => r.length);
        return l[p.correcta - 1] > 1.15 * Math.max(...l.filter((_, i) => i !== p.correcta - 1));
      }).length;
      if (larga > ps.length * 0.45)
        avisos.push(`${ruta}: la correcta es claramente la más larga en ${larga} de ${ps.length}`);
      temas[`b${b.bloque}-t${nn}`] = { total: ps.length, terminado: !!d.terminado, reparto };
      todas.push(...ps.filter((p) => texto(p?.pregunta)).map((p) => ({ p, ruta })));
    }

  // Una pregunta solo es repetida si coinciden el enunciado y la respuesta correcta.
  const vistas = new Map();
  for (const { p, ruta } of todas) {
    const k = `${compacta(p.pregunta).toLowerCase()}|${compacta(p.respuestas?.[p.correcta - 1] ?? "")}`;
    if (vistas.has(k)) errores.push(`${ruta}: ${p.id} repite ${vistas.get(k)}`);
    vistas.set(k, p.id);
  }
  const bolsas = todas.map(({ p, ruta }) => ({
    p, ruta,
    palabras: new Set(normalizar(`${p.pregunta} ${p.respuestas?.[p.correcta - 1] ?? ""}`).split(" ").filter((w) => w.length > 3)),
  }));
  for (let i = 0; i < bolsas.length; i++)
    for (let j = i + 1; j < bolsas.length && bolsas[j].ruta === bolsas[i].ruta; j++)
      if (parecido(bolsas[i].palabras, bolsas[j].palabras) > 0.7)
        avisos.push(`${bolsas[i].ruta}: ${bolsas[i].p.id} y ${bolsas[j].p.id} se parecen mucho`);

  const supuestos = [];
  const indice = leer("preguntas/supuestos/indice.json");
  const carpeta = join(raiz, "preguntas/supuestos");
  if (existsSync(carpeta)) {
    const enDisco = readdirSync(carpeta).filter((f) => /^s\d+\.json$/.test(f)).map((f) => f.slice(0, -5)).sort();
    const enIndice = [...(indice?.supuestos ?? [])].sort();
    if (enDisco.join() !== enIndice.join())
      errores.push(`supuestos/indice.json no coincide con los ficheros (${enIndice} / ${enDisco})`);
    for (const s of enDisco) {
      const ruta = `preguntas/supuestos/${s}.json`;
      const d = leer(ruta);
      if (!d) continue;
      if (d.id !== s) errores.push(`${ruta}: id equivocado`);
      if (!texto(d.titulo) || !Array.isArray(d.enunciado) || !d.enunciado.every(texto)) errores.push(`${ruta}: falta título o enunciado`);
      if (d.imagen && !(texto(d.imagen.alt) && existsSync(join(raiz, d.imagen.src ?? "?")))) errores.push(`${ruta}: imagen sin fichero o sin descripción`);
      const normales = (d.preguntas ?? []).filter((p) => !p.reserva);
      if (normales.length !== 20) errores.push(`${ruta}: tiene ${normales.length} preguntas y deben ser 20, más las de reserva`);
      for (const p of d.preguntas ?? []) {
        registrar(p, ruta);
        if (!temas[`b${p.bloque}-t${String(p.tema).padStart(2, "0")}`]) errores.push(`${ruta}: ${p.id} apunta a un tema que no existe`);
      }
      supuestos.push({ id: s, total: (d.preguntas ?? []).length });
    }
  }
  return { errores, avisos, temas, supuestos, total: todas.length, preguntas: todas.map((x) => x.p) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = validar(dirname(fileURLToPath(import.meta.url)));
  for (const [k, t] of Object.entries(r.temas))
    console.log(`${k}  ${String(t.total).padStart(3)} preguntas  A/B/C/D ${t.reparto.join("/")}${t.terminado ? "  terminado" : ""}`);
  const cuenta = (f) => r.preguntas.filter(f).length;
  console.log(`\nTotal: ${r.total} preguntas y ${r.supuestos.length} supuestos (${r.supuestos.reduce((a, s) => a + s.total, 0)} preguntas más)`);
  console.log("Dificultad:", DIFICULTADES.map((d) => `${d} ${cuenta((p) => p.dificultad === d)}`).join(", "));
  console.log("Origen:", ORIGENES.map((o) => `${o} ${cuenta((p) => p.origen === o)}`).join(", "), "· sin verificar:", cuenta((p) => !p.verificada));
  for (const a of r.avisos) console.log(`AVISO  ${a}`);
  for (const e of r.errores) console.error(`ERROR  ${e}`);
  console.log(r.errores.length ? `\n${r.errores.length} errores` : "\nSin errores");
  process.exitCode = r.errores.length ? 1 : 0;
}
