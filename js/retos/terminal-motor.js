// Compara órdenes sin exigir detalles que no cambian el resultado: comillas sobrantes,
// opciones cortas en otro orden (-la, -al, -l -a) o parámetros de PowerShell cambiados de sitio.
const SIN_MAYUSCULAS = new Set(["ps", "cisco", "red"]);

function trocear(s) {
  return s.match(/"[^"]*"|'[^']*'|[^\s"']+(?:"[^"]*"|'[^']*'|[^\s"'])*/g) ?? [];
}
// Las comillas solo importan si dentro hay espacios o comodines.
const pelar = (t) => t.replace(/^(["'])([^\s*?$]*)\1$/, "$2").replace(/"/g, "'");

export function canonica(orden, consola) {
  let s = orden.trim().replace(/^(PS [A-Z]:\\[^>]*>|[$#>])\s+/i, "").replace(/^sudo\s+/, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  s = s.replace(/\s*\|\s*/g, " | ").replace(/([{}])/g, " $1 ").replace(/\s*,\s*/g, ",").replace(/;\s*$/, "");
  if (SIN_MAYUSCULAS.has(consola)) s = s.toLowerCase();
  return s.split(" | ").map((parte) => {
    const t = trocear(parte).map(pelar);
    if (consola === "ps" && !parte.includes("{")) {
      const fijos = [];
      const pares = [];
      for (let i = 0; i < t.length; i++) {
        if (i > 0 && /^-[a-z]/.test(t[i])) {
          const lleva = t[i + 1] !== undefined && !t[i + 1].startsWith("-") && !/^-(recurse|descending|includemanagementtools|notypeinformation)$/.test(t[i]);
          pares.push(lleva ? `${t[i]} ${t[++i]}` : t[i]);
        } else fijos.push(t[i]);
      }
      return [...fijos, ...pares.sort()].join(" ");
    }
    const r = [];
    for (const x of t) {
      if (consola !== "ps" && /^-[a-zA-Z]+$/.test(x)) {
        const junto = /^-[a-zA-Z]+$/.test(r.at(-1) ?? "") ? r.pop().slice(1) + x.slice(1) : x.slice(1);
        r.push("-" + [...junto].sort().join(""));
      } else r.push(x);
    }
    return r.join(" ");
  }).join(" | ");
}

export function aceptada(prueba, escrita) {
  if (!escrita.trim()) return false;
  const c = canonica(escrita, prueba.consola);
  return prueba.r.some((x) => canonica(x, prueba.consola) === c);
}
