// Une el progreso de este navegador con el de la cuenta. Sin interfaz ni red.
// Un progreso es { vida, partida, historial }. «vida» cambia al borrar todo o cargar una copia.

const veces = (h) => h.a + h.f;

function unirHistorial(x, y) {
  const r = { ...x };
  for (const [id, h] of Object.entries(y)) {
    const otro = r[id];
    if (!otro || veces(h) > veces(otro) || (veces(h) === veces(otro) && (h.ult ?? 0) > (otro.ult ?? 0))) r[id] = h;
  }
  return r;
}

function unirPartida(x, y) {
  // Las monedas y la despensa son de la partida más avanzada: sumarlas las duplicaría.
  const [p, q] = y.xp > x.xp ? [y, x] : [x, y];
  const maximos = (a, b) => {
    const r = { ...a };
    for (const [k, v] of Object.entries(b)) r[k] = Math.max(r[k] ?? 0, v);
    return r;
  };
  const antes = (a, b) => {
    const r = { ...a };
    for (const [k, v] of Object.entries(b)) r[k] = r[k] === undefined ? v : Math.min(r[k], v);
    return r;
  };
  const retos = { ...p.retos };
  for (const [juego, lista] of Object.entries(q.retos)) retos[juego] = [...new Set([...(retos[juego] ?? []), ...lista])];
  const [r, s] = [p.racha, q.racha];
  const racha = (s.ultimo ?? -1) > (r.ultimo ?? -1) || (s.ultimo === r.ultimo && s.dias > r.dias) ? s : r;
  return {
    ...p, retos,
    racha: { ...racha, mejor: Math.max(r.mejor, s.mejor) },
    armario: [...new Set([...p.armario, ...q.armario])],
    logros: antes(p.logros, q.logros),
    dias: maximos(p.dias, q.dias),
    cuenta: maximos(p.cuenta, q.cuenta),
  };
}

export const unir = (x, y) => ({
  vida: Math.max(x.vida, y.vida),
  partida: unirPartida(x.partida, y.partida),
  historial: unirHistorial(x.historial, y.historial),
});

// vinculo: { uid, rev, sucio } de la última sincronización, o null si es la primera.
// remoto: { rev, vida, partida, historial } o null si la cuenta está vacía.
// Devuelve { progreso, subir }; progreso null significa empezar de cero.
export function decidir(local, vinculo, uid, remoto) {
  if (vinculo && vinculo.uid !== uid) return { progreso: remoto, subir: false }; // lo de aquí es de otra persona
  if (!remoto) return { progreso: local, subir: true };
  if (!vinculo) return { progreso: unir(local, remoto), subir: true };
  if (remoto.rev === vinculo.rev) return { progreso: local, subir: vinculo.sucio };
  if (!vinculo.sucio) return { progreso: remoto, subir: false };
  if (local.vida > remoto.vida) return { progreso: local, subir: true };
  if (remoto.vida > local.vida) return { progreso: remoto, subir: false };
  return { progreso: unir(local, remoto), subir: true };
}
