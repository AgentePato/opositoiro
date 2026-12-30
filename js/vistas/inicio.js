import { hayCuentas, nube } from "../nube.js";
import { leer } from "../datos.js";
import * as J from "../juego.js";
import { tocaRepasar } from "../motor.js";
import { datos, e, escenaActual, hoy, revisar, salvar } from "../estado.js";
import { avisar, barra, boton, el, enlace, icono, numero, pintar } from "../ui.js";
import { dibujoComida, muestra } from "../mascota.js";

function frase() {
  const p = e.partida;
  const n = p.hoy.hechas;
  if (J.nivelDe(p.xp) === 1) return "Responde preguntas para que se abra el huevo.";
  if (J.humor(p) === "hambriento") return "Cua… tengo el buche vacío.";
  if (n >= J.META_DIARIA) return "¡Hoy ya has cumplido! Lo demás es propina.";
  if (n > 0) return `Llevas ${n}. Con ${J.META_DIARIA - n} más, el día cuenta.`;
  return p.racha.dias > 0 ? `Vamos a por el día ${p.racha.dias + 1} de racha.` : "¿Empezamos con diez preguntas?";
}

export function marcadores() {
  const p = e.partida;
  const cumplido = p.racha.ultimo === hoy();
  return el("div", { class: "marcadores" },
    el("span", { class: `marcador racha${cumplido ? " hecha" : ""}`, title: "Racha" }, icono("llama"), el("strong", {}, String(p.racha.dias)), el("span", { class: "oculto" }, " días de racha")),
    el("span", { class: "marcador protector", title: "Protectores de racha" }, icono("escudo"), el("strong", {}, String(p.racha.protectores)), el("span", { class: "oculto" }, " protectores de racha")),
    el("a", { class: "marcador monedas", href: "#mascota/tienda", title: "Monedas" }, icono("moneda"), el("strong", {}, numero.format(p.monedas)), el("span", { class: "oculto" }, " monedas")));
}

export function verInicio() {
  const p = e.partida;
  const pr = J.progresoNivel(p.xp);
  const etapa = J.etapaDe(pr.nivel);
  const repasar = datos.preguntas.filter((x) => tocaRepasar(e.historial[x.id], hoy())).length;
  const faltan = Math.max(0, J.META_DIARIA - p.hoy.hechas);
  pintar(
    el("section", { class: "estanque", "aria-label": "Tu mascota" },
      el("div", { class: "marco-escena", svg: escenaActual() }),
      marcadores(),
      el("p", { class: "bocadillo" }, frase())),
    el("section", { class: "ficha-mascota" },
      el("div", { class: "linea" }, el("h1", {}, p.nombre), el("span", { class: "suave" }, `${etapa.nombre}, nivel ${pr.nivel}`), enlace("Cuidar", "#mascota", "boton pequeno")),
      el("div", { class: "medidores" },
        el("div", {}, el("span", { class: "rotulo" }, "Experiencia", el("b", {}, `${pr.hecho}/${pr.total}`)), barra(pr.parte, "Experiencia hasta el siguiente nivel")),
        el("div", {}, el("span", { class: "rotulo" }, "Buche", el("b", {}, `${Math.round(J.saciedad(p))} %`)), barra(J.saciedad(p) / 100, "Lo lleno que está el buche", "comida")))),
    e.examen && el("p", { class: "aviso" }, `Tienes a medias: ${e.examen.titulo}. `, el("a", { href: "#examen" }, "Continuar")),
    e.sesion && el("p", { class: "aviso" }, `Tienes un test a medias (${e.sesion.fichas.filter((f) => f.marcada !== null).length} de ${e.sesion.fichas.length}). `, el("a", { href: "#sesion" }, "Continuar")),
    el("div", { class: "acciones anchas" },
      enlace(faltan ? "Estudiar 10 preguntas" : "Otras 10 preguntas", "#empezar/mezcla/10", "boton principal grande"),
      repasar > 0 && enlace(`Repasar ${numero.format(repasar)}`, "#empezar/repaso/10", "boton grande")),
    el("h2", {}, "Misiones de hoy"),
    el("ul", { class: "misiones" }, p.hoy.misiones.map((m) => {
      const d = J.misionPorId(m.id);
      const lista = m.hecho >= d.meta;
      return el("li", { class: m.cobrada ? "cobrada" : "" },
        el("div", {}, el("span", {}, d.texto), barra(m.hecho / d.meta, d.texto)),
        m.cobrada ? el("span", { class: "suave" }, "Cobrada")
          : lista ? boton(`Cobrar ${d.premio}`, () => {
            const n = J.cobrarMision(p, m.id);
            revisar();
            if (n) avisar("Misión cumplida", `+${n} monedas`, icono("moneda"));
            verInicio();
          }, "principal pequeno")
            : el("span", { class: "suave cuenta" }, `${m.hecho}/${d.meta}`));
    })),
    el("p", { class: "suave" }, `Con ${J.META_DIARIA} preguntas al día mantienes la racha. Los protectores salvan un día sin estudiar.`),
    hayCuentas && !nube.usuario && !leer("conectada", false) && el("p", { class: "suave" }, "¿Estudias también en el móvil? ", el("a", { href: "#progreso/copia" }, "Guarda tu progreso en tu cuenta"), "."));
}

export function verMascota(pestana = "comer") {
  const p = e.partida;
  const n = J.nivelDe(p.xp);
  const saciada = J.saciedad(p);
  const huevo = n === 1;
  const escenaCaja = el("div", { class: "marco-escena", svg: escenaActual() });
  const repintar = () => verMascota(pestana);
  const comprar = (tipo, id) => {
    const fallo = J.comprar(p, tipo, id);
    if (fallo) return avisar("No se puede", fallo);
    if (tipo === "prenda") J.ponerse(p, id);
    revisar();
    repintar();
  };
  let cuerpo;
  if (pestana === "ropa") {
    cuerpo = J.ZONAS.map(([zona, titulo]) => {
      const mias = J.PRENDAS.filter((x) => x.zona === zona && p.armario.includes(x.id));
      return mias.length > 0 && [el("h2", {}, titulo), el("div", { class: "estante" }, mias.map((x) => {
        const puesta = p.puesto[zona] === x.id;
        return el("button", { type: "button", class: `cosa${puesta ? " puesta" : ""}`, "aria-pressed": String(puesta), onclick: () => { J.ponerse(p, x.id); salvar("partida"); repintar(); } },
          el("span", { class: `dibujo ${zona}`, svg: muestras(x) }), el("span", {}, x.nombre), el("small", {}, puesta ? "Lo lleva puesto" : "Poner"));
      }))];
    });
    if (!cuerpo.some(Boolean)) cuerpo = el("p", {}, "Aún no hay ropa. Se compra en la tienda, y la mejor se gana con logros.");
  } else if (pestana === "tienda") {
    cuerpo = [
      el("h2", {}, "Comida"),
      el("div", { class: "estante" }, J.COMIDAS.map((c) => cosa(el("span", { class: "dibujo", svg: dibujoComida(c.id) }), c.nombre, `Llena ${c.sacia} %`, c.precio, p.monedas >= c.precio, () => comprar("comida", c.id)))),
      el("h2", {}, "Racha"),
      el("div", { class: "estante" }, cosa(el("span", { class: "dibujo escudo" }, icono("escudo")), "Protector", `Tienes ${p.racha.protectores} de ${J.MAX_PROTECTORES}`, J.PRECIO_PROTECTOR, p.monedas >= J.PRECIO_PROTECTOR && p.racha.protectores < J.MAX_PROTECTORES, () => comprar("protector"))),
      ...J.ZONAS.map(([zona, titulo]) => [el("h2", {}, titulo), el("div", { class: "estante" }, J.PRENDAS.filter((x) => x.zona === zona).map((x) => {
        const dib = el("span", { class: `dibujo ${zona}`, svg: muestras(x) });
        if (p.armario.includes(x.id)) return el("div", { class: "cosa" }, dib, el("span", {}, x.nombre), el("small", {}, "En tu armario"));
        if (x.logro) return el("div", { class: "cosa cerrada" }, dib, el("span", {}, x.nombre), el("small", {}, icono("candado"), J.LOGROS.find((l) => l.id === x.logro).texto));
        if (n < x.nivel) return el("div", { class: "cosa cerrada" }, dib, el("span", {}, x.nombre), el("small", {}, icono("candado"), `Nivel ${x.nivel}`));
        return cosa(dib, x.nombre, null, x.precio, p.monedas >= x.precio, () => comprar("prenda", x.id));
      }))]),
    ];
  } else {
    const tengo = J.COMIDAS.filter((c) => p.despensa[c.id] > 0);
    cuerpo = [
      el("p", {}, huevo ? "Dentro del huevo todavía no come. Llega al nivel 2 y nacerá." : saciada >= 97 ? "No le cabe ni un guisante más." : `Tiene el buche al ${Math.round(saciada)} %. Se vacía en unos tres días.`),
      tengo.length ? el("div", { class: "estante" }, tengo.map((c) =>
        el("button", { type: "button", class: "cosa", disabled: huevo || saciada >= 97, onclick: () => {
          if (!J.darDeComer(p, c.id)) return;
          revisar();
          repintar();
          document.querySelector(".marco-escena")?.classList.add("salta");
        } }, el("span", { class: "dibujo", svg: dibujoComida(c.id) }), el("span", {}, c.nombre), el("small", {}, `Quedan ${p.despensa[c.id]}`))))
        : el("p", {}, "La despensa está vacía. ", el("a", { href: "#mascota/tienda" }, "Comprar comida")),
      el("p", { class: "suave" }, "Aquí no hay pan: a los patos les sienta mal."),
      el("h2", {}, "Nombre"),
      el("form", { class: "linea", onsubmit: (ev) => {
        ev.preventDefault();
        const v = ev.target.elements.nombre.value.trim().slice(0, 16);
        if (!v) return;
        p.nombre = v;
        salvar("partida");
        avisar("Hecho", `Ahora se llama ${v}.`);
        repintar();
      } }, el("label", { class: "oculto", for: "nombre" }, "Nombre de la mascota"), el("input", { id: "nombre", name: "nombre", maxlength: 16, value: p.nombre, autocomplete: "off" }), el("button", { type: "submit" }, "Cambiar")),
    ];
  }
  pintar(
    el("section", { class: "estanque bajo" }, escenaCaja, marcadores()),
    el("h1", { class: "arriba" }, p.nombre),
    el("nav", { class: "pestanas", "aria-label": "Cuidados" }, [["comer", "Comer"], ["ropa", "Armario"], ["tienda", "Tienda"]].map(([id, t]) => el("a", { href: `#mascota/${id}`, "aria-current": id === pestana ? "page" : null }, t))),
    cuerpo);
}
const muestras = (x) => muestra(x.id, x.zona);
const cosa = (dibujo, nombre, nota, precio, llega, alComprar) =>
  el("button", { type: "button", class: `cosa${llega ? "" : " cara"}`, onclick: alComprar }, dibujo, el("span", {}, nombre), nota && el("small", {}, nota), el("span", { class: "precio" }, icono("moneda"), String(precio)));
