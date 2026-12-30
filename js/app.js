// Arranque y navegación por la parte # de la dirección.
import { abrirDia, e, iniciar } from "./estado.js";
import { boton, el, pintar, vista } from "./ui.js";
import { verInicio, verMascota } from "./vistas/inicio.js";
import { lanzar, teclaTest, verMedida, verSesion, verTema, verTest } from "./vistas/test.js";
import { pararReloj, verExamen, verResultado, verSimulacro, verSupuestos } from "./vistas/examen.js";
import { pararReto, verReto, verRetos } from "./vistas/retos.js";
import { pintarCuenta, verProgreso } from "./vistas/progreso.js";
import { iniciarNube } from "./nube.js";

// ruta: [función, sección del menú, título]
const RUTAS = {
  inicio: [verInicio, "inicio", "Inicio"],
  mascota: [verMascota, "inicio", "Mascota"],
  test: [verTest, "test", "Tipo test"],
  tema: [verTema, "test", "Tema"],
  medida: [verMedida, "test", "Test a medida"],
  empezar: [lanzar, "test", "Test"],
  sesion: [verSesion, "test", "Test"],
  simulacro: [verSimulacro, "test", "Simulacro"],
  examen: [verExamen, "test", "Examen"],
  resultado: [verResultado, "test", "Resultado"],
  supuestos: [verSupuestos, "supuestos", "Supuestos prácticos"],
  retos: [verRetos, "retos", "Retos de código"],
  reto: [verReto, "retos", "Reto"],
  progreso: [verProgreso, "progreso", "Progreso"],
};

function navegar() {
  const [ruta, ...args] = decodeURIComponent(location.hash.slice(1)).split("/");
  const nombre = RUTAS[ruta] ? ruta : "inicio";
  const [ver, seccion, titulo] = RUTAS[nombre];
  pararReloj();
  pararReto();
  abrirDia();
  document.title = `${titulo} · TAI test`;
  document.body.dataset.vista = nombre;
  for (const a of document.querySelectorAll(".menu a")) {
    if (a.hash === `#${seccion}`) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  window.scrollTo(0, 0);
  ver(...args);
  vista.focus({ preventScroll: true });
}

try {
  await iniciar();
  window.addEventListener("hashchange", navegar);
  document.addEventListener("keydown", (ev) => {
    if (e.sesion && document.body.dataset.vista === "sesion") teclaTest(ev);
  });
  // Si la página se queda abierta de un día para otro, el día cambia al volver.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      abrirDia();
      if (document.body.dataset.vista === "inicio") verInicio();
    }
  });
  navegar();
  iniciarNube((hayProgresoNuevo) => {
    // No se repinta a mitad de una pregunta, un examen o un reto.
    if (hayProgresoNuevo && ["inicio", "mascota", "test", "retos", "progreso"].includes(document.body.dataset.vista)) navegar();
    else pintarCuenta();
  });
} catch (error) {
  console.error(error);
  pintar(el("h1", {}, "No se han podido cargar las preguntas"),
    el("p", {}, location.protocol === "file:" ? "Esta página no funciona abriendo el fichero directamente. Usa «Abrir web.command» o la dirección de Internet." : "Comprueba la conexión y vuelve a probar."),
    boton("Reintentar", () => location.reload(), "principal"));
}
