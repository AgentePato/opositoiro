// Retos de código. Cada juego se pinta en la misma vista.
import { barajar } from "../motor.js";
import { generar } from "../generadores.js";
import { e, revisar, salvar, superarReto } from "../estado.js";
import { barra, bloqueCodigo, boton, el, enLinea, enlace, icono, pintar, plural, volver } from "../ui.js";
import { EJERCICIOS, TABLAS } from "../retos/sql-datos.js";
import { comprobar } from "../retos/sql-motor.js";
import { CONSOLAS, ORDENES } from "../retos/terminal-datos.js";
import { aceptada } from "../retos/terminal-motor.js";
import { FRAGMENTOS, bienOrdenado } from "../retos/ordena-datos.js";
import { PROGRAMAS } from "../retos/imprime-datos.js";
import { FALLOS } from "../retos/caza-datos.js";
import { GRUPOS } from "../retos/parejas-datos.js";

const hechos = (k) => e.partida.retos[k] ?? [];
const premio = (r) => el("span", { class: "premio" }, `+${r.xp} XP`, r.monedas > 0 && [" ", icono("moneda"), `+${r.monedas}`]);
const cabecera = (titulo) => [volver("#retos", "Retos"), el("h1", {}, titulo)];
// Primero lo que falta por superar; cuando no queda nada, todo otra vez.
const cola = (k, lista) => {
  const pendientes = lista.filter((x) => !hechos(k).includes(x.id));
  return barajar(pendientes.length ? pendientes : lista);
};

const JUEGOS = [
  ["sql", "Taller de SQL", "Escribe consultas que se ejecutan de verdad", () => EJERCICIOS.length],
  ["terminal", "Terminal", "PowerShell, Linux, Git, Docker, Cisco y red", () => ORDENES.length],
  ["ordena", "Ordena el código", "Coloca las líneas en su sitio", () => FRAGMENTOS.length],
  ["imprime", "¿Qué imprime?", "Adivina la salida del programa", () => PROGRAMAS.length],
  ["caza", "Caza el fallo", "Encuentra la línea que está mal", () => FALLOS.length],
  ["parejas", "Parejas", "Puertos, capas OSI, leyes, patrones…", () => GRUPOS.length],
];

export function verRetos() {
  pintar(el("h1", {}, "Retos de código"), el("p", {}, "Cortos y de escribir o tocar. También suman para la racha."),
    el("div", { class: "modos juegos" },
      JUEGOS.map(([id, t, d, n]) => el("a", { class: "modo", href: `#reto/${id}` }, el("strong", {}, t), el("span", {}, d), barra(hechos(id).length / n(), t), el("small", {}, `${hechos(id).length} de ${n()}`))),
      el("a", { class: "modo", href: "#reto/relampago" }, el("strong", {}, "Relámpago"), el("span", {}, "Binario, subredes, permisos y RAID contrarreloj. No se acaban nunca"), el("small", {}, `Récord: ${e.partida.cuenta.relampago}`))));
}
let limpiar = null;
export function pararReto() {
  limpiar?.();
  limpiar = null;
}
export function verReto(id, resto) {
  ({ sql, terminal, ordena, imprime, caza, parejas, relampago }[id] ?? verRetos)(resto);
}

/* ---------- Taller de SQL ---------- */
let motorSQL = null;
function cargarSQL() {
  motorSQL ??= new Promise((bien, mal) => {
    const s = el("script", { src: "vendor/sqljs/sql-wasm.js" });
    s.onload = () => window.initSqlJs({ locateFile: (f) => `vendor/sqljs/${f}` }).then(bien, mal);
    s.onerror = () => mal(new Error("No se ha podido cargar la base de datos."));
    document.head.append(s);
  }).catch((x) => {
    motorSQL = null;
    throw x;
  });
  return motorSQL;
}
const valor = (v) => (v === null ? el("i", {}, "NULL") : typeof v === "number" ? String(Math.round(v * 100) / 100) : v);
const tablaDatos = (t) => el("div", { class: "tabla datos", tabindex: 0 }, el("table", {}, el("thead", {}, el("tr", {}, t.columns.map((c) => el("th", { scope: "col" }, c)))),
  el("tbody", {}, t.values.slice(0, 20).map((f) => el("tr", {}, f.map((v) => el("td", {}, valor(v))))))), t.values.length > 20 && el("p", { class: "suave" }, `… y ${t.values.length - 20} más`));

function sql(id) {
  const x = EJERCICIOS.find((q) => q.id === id);
  if (!x) {
    const h = hechos("sql");
    return pintar(cabecera("Taller de SQL"), el("p", {}, "Escribes la consulta, se ejecuta en una base de datos de prueba y se compara el resultado. Vale cualquier forma correcta."),
      [1, 2, 3].map((n) => [el("h2", {}, ["", "Para empezar", "Uniones y grupos", "Para nota"][n]), el("ul", { class: "ejercicios" }, EJERCICIOS.filter((q) => q.nivel === n).map((q) =>
        el("li", {}, el("a", { href: `#reto/sql/${q.id}`, class: h.includes(q.id) ? "hecho" : "" }, el("strong", {}, q.tema), el("span", {}, enLinea(q.texto)), h.includes(q.id) && el("span", { class: "sello" }, "Hecho")))))]));
  }
  const caja = el("textarea", { id: "consulta", rows: 5, spellcheck: "false", autocapitalize: "off", autocomplete: "off", autocorrect: "off", placeholder: "SELECT …", onkeydown: (ev) => { if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) ejecutar(); } });
  const salida = el("div", { role: "status" });
  const siguiente = EJERCICIOS[EJERCICIOS.indexOf(x) + 1];
  const ejecutar = async () => {
    if (!caja.value.trim()) return;
    let SQL;
    try {
      salida.replaceChildren(el("p", { class: "suave" }, "Ejecutando…"));
      SQL = await cargarSQL();
    } catch (err) {
      return salida.replaceChildren(el("p", { class: "aviso" }, err.message));
    }
    const r = comprobar(SQL, x, caja.value);
    const p = r.bien ? superarReto("sql", x.id, true, x.nivel) : null;
    salida.replaceChildren(el("div", { class: `veredicto ${r.bien ? "bien" : "mal"}` },
      el("p", { class: "titular" }, r.bien ? "¡Correcta!" : r.error ? "La base de datos no la entiende" : "Todavía no", p && premio(p)),
      r.error ? el("pre", {}, r.error) : r.motivo && el("p", {}, r.motivo),
      r.tabla?.columns.length > 0 && tablaDatos(r.tabla),
      r.bien && el("div", { class: "acciones" }, siguiente ? enlace("Siguiente", `#reto/sql/${siguiente.id}`, "boton principal") : enlace("Ver todos", "#reto/sql", "boton principal"))));
  };
  pintar(volver("#reto/sql", "Ejercicios"), el("h1", {}, x.tema), el("p", { class: "enunciado" }, enLinea(x.texto)),
    el("details", { class: "supuesto", open: x.nivel === 1 }, el("summary", {}, "Tablas"), el("ul", { class: "esquema" }, TABLAS.map(([n, c]) => el("li", {}, el("code", {}, el("b", {}, n), `(${c})`)))), el("p", { class: "suave" }, "Los id_… apuntan al id de la otra tabla. id_jefe apunta a empleado.")),
    el("label", { for: "consulta", class: "oculto" }, "Tu consulta"), caja,
    el("div", { class: "acciones" }, boton("Ejecutar", ejecutar, "principal"),
      boton("Pista", (ev) => { ev.target.replaceWith(el("p", { class: "aviso" }, enLinea(x.pista))); }),
      boton("Ver solución", (ev) => { ev.target.replaceWith(el("div", { class: "solucion" }, bloqueCodigo(x.sql))); })), salida);
  cargarSQL().catch(() => {});
}

/* ---------- Terminal ---------- */
function terminal(consola) {
  const c = CONSOLAS[consola];
  if (!c) return pintar(cabecera("Terminal"), el("p", {}, "Te digo qué hay que hacer y escribes la orden. Si no te sale, te la enseño y vuelve más tarde."),
    el("div", { class: "modos" }, Object.entries(CONSOLAS).map(([id, k]) => {
      const suyas = ORDENES.filter((o) => o.consola === id);
      const n = suyas.filter((o) => hechos("terminal").includes(o.id)).length;
      return el("a", { class: "modo", href: `#reto/terminal/${id}` }, el("strong", {}, k.nombre), barra(n / suyas.length, k.nombre), el("small", {}, `${n} de ${suyas.length}`));
    })));
  const q = cola("terminal", ORDENES.filter((o) => o.consola === consola));
  const siguiente = () => {
    if (!q.length) return terminal(consola);
    const o = q.shift();
    const historia = el("div", { class: "salida", role: "status" });
    const entrada = el("input", { id: "orden", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "go" });
    let intentos = 0;
    let acabada = false;
    const acabar = (bien) => {
      acabada = true;
      const p = superarReto("terminal", o.id, bien);
      if (!bien) q.push(o);
      entrada.readOnly = true;
      historia.append(el("p", { class: bien ? "ok" : "ko" }, bien ? "Correcto " : "Era: ", bien ? premio(p) : el("code", {}, o.r[0])), el("p", {}, o.nota));
      pie.replaceChildren(boton("Siguiente", siguiente, "principal grande"));
      pie.firstChild.focus({ preventScroll: true });
    };
    const pie = el("div", { class: "acciones" }, el("button", { type: "submit", class: "principal" }, "Probar"), boton("No me acuerdo", () => acabar(false)));
    const f = el("form", { onsubmit: (ev) => {
      ev.preventDefault();
      if (acabada || !entrada.value.trim()) return;
      if (aceptada(o, entrada.value)) return acabar(true);
      intentos++;
      historia.append(el("p", { class: "ko" }, `${entrada.value}: no es eso.`, intentos === 1 && ` Empieza por «${o.r[0].split(" ")[0]}».`));
      if (intentos >= 3) return acabar(false);
      entrada.select();
    } }, el("div", { class: "consola" }, el("label", { for: "orden" }, el("span", {}, c.simbolo), entrada), historia), pie);
    pintar(volver("#reto/terminal", "Consolas"), el("h1", {}, c.nombre), el("p", { class: "enunciado" }, enLinea(o.texto)), f);
    entrada.focus({ preventScroll: true });
  };
  siguiente();
}

/* ---------- Ordena el código ---------- */
function ordena() {
  const q = cola("ordena", FRAGMENTOS);
  const siguiente = () => {
    if (!q.length) return ordena();
    const f = q.shift();
    let libres = barajar(f.lineas.map((texto, i) => ({ texto, i })));
    while (bienOrdenado(f, libres.map((x) => x.texto))) libres = barajar(libres);
    const puestas = [];
    let acabado = false;
    const zona = el("ol", { class: "puestas" });
    const monton = el("div", { class: "monton" });
    const pie = el("div", { role: "status" });
    const dibujar = () => {
      zona.replaceChildren(...puestas.map((x, n) => el("li", {}, el("button", { type: "button", class: "linea-codigo", disabled: acabado, title: "Quitar", onclick: () => { puestas.splice(n, 1); libres.push(x); dibujar(); } }, x.texto))),
        ...(puestas.length ? [] : [el("li", { class: "vacio" }, "Toca abajo la primera línea")]));
      monton.replaceChildren(...libres.map((x) => el("button", { type: "button", class: "linea-codigo", onclick: () => { libres.splice(libres.indexOf(x), 1); puestas.push(x); dibujar(); } }, x.texto.trim())));
      if (libres.length) return pie.replaceChildren();
      if (!acabado) pie.replaceChildren(boton("Comprobar", mirar, "principal grande"));
    };
    let fallos = 0;
    const mirar = () => {
      const bien = bienOrdenado(f, puestas.map((x) => x.texto));
      if (!bien && fallos++ < 1) {
        const n = puestas.findIndex((x, i) => x.texto !== f.lineas[i]);
        return pie.replaceChildren(el("p", { class: "aviso" }, `Casi. Fíjate en la línea ${n + 1}: toca las que sobren para quitarlas.`), boton("Comprobar", mirar, "principal"));
      }
      acabado = true;
      const p = superarReto("ordena", f.id, bien, 2);
      if (!bien) {
        q.push(f);
        puestas.splice(0, puestas.length, ...f.lineas.map((texto, i) => ({ texto, i })));
      }
      dibujar();
      pie.replaceChildren(el("div", { class: `veredicto ${bien ? "bien" : "mal"}` }, el("p", { class: "titular" }, bien ? "¡En orden!" : "Este es el orden", bien && premio(p)), el("p", {}, f.nota), boton("Siguiente", siguiente, "principal grande")));
    };
    pintar(cabecera("Ordena el código"), el("p", { class: "enunciado" }, `${f.titulo} `, el("span", { class: "sello" }, f.lenguaje)), zona, monton, pie);
    dibujar();
  };
  siguiente();
}

/* ---------- ¿Qué imprime? ---------- */
function imprime() {
  const q = cola("imprime", PROGRAMAS);
  const siguiente = () => {
    if (!q.length) return imprime();
    const x = q.shift();
    const pie = el("div", { role: "status" });
    const ops = barajar([x.salida, ...x.malas]).map((t) => boton(el("code", { class: "bloque" }, t), () => {
      const bien = t === x.salida;
      const p = superarReto("imprime", x.id, bien);
      if (!bien) q.push(x);
      for (const b of ops) {
        b.disabled = true;
        if (b.textContent === x.salida) b.classList.add("bien");
        else if (b.textContent === t) b.classList.add("mal");
      }
      pie.replaceChildren(el("div", { class: `veredicto ${bien ? "bien" : "mal"}` }, el("p", { class: "titular" }, bien ? "¡Eso imprime!" : "No imprime eso", bien && premio(p)), el("p", {}, x.nota), boton("Siguiente", siguiente, "principal grande", { id: "seguir" })));
      document.getElementById("seguir").focus({ preventScroll: true });
      pie.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, "respuesta salida-op"));
    pintar(cabecera("¿Qué imprime?"), el("p", {}, el("span", { class: "sello" }, x.lenguaje)), bloqueCodigo(x.codigo), el("div", { class: "opciones" }, ops), pie);
  };
  siguiente();
}

/* ---------- Caza el fallo ---------- */
function caza() {
  const q = cola("caza", FALLOS);
  const siguiente = () => {
    if (!q.length) return caza();
    const x = q.shift();
    let intentos = 0;
    const pie = el("div", { role: "status" });
    const lineas = x.lineas.map((t, i) => boton(t, () => {
      if (i !== x.mala && intentos++ < 1) {
        lineas[i].classList.add("descartada");
        lineas[i].disabled = true;
        return pie.replaceChildren(el("p", { class: "aviso" }, "Esa está bien. Te queda un intento."));
      }
      const bien = i === x.mala;
      const p = superarReto("caza", x.id, bien);
      if (!bien) q.push(x);
      lineas.forEach((b) => (b.disabled = true));
      lineas[x.mala].classList.add("pillada");
      pie.replaceChildren(el("div", { class: `veredicto ${bien ? "bien" : "mal"}` }, el("p", { class: "titular" }, bien ? "¡Cazado!" : `Estaba en la línea ${x.mala + 1}`, bien && premio(p)), el("p", {}, "Arreglo:"), bloqueCodigo(x.arreglo), el("p", {}, x.nota), boton("Siguiente", siguiente, "principal grande", { id: "seguir" })));
      document.getElementById("seguir").focus({ preventScroll: true });
      pie.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, "linea-codigo"));
    pintar(cabecera("Caza el fallo"), el("p", { class: "enunciado" }, `${x.texto} `, el("span", { class: "sello" }, x.lenguaje)), el("p", { class: "suave" }, "Una línea está mal. Tócala."), el("ol", { class: "puestas" }, lineas.map((l) => el("li", {}, l))), pie);
  };
  siguiente();
}

/* ---------- Parejas ---------- */
function parejas(id) {
  const g = GRUPOS.find((x) => x.id === id);
  if (!g) return pintar(cabecera("Parejas"), el("p", {}, "Une cada cosa con la suya. Salen seis al azar en cada partida."), el("div", { class: "modos" }, GRUPOS.map((x) => el("a", { class: "modo", href: `#reto/parejas/${x.id}` }, el("strong", {}, x.nombre), el("small", {}, hechos("parejas").includes(x.id) ? "Superada" : `${x.pares.length} parejas`)))));
  const jugar = () => {
    const pares = barajar(g.pares).slice(0, 6);
    let elegida = null;
    let fallos = 0;
    let quedan = pares.length;
    const pie = el("div", { role: "status" });
    const pulsar = (b, lado, i) => {
      if (elegida?.lado === lado) {
        elegida.b.setAttribute("aria-pressed", "false");
        if (elegida.b === b) return void (elegida = null);
        elegida = null;
      }
      if (!elegida) {
        elegida = { b, lado, i };
        return b.setAttribute("aria-pressed", "true");
      }
      const otra = elegida.b;
      otra.setAttribute("aria-pressed", "false");
      if (elegida.i === i) {
        for (const x of [b, otra]) {
          x.disabled = true;
          x.classList.add("bien");
        }
        quedan--;
      } else {
        fallos++;
        for (const x of [b, otra]) {
          x.classList.add("falla");
          setTimeout(() => x.classList.remove("falla"), 450);
        }
      }
      elegida = null;
      if (quedan) return;
      const bien = fallos <= 2;
      const p = superarReto("parejas", g.id, bien);
      pie.replaceChildren(el("div", { class: `veredicto ${bien ? "bien" : "mal"}` }, el("p", { class: "titular" }, fallos ? `Con ${plural(fallos, "error", "errores")}` : "¡Sin un error!", bien && premio(p)), !bien && el("p", {}, "Para superarla, como mucho dos errores."), el("div", { class: "acciones" }, boton("Otra partida", jugar, "principal"), enlace("Otro grupo", "#reto/parejas"))));
    };
    const columna = (lado) => el("div", {}, barajar(pares.map((x, i) => i)).map((i) => {
      const b = boton(pares[i][lado], () => pulsar(b, lado, i), "pareja", { "aria-pressed": "false" });
      return b;
    }));
    pintar(volver("#reto/parejas", "Grupos"), el("h1", {}, g.nombre), el("div", { class: "columnas" }, columna(0), columna(1)), pie);
  };
  jugar();
}

/* ---------- Relámpago ---------- */
function relampago() {
  const portada = (texto) => pintar(cabecera("Relámpago"), el("p", {}, texto ?? "Un minuto. Cada acierto suma un punto y cada fallo quita tres segundos."), el("p", {}, `Tu récord: ${e.partida.cuenta.relampago}`), el("div", { class: "acciones" }, boton("Empezar", jugar, "principal grande")), el("h2", {}, "Sin prisa"), el("p", {}, "Las mismas cuentas, sin reloj y con la explicación."), boton("Practicar", practicar));
  function jugar() {
    let fin = Date.now() + 60000;
    let puntos = 0;
    let ultimo = null;
    const reloj = el("strong", { class: "reloj" }, "60");
    const marcador = el("strong", {}, "0");
    const zona = el("div");
    const acabar = () => {
      pararReto();
      const record = puntos > e.partida.cuenta.relampago;
      if (record) e.partida.cuenta.relampago = puntos;
      if (puntos > 0) superarReto("relampago", `r${Math.min(20, Math.floor(puntos / 5))}`, puntos >= 5, Math.max(1, Math.min(5, Math.floor(puntos / 5))));
      else revisar();
      salvar("partida");
      portada(`${plural(puntos, "punto", "puntos")}. ${record ? "¡Récord nuevo!" : "Otra vez será."}`);
    };
    const nueva = () => {
      const x = generar(Math.random, ultimo);
      ultimo = x.generador;
      zona.replaceChildren(el("div", { class: "enunciado" }, el("p", {}, enLinea(x.pregunta))), el("div", { class: "opciones" }, x.respuestas.map((r, i) => boton(enLinea(r), (ev) => {
        if (i === x.correcta) {
          puntos++;
          marcador.textContent = puntos;
          nueva();
        } else {
          fin -= 3000;
          ev.currentTarget.classList.add("mal");
          ev.currentTarget.disabled = true;
        }
      }, "respuesta"))));
    };
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      reloj.textContent = s;
      reloj.classList.toggle("apura", s <= 10);
      if (!s) acabar();
    }, 200);
    limpiar = () => clearInterval(t);
    pintar(el("div", { class: "barra-test" }, el("a", { class: "cerrar", href: "#retos", "aria-label": "Salir" }, "✕"), el("span", { class: "crece" }, "Puntos: ", marcador), reloj), zona);
    nueva();
  }
  function practicar() {
    let ultimo = null;
    const nueva = () => {
      const x = generar(Math.random, ultimo);
      ultimo = x.generador;
      const pie = el("div", { role: "status" });
      const ops = x.respuestas.map((r, i) => boton(enLinea(r), () => {
        const bien = i === x.correcta;
        const p = superarReto("calculo", x.generador, bien);
        ops.forEach((b, j) => {
          b.disabled = true;
          if (j === x.correcta) b.classList.add("bien");
          else if (j === i) b.classList.add("mal");
        });
        pie.replaceChildren(el("div", { class: `veredicto ${bien ? "bien" : "mal"}` }, el("p", { class: "titular" }, bien ? "¡Bien!" : "No era esa", bien && premio(p)), el("p", {}, enLinea(x.explicacion)), boton("Siguiente", nueva, "principal grande", { id: "seguir" })));
        document.getElementById("seguir").focus({ preventScroll: true });
      }, "respuesta"));
      pintar(volver("#retos", "Retos"), el("p", { class: "suave" }, x.tipo), el("div", { class: "enunciado" }, el("p", {}, enLinea(x.pregunta))), el("div", { class: "opciones" }, ops), pie);
    };
    nueva();
  }
  portada();
}
