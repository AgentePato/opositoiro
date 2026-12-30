import * as J from "../juego.js";
import { claveTema, estrellas, masFalladas } from "../motor.js";
import { datos, e, empezarVida, hoy, quitar, salvar, temas, infoTema } from "../estado.js";
import { borrarCuenta, entrar, hayCuentas, nube, preparar, salir, sincronizar } from "../nube.js";
import { avisar, barra, boton, confirmar, el, enlace, estrellasNodo, icono, numero, pintar, plural, textoRico, enLinea } from "../ui.js";

const PESTANAS = [["resumen", "Resumen"], ["falladas", "Más falladas"], ["logros", "Logros"], ["copia", hayCuentas ? "Cuenta" : "Copia"]];

export function verProgreso(pestana = "resumen") {
  const cuerpo = { resumen, falladas, logros, copia }[pestana] ?? resumen;
  pintar(el("h1", {}, "Tu progreso"),
    el("nav", { class: "pestanas", "aria-label": "Apartados" }, PESTANAS.map(([id, t]) => el("a", { href: `#progreso/${id}`, "aria-current": id === pestana ? "page" : null }, t))),
    cuerpo());
}

function resumen() {
  const p = e.partida;
  const t = temas();
  const c = p.cuenta;
  const fin = hoy();
  const dow = (new Date(fin * 864e5).getUTCDay() + 6) % 7; // lunes = 0
  const primero = fin - dow - 11 * 7;
  const dias = Array.from({ length: fin - primero + 1 }, (_, i) => primero + i);
  const cal = el("div", { class: "calendario", role: "img", "aria-label": `Días con ${J.META_DIARIA} preguntas o más en las últimas 12 semanas: ${dias.filter((d) => p.dias[J.fechaDe(d)] >= J.META_DIARIA).length}` },
    dias.map((d) => {
      const n = p.dias[J.fechaDe(d)] ?? 0;
      return el("span", { class: n >= 40 ? "n3" : n >= J.META_DIARIA ? "n2" : n > 0 ? "n1" : "", title: `${J.fechaDe(d).split("-").reverse().join("/")}: ${n}` });
    }));
  const flojos = [...t].map(([k, x]) => ({ k, x, n: x.aciertos + x.fallos })).filter((q) => q.n >= 5).sort((a, b) => a.x.aciertos / a.n - b.x.aciertos / b.n).slice(0, 3);
  return [
    el("dl", { class: "cifras" }, [["Racha", plural(p.racha.dias, "día", "días")], ["Récord", plural(p.racha.mejor, "día", "días")], ["Respondidas", numero.format(c.respondidas)], ["Aciertos", c.respondidas ? `${Math.round((100 * c.aciertos) / c.respondidas)} %` : "–"]].map(([a, b]) => el("div", {}, el("dt", {}, a), el("dd", {}, b)))),
    el("h2", {}, "Últimas 12 semanas"), cal, el("p", { class: "suave" }, `Más oscuro, más preguntas. Los días cuentan a partir de ${J.META_DIARIA}.`),
    flojos.length > 0 && [el("h2", {}, "Donde más se te resiste"), el("ul", { class: "temas" }, flojos.map(({ k, x, n }) => { const { bloque, tema } = infoTema(k); return el("li", {}, el("a", { href: `#tema/${k}` }, el("span", { class: "nombre" }, `${["", "I", "II", "III", "IV"][bloque.bloque]}.${tema.tema} ${tema.corto}`, el("small", {}, `${Math.round((100 * x.aciertos) / n)} % de aciertos`)), estrellasNodo(estrellas(x)))); }))],
    datos.temario.bloques.map((b) => [el("h2", {}, `Bloque ${["", "I", "II", "III", "IV"][b.bloque]}`), el("div", { class: "tabla", tabindex: 0 }, el("table", {}, el("thead", {}, el("tr", {}, ["Tema", "Vistas", "Bien", "Dominadas"].map((x) => el("th", { scope: "col" }, x)))),
      el("tbody", {}, b.temas.map((x) => { const k = claveTema({ bloque: b.bloque, tema: x.tema }); const d = t.get(k); const n = d.aciertos + d.fallos; return el("tr", {}, el("th", { scope: "row" }, el("a", { href: `#tema/${k}` }, `${x.tema}. ${x.corto}`)), el("td", {}, `${d.vistas}/${d.total}`), el("td", {}, n ? `${Math.round((100 * d.aciertos) / n)} %` : "–"), el("td", {}, String(d.dominadas))); }))))])];
}

function falladas() {
  const l = masFalladas([...datos.porId.values()].filter((p) => p.bloque), e.historial, 30);
  if (!l.length) return el("p", {}, "Todavía no has fallado ninguna. Cuando pase, aquí saldrán ordenadas las que más se te atragantan.");
  return [el("p", {}, "Las que más fallas, por orden. En los tests salen más a menudo que las demás hasta que las aciertas varios días."),
    el("div", { class: "acciones" }, enlace("Practicar las que más fallas", "#empezar/falladas/15", "boton principal")),
    el("ol", { class: "falladas" }, l.map((p) => { const h = e.historial[p.id]; return el("li", {}, el("details", {}, el("summary", {}, el("span", {}, enLinea(p.pregunta.split("\n")[0])), el("small", {}, `${plural(h.f, "fallo", "fallos")} y ${plural(h.a, "acierto", "aciertos")}`)),
      el("div", { class: "explicacion" }, el("p", {}, el("strong", {}, "Respuesta: "), enLinea(p.respuestas[p.correcta - 1].replace(/```/g, ""))), textoRico(p.explicacion), el("p", { class: "fuente" }, p.fuente)))); }))];
}

function logros() {
  const p = e.partida;
  const t = temas();
  const est = [...t.values()].map(estrellas);
  const r = { vistos: [...t.values()].filter((x) => x.vistas).length, maxEstrellas: Math.max(...est), conTres: est.filter((n) => n >= 3).length };
  const hechos = Object.keys(p.logros).length;
  return [el("p", {}, `Tienes ${hechos} de ${J.LOGROS.length}. Cada uno da 15 monedas, y algunos, ropa que no se vende.`),
    el("ul", { class: "logros" }, J.LOGROS.map((l) => {
      const dia = p.logros[l.id];
      const v = Math.min(l.meta, l.valor(p, r));
      const regalo = J.PRENDAS.find((x) => x.logro === l.id);
      return el("li", { class: dia !== undefined ? "hecho" : "" }, icono(dia !== undefined ? "estrella" : "candado"), el("div", {}, el("strong", {}, l.nombre), el("span", {}, l.texto), regalo && el("small", {}, `Premio: ${regalo.nombre.toLowerCase()}`),
        dia !== undefined ? el("small", {}, `Conseguido el ${J.fechaDe(dia).split("-").reverse().join("/")}`) : l.meta > 1 && [barra(v / l.meta, l.nombre), el("small", {}, `${numero.format(v)} de ${numero.format(l.meta)}`)]));
    }))];
}

/* ---------- cuenta de Google ---------- */
const ESTADOS = { sincronizando: "Guardando en tu cuenta…", "al-dia": "Tu progreso está guardado en tu cuenta.", error: "Ahora mismo no se puede guardar en tu cuenta. Tu progreso sigue en este navegador y se volverá a intentar." };

function cuenta() {
  const caja = el("section", { id: "cuenta", "aria-live": "polite" });
  preparar().catch(() => {}); // así la ventana de Google se abre en el mismo clic
  rellenarCuenta(caja);
  return caja;
}
export function pintarCuenta() {
  const caja = document.getElementById("cuenta");
  if (caja) rellenarCuenta(caja);
}
async function intentar(accion) {
  try {
    await accion();
  } catch (error) {
    if (["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"].includes(error.code)) return;
    console.warn(error);
    avisar("No ha funcionado", error.code === "auth/popup-blocked" ? "El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes y vuelve a probar." : "Comprueba la conexión y vuelve a probar.");
  }
}
function rellenarCuenta(caja) {
  const u = nube.usuario;
  const privacidad = el("details", {}, el("summary", {}, "Qué se guarda"),
    el("p", {}, "Tu nombre, tu correo y tu foto de Google para reconocer la cuenta, y tu progreso en el juego. Está en Firebase, un servicio de Google. Solo tú y quien administra esta web podéis verlo. No se usa para publicidad ni se comparte."),
    el("p", {}, "Puedes borrarlo todo cuando quieras con «Borrar mi cuenta»."));
  caja.replaceChildren(...(u
    ? [el("p", {}, el("strong", {}, u.nombre ?? u.correo), u.nombre && u.correo ? ` · ${u.correo}` : ""), el("p", { class: "suave" }, ESTADOS[nube.estado] ?? ""),
      el("div", { class: "acciones" }, nube.estado === "error" && boton("Reintentar", () => sincronizar(), "principal"),
        boton("Cerrar sesión", () => intentar(async () => {
          if (!(await salir())) avisar("No se ha cerrado la sesión", "Hay progreso sin guardar en tu cuenta. Comprueba la conexión.");
        })),
        boton("Borrar mi cuenta", () => intentar(async () => {
          if (!(await confirmar("¿Borrar tu cuenta?", "Se borra lo que hay guardado en Internet. El progreso de este navegador se queda. Google te pedirá que confirmes quién eres.", "Borrar mi cuenta"))) return;
          await borrarCuenta();
          avisar("Cuenta borrada", "Tu progreso sigue en este navegador.");
        }), "peligro")), privacidad]
    : [el("p", {}, "Inicia sesión para seguir por donde ibas en el móvil, la tableta y el ordenador."),
      el("div", { class: "acciones" }, boton("Entrar con Google", () => intentar(entrar), "principal")), privacidad]));
}

function copia() {
  const entrada = el("input", { type: "file", accept: "application/json,.json", id: "fichero", class: "oculto", onchange: async () => {
    const f = entrada.files[0];
    entrada.value = "";
    if (!f) return;
    let d;
    try {
      d = JSON.parse(await f.text());
    } catch {
      d = null;
    }
    if (d?.app !== "tai-test" || typeof d.historial !== "object" || typeof d.partida !== "object") return avisar("Ese fichero no vale", "Tiene que ser una copia guardada desde esta página.");
    if (!(await confirmar("¿Cargar la copia?", `Es del ${d.fecha.split("-").reverse().join("/")}. Sustituye el progreso que hay en este navegador${nube.usuario ? " y en tu cuenta" : ""}.`, "Cargar", "Cancelar"))) return;
    e.partida = J.normalizarPartida(d.partida);
    e.historial = Object.fromEntries(Object.entries(d.historial).filter(([, h]) => [h?.a, h?.f, h?.caja, h?.prox].every(Number.isFinite)));
    empezarVida();
    salvar("partida", "historial");
    avisar("Copia cargada", "Ya puedes seguir donde lo dejaste.");
    location.hash = "#inicio";
  } });
  return [hayCuentas ? [cuenta(), el("h2", {}, "Copia en un fichero")] : el("p", {}, "Tu progreso se guarda solo en este navegador. Si lo borras, cambias de ordenador o usas también el móvil, no pasa de uno a otro."),
    hayCuentas ? el("p", {}, "Sin cuenta, el progreso se queda en este navegador, y Safari puede borrarlo si pasas siete días sin entrar.") : el("p", {}, "Safari puede borrar los datos de una web si pasas siete días sin entrar. Para evitarlo, guarda una copia de vez en cuando o añade la página al Dock o a la pantalla de inicio."),
    el("div", { class: "acciones" }, boton("Guardar una copia", () => {
      const fecha = J.fechaDe(hoy());
      const url = URL.createObjectURL(new Blob([JSON.stringify({ app: "tai-test", fecha, partida: e.partida, historial: e.historial })], { type: "application/json" }));
      const a = el("a", { href: url, download: `tai-test-${fecha}.json` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, "principal"), el("label", { class: "boton", for: "fichero" }, "Cargar una copia"), entrada),
    el("h2", {}, "Empezar de cero"), el("p", {}, `Borra la racha, las monedas, la mascota y las respuestas${hayCuentas ? ", también en tu cuenta si has iniciado sesión" : ""}.`),
    boton("Borrar todo", async () => {
      if (!(await confirmar("¿Borrar todo tu progreso?", "No se puede deshacer. Si dudas, guarda antes una copia.", "Borrar todo", "Cancelar"))) return;
      for (const k of ["partida", "historial", "sesion", "examen", "resultado"]) quitar(k);
      empezarVida();
      location.hash = "#inicio";
      location.reload();
    }, "peligro")];
}
