// Preguntas de cálculo ilimitadas. Cada generador devuelve un enunciado con su
// respuesta calculada y tres distractores que salen de errores típicos.
import { barajar } from "./motor.js";

const entero = (azar, min, max) => min + Math.floor(azar() * (max - min + 1));
const uno = (azar, lista) => lista[Math.floor(azar() * lista.length)];
const bin = (n, bits = 8) => n.toString(2).padStart(bits, "0");
const hex = (n) => n.toString(16).toUpperCase();
const num = (n) => n.toLocaleString("es-ES", { maximumFractionDigits: 2, useGrouping: n >= 10000 });

export const ipTexto = (n) => [24, 16, 8, 0].map((d) => (n >>> d) & 255).join(".");
export const ipNumero = (s) => s.split(".").reduce((a, o) => a * 256 + Number(o), 0);
export const mascara = (p) => ipTexto(p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
export const permisos = (n) =>
  String(n).split("").map((d) => (d & 4 ? "r" : "-") + (d & 2 ? "w" : "-") + (d & 1 ? "x" : "-")).join("");

function redAlAzar(azar, min, max) {
  const prefijo = entero(azar, min, max);
  const base = uno(azar, ["10", "172", "192"]);
  const alto = base === "10" ? `10.${entero(azar, 0, 255)}` : base === "172" ? `172.${entero(azar, 16, 31)}` : "192.168";
  const ip = ipNumero(`${alto}.${entero(azar, 0, 255)}.${entero(azar, 1, 254)}`);
  const tam = 2 ** (32 - prefijo);
  const red = Math.floor(ip / tam) * tam;
  return { prefijo, ip, tam, red };
}

// Junta la buena con los primeros distractores que no coincidan con ella ni entre sí.
function montar(azar, tipo, pregunta, buena, candidatos, explicacion) {
  const malas = [];
  for (const c of candidatos) {
    const t = String(c);
    if (t !== String(buena) && !malas.includes(t)) malas.push(t);
    if (malas.length === 3) break;
  }
  if (malas.length < 3) return null;
  const respuestas = barajar([String(buena), ...malas], azar);
  return { tipo, pregunta, respuestas, correcta: respuestas.indexOf(String(buena)), explicacion };
}

export const GENERADORES = {
  binDec(azar) {
    const n = entero(azar, 17, 255);
    return montar(azar, "Binario", `¿Cuánto vale \`${bin(n)}\` en decimal?`, n,
      barajar([n + 1, n - 1, n ^ 8, n ^ 16, n ^ 4, n + 10], azar),
      `Suma las potencias de los unos: ${[...bin(n)].map((b, i) => (b === "1" ? 2 ** (7 - i) : 0)).filter(Boolean).join(" + ")} = ${n}.`);
  },
  decBin(azar) {
    const n = entero(azar, 33, 254);
    return montar(azar, "Binario", `¿Cómo se escribe ${n} en binario con 8 bits?`, bin(n),
      barajar([n ^ 1, n ^ 2, n ^ 4, n ^ 8, n ^ 24], azar).map((x) => bin(x)),
      `Se descompone en potencias de 2: ${[...bin(n)].map((b, i) => (b === "1" ? 2 ** (7 - i) : 0)).filter(Boolean).join(" + ")}.`);
  },
  hexDec(azar) {
    const n = entero(azar, 26, 255);
    const a = n >> 4;
    const b = n & 15;
    return montar(azar, "Hexadecimal", `¿Cuánto vale \`0x${hex(n)}\` en decimal?`, n,
      barajar([n + 16, n - 16, n + 6, a * 10 + b, n - 1], azar),
      `${hex(a)} vale ${a} y ${hex(b)} vale ${b}: ${a} · 16 + ${b} = ${n}.`);
  },
  binHex(azar) {
    const n = entero(azar, 160, 255);
    return montar(azar, "Hexadecimal", `¿Cómo se escribe \`${bin(n)}\` en hexadecimal?`, hex(n),
      barajar([n ^ 1, n ^ 16, n ^ 3, n ^ 32, n ^ 8], azar).map(hex),
      `Se agrupa de 4 en 4: ${bin(n).slice(0, 4)} = ${hex(n >> 4)} y ${bin(n).slice(4)} = ${hex(n & 15)}.`);
  },
  complemento(azar) {
    const n = entero(azar, 3, 120);
    const r = bin(256 - n);
    return montar(azar, "Complemento a 2", `¿Cómo se representa −${n} en complemento a 2 con 8 bits?`, r,
      [bin(255 - n), bin(128 + n), bin(n), bin((257 - n) & 255)],
      `${n} es ${bin(n)}. Se invierten los bits (${bin(255 - n)}) y se suma 1: ${r}.`);
  },
  equipos(azar) {
    const p = entero(azar, 20, 30);
    const h = 2 ** (32 - p) - 2;
    return montar(azar, "Subredes", `¿Cuántos equipos admite como máximo una red /${p}?`, h,
      barajar([h + 2, 2 * h + 2, (h + 2) / 2 - 2, h + 1], azar),
      `Quedan ${32 - p} bits de equipo: 2^${32 - p} − 2 = ${h}. Se restan la dirección de red y la de difusión.`);
  },
  mascaraPrefijo(azar) {
    const p = entero(azar, 17, 30);
    return montar(azar, "Subredes", `¿Qué máscara corresponde a /${p}?`, mascara(p),
      barajar([p - 1, p + 1, p - 2, p + 2 > 32 ? p - 3 : p + 2], azar).map(mascara),
      `Son ${p} unos seguidos de ${32 - p} ceros: ${mascara(p)}.`);
  },
  prefijoMascara(azar) {
    const p = entero(azar, 17, 30);
    return montar(azar, "Subredes", `¿Qué prefijo equivale a la máscara ${mascara(p)}?`, `/${p}`,
      barajar([p - 1, p + 1, p - 2, p + 2 > 32 ? p - 3 : p + 2], azar).map((x) => `/${x}`),
      `Se cuentan los unos de la máscara: ${p}.`);
  },
  difusion(azar) {
    const { prefijo, ip, tam, red } = redAlAzar(azar, 21, 29);
    return montar(azar, "Subredes", `¿Cuál es la dirección de difusión de la red de ${ipTexto(ip)}/${prefijo}?`, ipTexto(red + tam - 1),
      [red + tam - 2, red + tam, red + 2 * tam - 1, red + tam / 2 - 1].map((x) => ipTexto(x)),
      `Las redes /${prefijo} avanzan de ${tam} en ${tam} direcciones. Esta va de ${ipTexto(red)} a ${ipTexto(red + tam - 1)}, y la última es la de difusión.`);
  },
  direccionRed(azar) {
    const { prefijo, ip, tam, red } = redAlAzar(azar, 21, 29);
    return montar(azar, "Subredes", `¿A qué red pertenece ${ipTexto(ip)}/${prefijo}?`, ipTexto(red),
      [red + tam, red + 1, red + tam / 2, red + tam - 1].map((x) => ipTexto(x)),
      `Con /${prefijo} cada red ocupa ${tam} direcciones. El múltiplo anterior a esa IP es ${ipTexto(red)}.`);
  },
  prefijoNecesario(azar) {
    const n = entero(azar, 11, 900);
    const bits = Math.ceil(Math.log2(n + 2));
    const p = 32 - bits;
    return montar(azar, "Subredes", `¿Cuál es la subred más pequeña en la que caben ${n} equipos?`, `/${p}`,
      [`/${p + 1}`, `/${p - 1}`, `/${p + 2}`],
      `Una /${p} admite ${2 ** bits - 2} equipos; una /${p + 1} se queda en ${2 ** (bits - 1) - 2}.`);
  },
  comodin(azar) {
    const p = entero(azar, 18, 30);
    const m = (x) => ipTexto(2 ** (32 - x) - 1);
    return montar(azar, "Subredes", `¿Qué máscara wildcard usarías en una ACL de Cisco para una red /${p}?`, m(p),
      [mascara(p), m(p + 1), m(p - 1), m(p - 2)],
      `Es la máscara invertida: 255.255.255.255 − ${mascara(p)} = ${m(p)}.`);
  },
  chmodSimbolico(azar) {
    const n = uno(azar, [640, 750, 755, 644, 600, 700, 664, 775, 754, 740, 660, 711, 744, 551, 444]);
    const otros = barajar([640, 750, 755, 644, 600, 700, 664, 775, 754, 740].filter((x) => x !== n), azar);
    return montar(azar, "Permisos", `¿Qué permisos deja \`chmod ${n}\`?`, `\`${permisos(n)}\``, otros.map((x) => `\`${permisos(x)}\``),
      `r vale 4, w vale 2 y x vale 1. ${String(n).split("").map((d) => `${d} = ${permisos(d)}`).join(", ")}.`);
  },
  chmodNumero(azar) {
    const n = uno(azar, [640, 750, 755, 644, 600, 700, 664, 775, 754, 740, 660, 711, 744, 551, 444]);
    const otros = barajar([640, 750, 755, 644, 600, 700, 664, 775, 754, 740].filter((x) => x !== n), azar);
    return montar(azar, "Permisos", `¿Qué número de chmod da los permisos \`${permisos(n)}\`?`, n, otros,
      `r = 4, w = 2, x = 1. Sumando cada grupo de tres sale ${n}.`);
  },
  raid(azar) {
    const nivel = uno(azar, [5, 6, 10]);
    const n = nivel === 10 ? uno(azar, [4, 6, 8, 10]) : entero(azar, 5, 10);
    const tb = uno(azar, [2, 4, 8]);
    const util = nivel === 5 ? (n - 1) * tb : nivel === 6 ? (n - 2) * tb : (n / 2) * tb;
    return montar(azar, "RAID", `¿Qué capacidad útil tiene un RAID ${nivel} con ${n} discos de ${tb} TB?`, `${util} TB`,
      barajar([n * tb, (n - 1) * tb, (n - 2) * tb, (n - 3) * tb, (n * tb) / 2], azar).map((x) => `${x} TB`),
      nivel === 10 ? `La mitad son copias: ${n} · ${tb} / 2 = ${util} TB.` : `Se pierde lo equivalente a ${nivel === 5 ? "un disco" : "dos discos"} en paridad: (${n} − ${nivel - 4}) · ${tb} = ${util} TB.`);
  },
  transferencia(azar) {
    const mbps = uno(azar, [10, 100, 200, 400, 1000]);
    const seg = uno(azar, [4, 8, 16, 20, 40, 80]);
    const mb = (mbps * seg) / 8;
    return montar(azar, "Transmisión", `¿Cuánto tarda en transmitirse un fichero de ${num(mb)} MB por una línea de ${mbps} Mb/s? (sin sobrecarga, 1 MB = 10^6 bytes)`,
      `${num(seg)} s`, [seg / 8, seg * 8, seg / 2, seg * 2].map((x) => `${num(x)} s`),
      `Un byte son 8 bits: ${num(mb)} · 8 = ${num(mb * 8)} Mb, y ${num(mb * 8)} / ${mbps} = ${num(seg)} s.`);
  },
  latencia(azar) {
    const rpm = uno(azar, [5400, 7200, 10000, 15000]);
    const ms = 30000 / rpm;
    return montar(azar, "Discos", `¿Cuál es la latencia rotacional media de un disco de ${rpm} rpm?`, `${num(ms)} ms`,
      [ms * 2, ms / 2, ms * 1.5].map((x) => `${num(x)} ms`),
      `Es el tiempo de media vuelta: ½ · 60 000 / ${rpm} = ${num(ms)} ms.`);
  },
  disponibilidad(azar) {
    const a = uno(azar, [90, 95, 98, 99]);
    const serie = azar() < 0.5;
    const s = (a * a) / 100;
    const p = 100 - ((100 - a) * (100 - a)) / 100;
    const f = (x) => `${x.toLocaleString("es-ES", { maximumFractionDigits: 4 })} %`;
    return montar(azar, "Disponibilidad", `Dos equipos con una disponibilidad del ${a} % cada uno trabajan ${serie ? "en serie (hacen falta los dos)" : "en paralelo (basta con uno)"}. ¿Qué disponibilidad tiene el conjunto?`,
      f(serie ? s : p), [f(serie ? p : s), f(a), f(2 * a - 100), f((a + 100) / 2)],
      serie ? `En serie se multiplican: ${num(a / 100)} · ${num(a / 100)} = ${f(s)}.` : `En paralelo solo cae si fallan los dos: 100 % − ${f(((100 - a) * (100 - a)) / 100)} = ${f(p)}.`);
  },
  subredes(azar) {
    const p = uno(azar, [16, 20, 22, 24]);
    const n = entero(azar, 3, 30);
    const b = Math.ceil(Math.log2(n));
    return montar(azar, "Subredes", `Hay que dividir una red /${p} en al menos ${n} subredes iguales. ¿Qué prefijo se usa para que sean lo más grandes posible?`, `/${p + b}`,
      [`/${p + b + 1}`, `/${p + b - 1}`, `/${p + b + 2}`],
      `Con ${b} bits prestados salen ${2 ** b} subredes, y con ${b - 1} solo ${2 ** (b - 1)}: ${p} + ${b} = ${p + b}.`);
  },
};

export function generar(azar = Math.random, anterior = null) {
  const claves = Object.keys(GENERADORES);
  for (;;) {
    const k = uno(azar, claves);
    if (k === anterior) continue;
    const q = GENERADORES[k](azar);
    if (q) return { ...q, generador: k };
  }
}
